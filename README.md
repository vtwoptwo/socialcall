# SocialCall

SocialCall is the counter-technology from my R175 (Countertechnologies) essay at Cambridge. It does two things:

1. **Reports about places.** Anyone can say what a building's toilets provide (pads, tampons, a bin in the cubicle, door locks, or something else) and whether it was there. Reports are anonymous and name the place, never the person. Each place has a public thread, and a report can also be posted on Google Maps or added to OpenStreetMap.
2. **Calls for help.** You can ask your circle of friends, and then people nearby, for a pad, a tampon, gum, chocolate or a hand. Painkillers can only be asked of your circle. Every call is gone after 30 minutes and is never saved.

Nothing about anyone's body is recorded: no cycle dates, symptoms or gender.

**Demo video:** [site/static/videos/socialcall-demo.mp4](site/static/videos/socialcall-demo.mp4) (about two minutes, recorded on an iPhone).
**Web app:** https://d2uzg6edkb2mst.cloudfront.net
**Project page:** https://vtwoptwo.github.io/socialcall/

## Tested on

The app has only been tested on iOS:

| | Version |
| --- | --- |
| Mac | macOS 27.2 (Apple silicon) |
| Xcode | 27.2 (27B52), with its iOS Simulator |
| iPhone | iPhone 18 Pro Max (physical device) and the iPhone 18 Pro simulator |
| Node.js | 24.20 |
| Expo SDK | 58 (React Native 0.88, Expo Router 58) |

It also runs in a web browser (see below). Android has not been tried.

## What you need

- Node.js 24 or later, and npm.
- For iOS: a Mac with Xcode and its iOS Simulator. For a physical iPhone, an Apple developer account (a free one works) and the phone in Developer Mode.
- A Supabase project for the data (see "Backend"). Without one, the app still runs in demo mode.

## Run it

```bash
git clone https://github.com/vtwoptwo/socialcall.git
cd socialcall/app
npm install
cp .env.example .env      # then fill in your Supabase URL and publishable key
```

### In a web browser

```bash
npx expo start --web
```

This opens the app at http://localhost:8081. The map uses Apple Maps on iOS and a simpler map on the web.

### On the iOS Simulator

```bash
npx expo run:ios
```

The first build compiles the native project, which takes several minutes. Later runs only reload the JavaScript.

### On an iPhone

Connect the iPhone by cable, trust the Mac, then:

```bash
npx expo run:ios --device
```

Pick your phone from the list. Xcode signs the app with your developer account; the first time, allow the developer on the phone under Settings → General → VPN & Device Management.

### Demo mode

Add `?demo=1` to the address on the web, or open `socialcall://home?demo=1` on a phone. Demo mode fills in a circle of friends, people nearby and sample reviews, and keeps everything you do on the device. It is how the video was recorded.

## Backend

The data lives in [Supabase](https://supabase.com) (Postgres with row-level security).

1. Create a project and copy its URL and publishable key into `app/.env`.
2. Apply the migrations in `supabase/migrations/` in order, either in the SQL editor or with the Supabase CLI (`supabase db push`).
3. Optional: `supabase/seed_demo.sql` adds sample places and reviews around Cambridge. Every sample row is marked `sample = true`.
4. Optional: `supabase/templates/confirm_signup.html` is the sign-up email. Paste it into Authentication → Email Templates.

Sign-up only accepts verified `@cam.ac.uk` email addresses.

### What is stored

| Table | What |
| --- | --- |
| `places` | name, type, address, coordinates, who runs it, whether a user added it |
| `reviews` | place, item, found or missing, optional note and photo, day |
| `replies` | anonymous replies in a place's thread |
| Phone only | your first name, circle code, friends' names, your card |
| Not stored | calls: sent over private Supabase Realtime channels, never written to a table, and over after 30 minutes |

There is no table for cycle dates, symptoms or gender. Review photos are uploaded without location data, and the app asks people never to photograph people.

## Tests

End-to-end tests use [Maestro](https://maestro.mobile.dev) on the iOS Simulator, against the app in Expo Go:

```bash
cd app
npx expo start            # leave running
maestro test .maestro/    # in a second terminal
```

Type checks: `npm run typecheck`.

## Deploying the web app

```bash
cd app
npx expo export --platform web     # writes dist/
aws s3 sync dist s3://<bucket> --delete
```

The live copy is a private S3 bucket served through CloudFront, which sends unknown paths to `index.html` so links into the app work.

## Folders

| Folder | What |
| --- | --- |
| `app/` | the Expo app (iOS and web) |
| `supabase/` | database migrations, demo data and the sign-up email |
| `site/` | the project page, served by GitHub Pages |
| `docs/` | scenarios and notes from designing the app |
| `server/` | the first prototype (Node and SQLite); no longer used by the app |
