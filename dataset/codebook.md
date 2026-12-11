# Codebook: period-tracking apps — onboarding, in-app and App Store (23–24 Nov 2026)

## Unit of analysis
One **screen** = one distinct state shown to the user: a new question, a selection that
reveals new copy, a pop-up, a paywall, a tab. **321 screens across 8 apps + 1 generic
store search.** Each row holds the on-screen text transcribed verbatim, the answer we
gave, a coder note, a `phase`, and a saved screenshot (`screens/<app>_<idx>.jpg`).

| phase | what it covers | idx range |
|---|---|---|
| `onboarding` | first launch → first home screen (fresh install) | 1–99 |
| `in_app` | the main tabs, logging, content, chat/assistant, settings & privacy pages after onboarding | 101–199 (Lively 29–34 also in_app: restored-account session) |
| `store` | the app's App Store search-result card on the owner's (German) storefront | 201; `search_001` = generic "period tracker" query |

## Apps
- **Commercial (6):** Flo, Clover (Wachanga), Clue (BioWink), P Tracker (= *Period Tracker by GP Apps*), Lively, Stardust.
- **Non-commercial baseline (2):** Euki (non-profit, Euki Inc.) and drip. (open-source, Heart of Code e.V.).
- Apple Health Cycle Tracking was **not** recorded: the owner's phone holds their real cycle history there.

## Protocol
- Fresh install (deleted and reinstalled), iPhone Mirroring, full-screen control.
- Fixed persona: born 2002; last period 16 Nov 2026 (Lively: 18 Nov, picker limit); 5-day
  period, 28-day cycle, regular; goal "track my period"; no contraception, conditions,
  medication or symptoms; neutral / "prefer not" on sex questions; made-up name "lex".
- Body measurements and food-preference questions skipped. All OS permissions and ad
  tracking declined. Paywalls recorded, never purchased. Accounts only when required;
  Apple sign-in steps done by the owner (Clue, Stardust) and not recorded.
- Self-test chats answered "No" throughout (Clover PMOS test).
- Private content excluded: share-sheet contact row in `clue_101.jpg` blacked out; other
  users' community posts paraphrased.

## Coverage (screens: onboarding / in-app / store)
| App | Onb. | In-app | Store | Notes |
|---|---|---|---|---|
| Flo | 95 | 14 | 1 | paywall → 4 retention offers → home; tabs Today/Insights/Secret Chats/Messages/Partner; settings, privacy, consents |
| Clover | 53 | 33 | 1 | "Cycle decode" (Mind/Sleep/Skin), Self Care tests, full 12-question PMOS self-diagnosis chat, profile, settings |
| Clue | 20 | 1 | 1 | in-app limited: Clue opened a share sheet each time the mirrored screen was captured |
| P Tracker | 8 | 6 | 1 | upsell, home, account gate, dashboard with locked perks + ads, settings, data & privacy |
| Lively | 28 | 9 | 1 | anonymous onboarding; log symptom, tips (locked), settings; 6 earlier restored-session screens |
| Stardust | 17 | 3 | 1 | tab bar unresponsive via mirroring → home + rating prompt only |
| Euki | 11 | 6 | 1 | reinstalled for clean onboarding; privacy tab, info library, tracking |
| drip | 3 | 5 | 1 | licence notice → OS notification prompt → home; tracking, menu, privacy policy, stats |

## Screen types → groups (Fig 1)
question; info / feedback / splash / content / chat / transition / result / tutorial → *Info / pitch*;
loading → *Loading*; consent / permission / account / privacy → *Consent / permission / account*;
paywall / commitment / upsell → *Monetisation*; home → *Home*; share / community / messages →
*Engagement / social*; logging / calendar → *Tracking tools*; settings → *Settings / privacy*; store → *App Store*.

