#!/usr/bin/env python3
"""Check which thscore football API endpoints your key can actually use.

Run it yourself (the key never leaves your machine except to thscore):

    python3 -I tools/thscore_key_check.py

It asks for the key at a hidden prompt. You can also set THSCORE_API_KEY.
Run it from the server that will host the tool, in case thscore ties keys
to IP addresses. The key is never printed: any echo of it is masked.

Re-test only some endpoints by doc id:
    python3 -I tools/thscore_key_check.py 15 15s 272 73

Optional:
    THSCORE_BASE=https://api2.thscore.info   # thscore's Asia mirror
"""
import datetime
import getpass
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("THSCORE_BASE", "https://www.thscore.info").rstrip("/")
CROWN = "3"  # Crown's companyId in the main odds APIs (Outrights uses 38)
PAUSE = 1.2  # seconds between calls, well under every documented limit

# (doc id, what it gives the O/U tool, plan, path, params)
ENDPOINTS = [
    ("20", "Livescores today", "Live Data", "/football_th/livescores.aspx", {}),
    ("14", "Livescore changes (20 s)", "Live Data", "/football_th/livescores/changes.aspx", {}),
    ("16", "Technical stats (DA, shots, xG)", "Live Data", "/football_th/stats.aspx", {}),
    ("15", "Events (goals, cards, subs)", "Live Data", "/football_th/events.aspx", {"cmd": "new"}),
    ("15s", "Shot events", "Live Data", "/football_th/events.aspx", {"cmd": "shot"}),
    ("63", "Corners by minute", "Live Data", "/football_th/corner.aspx", {}),
    ("17", "Lineups", "Live Data", "/football_th/lineups.aspx", {}),
    ("64", "Injuries", "Live Data", "/football_th/injury.aspx", {}),
    ("272", "Match insights text", "Live Data", "/football_th/summary.aspx", {}),
    ("24", "Crown odds, pre-match + live", "Odds", "/football_th/odds/main.aspx", {"companyId": CROWN}),
    ("25", "Crown odds changes (20 s)", "Odds", "/football_th/odds/main/changes.aspx", {"companyId": CROWN}),
    ("73", "Crown in-play odds (3 min)", "Odds", "/football_th/odds/inplay.aspx", {"companyId": CROWN}),
    ("75", "Crown in-play 1st-half odds", "Odds", "/football_th/odds/inplay/half.aspx", {"companyId": CROWN}),
    ("52", "Crown historical odds", "Odds", "/football_th/odds/main/history.aspx", {"companyId": CROWN, "date": "@yesterday"}),
    ("109", "Match analysis (O/U records)", "Stats", "/football_th/analysis.aspx", {"matchId": "@match"}),
    ("43", "League standings", "Stats", "/football_th/standing/league.aspx", {"leagueId": "@league"}),
    ("124", "Crown total-goals bands in-play", "Odds Pro", "/football_th/odds/totalgoals/inplay.aspx", {"companyId": CROWN}),
    ("130", "Total corners in-play", "Odds Pro", "/football_th/odds/cornerstotal/inplay.aspx", {}),
    ("121", "Crown total corners pre-match", "Odds Pro", "/football_th/odds/cornerstotal/prematch.aspx", {"companyId": CROWN}),
    ("44", "European odds, 200+ books", "Odds Pro", "/football_th/odds/european/all.aspx", {"min": "5"}),
    ("46", "Betfair O/U 2.5 volumes", "Betfair", "/football_th/betfair.aspx", {}),
    ("42", "League profiles", "Common", "/football_th/league/basic.aspx", {}),
]


def mask(text, key):
    return text.replace(key, "[KEY]") if key else text


def find_first(obj, name):
    """Depth-first search for the first value stored under `name`."""
    if isinstance(obj, dict):
        if name in obj and obj[name] not in (None, ""):
            return obj[name]
        for v in obj.values():
            found = find_first(v, name)
            if found not in (None, ""):
                return found
    elif isinstance(obj, list):
        for v in obj:
            found = find_first(v, name)
            if found not in (None, ""):
                return found
    return None


def count_records(obj):
    if isinstance(obj, list):
        return len(obj)
    if isinstance(obj, dict):
        lists = [count_records(v) for v in obj.values() if isinstance(v, (list, dict))]
        return max(lists) if lists else 1
    return 0


def crown_rows(obj):
    """Count rows that belong to Crown: dicts with companyId 3, or
    comma strings 'matchId,companyId,...' whose second field is 3."""
    n = 0
    if isinstance(obj, dict):
        if str(obj.get("companyId", "")) == CROWN:
            n += 1
        for v in obj.values():
            n += crown_rows(v)
    elif isinstance(obj, list):
        for v in obj:
            n += crown_rows(v)
    elif isinstance(obj, str) and obj.count(",") >= 3:
        parts = obj.split(",")
        if len(parts) > 1 and parts[1].strip() == CROWN:
            n += 1
    return n


OK_WORDS = {"success", "ok", "成功", "succeed"}


def error_text(obj):
    if isinstance(obj, dict):
        for k in ("message", "msg", "error", "errMsg", "Message"):
            if obj.get(k) and str(obj[k]).strip().lower() not in OK_WORDS:
                return str(obj[k])
        code = obj.get("code", obj.get("Code"))
        if code not in (None, 0, "0", 200, "200") and count_records(obj) <= 1:
            return f"code {code}"
    return None


