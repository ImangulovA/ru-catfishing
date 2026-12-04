#!/usr/bin/env python3
"""Check the shuffled re-screen (see prep_rescreen_days.py) against the days' own
accept hashes -- exactly what the game would count -- and report per day.

Inputs:  OUT/map.json, OUT/guesses_*.json ({id: guess})
Output:  OUT/report.json  {"fails": [{day, title, guess}], "per_day": {day: fails}}
Does NOT touch _solvable.json or the days.

Usage: python verify_rescreen_days.py OUT
"""
import base64
import glob
import json
import os
import sys
from collections import Counter

from make_day import norm, sha256

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAYS = os.path.join(ROOT, "app", "src", "lib", "days")


def rt(b):
    return base64.b64decode(b).decode("utf-8")


def main():
    out = sys.argv[1]
    rows = json.load(open(os.path.join(out, "map.json"), encoding="utf-8"))
    guesses = {}
    for f in glob.glob(os.path.join(out, "guesses_*.json")):
        guesses.update({int(k): v for k, v in json.load(open(f, encoding="utf-8")).items()})

    accept = {}
    for n in {r["day"] for r in rows}:
        d = json.load(open(os.path.join(DAYS, f"day{n}.json"), encoding="utf-8"))
        for p in d["puzzles"]:
            accept[(n, rt(p["reveal"]))] = set(p["accept"])

    fails, missing = [], 0
    for r in rows:
        if r["id"] not in guesses:
            missing += 1
        g = guesses.get(r["id"], "") or ""
        if not (g and sha256(norm(g)) in accept[(r["day"], r["title"])]):
            fails.append({"day": r["day"], "title": r["title"], "guess": g})

    per_day = Counter(f["day"] for f in fails)
    json.dump({"fails": sorted(fails, key=lambda f: f["day"]),
               "per_day": dict(sorted(per_day.items()))},
              open(os.path.join(out, "report.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    n = len(rows)
    print(f"solved {n - len(fails)}/{n} ({100 * (n - len(fails)) // max(n, 1)}%), "
          f"no answer from agents: {missing}")
    print("days by number of failed puzzles:",
          dict(sorted(Counter(per_day.values()).items())))


if __name__ == "__main__":
    main()
