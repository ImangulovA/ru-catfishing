#!/usr/bin/env python3
"""Re-screen the puzzles already placed in unplayed days, SHUFFLED.

The 2026-12-04 realia screen wrote batches in alphabetical title order, and the
agents partly used that (neighbouring rows hint at each other), so solvability was
inflated. This takes every puzzle in days FROM..TO whose title is NOT in the
pre-December _solvable.json (backup), shuffles them with a fixed seed and writes
  OUT/map.json        [{id, day, title, cats}]   (answer key, local)
  OUT/batch_NNN.txt   lines "id TAB cat | cat ..." (no titles)
Ids are random too, so neither order nor id leaks anything.

Usage: python prep_rescreen_days.py FROM TO BACKUP_SOLVABLE OUT
"""
import base64
import json
import os
import random
import sys

from make_day import norm

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAYS = os.path.join(ROOT, "app", "src", "lib", "days")
BATCH = 20


def rt(b):
    return base64.b64decode(b).decode("utf-8")


def main():
    lo, hi, backup, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], sys.argv[4]
    os.makedirs(out, exist_ok=True)
    old = {norm(t) for t in json.load(open(backup, encoding="utf-8"))}
    rows = []
    for n in range(lo, hi + 1):
        d = json.load(open(os.path.join(DAYS, f"day{n}.json"), encoding="utf-8"))
        for p in d["puzzles"]:
            title = rt(p["reveal"])
            if norm(title) in old:
                continue
            rows.append({"day": n, "title": title, "cats": p["categories"]})
    rng = random.Random(20261204)
    rng.shuffle(rows)
    ids = rng.sample(range(1000, 10000), len(rows))
    for r, i in zip(rows, ids):
        r["id"] = i
    json.dump(rows, open(os.path.join(out, "map.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    nb = 0
    for b in range(0, len(rows), BATCH):
        with open(os.path.join(out, f"batch_{nb:03}.txt"), "w", encoding="utf-8") as f:
            for r in rows[b:b + BATCH]:
                f.write(f"{r['id']}\t" + " | ".join(r["cats"]) + "\n")
        nb += 1
    print(f"{len(rows)} puzzles from days {lo}..{hi} (new since backup) -> {nb} batches in {out}")


if __name__ == "__main__":
    main()
