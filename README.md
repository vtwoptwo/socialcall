<p align="center">
  <img src="site/static/images/logo.svg" width="96" alt="">
</p>

<h1 align="center">SocialCall: A Counter-Technology to Period-Tracking Apps</h1>

<p align="center"><em>Better public spaces, from the ground up.</em></p>

<p align="center">
  Vera Prohaska<br>
  University of Cambridge<br>
  Countertechnologies (R175) project, 2026
</p>

<p align="center">
  <a href="https://getsocialcall.app"><b>Web app</b></a> &nbsp;·&nbsp;
  <a href="https://vtwoptwo.github.io/socialcall/"><b>Project page</b></a> &nbsp;·&nbsp;
  <a href="site/static/videos/socialcall-demo.mp4"><b>Video</b></a> &nbsp;·&nbsp;
  <a href="dataset/"><b>Dataset</b></a> &nbsp;·&nbsp;
  <a href="#7-running-the-project"><b>Run it</b></a>
</p>

<p align="center">
  <img src="site/static/images/readme_phones.png" alt="Four SocialCall screens on iPhones: the home screen with a call from the user's circle and nearby buildings, the map of west Cambridge, the page for West Hub listing what was found, and the review form for the University Sports Centre changing rooms.">
</p>

<p align="center"><sub>Home screen · Map · Building page · Review form</sub></p>

## Abstract

This project critiques period-tracking applications, arguing that they sustain a historically rooted power relation that, in Foucault's terms, shapes people who menstruate into subjects who survey themselves. This self-surveillance has a goal: it makes menstruation a private problem, so that each person carries the burden of always being ready and public life never has to adapt. The essay traces this in three steps. First, it shows how tracking became a norm, from fertility calculations built on a production model to apps that health institutions now recommend by default. Second, drawing on an analysis of 312 screens across eight apps, it shows how that norm shapes its users through clinical authority, fear of irregularity, gendered design and built-in secrecy, producing a predictable, discreet and productive subject. Third, it follows the consequences into politics, where the taboo turns menstrual products into insults and leaves their provision to the individual rather than to schools, workplaces and restaurants. From this critique follows **SocialCall**, a counter-technology that records what public places provide rather than individuals' cycles, shifting the burden of readiness from the individual to institutions and the collective.

## Theoretical framework

The critique, and the design that follows from it, draw principally on three thinkers.

<table>
  <tr>
    <td align="center" width="33%"><img src="site/static/images/thinker_butler.jpg" width="220" alt="Pencil portrait of Judith Butler"></td>
    <td align="center" width="33%"><img src="site/static/images/thinker_foucault.jpg" width="220" alt="Pencil portrait of Michel Foucault"></td>
    <td align="center" width="33%"><img src="site/static/images/thinker_franklin.jpg" width="220" alt="Pencil portrait of Ursula Franklin"></td>
  </tr>
  <tr>
    <td valign="top"><b>Judith Butler</b><br><sub><i>Who's Afraid of Gender?</i> (2024); "Performative Acts and Gender Constitution" (1988)</sub><br><br>The political use of gender anxiety as a "phantasm", and the argument that change requires transforming the social conditions that produce individual acts rather than the acts themselves.</td>
    <td valign="top"><b>Michel Foucault</b><br><sub><i>The Subject and Power</i> (1982); <i>The History of Sexuality</i>, Vol. 1 (1978)</sub><br><br>Power as an action upon the actions of free subjects. The essay reads period tracking as a mode of subjectivation in which people who menstruate come to survey themselves, and the taboo as silence in public alongside constant documentation in private.</td>
    <td valign="top"><b>Ursula Franklin</b><br><sub><i>The Real World of Technology</i> (1990)</sub><br><br>Technology as practice, "ways of doing something". The calendar method imposes a production model on a growth process, and prescriptive technologies become designs for compliance.</td>
  </tr>
</table>

## 1. Design: reviews and the call

Tracking places the work of being prepared on each individual. SocialCall makes the state of public infrastructure visible to the institutions responsible for it, and lets people help one another in the meantime.

