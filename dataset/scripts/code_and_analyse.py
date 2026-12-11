"""Code onboarding screens of period-tracking apps and run EDA.

Input : screens.jsonl  (one row per recorded screen; written during collection)
Output: dataset_coded.csv, app_summary.csv, results.json, fig*.png
Codebook: keyword/regex rules below (documented in codebook.md). Each screen can
carry several codes. Rules are deliberately transparent so a human coder can
check them against a sample (see reliability_sample.csv).
"""
import json, re, collections, os
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.stats import fisher_exact

os.chdir(os.path.expanduser("~/period_study"))
rows = [json.loads(l) for l in open("screens.jsonl")]
df = pd.DataFrame(rows)
for c in ["question", "answer_type", "options", "answer_given", "notes"]:
    df[c] = df[c].fillna("")
APP_NAMES = {"flo": "Flo", "clover": "Clover", "ptracker": "P Tracker", "lively": "Lively",
             "clue": "Clue", "stardust": "Stardust", "euki": "Euki", "drip": "drip",
             "search": "App Store search"}
NONCOMMERCIAL = ["euki", "drip"]   # non-profit / open-source baseline apps
df["phase"] = df.get("phase", "onboarding").fillna("onboarding")
df["app_name"] = df.app.map(APP_NAMES)
df["model"] = np.where(df.app.isin(NONCOMMERCIAL), "non-commercial", np.where(df.app.eq("search"), "store", "commercial"))
df["image"] = [f"screens/{a}_{i:03d}.jpg" for a, i in zip(df.app, df.idx)]
# Text the app showed (not our notes). Strip bracketed descriptions of images.
df["shown_text"] = df.text.str.replace(r"\[name\]", " ", regex=True)  # keep bracketed on-screen text; descriptor words are stop-listed
low = df.shown_text.str.lower()

# ---------------- codebook ----------------
PERSUASION = {
    "fear_anxiety": r"fear|panic|concerned|not realize|potentially important|worr|anxi|uncertain|confused|unsure|not sure if|abnormal|irregular|⚠|caught off guard|unusual|may not know|not even suspecting|\bhate\b|embarrass|sad to see|it's gone|before you go|disruption",
    "reassurance": r"prepared|\bready\b|safe|secure|private|protected|supported|support you|reliable|accurat|aware of|normal for you|what's normal|when you flo, you know|peace of mind|feel your best|feel better|never caught off guard",
    "productivity_optimisation": r"productiv|\bceo\b|firing on all cylinders|optimi[sz]e|improve (?:your work|everything|it based)|plan (?:life|their lives|ahead)|make plans|\bwork\b|energ|\bfocused\b|boost|battery|supercharg|conquer|organi[sz]e|professional growth|complete projects|motivated|performance|fitness goals|strength|workouts?|sharp focus|mental speed|cognitive|super ?powers|where to focus|next level|life-changing|fast recovery|unlock your|get the most",
    "social_proof": r"\d+% of|million|\bratings?\b|chosen by|members (?:said|say)|users say|trusted|★|reviews?|billion",
    "medical_authority": r"doctor|ob-?gyn|obgyn|expert|dermatolog|gyn[ae]colog|medical board|acog|rcog|eshre|iso 27001|evidence-based|health care professional|obstetric",
    "sex": r"\bsex|orgasm|libido|pleasure|intimacy|arousal|desire",
    "monetisation": r"premium|€|subscri|free trial|\boffer\b|% off|unlock|plan\b.*mo|ad-free|purchase|restore|patron|go premium|perk|\\bad\\b",
    "secrecy_privacy": r"secret|only available to you|your body\. your data|we don't see or share|face id|keep your data|only you can|encrypted|your privacy|real-world identity|anonymous|\\bpin\\b|access code|hide content|stored locally|stays on this device|do not store|not collect|no tracking|deleting the data|your data your choice",
    "gamification": r"streak|milestone|detective|explorer|super ?powers|\\b\\d+%\\b(?=.*(?:focus|energy))",
    "body_appearance": r"weight|weigh\b|pounds|skin|wrinkle|pores|acne|hair loss|keto|diet|food .* resist|meal plan|hair growth|glow|radiant|aging|vegetable oils|calorie|pimples",
}
DATA_CATS = {  # what a question screen asks the user to disclose
    "age": r"born|year of birth|13 or older",
    "cycle/period": r"period|cycle|menstrual|regular",
    "contraception": r"birth control",
    "sex/partner": r"\bsex|pleasure|partner",
    "mental health/mood": r"mental health|feel about your period|how do you feel today|feel best in your body",
    "symptoms/conditions": r"symptom|condition|abdominal pain|discharge|medication|breast exam|doctor",
    "body (weight/height)": r"weigh|tall",
    "sleep": r"sleep",
    "activity/fitness": r"active|activity|energy|fitness|smart watch",
    "diet/food": r"diet|food",
    "skin/appearance": r"skin",
    "info sources/marketing": r"find us|turn to|recommended to you",
}
for k, pat in PERSUASION.items():
    df[k] = low.str.contains(pat, regex=True).astype(int)
