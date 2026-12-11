"""Red-palette figures for the essay (vector PDF + PNG), set in Latin Modern to match LaTeX.

fig_red_themes_heatmap      themes x apps, share of screens (the essay's Figure 4)
fig_red_clinical_authority  how each app invokes clinicians (observed / not observed)
fig_red_question_topics     what the 101 onboarding questions ask about
fig_red_fear_terms          most frequent fear terms (screens containing them)
fig_red_secrecy_features    concealment features observed per app
"""
import re, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.colors import LinearSegmentedColormap

for f in ["/usr/share/texmf/fonts/opentype/public/lm/lmroman10-regular.otf",
          "/usr/share/texmf/fonts/opentype/public/lm/lmroman10-bold.otf",
          "/usr/share/texmf/fonts/opentype/public/lm/lmroman10-italic.otf"]:
    font_manager.fontManager.addfont(f)
plt.rcParams.update({"font.family": "Latin Modern Roman", "font.size": 10, "axes.edgecolor": "#444444",
                     "pdf.fonttype": 42, "axes.linewidth": 0.8})

RED, LIGHT, INK, MUTED, GRID = "#9e1b24", "#e07a7f", "#1f1f1f", "#6b6b6b", "#ececec"
REDS = LinearSegmentedColormap.from_list("reds", ["#ffffff", "#fbe3e4", "#f0a7aa", "#d4505a", "#9e1b24", "#5c0d13"])
APPS = ["Flo", "Clover", "Clue", "P Tracker", "Lively", "Stardust", "Euki", "drip"]
LABEL = {"P Tracker": "Period\nTracker", "drip": "drip."}

df = pd.read_csv("dataset_coded.csv")
app = df[df.phase.ne("store")]
n = app.groupby("app_name").size()

