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
# Individual visitors read a few pages; scripted tools (and big shared
# connections) make many. A network with fewer requests than this in the
# window is counted as a likely individual visitor. Measured on the live log:
# nearly all "browser" requests came from networks above this line, many of
# them fetching 11-13 different pages within one or two seconds.
QUIET_NETWORK_MAX = 8
# This many requests inside one minute from one network is faster than a
# person reads, so the network is flagged as a burst.
BURST_PER_MINUTE = 10


def split_networks(hits_by_network, minutes_by_network):
    """Split browser-class networks by volume.

    hits_by_network: {network: total requests}
    minutes_by_network: {network: {minute: requests in that minute}}
    Returns (quiet, busy, burst) as sets of networks. `quiet` is the closest
    this log gets to individual visitors; `burst` is a subset of `busy`.
    """
    quiet = {n for n, c in hits_by_network.items() if c < QUIET_NETWORK_MAX}
    busy = set(hits_by_network) - quiet
    burst = {n for n in busy if max((minutes_by_network.get(n) or {0: 0}).values()) >= BURST_PER_MINUTE}
    return quiet, busy, burst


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
    # Per browser-class network: requests per minute, country, pages, and
    # whether any request came from a search engine. Used to separate likely
    # individual visitors from scripted traffic (see split_networks).
    net_minutes = collections.defaultdict(collections.Counter)
    net_country = {}
    net_paths = collections.defaultdict(collections.Counter)
    net_search = set()
    day_networks = collections.defaultdict(set)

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
            net_paths[net][path] += 1
            if ts is not None:
                net_minutes[net][int(ts // 60)] += 1
                day_networks[day].add(net)
            country = header(req, "Cf-Ipcountry")
            if country:
                countries[country] += 1
                net_country.setdefault(net, country)
            ref = header(req, "Referer")
            if ref:
                ref_host = urlsplit(ref).netloc.lower()
                if ref_host and "scorelineiq.com" not in ref_host:
                    referrers[ref_host] += 1
                    if SEARCH_REFERRER.search(ref_host):
                        search_referred += 1
                        net_search.add(net)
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
    quiet = set()
    if b:
        top5 = sum(n for _, n in browser_hits_by_network.most_common(5))
        light = sum(n for n in browser_hits_by_network.values() if n < HEAVY_NETWORK)
        print("\nHow much of the 'browser' traffic looks like real visitors:")
        print(f"  from the 5 busiest networks: {top5} ({100 * top5 / b:.0f}%)")
        print(f"  from networks with under {HEAVY_NETWORK} requests: {light} ({100 * light / b:.0f}%)")
        print(f"  arriving from a search engine: {search_referred} ({100 * search_referred / b:.1f}%)")

        quiet, busy, burst = split_networks(browser_hits_by_network, net_minutes)
        quiet_hits = sum(browser_hits_by_network[n] for n in quiet)
        busy_hits = b - quiet_hits
        print(f"\nLikely individual visitors (browser networks with under {QUIET_NETWORK_MAX} requests):")
        print(f"  {len(quiet)} networks, {quiet_hits} requests ({100 * quiet_hits / b:.0f}% of browser requests)")
        print(f"  from a search engine: {len(quiet & net_search)} of those networks")
        quiet_countries = collections.Counter()
        quiet_pages = collections.Counter()
        for n in quiet:
            quiet_countries[net_country.get(n, "?")] += browser_hits_by_network[n]
            quiet_pages.update(net_paths[n])
        if quiet_countries:
            print("  countries: " + ", ".join(f"{c} {v}" for c, v in quiet_countries.most_common(6)))
        if quiet_pages:
            print("  pages: " + ", ".join(f"{p} {v}" for p, v in quiet_pages.most_common(5)))
        print(
            f"Busy networks ({QUIET_NETWORK_MAX}+ requests; scripted tools or big shared connections): "
            f"{len(busy)} networks, {busy_hits} requests ({100 * busy_hits / b:.0f}%)"
        )
        print(
            f"  of which bursts ({BURST_PER_MINUTE}+ requests within one minute, faster than a person reads): "
            f"{len(burst)} networks"
        )
    print(f"Status: " + ", ".join(f"{k} {v}" for k, v in sorted(status.items())))

    print("\nPer day (browser requests / bot requests / individual-visitor networks):")
    for day in sorted(days):
        visitors = len(day_networks.get(day, set()) & quiet) if b else 0
        print(f"  {day}  {days[day]['browser']:>6} / {days[day]['bot']:>6} / {visitors:>4}")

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
        "counts as a browser here. 'Likely individual visitors' is a rough guide, not a head "
        "count: one person on a shared connection can land in a busy network, and a scripted "
        "tool that makes only a few requests can land in a quiet one."
    )


if __name__ == "__main__":
    main()