# the WHO (World Health Organization) must be matched case-sensitively: lower-case "who" is an ordinary word
df["medical_authority"] = (df.medical_authority.astype(bool) | df.shown_text.fillna("").str.contains(r"\bWHO\b", regex=True)).astype(int)
qmask = df.screen_type.eq("question")
qtext = (df.question + " " + df.shown_text).str.lower()
for k, pat in DATA_CATS.items():
    df["data:" + k] = (qmask & qtext.str.contains(pat, regex=True)).astype(int)

STYPE_GROUP = {"question": "Question", "info": "Info / pitch", "feedback": "Info / pitch",
               "splash": "Info / pitch", "content": "Info / pitch", "chat": "Info / pitch",
               "loading": "Loading / 'analysing'", "paywall": "Monetisation", "commitment": "Monetisation",
               "permission": "Consent / permission / account", "consent": "Consent / permission / account",
               "account": "Consent / permission / account", "privacy": "Consent / permission / account",
               "transition": "Info / pitch", "result": "Info / pitch", "tutorial": "Info / pitch", "home": "Home",
               "upsell": "Monetisation", "share": "Engagement / social", "community": "Engagement / social",
               "messages": "Engagement / social", "logging": "Tracking tools", "calendar": "Tracking tools",
               "settings": "Settings / privacy", "store": "App Store"}
df["stype_group"] = df.screen_type.map(STYPE_GROUP)
df["n_words"] = df.shown_text.str.split().str.len()
df.to_csv("dataset_coded.csv", index=False)

# ---------------- per-app summary ----------------
COMPLETE = ["flo", "clover", "ptracker", "clue", "stardust", "lively", "euki", "drip"]   # full onboarding recorded
labels = pd.read_csv("store_privacy_labels.csv")
labels["key"] = labels.app.str.split().str[0].str.lower().replace({"p": "ptracker"})
labels.to_csv("store_privacy_labels.csv", index=False)
summ = []
ob = df[df.phase.eq("onboarding")]
for app, g in ob.groupby("app", sort=False):
    g = g.sort_values("idx")
    mon = g[g.screen_type.isin(["paywall", "commitment"])]
    first_mon = int(mon.idx.min()) if len(mon) else None
    summ.append({
        "app": APP_NAMES[app],
        "model": "non-commercial" if app in NONCOMMERCIAL else "commercial",
        "coverage": "full onboarding" if app in COMPLETE else "partial",
        "screens": len(g),
        "in_app_screens": int((df.app.eq(app) & df.phase.eq("in_app")).sum()),
        "words_shown": int(g.n_words.sum()),
        "questions": int((g.screen_type == "question").sum()),
        "questions_before_first_monetisation": int(((g.screen_type == "question") & (g.idx < (first_mon or 10**6))).sum()),
        "first_monetisation_screen": first_mon,
        "monetisation_screens": int(g.screen_type.isin(["paywall"]).sum()),
        "permission_requests": int((g.screen_type == "permission").sum()),
        "account_required": "yes" if app in ("clue", "stardust") else "no",
        "store_data_used_to_track_you": (labels.set_index("key").data_used_to_track_you.get(app, "n/a (not collected)")),
        "store_health_linked_to_you": (labels.set_index("key").health_linked_to_you.get(app, "n/a")),
        "data_categories_asked": int(sum(g["data:" + k].any() for k in DATA_CATS)),
        "skipped_or_declined": int(g.answer_given.str.contains("skip|declin|Don't Allow|Reject|Later|Prefer not", case=False).sum()),
    })