### Anonymous infrastructure reviews

1. A user selects a building on the map. Institutions do not register; SocialCall maintains its own page for each building.
2. The user reports, for each item (pads, tampons, a bin in the cubicle, a lockable door), whether it was found or missing, with an optional note and photograph.
3. The page shows the latest state of each item, how many consecutive reviews agree, and who runs the building.
4. Each page carries an open thread in which users may thank the building or add detail, and those who run it may report changes. Posts are anonymous and unverified, so only new reviews can change a building's status.

Praise carries as much weight as complaint, as it indicates what an institution should maintain. Reviews are addressed to the body responsible for the building, never to individual staff, and there are no star ratings or scores. Cross-posting to Google Maps is optional and is done from the user's own Google account, since Google accepts only reviews of a person's own experience. After a review, SocialCall also offers to open MapComplete at the same location, so that the finding can be added to OpenStreetMap's `toilets:menstrual_products` tag.

### The call

1. A user requests an item (a pad, a tampon, a painkiller, tissues, chocolate, gum or assistance) and gives an approximate location.
2. The request reaches the user's circle first, with their first name. After two minutes it is extended to people nearby, without the name.
3. The first respondent takes the request and all others are informed that it has been answered. Both parties receive a three-digit handoff number and a small set of fixed messages; there is no free-text chat.
4. The call ends when the requester confirms receipt, closes the app, or after 30 minutes. It is never stored.

Painkillers may be requested only from the user's own circle. Everyday items are included deliberately: a request for a pad is indistinguishable from a request for gum, so a call does not reveal who menstruates. No payment or scoring is involved.

## 2. Accounts

Browsing is open to all. Reviewing, posting in threads and sending or answering calls require a verified University of Cambridge account.

- **Eligibility:** only `@cam.ac.uk` addresses, including departmental and college addresses such as `@cl.cam.ac.uk`. The restriction is enforced in the database, not only in the app.
- **Verification:** a confirmation link is sent to the address. Until it is opened, the account cannot post, flag or take part in a call.
- **Purpose:** solely to prevent spam and false calls. No review, post or call is linked to the account that created it.
- **Deletion:** deleting an account removes the email address and password. Reviews and posts remain, as they were never linked to it.

## 3. What is stored

Data is held in a Supabase database with row-level security. No table contains a column identifying the author of a review or post.

| Where | What |
| --- | --- |
| `places` | Name, type, address, coordinates, who runs it, whether a user added it |
| `reviews` | Building, item, found or missing, optional note and photograph, day (never the time) |
| `replies` | The building's thread: text, day, flag count |
| `reply_flags` | Which account flagged which post, so that each account flags once |
| Supabase Auth | Cambridge email, password hash, first name, circle code |
| Realtime only | Calls: held while the caller's app is open, 30 minutes at most, never written to a table |
| The phone only | Friends' names, and a per-post secret that allows authors to delete their own posts |
| **Not stored anywhere** | Cycle dates, symptoms, gender, location history, scores, or the author of any review or post |

Location is read on the device to sort buildings by distance and to reach people nearby during a call; it is never sent with a review. Review photographs are uploaded without location data, and users are asked never to photograph people.

## 4. Design decisions and limitations

Each scenario was assessed against the essay's commitments. The full list is in [docs/scenarios.md](docs/scenarios.md).

- **A stranger answers a call:** they see the item, the building and the approximate location, never the requester's name; a handoff number replaces names.
- **Two people answer:** the first respondent takes the call; the other is informed that it has been answered.
- **A false "restocked" post:** thread posts never change a building's status; only reviews do.
- **Calls reach only users with the app open.** Background delivery would require stored device tokens, a lasting record of who uses the app.
- **A single review can mark a building as missing an item.** The page shows how many reviews agree, but reviews cannot yet be flagged.
- **Respondents are not vetted.** A Cambridge account narrows who can answer but does not verify intent.
- **Small buildings weaken anonymity.** Reviews record the day, never the time, but a note may still identify its author.

## 5. An icon for period products

