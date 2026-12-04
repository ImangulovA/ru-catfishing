# Notes

## 2026-12-04 (вечер) — Перепроверка дней 158..271 вперемешку

- `prep_rescreen_days.py` берёт пазлы дней FROM..TO, которых не было в _solvable.json
  до 12-04 (бэкап), перемешивает (seed, случайные id), режет на батчи;
  `verify_rescreen_days.py` сверяет догадки с accept-хешами самих дней (как игра).
- Слепой рой из 7 агентов: 827/978 (84%) против 89% в алфавитном прогоне.
  Провалы: 151 пазл в 79 днях (28 дней x1, 34 x2, 17 x3-4). Часть провалов — почти
  попадания (Карнак / Карнакский храм, Балморал, Демодекс).
- Решение Амаля: чинить только 17 худших дней до <=2 провалов. `quick_replace.py`
  получил env `REPLACE_WHITELIST` (только запасные из старого _solvable).
  Сделано: 167, 174, 180, 186, 194, 208, 218, 222, 238 (12 замен).
  НЕ сделано: 195, 199, 213, 225, 234, 240, 269, 270 — нет запасных нужного тира
  среди проверенных до декабря (весь проверенный hard — society, а society уже 2/день).
- Буккакэ вручную убран (в _banned) — такое не для игры; в society|hard
  стоит глянуть на прочее неуместное.

## 2026-12-04 — Пул расширен, дни 156..271 (до 2027-03-28)

Пул кончился на дне 155 (2026-11-06); месяц игроки видели день 155.
- Календарь: BASE сдвинут 2026-06-04 -> 2026-06-30, чтобы 2026-12-04 = день 157
  (дни продолжаются с 156 без пропуска). Даты старых дней в архиве сдвинулись
  на +26 дней; индексы (и статистика бэкенда, и стрики в localStorage) не менялись.
- `fetch_realia.py` фильтрует по REALIA_FLOOR=2000 (как остальные realia-скрипты;
  раньше по PV_FLOOR=5000 и затёр бы _realia_titles). Запас _realia_raw ->
  +2227 известных realia (1981 -> 4208).
- classify_pool -> retier_realia -> prep_screen_realia: 2025 кандидатов, 102 батча;
  слепой скрин роем из 17 агентов -> 1797/2025 решаемы, _solvable 1751 -> 3548.
  ОСТОРОЖНО: строки в батчах идут по алфавиту заголовков, агенты это заметили и
  частично использовали — решаемость завышена. В prep_screen_realia стоит
  перемешивать id перед нарезкой.
- compose_days --start 156, затем повторно со старта первого недобранного дня
  (как в dd73436): построено 116 дней, 156..271. Дальше compose встаёт на 9/10
  (остаток пула — в основном society, упирается в лимит 2/тему).

## 2026-07-03 — Realia pipeline (fewer people, more "вещи")

Goal (Amal): the pool had **too many people**; add non-person realia — sports,
phenomena, objects, works (bands/novels/paintings instead of artists), concepts.

Measured days 30–64: **46% people** (sport 91%, lit 77%, music 71%, art 70%;
games/geography healthy). Root cause: seed = most-viewed articles ⇒ celebrities.

What we built (see `scripts/REALIA_PIPELINE.md` for details):
- `scripts/fetch_realia.py` — BFS ~45 ru.wiki realia categories → **19 193** titles
  → pageviews prefilter → **1 361** famous realia (pv≥3000).
- categories cache `_cats_cache.json` in `build_pool.fetch_categories` (was
  re-fetching the same rate-limited API 3×).
- `classify_pool.py` now folds in `_realia_titles.json`.
- `retier_realia.py` — re-tier realia among themselves → **275/275/274**
  easy/medium/hard (were 80% "hard" under global celebrity-dominated terciles).
- `prep_screen_realia.py` + `verify_screen_realia.py` — solvability screen for the
  new realia only, **merging** into `_solvable.json` (never drops screened people).
- screened **757** realia via a 38-agent swarm.

Design decisions: keep `PV_FLOOR=5000` for people (lowering globally re-admits
obscure celebrities), use a lower **realia floor 3000**; planned `compose_days`
**person cap ≤5/day** so the skew can't return.

Held for this pool: pending day 30–45 replacements (13 approved + 4 re-picks from
a playtest) — apply from the realia-rich pool once the screen + spares finish.

## Inspirations

### Krazydad (krazydad.com)
Jim Bumgardner's free printable + interactive puzzle site. Huge, well-organized catalog of
puzzle types — good reference for breadth of mechanics and for difficulty/volume structuring.
Scouted 2026-06-08.

**Scale:** ~46 main puzzle types (each own directory) + ~46 variants/sub-collections.

**Types worth stealing ideas from:**
- Number/logic: Sudoku (+ Killer, Jigsaw, X, Hex, Samurai, Frame, Sandwich, Kropki,
  Consecutive, Skyscraper, Comparison families), Kakuro, Futoshiki, Inkies (KenKen-style),
  Suguru, Kidoku.
- Spatial/path: Slitherlink, Masyu, Bridges (Hashi), Galaxies (Tentai Show), Train Tracks,
  Vermicelli, Mazes, Akari (Light-up), Star Battle, 7 Queens, Corral, Ripple Effect.
- Binary/grid: Binox (Binairo), Battleships, Limesweeper (minesweeper-ish), Haunted.
- Other: Cross Figures, TripleCross, Circle 9, Troix, Krypto Kakuro, Dumplings, Split Ends.

**Why interesting for us:** each type ships in graded difficulty tiers and "volumes" of
booklets — a clean model for daily/escalating-round content. Many are language-agnostic
(pure logic), unlike our category/text guessing game.

**Download structure (verified):** PDFs live on CDN `files.krazydad.com`, NOT on
`krazydad.com` (latter returns 403 hotlink-protection). Two patterns:
1. Direct files: `files.krazydad.com/{type}/Name.pdf` (e.g. mazes, kakuro).
2. Volume booklets: `files.krazydad.com/{type}/sfiles/{code}_bNNN.pdf` (e.g. sudoku,
   slitherlink); booklet links generated on `krazydad.com/{type}/index.php?vol=N&fmt=...`.

**Full catalog saved:**
- `~/Desktop/krazydad/krazydad_catalog.md` — readable table (all types, paths, descriptions)
- `~/Desktop/krazydad/data/krazydad_catalog.json` — machine-readable (for a downloader script)

**Licensing — IMPORTANT:** Krazydad puzzles require the creator's permission for app/website
use. Jim Bumgardner has granted us **up to 20 puzzles per category**. Full terms, required
attribution, and compliance checklist are in `CREDITS.md`. Must show attribution in-app and
keep the permission email on file.

**Sampler PDFs downloaded** (mechanics reference / source material):
- `~/Desktop/train_tracks/sources/` — 17 PDFs (1 per difficulty×volume) + `train_tracks.zip`
- `~/Desktop/battleships/sources/` — 30 PDFs (1 per size×volume) + `battleships.zip`

TODO (later): decide which logic-puzzle mechanics (if any) fold into the game; if we ship any
Krazydad puzzles, stay within the 20-per-category grant and wire up the attribution.