summ = pd.DataFrame(summ)
summ.to_csv("app_summary.csv", index=False)

# ---------------- tests ----------------
res = {}
full = df[df.phase.ne("store")]
a = int(((full.fear_anxiety == 1) & (full.reassurance == 1)).sum())
b = int(((full.fear_anxiety == 1) & (full.reassurance == 0)).sum())
c = int(((full.fear_anxiety == 0) & (full.reassurance == 1)).sum())
d = int(((full.fear_anxiety == 0) & (full.reassurance == 0)).sum())
OR, p = fisher_exact([[a, b], [c, d]])
res["fear_reassurance_2x2"] = {"both": a, "fear_only": b, "reassurance_only": c, "neither": d,
                               "p_reassurance_given_fear": a / (a + b), "p_reassurance_given_no_fear": c / (c + d),
                               "odds_ratio": OR, "fisher_p": p}
# productivity/lifestyle vs health/privacy screen shares
lifestyle = (df.productivity_optimisation | df.sex | df.body_appearance).astype(bool)
health_priv = (df.medical_authority | df.secrecy_privacy | df["data:symptoms/conditions"]).astype(bool)
res["lifestyle_vs_health_screens"] = {"lifestyle_productivity_sex_body": int(lifestyle.sum()),
                                      "health_medical_privacy": int(health_priv.sum()), "n": len(df)}
res["code_share_by_app"] = df.groupby("app_name")[list(PERSUASION)].mean().round(3).to_dict()
# commercial vs non-commercial (onboarding + in-app screens), Fisher exact per code
cm = df[df.phase.ne("store")]
res["commercial_vs_noncommercial"] = {}
for k in PERSUASION:
    t = pd.crosstab(cm.model, cm[k]).reindex(index=["commercial", "non-commercial"], columns=[1, 0], fill_value=0)
    OR_, p_ = fisher_exact(t.values)
    res["commercial_vs_noncommercial"][k] = {"commercial_share": round(t.loc["commercial", 1] / t.loc["commercial"].sum(), 3),
        "noncommercial_share": round(t.loc["non-commercial", 1] / t.loc["non-commercial"].sum(), 3),
        "n_commercial": int(t.loc["commercial"].sum()), "n_noncommercial": int(t.loc["non-commercial"].sum()), "fisher_p": p_}
res["screens_by_phase"] = df.groupby(["app_name", "phase"]).size().unstack(fill_value=0).to_dict()
res["onboarding_questions_before_home"] = {APP_NAMES[a]: int((g.screen_type == "question").sum()) for a, g in ob.groupby("app")}
# cross-app identical question wording (template evidence)
qs = df[qmask].copy()
qs["qnorm"] = qs.question.str.lower().str.replace(r"[^a-z ]", "", regex=True).str.strip()
shared = qs.groupby("qnorm").app.nunique()
res["questions_asked_by_2plus_apps"] = sorted(shared[shared > 1].index.tolist())
json.dump(res, open("results.json", "w"), indent=2, default=float)

# ---------------- word frequencies ----------------
STOP = set("""a an the and or of to in on for with your you i my me we our it its is are be
this that these those as at by from if not no yes so can do does did will what how when who
which more most than then up out just about all any each other into have has had was were
been being they them their there here also only but very next skip continue back let lets get
flo clover clue lively stardust tracker period's ll s t re ve m don dont app apps day days
i'm don't you're we're let's i've illustration picker default sample tabs cards card screenshot overlay icon icons carousel list continues below visible blurred locked header strip week user selected options option toggle mascot
""".split())
words = collections.Counter()
for t in df.shown_text.str.lower():
    for w in re.findall(r"[a-z][a-z'-]+", t):
        w = w.strip("'-")
        if w and w not in STOP and len(w) > 2:
            words[w] += 1