The wheel is derived from a Roman floor mosaic at the Villa Romana del Casale in Sicily, depicting a group of people engaging in sports. On a map it indicates what a building provides.

<p align="center">
  <img src="site/static/images/wheel_icons.png" width="760" alt="Sheet of wheel icons: a six-petal wheel in a ring, as a filled green marker for products here and an outlined orange marker for something missing, at several map sizes and placed on a sample map.">
</p>

<p align="center"><sub><b>The wheel icon.</b> Filled green: products here. Outlined orange: something missing. The two differ in shape as well as colour.</sub></p>

### Feature request to Google Maps

Google Maps records amenities such as wheelchair access and gender-neutral toilets, but has no attribute for period products. Because Google Maps is closed source, the attribute cannot be contributed directly; the request below is drafted for the Google Maps Platform Issue Tracker. *Drafted; not yet submitted.*

> **A "Period products" amenity attribute for places**
>
> **Summary.** Record whether free period products (pads, tampons) and a sanitary bin are available in a venue's toilets.
>
> - An attribute under Amenities with three values: *Free products available*, *Limited*, *Not available*, and a separate *Sanitary bin* attribute.
> - Contributions through the existing "Suggest an edit" and "Know this place?" questions.
> - Exposure through the Places API, so that other services can read it.
> - A neutral icon that names the provision, not the person.
>
> **Precedent.** OpenStreetMap approved the equivalent tag `toilets:menstrual_products` (`yes`, `limited`, `no`) in January 2024, from which the attribute could be seeded.
>
> **Privacy.** The attribute describes a place, never a user.

## 6. Dataset: eight period-tracking apps

The critique rests on an exploratory analysis of eight period-tracking apps: six commercial (Flo, Clover, Clue, Lively, Stardust and Period Tracker by GP Apps) and two non-commercial baselines (Euki and drip.). Each app was installed afresh and taken through onboarding and its main tabs with the same invented user, declining every permission and offer. The data and analysis are in [`dataset/`](dataset/).

| | |
| --- | --- |
| **101** | onboarding questions before the first home screen. Flo alone asked 35; Euki asked 1 and drip. none. |
| **16%** | of onboarding questions ask about sex or a partner, the third most common topic after the cycle and symptoms. |
| **0 / 25** | non-commercial screens use fear language, appeals to clinicians or prices, against 11%, 10% and 14% of 287 commercial screens. |
| **12** | onboarding questions are worded identically in two apps; nine of them are shared by Flo and Clover. |

<p align="center">
  <img src="site/static/images/eda_four_aspects.png" width="820" alt="Four panels with 95% confidence intervals: appeals to clinicians, topics of the onboarding questions, fear language and productivity language, by app.">
</p>

<p align="center"><sub><b>Four aspects of the analysis.</b> (a) Appeals to clinicians, (c) fear language and (d) productivity language by app, with pooled commercial and non-commercial rows; (b) topics of the 101 onboarding questions. Bars are 95% Wilson intervals. The non-commercial baseline has only 25 screens, and after Holm correction none of the group differences is statistically significant (adjusted p = 0.45): the figure shows where features are present or absent, not effect sizes.</sub></p>

- **321 screens** (235 onboarding, 77 in-app, 9 App Store), recorded through iPhone Mirroring on 23–24 November 2026, each with a screenshot and its verbatim text.
- **Analysis:** [`period_apps_EDA.ipynb`](dataset/period_apps_EDA.ipynb), already executed, codes the raw transcription with the keyword rules in [`codebook.md`](dataset/codebook.md) and produces every number in the essay: descriptive statistics, proportions with 95% Wilson intervals, Fisher's exact tests with Holm correction, and a colour analysis of the screenshots. It needs Python 3 with pandas, numpy, scipy, statsmodels, matplotlib and pillow.
- **Privacy:** the persona is invented, and the one screen showing personal contacts (`clue_101.jpg`) has them blacked out.

