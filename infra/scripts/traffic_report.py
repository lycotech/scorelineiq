#!/usr/bin/env python3
"""Summarise Caddy's JSON access log (read from stdin) into a traffic report.

Usage (normally through traffic-report.sh):
    docker logs --since 24h scorelineiq-caddy-1 2>&1 | python3 traffic_report.py

Only "handled request" access entries are counted; Caddy's own runtime
messages are ignored. IPs in the log are already cut to their network
(see infra/Caddyfile), so "networks" below means distinct /24 (IPv4) or /48
(IPv6) blocks, not individual people.
"""
import collections
import json
import re
import sys
from urllib.parse import urlsplit

BOT_PATTERN = re.compile(
    r"bot|crawl|spider|slurp|bing|facebookexternalhit|headless|python|curl|wget|go-http|"
    r"axios|scrapy|okhttp|java/|libwww|httpclient|node-fetch|undici|preview|monitor|uptime|"
    r"semrush|ahrefs|dotbot|mj12|petal|yandex|baidu|duckduck|gptbot|claude|perplexity|"
    r"chatgpt|mediapartners|google-|lighthouse|pingdom",
    re.I,
)


def header(req, name):
    for key, value in req.get("headers", {}).items():
        if key.lower() == name.lower() and value:
            return value[0]
    return ""


def main():
    total = 0
    by_class = collections.Counter()
    status = collections.Counter()
    days = collections.defaultdict(collections.Counter)
    networks = {"browser": set(), "bot": set()}
    browser_paths = collections.Counter()
    bot_paths = collections.Counter()
    countries = collections.Counter()
    referrers = collections.Counter()
    bot_names = collections.Counter()
    first = last = None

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
        if ts is not None:
            first = ts if first is None else min(first, ts)
            last = ts if last is None else max(last, ts)

        ua = header(req, "User-Agent")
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
        if kind == "browser":
            browser_paths[path] += 1
            country = header(req, "Cf-Ipcountry")
            if country:
                countries[country] += 1
            ref = header(req, "Referer")
            if ref:
                host = urlsplit(ref).netloc.lower()
                if host and "scorelineiq.com" not in host:
                    referrers[host] += 1
        else:
            bot_paths[path] += 1
            m = BOT_PATTERN.search(ua)
            bot_names[(m.group(0).lower() if m else "(no user agent)")] += 1

    if total == 0:
        print("No access-log entries found in that window.")
        print("(The log only starts once the access-log change is deployed.)")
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
    print(
        "\nNote: user-agent matching is a heuristic. A bot that pretends to be a browser "
        "counts as a browser here."
    )


if __name__ == "__main__":
    main()
