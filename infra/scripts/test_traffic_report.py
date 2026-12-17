"""Tests for traffic_report.py. Run from anywhere:

    python3 -m unittest infra/scripts/test_traffic_report.py

(Not part of CI; there is no Python test job for infra scripts.)
"""
import io
import json
import os
import subprocess
import sys
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import traffic_report  # noqa: E402

BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0 Safari/537.36"


def entry(net, path, ts, ua=BROWSER_UA, country="NL", host="scorelineiq.com", referer=None):
    headers = {"User-Agent": [ua], "Cf-Connecting-Ip": [net], "Cf-Ipcountry": [country]}
    if referer:
        headers["Referer"] = [referer]
    return json.dumps(
        {
            "ts": ts,
            "msg": "handled request",
            "status": 200,
            "request": {"host": host, "uri": path, "remote_ip": net, "headers": headers},
        }
    )


class SplitNetworks(unittest.TestCase):
    def test_few_requests_is_quiet_many_is_busy(self):
        quiet, busy, burst = traffic_report.split_networks({"a": 3, "b": 7, "c": 8, "d": 40}, {})
        self.assertEqual(quiet, {"a", "b"})
        self.assertEqual(busy, {"c", "d"})
        self.assertEqual(burst, set())

    def test_burst_needs_ten_requests_in_one_minute(self):
        hits = {"slow": 20, "fast": 20}
        minutes = {"slow": {i: 2 for i in range(10)}, "fast": {5: 12, 6: 8}}
        _, busy, burst = traffic_report.split_networks(hits, minutes)
        self.assertEqual(busy, {"slow", "fast"})
        self.assertEqual(burst, {"fast"})

    def test_boundaries(self):
        n = traffic_report.QUIET_NETWORK_MAX
        quiet, busy, _ = traffic_report.split_networks({"edge": n, "below": n - 1}, {})
        self.assertEqual(quiet, {"below"})
        self.assertEqual(busy, {"edge"})


class EndToEnd(unittest.TestCase):
    def run_report(self, lines):
        proc = subprocess.run(
            [sys.executable, os.path.join(HERE, "traffic_report.py")],
            input="\n".join(lines) + "\n",
            capture_output=True,
            text=True,
            check=True,
        )
        return proc.stdout

    def test_report_separates_individual_visitors_from_busy_networks(self):
        now = time.time()
        lines = []
        # Three quiet networks: one page or two each, one from a search engine.
        lines.append(entry("1.1.1.0", "/", now - 100, referer="https://www.google.com/"))
        lines.append(entry("2.2.2.0", "/accuracy", now - 90))
        lines.append(entry("2.2.2.0", "/history", now - 80))
        lines.append(entry("3.3.3.0", "/", now - 70, country="NG"))
        # One busy network doing twelve different pages inside two seconds.
        for i in range(12):
            lines.append(entry("9.9.9.0", f"/p{i}", now - 60 + i * 0.1, country="SG"))
        out = self.run_report(lines)
        self.assertIn("browsers: 16 (100%) from 4 networks", out)
        self.assertIn("3 networks, 4 requests (25% of browser requests)", out)
        self.assertIn("from a search engine: 1 of those networks", out)
        self.assertIn("Busy networks (8+ requests; scripted tools or big shared connections): 1 networks, 12 requests (75%)", out)
        self.assertIn("bursts (10+ requests within one minute, faster than a person reads): 1 networks", out)
        # The busy network's pages must not show up in the visitor pages line.
        visitor_pages = [l for l in out.splitlines() if l.strip().startswith("pages:")][0]
        self.assertNotIn("/p0", visitor_pages)

    def test_all_quiet_still_reports_without_busy_networks(self):
        now = time.time()
        out = self.run_report([entry("1.1.1.0", "/", now - 5), entry("2.2.2.0", "/", now - 4)])
        self.assertIn("2 networks, 2 requests (100% of browser requests)", out)
        self.assertIn("0 networks, 0 requests (0%)", out)

    def test_no_browser_traffic_does_not_crash(self):
        now = time.time()
        out = self.run_report([entry("1.1.1.0", "/", now - 5, ua="Googlebot/2.1")])
        self.assertIn("browsers: 0 (0%) from 0 networks", out)
        self.assertNotIn("Likely individual visitors (browser networks", out)

    def test_since_seconds_drops_old_entries(self):
        now = time.time()
        lines = [entry("1.1.1.0", "/new", now - 30), entry("2.2.2.0", "/old", now - 3 * 86400)]
        proc = subprocess.run(
            [sys.executable, os.path.join(HERE, "traffic_report.py"), "--since-seconds", "86400"],
            input="\n".join(lines) + "\n",
            capture_output=True,
            text=True,
            check=True,
        )
        self.assertIn("Requests (pages, excluding static assets): 1", proc.stdout)


if __name__ == "__main__":
    unittest.main()
