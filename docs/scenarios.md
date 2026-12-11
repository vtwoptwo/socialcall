# SocialCall: scenarios, assumptions and decisions

Each scenario is checked against the essay's three commitments:

- **Responsibility follows control.** The place that controls the toilet is the one addressed.
- **Readiness is shared.** Being ready is not one person's private job.
- **No bodies are recorded.** No cycle, symptom, gender or reporter identity is stored.

For each one: what happens in the app, the assumption it rests on, the strongest counter, what was decided, and what still goes wrong. "Built" means the app does it today.

---

## A. Calls

### A1. A stranger nearby accepts a request

**What happens (built).**

1. The caller asks for a pad and adds "Ground floor, by the lifts".
2. For the first two minutes, only the caller's circle sees the call, with the caller's first name.
3. After two minutes, signed-in people in the same ~5 km square see "Someone needs a pad · William Gates Building · Ground floor, by the lifts". There is no name.
4. The first stranger to tap "I have it" gets the call. Everyone else's card changes to "Someone's on it".
5. Helper and caller now share a three-digit handoff number. They can send preset messages ("On my way", "At the entrance", "I'll come out to the entrance", "Thank you!"), but there is no free chat.
6. The helper is told: "Meet somewhere public, like an entrance or a corridor. Don't go into a toilet to hand it over."

**Assumption.** A stranger nearby is more likely to help than to harm, and giving them less information makes harm harder.

**Counter.** A call tells a stranger that someone is alone and needs something, and roughly where. That is exactly what someone with bad intent would want to know.

**Decision.**
- Nearby strangers never see a name or the caller's exact location. They see only the item, a place name if the caller is within 300 m of a listed place, and the caller's own short "where".
- No free chat, so no grooming channel.
- The handoff number lets both people check they've met the right person without exchanging names.
- Accounts are required, so a call can't be sent by a script without signing up.

**Still goes wrong.**
- A signed-in user with bad intent can still answer calls. Nothing verifies helpers.
- The "where" field is free text, and a caller can write their own name or room number into it.
- The essay should say this plainly: the call trades some safety for shared readiness, and the app limits the trade but doesn't remove it.

### A2. Two people accept at the same time

**What happens (built).** The caller's phone takes the first "answer" it receives and broadcasts "accepted" with that helper's id. The second helper's screen changes to "Someone else got there first. You don't need to go."

**Still goes wrong.** If the caller's phone is offline at that moment, neither helper is confirmed. Both see "Checking nobody beat you to it…" until the call ends.

### A3. The helper can't make it after all

**What happens (built).** "Can't make it" sends the preset message and releases the call. The call becomes open again and other people's cards change back to "I have it".

### A4. The caller is already sorted, or closes the app

**What happens (built).**
- "Sorted, end the call" ends it.
- Closing the app also ends it, because the call only exists in Realtime presence while the caller's app holds it.
- A helper on the way sees "The call has ended. They may have found what they needed."

**Assumption.** A call that lasts only while the app is open is the honest form of "never stored".

**Counter.** People put their phone away while they wait, so the call dies early.

**Decision.** Keep it, and say it on the call screen ("Keep the app open. The call ends when you close it."). Keeping calls alive in the background would need push notifications, which need stored device tokens. That is a persistent record of who uses the app, against "no bodies are recorded".

**Still goes wrong.** Calls only reach people who have SocialCall open at that moment. In a quiet building, most calls will get no answer. This is the biggest practical limit and the evaluation should measure it.

### A5. Nobody answers

**What happens (built).** The call widens from the circle to nearby after two minutes, then expires after 30 minutes or when the app closes.

**Still goes wrong.** The app offers nothing after a failed call. Possible addition: show the nearest place with products in stock (data the app already has).

### A6. A circle member answers

**What happens (built).** The caller sees the friend's first name and initials. Friends see each other's first names; strangers never do.

### A7. Someone asks a stranger for painkillers

**Decision (built).** Painkillers go to the circle only.

**Counter.** This is paternalistic. Adults hand each other paracetamol all the time.

**Why it holds.** A stranger can't know about allergies, other medication or dose. If something goes wrong, SocialCall has put a drug into a stranger's hands. Friends at least know each other.

### A8. Non-menstruators

**Decision (built).** The call list includes tissues, chocolate, gum and "a hand". Anyone can answer any call.

**Assumption, from the essay.** Mixing everyday items makes calls ordinary and lets non-menstruators take part.

**Counter.** It may dilute the app: if most calls are for gum, it becomes a generic favour app.

**Why it holds.** That dilution is the point. A call for a pad looks the same as a call for gum, so nobody can tell from the call list who menstruates. Measure the mix in evaluation.

### A9. Fake calls and flooding

**Decision (built).**
- An account is required to send or see calls.
- Calls run on private Realtime channels that only signed-in users can join.

**Still goes wrong.**
- There is no rate limit on calls yet, so one account can send many.
- The channel policy lets any signed-in user join any circle code they know. Circle codes are six characters, which is guessable by a determined attacker.

### A10. Location privacy

**What happens (built).**
- The nearby channel is a ~5 km grid square, not a radius.
- Your phone only joins it if you allowed location and are signed in.
- The square itself is never stored.

**Still goes wrong.** Supabase routes the messages, so in principle its logs can show which account joined which channel and when. The essay's phrase "purged from memory and never archived" is true of SocialCall's database, not necessarily of the hosting provider's logs.

---

## B. Reviews and threads

### B1. Reporting missing tampons at the William Gates Building

**What happens (built).** A signed-in user picks the items they found or didn't find, with an optional note, and posts. Each review row stores only the place, the item, found or missing, the note and the day. There is no time, no user column, and no device id.