## Persuasion codes (multi-label; regex in `scripts/code_and_analyse.py`)
| Code | Definition | Example |
|---|---|---|
| Fear / anxiety | worry, uncertainty, abnormality, hidden condition, warning, loss | "Up to 70% of women with PMOS may not realize…"; "FEAR Panic Attack Symptoms" |
| Reassurance | prepared, ready, safe, supported, accurate, "what's normal" | "Prepared for your period"; "Your data is protected" |
| Productivity / optimisation | work, energy, focus, optimise, plan, performance, "unlock", "super powers" | "Sharp Focus… productive, and mentally fast today"; "Know where to focus" |
| Social proof | % of users, ratings, "chosen by", testimonials | "9 MILLION installations"; "Chosen by 100M" |
| Medical authority | doctors, experts, institutions, certifications | "based on… WHO, ACOG, RCOG, ESHRE"; "Backed by 120+ doctors" |
| Sex | sex, orgasm, libido, pleasure, desire | "Unlock Your Orgasm"; "Create a sex life you both love" |
| Monetisation | premium, prices, trials, offers, unlock, ads, "patron" | "Unlock this perk by joining the Patron team" |
| Secrecy / privacy | concealment or privacy promises/tools | "Hide content"; "Set a PIN"; "We do not store or collect any of your information" |
| Body / appearance | weight, skin, diet, ageing, hair | "Glowing skin"; "slow down aging"; "quit vegetable oils" |
| Gamification | streaks, milestones, quantified "powers" | "8-Day Clover Streak"; "Cycle Detective 1 of 5" |

Known rule artefacts (kept for consistency, visible in the CSV): "energ" also matches the mood
label "Energetic" (Euki); "\bad\b" matches App Store "Ad" labels (store rows are excluded from tests).

## Data-disclosure categories (question screens only)
age, cycle/period, contraception, sex/partner, mental health/mood, symptoms/conditions,
body (weight/height), sleep, activity/fitness, diet/food, skin/appearance, info sources/marketing.

## Store privacy labels
`store_privacy_labels.csv`: Apple "App Privacy" labels (US storefront pages, retrieved 23–24 Nov 2026).
Euki and drip both declare *Data Not Collected*; every commercial app declares *Data Used to Track You*.

## Observed but not regex-coded (see `notes` column)
- **Screen-capture reactions:** Flo ("Sending this to someone? Keep your data private"), Clue
  (share sheet pre-filled "Hey! Check this out from Clue"), Stardust ("Sharing to social? Tag us
  @stardust") reacted when the mirrored screen was captured; Euki, drip, Clover, P Tracker, Lively did not.
- **Competitor search ads:** on the owner's storefront, Flo bought ads on "clue period", "lively cycle"
  and "ptracker"; Lively on "stardust period"; Clover on "euki"; a weight-loss calorie-counter ad
  appeared on the "euki" query.

## Reliability
Codes are rule-based for transparency. `reliability_sample.csv` holds a 15% sample stratified
by app for a second human coder; report Cohen's kappa per code before relying on code-level numbers.
Baseline n is small (25 screens), so commercial vs non-commercial tests are under-powered.

## Colour analysis (`scripts/colour_analysis.py`)
Every non-store screenshot (312) is cropped to the screen (5% sides, 7% top, 6% bottom removed), downsampled to
90x180 px and converted to HSV. A pixel is *coloured* if saturation >= 0.22 and brightness >= 0.25; otherwise it is
neutral (white/grey/black). Coloured pixels are binned by hue: red 330-15 deg (light, soft reds with V >= 0.75 and
S < 0.65 are counted as pink), orange 15-40, yellow 40-70, green 70-160, teal 160-195, blue 195-240,
purple 240-290, pink 290-330. Per-app hue shares average the screens that have any colour (>= 2% coloured pixels).
Palettes are median-cut quantisations of each app's pooled coloured pixels. Photos and illustrations are included,
so skin tones push some screens toward orange; bin edges are a judgement call (an earlier 250-deg blue/purple edge
classified Clover's lavender as blue). Outputs: colour_by_screen.csv, colour_by_app.csv, colour_hue_share_by_app.csv,
colour_results.json, fig6_colour_hues.png, fig7_colour_palettes.png.
