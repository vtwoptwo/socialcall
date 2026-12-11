# Period-tracking apps: screen-level dataset

Recorded via iPhone Mirroring, 23–24 November 2026. Eight apps: six commercial (Flo, Clover, Clue, Lively,
Stardust, Period Tracker by GP Apps) and two non-commercial (Euki, drip.). 321 rows, one per screen:
312 app screens (onboarding + in-app) and 9 App Store cards.

## Contents
- `data/raw/period_apps_screens_raw.jsonl`: the original transcription, one JSON object per screen
- `data/raw/period_apps_screens_raw.csv`: the same data as a table
- `data/raw/store_privacy_labels.csv`: App Store privacy labels per app
- `screenshots/<app>_<idx>.jpg`: the original screenshot for every row (321 files). `clue_101.jpg` has its contacts row blacked out
- `codebook.md`: unit of analysis, protocol, coding rules
- `period_apps_EDA.ipynb`: the full analysis, already executed. It codes the raw data, runs the descriptive statistics, tests (Wilson CIs, Fisher exact, Holm) and colour analysis, and writes the files below
- `data/coded/`: written by the notebook (coded dataset, per-screen colour table)
- `figures/`: written by the notebook

## Raw columns
`app`, `idx` (1–99 onboarding, 101+ in-app, 201 store), `phase`, `screen_type`, `text` (visible text, verbatim,
segments separated by `|`), `question`, `answer_type`, `options`, `answer_given`, `skippable`, `notes`, `image`.

## Re-running
Python 3 with pandas, numpy, scipy, statsmodels, matplotlib and pillow. Open the notebook from this folder and run all cells.

## Also in this folder
- `data/coded/`: further outputs of the first analysis (`app_summary.csv`, `results.json`, `subjectivation_stats.csv`, `top_words.csv`, colour summaries) and `reliability_sample.csv`, a 15% sample for a second coder
- `figures/`: besides the notebook's two figures, the essay's earlier figures (`fig1`–`fig7`, `figures_red/`)
- `scripts/`: the standalone scripts of the first analysis, kept for reference. They expect the earlier flat layout; the notebook is the reference version
