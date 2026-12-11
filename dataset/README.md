# Dataset: eight period-tracking apps (23–26 November 2026)

8 apps: Flo, Clover, Clue, Lively, Stardust, Period Tracker by GP Apps ("ptracker"),
plus non-commercial baseline Euki and drip. 321 screens (312 app screens + 9 App Store search cards),
one screenshot per row in screens/<app>_<idx>.jpg.

## Main files
- period_apps_screens_coded.csv — the dataset: one row per screen, verbatim text, question/answer,
  phase (onboarding / in_app / store), commercial vs non-commercial, persuasion codes, data-category codes
- screens.jsonl — raw log the CSV was built from
- codebook.md — protocol, persona, coverage, code definitions, colour method, limitations
- app_summary.csv — one row per app
- store_privacy_labels.csv — App Store privacy labels
- results.json — statistics (fear/reassurance, commercial vs non-commercial Fisher tests, shared questions)
- colour_by_screen.csv, colour_by_app.csv, colour_hue_share_by_app.csv, colour_results.json — colour analysis
- top_words.csv — most frequent content words
- reliability_sample.csv — 15% sample for a second coder (Cohen's kappa)
- fig1–fig7 *.png — figures
- scripts/ — code_and_analyse.py, colour_analysis.py (run from this folder: python3 scripts/code_and_analyse.py)

Screen idx: 1–99 onboarding, 101+ in-app (Lively 29–34 also in-app), 201 App Store.
clue_101.jpg has the contacts row blacked out.