def save(fig, name):
    fig.savefig(f"figures_red/{name}.pdf", bbox_inches="tight")
    fig.savefig(f"figures_red/{name}.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

import os; os.makedirs("figures_red", exist_ok=True)

# 1 ---------------------------------------------------------------- themes heatmap
THEMES = [("medical_authority", "Clinical authority"), ("productivity_optimisation", "Productivity / optimisation"),
          ("fear_anxiety", "Fear / anxiety"), ("reassurance", "Reassurance"), ("sex", "Sex"),
          ("body_appearance", "Body / appearance"), ("monetisation", "Monetisation"),
          ("social_proof", "Social proof"), ("secrecy_privacy", "Secrecy / privacy")]
M = (app.groupby("app_name")[[k for k, _ in THEMES]].mean().reindex(APPS) * 100).T
fig, ax = plt.subplots(figsize=(7.2, 4.4))
ax.imshow(M.values, cmap=REDS, vmin=0, vmax=60, aspect="auto")
for i in range(M.shape[0]):
    for j in range(M.shape[1]):
        v = M.values[i, j]
        ax.text(j, i, f"{v:.0f}", ha="center", va="center", fontsize=9,
                color="white" if v >= 28 else INK, fontweight="bold" if i == 0 else "normal")
ax.set_xticks(range(len(APPS)), [f"{LABEL.get(a, a)}\n(n={n[a]})" for a in APPS], fontsize=8.5)
ax.set_yticks(range(len(THEMES)), [t for _, t in THEMES])
ax.xaxis.tick_top(); ax.tick_params(length=0)
ax.set_xticks(np.arange(-.5, len(APPS)), minor=True); ax.set_yticks(np.arange(-.5, len(THEMES)), minor=True)
ax.grid(which="minor", color="white", linewidth=2); ax.tick_params(which="minor", length=0)
for s in ax.spines.values(): s.set_visible(False)
ax.axvline(5.5, color=INK, lw=1.4)
ax.text(2.5, len(THEMES) - 0.35, "commercial", ha="center", va="top", fontsize=9, color=MUTED, style="italic")
ax.text(6.5, len(THEMES) - 0.35, "non-commercial", ha="center", va="top", fontsize=9, color=MUTED, style="italic")
ax.set_ylim(len(THEMES) - 0.5 + 0.55, -0.5)
save(fig, "fig_red_themes_heatmap")

# 2 ---------------------------------------------------------------- clinical authority matrix
# observed strategies, with the screen IDs that evidence them (see dataset)
CLIN = [
    ("Asks whether a clinician\nrecommended the app", {"Flo": "flo_006", "Lively": "lively_003", "Clover": "clover_005"}),
    ("Assumes an OB-GYN is\nalready consulted", {"Clover": "clover_004"}),
    ("Quotes a doctor praising\n'planning' (testimonial)", {"Flo": "flo_007", "Lively": "lively_004"}),
    ("'Experts' / 'doctors' badge\nor co-creation claim", {"Flo": "flo_001", "Clover": "clover_042", "Lively": "lively_020"}),
    ("Cites medical institutions\n(WHO, ACOG, RCOG, ESHRE)", {"Clover": "clover_053"}),
    ("Expertise as reward\nor premium feature", {"Flo": "flo_037", "Lively": "lively_103"}),
    ("Produces a report\nfor your doctor", {"Flo": "flo_111", "Clover": "clover_132", "Clue": "clue_007"}),
    ("Disclaims medical\nresponsibility", {"Clover": "clover_053", "Euki": "euki_002"}),
]
fig, ax = plt.subplots(figsize=(7.2, 4.6))
for i, (lab, d) in enumerate(CLIN):
    for j, a in enumerate(APPS):
        if a in d:
            limit = a in ("Euki", "drip")
            ax.add_patch(plt.Rectangle((j - .36, i - .36), .72, .72, facecolor="white" if limit else RED,
                                       edgecolor=RED, linewidth=1.6))
        else:
            ax.plot(j, i, marker="o", ms=2.5, color="#c9c9c9")
ax.set_xlim(-.6, len(APPS) - .4); ax.set_ylim(len(CLIN) - .5, -.6)
ax.set_xticks(range(len(APPS)), [LABEL.get(a, a) for a in APPS], fontsize=8.5); ax.xaxis.tick_top()
ax.set_yticks(range(len(CLIN)), [l for l, _ in CLIN], fontsize=8.5)
ax.tick_params(length=0)
for s in ax.spines.values(): s.set_visible(False)
ax.axvline(5.5, color=INK, lw=1.4)
counts = [sum(a in d for _, d in CLIN) for a in APPS]
for j, c in enumerate(counts):
    ax.text(j, len(CLIN) - .25, str(c), ha="center", va="top", fontsize=9, color=INK, fontweight="bold")
ax.text(-.6, len(CLIN) - .25, "strategies:", ha="right", va="top", fontsize=8.5, color=MUTED)
ax.set_ylim(len(CLIN) + .15, -.6)
ax.legend(handles=[plt.Rectangle((0, 0), 1, 1, fc=RED, ec=RED, label="used to promote the app"),
                   plt.Rectangle((0, 0), 1, 1, fc="white", ec=RED, lw=1.6, label="used only to limit the app's claims")],
          loc="upper center", bbox_to_anchor=(0.5, -0.02), ncol=2, frameon=False, fontsize=8.5)
save(fig, "fig_red_clinical_authority")

# 3 ---------------------------------------------------------------- question topics
q = df[(df.screen_type.eq("question")) & (df.phase.eq("onboarding"))]
TOP = {"data:cycle/period": "Cycle / period", "data:symptoms/conditions": "Symptoms / conditions",
       "data:sex/partner": "Sex / partner", "data:activity/fitness": "Activity / fitness",
       "data:mental health/mood": "Mood / mental health", "data:contraception": "Contraception",
       "data:diet/food": "Diet / food", "data:body (weight/height)": "Weight / height", "data:sleep": "Sleep",
       "data:info sources/marketing": "How you found the app", "data:age": "Age", "data:skin/appearance": "Skin"}
cnt = q[list(TOP)].sum().rename(TOP).sort_values()
fig, ax = plt.subplots(figsize=(6.2, 3.8))
cols = [RED if k == "Sex / partner" else LIGHT for k in cnt.index]
ax.barh(cnt.index, cnt.values, color=cols, height=0.66, edgecolor="white", linewidth=1.5)
for y, v in enumerate(cnt.values):
    ax.text(v + 0.8, y, str(int(v)), va="center", fontsize=9, color=INK)
ax.set_xlabel(f"Number of onboarding questions (of {len(q)}; one question can touch several topics)", fontsize=9)
ax.xaxis.grid(True, color=GRID); ax.set_axisbelow(True); ax.set_xlim(0, cnt.max() * 1.12)
for s in ["top", "right"]: ax.spines[s].set_visible(False)
ax.tick_params(axis="y", length=0)
save(fig, "fig_red_question_topics")

# 4 ---------------------------------------------------------------- fear terms
TERMS = [("irregular", r"irregular"), ("warning sign (triangle icon)", r"⚠"), ("anxious / anxiety", r"anxi"),
         ("confused", r"confused"), ("worried / worries", r"worr"), ("unsure / not sure if", r"unsure|not sure if"),
         ("concerned", r"concerned"), ("unusual", r"unusual"), ("hate", r"\bhate\b"),
         ("may not know / realize", r"may not know|not realize|not even suspecting"),
         ("loss: 'before you go', 'it's gone'", r"before you go|it's gone|sad to see")]
low = app.text.fillna("").str.lower()
fc = pd.Series({lab: int(low.str.contains(p, regex=True).sum()) for lab, p in TERMS}).sort_values()
fig, ax = plt.subplots(figsize=(6.2, 3.8))
ax.barh(fc.index, fc.values, color=[RED if k == "irregular" else LIGHT for k in fc.index],
        height=0.66, edgecolor="white", linewidth=1.5)
for y, v in enumerate(fc.values):
    ax.text(v + 0.12, y, str(v), va="center", fontsize=9, color=INK)
ax.set_xlabel("Number of screens containing the term (all apps; none in Euki or drip.)", fontsize=9)
ax.xaxis.grid(True, color=GRID); ax.set_axisbelow(True); ax.set_xlim(0, fc.max() + 1.2)
ax.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(integer=True))
for s in ["top", "right"]: ax.spines[s].set_visible(False)
ax.tick_params(axis="y", length=0)
save(fig, "fig_red_fear_terms")