def call(path, params, key):
    q = dict(params)
    q["api_key"] = key
    url = f"{BASE}{path}?{urllib.parse.urlencode(q)}"
    req = urllib.request.Request(url, headers={"User-Agent": "api-check/1.0"})
    started = time.time()
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            body = resp.read()
            status = resp.status
    except urllib.error.HTTPError as e:
        body, status = e.read(), e.code
    except urllib.error.URLError as e:
        return None, f"network error: {e.reason}", 0
    ms = int((time.time() - started) * 1000)
    for enc in ("utf-8", "gbk", "latin-1"):
        try:
            return status, body.decode(enc), ms
        except UnicodeDecodeError:
            continue
    return status, "", ms


def read_key():
    """Key from THSCORE_API_KEY, else piped stdin (e.g. `pbpaste |`), else a hidden prompt.
    Accepts the bare key or a whole thscore URL containing api_key=..."""
    raw = os.environ.get("THSCORE_API_KEY", "")
    if not raw and not sys.stdin.isatty():
        raw = sys.stdin.read()
    if not raw:
        raw = getpass.getpass("thscore api_key (hidden): ")
    m = re.search(r"api_key=([A-Za-z0-9]+)", raw)
    key = (m.group(1) if m else raw).strip()
    if key and not re.fullmatch(r"[A-Za-z0-9]{8,64}", key):
        sys.exit(f"That input ({len(key)} characters) doesn't look like a thscore key, so nothing was sent. "
                 "Copy the key itself, or a thscore link containing api_key=, then run the command again "
                 "(typing or pasting the command can replace what's on the clipboard).")
    return key


def main():
    key = read_key()
    if not key:
        sys.exit("No key given.")
    only = {a.strip() for arg in sys.argv[1:] for a in arg.split(",") if a.strip()}
    yesterday = (datetime.datetime.utcnow() - datetime.timedelta(days=1)).strftime("%Y-%m-%d")
    ctx = {"@yesterday": yesterday, "@match": None, "@league": None}

    print(f"\nthscore key check · base {BASE} · {datetime.datetime.now():%Y-%m-%d %H:%M}\n")
    print(f"{'DOC':<5}{'ENDPOINT':<36}{'PLAN':<10}{'HTTP':<6}{'MS':<7}RESULT")
    print("-" * 100)
    plans = {}
    crown_ou_live = False
    for doc, name, plan, path, params in ENDPOINTS:
        if only and doc not in only and not (doc == "20" and only & {"109", "43"}):
            continue
        p = {}
        skip = None
        for k, v in params.items():
            if isinstance(v, str) and v.startswith("@"):
                v = ctx.get(v)
                if v is None:
                    skip = f"skipped (needs {k} from doc 20)"
            p[k] = v
        if skip:
            print(f"{doc:<5}{name:<36}{plan:<10}{'-':<6}{'-':<7}{skip}")
            continue
        status, text, ms = call(path, p, key)
        retried = False
        if "frequency" in text.lower():
            # thscore limits each endpoint (5-10 s for these); wait once and retry.
            time.sleep(12)
            status, text, ms = call(path, p, key)
            retried = True
        text = mask(text, key)
        if status is None:
            result, ok = text, False
            if BASE.startswith("https"):
                result += "  (try THSCORE_BASE=https://api2.thscore.info)"
        else:
            try:
                data = json.loads(text)
            except ValueError:
                data = None
            if data is None:
                snippet = re.sub(r"<[^>]+>", " ", text)
                snippet = re.sub(r"\s+", " ", snippet).strip()[:90]
                result, ok = f"not JSON: {snippet or '(empty body)'}", False
            else:
                err = error_text(data)
                n = count_records(data)
                if err:
                    result, ok = f"refused: {err[:80]}", False
                    if retried and "frequency" in err.lower():
                        result += " (twice, 12 s apart: another program may be using this key)"
                else:
                    ok = status == 200
                    result = f"OK · {n} records"
                    c = crown_rows(data)
                    if params.get("companyId") == CROWN or doc in ("73", "25", "24"):
                        result += f" · Crown rows {c}"
                    if doc == "73" and isinstance(data, (dict, list)):
                        blob = json.dumps(data)
                        if re.search(r'"type"\s*:\s*"?2"?', blob) and c:
                            crown_ou_live = True
                    if doc == "20":
                        ctx["@match"] = find_first(data, "matchId")
                        ctx["@league"] = find_first(data, "leagueId")
        plans.setdefault(plan, []).append(ok)
        print(f"{doc:<5}{name:<36}{plan:<10}{str(status or '-'):<6}{ms:<7}{result}")
        time.sleep(PAUSE)

    print("\nPlan summary (a plan counts as active when at least one of its endpoints answered OK):")
    for plan, oks in plans.items():
        state = "ACTIVE" if any(oks) else "not active for this key"
        print(f"  {plan:<10} {sum(oks)}/{len(oks)} endpoints OK  ->  {state}")
    print(f"\nCrown in-play over/under rows seen in doc 73 right now: {'yes' if crown_ou_live else 'no'}"
          "  (needs at least one live match with Crown odds)")
    print("\nPaste this whole output back to Claude. It contains no key.\n")


if __name__ == "__main__":
    main()
