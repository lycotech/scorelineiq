#!/usr/bin/env python3
"""Summarise Caddy's JSON access log (read from stdin) into a traffic report.

Usage (normally through traffic-report.sh, which feeds it the log files):
    cat access.log | python3 traffic_report.py [--since-seconds N]

With --since-seconds, entries older than N seconds are ignored.

Only "handled request" access entries are counted; Caddy's own runtime
messages are ignored. IPs in the log are already cut to their network
(see infra/Caddyfile), so "networks" below means distinct /24 (IPv4) or /48
(IPv6) blocks, not individual people.
"""
import collections
import json
import re
import sys
import time
from urllib.parse import urlsplit

BOT_PATTERN = re.compile(
    r"bot|crawl|spider|slurp|bing|facebookexternalhit|headless|python|curl|wget|go-http|"
    r"axios|scrapy|okhttp|java/|libwww|httpclient|node-fetch|undici|preview|monitor|uptime|"
    r"semrush|ahrefs|dotbot|mj12|petal|yandex|baidu|duckduck|gptbot|claude|perplexity|"
    r"chatgpt|mediapartners|google-|lighthouse|pingdom|scanner|osint|research|keenable",
    re.I,
)


OWN_HOSTS = {"scorelineiq.com", "www.scorelineiq.com"}
SEARCH_REFERRER = re.compile(r"google|bing|duckduckgo|yahoo|baidu|yandex|ecosia|qwant|brave", re.I)
# A network with fewer requests than this in the window looks like an
# individual visitor; one with more looks like a crawler, office or data
# centre. A rough proxy, not a head count.
HEAVY_NETWORK = 30


def header(req, name):
    for key, value in req.get("headers", {}).items():
        if key.lower() == name.lower() and value:
            return value[0]
    return ""


def main():
    total = 0
    by_class = collections.Counter()
    browser_hits_by_network = collections.Counter()
    search_referred = 0
    status = collections.Counter()
    days = collections.defaultdict(collections.Counter)
    networks = {"browser": set(), "bot": set(), "scanner": set()}
    scanner_paths = collections.Counter()
    browser_paths = collections.Counter()
    bot_paths = collections.Counter()
    countries = collections.Counter()
    referrers = collections.Counter()
    bot_names = collections.Counter()
    first = last = None

    cutoff = None
    if "--since-seconds" in sys.argv:
        cutoff = time.time() - float(sys.argv[sys.argv.index("--since-seconds") + 1])

    for line in sys.stdin:
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        if entry.get("msg") != "handled request" or "request" not in entry:
            continue
        req = entry["request"]
        ts = entry.get("ts")
        if cutoff is not None and ts is not None and ts < cutoff:
            continue
        if ts is not None:
            first = ts if first is None else min(first, ts)
            last = ts if last is None else max(last, ts)

        ua = header(req, "User-Agent")
        host = req.get("host", "").split(":")[0].lower()
        if host not in OWN_HOSTS:
            # Addressed to the raw server IP or another name: scanners and
            # misrouted requests, not visitors of the site.
            kind = "scanner"
        else:
            kind = "bot" if (not ua or BOT_PATTERN.search(ua)) else "browser"
        net = header(req, "Cf-Connecting-Ip") or req.get("client_ip") or req.get("remote_ip", "")
        path = urlsplit(req.get("uri", "")).path or "/"
        code = entry.get("status", 0)

        total += 1
        by_class[kind] += 1
        status[f"{code // 100}xx"] += 1
        networks[kind].add(net)
        if ts is not None:
            import datetime

            day = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime("%Y-%m-%d")
            days[day][kind] += 1
        if kind == "scanner":
            scanner_paths[path] += 1
            continue
        if kind == "browser":
            browser_hits_by_network[net] += 1
            browser_paths[path] += 1
            country = header(req, "Cf-Ipcountry")
            if country:
                countries[country] += 1
            ref = header(req, "Referer")
            if ref:
                ref_host = urlsplit(ref).netloc.lower()
                if ref_host and "scorelineiq.com" not in ref_host:
                    referrers[ref_host] += 1
                    if SEARCH_REFERRER.search(ref_host):
                        search_referred += 1
        else:
            bot_paths[path] += 1
            m = BOT_PATTERN.search(ua)
            bot_names[(m.group(0).lower() if m else "(no user agent)")] += 1

    if total == 0:
        print("No access-log entries found in that window.")
        print("(The log only starts once the file-based access log is deployed.)")
        return

    def pct(n):
        return f"{100 * n / total:.0f}%"

    print(f"Requests (pages, excluding static assets): {total}")
    if first is not None:
        import datetime

        fmt = "%Y-%m-%d %H:%M"
        utc = datetime.timezone.utc
        print(
            "Window: "
            f"{datetime.datetime.fromtimestamp(first, utc).strftime(fmt)} to "
            f"{datetime.datetime.fromtimestamp(last, utc).strftime(fmt)} UTC"
        )
    print(f"  browsers: {by_class['browser']} ({pct(by_class['browser'])}) from {len(networks['browser'])} networks")
    print(f"  bots/automated: {by_class['bot']} ({pct(by_class['bot'])}) from {len(networks['bot'])} networks")
    print(
        f"  scanners (requests to the raw server IP or another host name): {by_class['scanner']} "
        f"({pct(by_class['scanner'])}) from {len(networks['scanner'])} networks"
    )
    b = by_class["browser"]
    if b:
        top5 = sum(n for _, n in browser_hits_by_network.most_common(5))
        light = sum(n for n in browser_hits_by_network.values() if n < HEAVY_NETWORK)
        print("\nHow much of the 'browser' traffic looks like real visitors:")
        print(f"  from the 5 busiest networks: {top5} ({100 * top5 / b:.0f}%)")
        print(f"  from networks with under {HEAVY_NETWORK} requests: {light} ({100 * light / b:.0f}%)")
        print(f"  arriving from a search engine: {search_referred} ({100 * search_referred / b:.1f}%)")
    print(f"Status: " + ", ".join(f"{k} {v}" for k, v in sorted(status.items())))

    print("\nPer day (browsers / bots):")
    for day in sorted(days):
        print(f"  {day}  {days[day]['browser']:>6} / {days[day]['bot']:>6}")

    def top(title, counter, n=10):
        print(f"\n{title}")
        if not counter:
            print("  (none)")
        for key, value in counter.most_common(n):
            print(f"  {value:>6}  {key}")

    top("Top pages for browsers:", browser_paths)
    top("Top countries (browsers):", countries)
    top("Referrers (browsers):", referrers)
    top("Bot signatures:", bot_names)
    top("Top pages for bots:", bot_paths, 8)
    top("Paths scanners ask for:", scanner_paths, 6)
    print(
        "\nNote: user-agent matching is a heuristic. A bot that pretends to be a browser "
        "counts as a browser here."
    )


if __name__ == "__main__":
    main()