| Path | Contents |
| --- | --- |
| `data/raw/` | The transcription (`.jsonl` and `.csv`) and App Store privacy labels |
| `data/coded/` | The coded screens and per-screen colours written by the notebook, plus summaries from the first analysis and a 15% sample for a second coder |
| `screenshots/` | 321 screenshots, `<app>_<index>.jpg` |
| `figures/` | The notebook's figures and the essay's earlier figures |
| `scripts/` | The first analysis's standalone scripts, kept for reference |

## 7. Running the project

SocialCall is an Expo (React Native) application backed by Supabase: Postgres with row-level security, email authentication, and Realtime channels for calls.

### Tested on

The application has been tested on iOS only. It also runs in a web browser and is deployed at [getsocialcall.app](https://getsocialcall.app). Android has not been tried.

| | Version |
| --- | --- |
| Mac | macOS 27.2 (Apple silicon) |
| Xcode | 27.2 (27B52), with its iOS Simulator |
| iPhone | iPhone 18 Pro Max (physical device) and the iPhone 18 Pro simulator |
| Node.js | 24.20 |
| Expo SDK | 58 (React Native 0.88, Expo Router 58) |

### Requirements

- Node.js 24 or later, and npm.
- For iOS: a Mac with Xcode and its iOS Simulator. For a physical iPhone, an Apple developer account (a free one suffices) and the phone in Developer Mode.
- A Supabase project for the data (see *Backend*). Without one, the application still runs in demonstration mode.

### Installation

```bash
git clone https://github.com/vtwoptwo/socialcall.git
cd socialcall/app
npm install
cp .env.example .env      # then add the Supabase URL and publishable key
```

**In a web browser**

```bash
npx expo start --web      # opens http://localhost:8081
```

**On the iOS Simulator**

```bash
npx expo run:ios          # the first build compiles the native project and takes several minutes
```

**On an iPhone.** Connect the iPhone by cable and trust the Mac, then run the command below and select the phone. Xcode signs the application with the developer account; on first launch, allow the developer on the phone under Settings → General → VPN & Device Management.

```bash
npx expo run:ios --device
```

### Demonstration mode

Demonstration mode fills in a circle of friends, people nearby and sample reviews, and keeps all activity on the device. It was used to record the video. In the deployed web app and on a phone, open Settings (the initial at the top left of the home screen) and turn on **Demo mode**. In a local development build, `?demo=1` on the web or `socialcall://home?demo=1` on a phone also enables it.

### Backend

1. Create a [Supabase](https://supabase.com) project and copy its URL and publishable key into `app/.env`.
2. Apply the migrations in `supabase/migrations/` in order, in the SQL editor or with the Supabase CLI (`supabase db push`).
3. Optional: `supabase/seed_demo.sql` adds sample places and reviews around Cambridge; every sample row is marked `sample = true`.
4. Optional: `supabase/templates/confirm_signup.html` is a custom confirmation email. Custom templates require a paid plan or a custom SMTP sender; the hosted project currently sends the default Supabase email.

### Tests

End-to-end tests use [Maestro](https://maestro.mobile.dev) on the iOS Simulator:

```bash
cd app
npx expo start            # leave running
maestro test .maestro/    # in a second terminal
```

Type checks: `npm run typecheck`.

### Deploying the web app

```bash
cd app
npx expo export --platform web     # writes dist/
aws s3 sync dist s3://<bucket> --delete
```

The live copy is served from a private S3 bucket through CloudFront, which returns `index.html` for unknown paths so that links into the application work.

### Repository layout

| Folder | Contents |
| --- | --- |
| `app/` | The Expo application (iOS and web) |
| `supabase/` | Database migrations, demonstration data and the confirmation email |
| `site/` | The project page, served by GitHub Pages |
| `docs/` | Scenarios and design notes |
| `server/` | The first prototype (Node and SQLite); no longer used |

## BibTeX

```bibtex
@misc{socialcall2026,
  title  = {SocialCall: A Counter-Technology to Period-Tracking Apps},
  author = {Prohaska, Vera},
  year   = {2026},
  note   = {Countertechnologies (R175) project, University of Cambridge}
}
```

<p align="center"><sub>Arimo is licensed under the SIL Open Font License. Reviews shown in demonstration mode are sample data, not genuine reports.</sub></p>