pd.DataFrame(words.most_common(40), columns=["word", "count"]).to_csv("top_words.csv", index=False)

# ---------------- figures ----------------
INK, MUTED, GRID = "#0b0b0b", "#5f5e58", "#e1e0d9"
CAT = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300"]
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.edgecolor": "#c3c2b7",
                     "axes.labelcolor": INK, "xtick.color": MUTED, "ytick.color": MUTED,
                     "axes.spines.top": False, "axes.spines.right": False})
ORDER = ["Flo", "Clover", "Clue", "P Tracker", "Lively", "Stardust", "Euki", "drip"]

# Fig 1: screen composition per app (stacked horizontal bars)
groups = ["Question", "Info / pitch", "Loading / 'analysing'", "Consent / permission / account", "Monetisation", "Home"]
ct = pd.crosstab(ob.app_name, ob.stype_group).reindex(index=ORDER, columns=groups, fill_value=0)
fig, ax = plt.subplots(figsize=(9, 4.6))
left = np.zeros(len(ct))
for i, gname in enumerate(groups):
    ax.barh(ct.index, ct[gname], left=left, color=CAT[i], edgecolor="white", linewidth=2, label=gname, height=0.6)
    left += ct[gname].values
for y, tot in enumerate(left):
    ax.text(tot + 1, y, f"{int(tot)}", va="center", color=INK, fontsize=9)
ax.invert_yaxis(); ax.set_xlabel("Screens recorded"); ax.xaxis.grid(True, color=GRID); ax.set_axisbelow(True)
ax.set_title("Onboarding screens by type, per app", loc="left", color=INK, fontsize=12)
ax.legend(ncol=3, frameon=False, fontsize=8, loc="upper center", bbox_to_anchor=(0.5, -0.18))
fig.text(0.01, -0.06, "Onboarding phase only (first launch to first home screen). Euki and drip are the non-commercial baseline. Clue, Stardust: Apple sign-in completed by owner (not recorded).",
         color=MUTED, fontsize=8)
fig.tight_layout(); fig.savefig("fig1_screen_composition.png", dpi=200, bbox_inches="tight"); plt.close()

# Fig 2: data categories requested (heatmap, count of question screens)
dc = ob.groupby("app_name")[["data:" + k for k in DATA_CATS]].sum().reindex(ORDER).fillna(0).T
dc.index = [k.replace("data:", "") for k in dc.index]
fig, ax = plt.subplots(figsize=(7.5, 5.2))
im = ax.imshow(dc.values, cmap=matplotlib.colors.LinearSegmentedColormap.from_list("b", ["#f4f8fd", "#86b6ef", "#2a78d6", "#0d366b"]), aspect="auto")
ax.set_xticks(range(len(dc.columns)), dc.columns); ax.set_yticks(range(len(dc.index)), dc.index)
for i in range(dc.shape[0]):
    for j in range(dc.shape[1]):
        v = int(dc.values[i, j])
        if v: ax.text(j, i, v, ha="center", va="center", color="white" if v >= 8 else INK, fontsize=9)
ax.spines[:].set_visible(False); ax.tick_params(length=0)
ax.set_title("What users are asked to disclose (number of question screens)", loc="left", color=INK, fontsize=12)
cb = fig.colorbar(im, ax=ax, shrink=0.6); cb.outline.set_visible(False)
fig.tight_layout(); fig.savefig("fig2_data_categories.png", dpi=200, bbox_inches="tight"); plt.close()

# Fig 3: persuasion codes, share of screens (heatmap, %)
LAB = {"fear_anxiety": "Fear / anxiety", "reassurance": "Reassurance", "productivity_optimisation": "Productivity / optimisation",
       "social_proof": "Social proof", "medical_authority": "Medical authority", "sex": "Sex",
       "monetisation": "Monetisation", "secrecy_privacy": "Secrecy / privacy", "body_appearance": "Body / appearance",
       "gamification": "Gamification"}