# 5 ---------------------------------------------------------------- secrecy features
SEC = [("'Secret Chats' community", {"Flo": "flo_107"}),
       ("'Hide content' setting", {"Flo": "flo_111"}),
       ("App lock / passcode", {"Flo": "flo_113", "P Tracker": "ptracker_105", "Euki": "euki_102"}),
       ("Disguised app icons", {"Clover": "clover_133"}),
       ("Access code", {"Clover": "clover_133"}),
       ("Warns against sharing\nscreenshots", {"Flo": "flo_102"}),
       ("Automatic data deletion", {"Euki": "euki_102"})]
fig, ax = plt.subplots(figsize=(7.2, 3.6))
for i, (lab, d) in enumerate(SEC):
    for j, a in enumerate(APPS):
        if a in d:
            limit = a in ("Euki", "drip")
            ax.add_patch(plt.Rectangle((j - .36, i - .36), .72, .72, facecolor="white" if limit else RED,
                                       edgecolor=RED, linewidth=1.6))
        else:
            ax.plot(j, i, marker="o", ms=2.5, color="#c9c9c9")
ax.set_xlim(-.6, len(APPS) - .4); ax.set_ylim(len(SEC) - .4, -.6)
ax.set_xticks(range(len(APPS)), [LABEL.get(a, a) for a in APPS], fontsize=8.5); ax.xaxis.tick_top()
ax.set_yticks(range(len(SEC)), [l for l, _ in SEC], fontsize=8.5); ax.tick_params(length=0)
for s in ax.spines.values(): s.set_visible(False)
ax.axvline(5.5, color=INK, lw=1.4)
ax.legend(handles=[plt.Rectangle((0, 0), 1, 1, fc=RED, ec=RED, label="concealment offered as a product feature"),
                   plt.Rectangle((0, 0), 1, 1, fc="white", ec=RED, lw=1.6, label="framed as protection from outside threats")],
          loc="upper center", bbox_to_anchor=(0.5, -0.02), ncol=2, frameon=False, fontsize=8.5)
save(fig, "fig_red_secrecy_features")
print("done")