**Assumption.** Requiring an account but not linking it to the review gives spam protection without identity.

**Counter.** Supabase knows which account was signed in when the review was posted, from its request logs.

**Decision.** Keep it and say so: the database holds no link, but the hosting provider's logs could.

### B2. One review flips a place to "missing"

**What happens (built).** The latest review for each item decides its state. The page also shows how many reviews in a row agree ("Missing since Tue · 1 review").

**Counter.** One malicious or mistaken review turns the William Gates Building orange.

**Decision.** Keep "latest wins", because restocking changes daily and a slower rule would hide real gaps. The agreeing count shows how much to trust it.

**Still goes wrong.** Reviews can't be flagged yet, only thread posts. A cap of 60 per place per day stops a flood but not a single false review.

### B3. Someone who runs the place wants to answer

**Earlier design, now removed.** The first version had official venue replies. They can't exist without venue accounts, and places never sign up.

**What happens now (built).** The place page has an open thread. Anyone signed in can post, and posts are anonymous and unverified, "including any from the people who run it".

**Counter.** A fake "We've restocked!" post misleads people.

**Decision.** Thread posts never change the green or orange state. Only reviews do. A claim in the thread has to be confirmed by someone finding the products.

### B4. Blaming staff

**Decision (built).** Copy addresses the organisation ("Run by the Department of Computer Science and Technology. Reviews are addressed to them, never to staff on shift.").

**Still goes wrong.** The thread is free text, so someone can still name a cleaner. Moderation is by flags: three flags hide a post until the project owner reviews it. A community policy still needs to be written and shown (draft in section D).

### B5. Photographs in toilets

**Decision (built).** There is no photo upload anywhere. Place photos come only from the project and are fixed per place.

### B6. Small departments and re-identification

**Counter.** In a building with three people who menstruate, a note like "no bin on floor 2" narrows down who wrote it.

**Decision.** Store the day, never the time. The note is optional.

**Still goes wrong.** A note can still identify someone, and the app can't prevent that. The evaluation section should say small places weaken anonymity.

### B7. Posting to Google Maps

**What happens (built).** After posting, the app offers "Also post on Google Maps". This opens Google in the user's own account.

**Still goes wrong.** That review is public under the user's Google name. The screen says Google only accepts reviews from your own account, but it should also say plainly that the Google review will show your name.

### B8. Deleting your own post, or your account

**What happens (built).**
- Each post gets a random secret kept on the phone. The table keeps only its SHA-256 hash, so "Delete" works without storing an author.
- "Delete my account" removes the email and password. Reviews and posts stay, because they were never linked.

**Still goes wrong.**
- A new phone or a reinstall loses the secrets, so old posts can't be deleted.
- Under GDPR, a post containing personal data in its text would need a removal route through the project owner. That route isn't written yet.

---

## C. Accounts

### C1. Sign-up

**What happens (built).** Email and password sign-up, with a first name stored in the account's metadata. If Supabase requires email confirmation, the app says "Check your email to confirm the account, then sign in here."

**Assumptions.**
- Email is acceptable because it's needed only for spam control.
- Browsing needs no account ("Continue without an account").

**Still goes wrong.**
- Supabase's built-in email sender is limited to a few emails an hour, which is fine for testing and not for a launch.
- The confirmation link goes to the project's site URL, which hasn't been set for the app.

### C2. What an account stores

| Stored | Where |
|---|---|
| Email and password hash | Supabase Auth |
| First name and circle code | Account metadata |
| One row per flag (account id and post id) | `reply_flags`, so one account can flag a post only once |

No review, post or call references an account.

**Counter.** `reply_flags` does record which account flagged which post.

**Decision.** Accept it and disclose it. It records the flagger, never the author, and it prevents one account hiding posts alone.

---

## D. Thread policy (draft, to show on the place page)

1. Write about the place, not about people. Don't name staff, cleaners or anyone else.
2. No photos. The app has no upload, so don't link to any.
3. Thank as well as complain: praise tells a place what to keep doing.
4. If you run the place, say what you changed. You won't be marked as official, and the state only turns green when someone finds the products.
5. Three flags hide a post until it is reviewed.

---

## E. Where the essay and the app disagree

The essay text should be updated to match the app, or the app changed to match the essay.

| Essay says | App does | Suggestion |
|---|---|---|
| "Authentication uses Google Sign-In" | Email and password | Change the essay to email, or add Google later |
| "solely to anchor location lookups via the Google Maps API and prevent spam" | Location lookups need no account; the account is only for spam | Drop "anchor location lookups" |
| "tables strictly for places, reviews, and replies" | Also `reply_flags` (flagger id per post) and Supabase's own `auth.users` | Name both and say neither is joined to reviews |
| "SocialCall stores the report locally" | Reviews are stored in Supabase | "stores the report in its own database" |
| "every call record is assigned a strict 30-minute TTL … purged from memory and never archived" | Calls are never written to a database; they live in Realtime presence for at most 30 minutes, or until the app closes. The provider may log channel joins | Add the provider-log caveat |
| "moderated, Reddit-style public venue threads governed by explicit community policies" | Threads with three-flag hiding; the policy is the draft in section D | Show the policy in the app |

---

## F. Cambridge sample data

- Five places: William Gates Building, the University Library, Sidgwick Site, West Hub and the University Sports Centre.
- Only the William Gates Building has reviews: all four items found, and one thread post thanking whoever keeps the toilets stocked. All are marked as sample.
- The other places are listed with no reviews, so the app says nothing false about them.
- The William Gates Building photo will go in `places.image_url` once supplied.