pc = (cm.groupby("app_name")[list(LAB)].mean().reindex(ORDER) * 100).T
pc.index = [LAB[k] for k in pc.index]
fig, ax = plt.subplots(figsize=(9, 5.4))
im = ax.imshow(pc.values, cmap=matplotlib.colors.LinearSegmentedColormap.from_list("o", ["#fdf3ee", "#f3a37f", "#eb6834", "#8f3311"]), aspect="auto", vmin=0)
nscr = cm.app_name.value_counts(); ax.set_xticks(range(len(pc.columns)), [f"{c}\n(n={nscr[c]})" for c in pc.columns]); ax.set_yticks(range(len(pc.index)), pc.index)
for i in range(pc.shape[0]):
    for j in range(pc.shape[1]):
        v = pc.values[i, j]
        ax.text(j, i, f"{v:.0f}%", ha="center", va="center", color="white" if v >= 25 else INK, fontsize=9)
ax.spines[:].set_visible(False); ax.tick_params(length=0)
ax.set_title("Persuasion codes: % of each app's screens (onboarding + in-app)", loc="left", color=INK, fontsize=12)
ax.axvline(5.5, color="white", lw=4)
fig.tight_layout(); fig.savefig("fig3_persuasion_codes.png", dpi=200, bbox_inches="tight"); plt.close()

# Fig 4: top words (single series)
tw = pd.DataFrame(words.most_common(20), columns=["word", "count"])[::-1]
fig, ax = plt.subplots(figsize=(6.5, 5.5))
ax.barh(tw.word, tw["count"], color=CAT[0], height=0.65)
ax.xaxis.grid(True, color=GRID); ax.set_axisbelow(True); ax.set_xlabel("Occurrences across all recorded screens")
ax.set_title("Most frequent words in onboarding text", loc="left", color=INK, fontsize=12)
fig.tight_layout(); fig.savefig("fig4_top_words.png", dpi=200, bbox_inches="tight"); plt.close()

# Fig 5: commercial vs non-commercial, share of screens per code (grouped bars, 2 series)
cv = pd.DataFrame(res["commercial_vs_noncommercial"]).T.reindex(list(LAB))
fig, ax = plt.subplots(figsize=(8, 5.2))
yy = np.arange(len(cv)); h = 0.38
ax.barh(yy - h/2, cv.commercial_share * 100, height=h, color=CAT[1], label=f"Commercial apps (n={int(cv.n_commercial.iloc[0])} screens)", edgecolor="white", linewidth=2)
ax.barh(yy + h/2, cv.noncommercial_share * 100, height=h, color=CAT[0], label=f"Non-commercial: Euki, drip (n={int(cv.n_noncommercial.iloc[0])})", edgecolor="white", linewidth=2)
for i, (k, r) in enumerate(cv.iterrows()):
    star = "*" if r.fisher_p < 0.05 else ""
    ax.text(max(r.commercial_share, r.noncommercial_share) * 100 + 1, i, f"p={r.fisher_p:.2g}{star}", va="center", fontsize=8, color=MUTED)
ax.set_yticks(yy, [LAB[k] for k in cv.index]); ax.invert_yaxis()
ax.xaxis.grid(True, color=GRID); ax.set_axisbelow(True); ax.set_xlabel("% of screens carrying the code")
ax.set_title("Commercial vs non-commercial period trackers", loc="left", color=INK, fontsize=12)
ax.legend(frameon=False, fontsize=8, loc="lower right")
fig.text(0.01, -0.03, "Fisher exact test per code; * p<0.05. Onboarding + in-app screens; App Store rows excluded.", color=MUTED, fontsize=8)
fig.tight_layout(); fig.savefig("fig5_commercial_vs_noncommercial.png", dpi=200, bbox_inches="tight"); plt.close()

# reliability sample for human check (15%, stratified by app)
samp = pd.concat([g.sample(max(1, round(len(g) * .15)), random_state=1) for _, g in df.groupby("app")])
samp[["app", "idx", "shown_text"] + list(PERSUASION)].to_csv("reliability_sample.csv", index=False)
print(summ.to_string(index=False)); print(json.dumps(res["fear_reassurance_2x2"], indent=1, default=float))
print(res["lifestyle_vs_health_screens"]); print(res["questions_asked_by_2plus_apps"])
