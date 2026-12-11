"""Two 'hero' figures for the subjectivation section, in a red palette, set in Latin Modern.

hero_onboarding_journey   every onboarding screen of the 8 apps, one tick per screen, annotated
hero_four_aspects         Foucault's four aspects of subjectivation, each measured in the dataset
"""
import os, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import Rectangle, FancyBboxPatch

LM = "/usr/share/texmf/fonts/opentype/public/lm/"
for f in ["lmroman10-regular.otf", "lmroman10-bold.otf", "lmroman10-italic.otf", "lmroman10-bolditalic.otf",
          "lmromancaps10-regular.otf"]:
    font_manager.fontManager.addfont(LM + f)
plt.rcParams.update({"font.family": "Latin Modern Roman", "pdf.fonttype": 42, "font.size": 9})

INK, MUTED = "#1f1f1f", "#7a7a7a"
DEEP, RED, MID, PALE, BLANK = "#3d0a0e", "#9e1b24", "#e07a7f", "#f3dcdd", "#ffffff"
os.makedirs("figures_red", exist_ok=True)
df = pd.read_csv("dataset_coded.csv")

def save(fig, name):
    fig.savefig(f"figures_red/{name}.pdf", bbox_inches="tight", pad_inches=0.05)
    fig.savefig(f"figures_red/{name}.png", dpi=300, bbox_inches="tight", pad_inches=0.05)
    plt.close(fig)

# =============================================================== 1. onboarding journey
ob = df[df.phase.eq("onboarding")].sort_values(["app", "idx"])
ROWS = [("flo", "Flo"), ("clover", "Clover"), ("lively", "Lively"), ("clue", "Clue"),
        ("stardust", "Stardust"), ("ptracker", "Period Tracker"), ("euki", "Euki"), ("drip", "drip.")]
def kind(r):
    if r.monetisation: return DEEP
    if r.fear_anxiety: return RED
    if r.screen_type == "question": return MID
    return PALE

fig = plt.figure(figsize=(7.6, 5.0))
ax = fig.add_axes([0.13, 0.08, 0.80, 0.66])
H, GAP = 0.58, 1.0
ypos = {}
y = 0
for i, (a, lab) in enumerate(ROWS):
    if a == "euki": y += 0.55                     # breathing space before the non-commercial apps
    ypos[a] = y
    g = ob[ob.app.eq(a)]
    for x, (_, r) in enumerate(g.iterrows()):
        ax.add_patch(Rectangle((x + 0.09, y - H/2), 0.82, H, facecolor=kind(r), edgecolor="none"))
        if r.medical_authority:
            ax.plot(x + 0.5, y - H/2 - 0.17, marker="P", ms=4.2, color=RED, mec="white", mew=0.4)
    nq = int((g.screen_type == "question").sum())
    col = INK if a not in ("euki", "drip") else MUTED
    ax.text(106.5, y, f"{len(g)}", ha="right", va="center", fontsize=10, color=col, fontweight="bold" if a == "flo" else "normal")
    ax.text(116.5, y, f"{nq}", ha="right", va="center", fontsize=10, color=col, fontweight="bold" if a == "flo" else "normal")
    ax.text(-1.2, y, lab, ha="right", va="center", fontsize=10, color=INK,
            fontweight="bold" if a == "flo" else "normal")
    y += GAP
ax.text(106.8, -0.95, "screens", ha="right", va="bottom", fontsize=7.4, color=MUTED, style="italic")
ax.text(116.8, -0.95, "questions", ha="right", va="bottom", fontsize=7.4, color=MUTED, style="italic")
ax.set_xlim(-0.5, 118); ax.set_ylim(y - 0.3, -2.95)
ax.axis("off")
ytop = ypos["euki"] - 0.78
ax.plot([-9.5, 117], [ytop, ytop], color="#bdbdbd", lw=0.6, ls=(0, (2, 2)))
ax.text(99, ytop - 0.12, "commercial  ↑", ha="right", va="bottom", fontsize=7.2, color=MUTED, style="italic")
ax.text(99, ytop + 0.14, "non-commercial  ↓", ha="right", va="top", fontsize=7.2, color=MUTED, style="italic")

# annotations on Flo (above the row), staggered heights
yf = ypos["flo"] - H/2
NOTES = [(1, "“#1 female OB-GYN-\nrecommended app”", 2.0),
         (7, "“…helps them plan\ntheir lives better.”\n— Flo's obstetrician", 0.75),
         (30, "sample cycle stamped\nABNORMAL · IRREGULAR", 2.0),
         (58, "“Does your sex drive\nfluctuate throughout the month?”", 0.75),
         (84, "life “Without Flo”: “Worried\nabout late periods”", 2.0)]
for x, t, h in NOTES:
    ax.plot([x - 0.5, x - 0.5], [yf - 0.05, yf - h + 0.38], color=INK, lw=0.5)
    ax.text(x - 0.5 - 0.4, yf - h + 0.35, t, ha="left", va="bottom", fontsize=7.2, color=INK, linespacing=1.05)
# the decline cascade 89–95
yb = ypos["flo"] + H/2
ax.plot([88.1, 88.1, 95.0, 95.0], [yb + 0.1, yb + 0.25, yb + 0.25, yb + 0.1], color=DEEP, lw=0.8)
ax.plot([91.5, 91.5], [yb + 0.25, yb + 0.5], color=DEEP, lw=0.5)
ax.text(98.5, yb + 0.53, "after I declined the paywall:\n“Before you go…” · “77% OFF FOREVER”\n“We're sad to see you leaving”",
        ha="right", va="top", fontsize=7.2, color=DEEP, linespacing=1.1)
# Clover hidden condition (below its row)
yc = ypos["clover"] + H/2
ax.annotate("“…not even suspecting\npolyendocrine metabolic\novarian syndrome”", xy=(48.5, yc + 0.02), xytext=(54.5, yc + 0.5),
            fontsize=7.2, color=RED, ha="left", va="top", linespacing=1.05,
            arrowprops=dict(arrowstyle="-", lw=0.5, color=RED, shrinkA=0, shrinkB=0))
# Euki's single question
ye = ypos["euki"]
ax.annotate("its one question: “Would you like to set a PIN?”", xy=(2.5, ye - H/2), xytext=(20, ye - 0.52),
            fontsize=7.2, color=MUTED, ha="left", va="center",
            arrowprops=dict(arrowstyle="-", lw=0.5, color=MUTED, shrinkA=0, shrinkB=0))

# legend + headline
lg = fig.add_axes([0.13, 0.755, 0.80, 0.04]); lg.axis("off"); lg.set_xlim(0, 100); lg.set_ylim(0, 1)
items = [(PALE, "information / pitch / consent"), (MID, "question about you"), (RED, "fear language"), (DEEP, "price or offer")]
x0 = 0
for c, t in items:
    lg.add_patch(Rectangle((x0, 0.25), 1.6, 0.5, facecolor=c)); lg.text(x0 + 2.4, 0.5, t, va="center", fontsize=7.8)
    x0 += 4.6 + len(t) * 0.95
lg.plot(x0 + 0.8, 0.5, marker="P", ms=5, color=RED, mec="white", mew=0.4)
lg.text(x0 + 2.4, 0.5, "invokes a clinician", va="center", fontsize=7.8)
fig.text(0.03, 0.965, "The road to the home screen", fontsize=15, fontweight="bold", color=INK, va="top")
fig.text(0.03, 0.905, "Every onboarding screen of eight period trackers, in order, one mark per screen.\n"
         "Before you can track a single day, Flo shows you 95 screens; drip. shows you three.",
         fontsize=9, color=MUTED, va="top", linespacing=1.25)
fig.text(0.13, 0.03, "screens from first launch to the first home screen  →", fontsize=7.6, color=MUTED)
save(fig, "hero_onboarding_journey")

# =============================================================== 2. four aspects
app = df[df.phase.ne("store")]
com, non = app[app.model.eq("commercial")], app[app.model.eq("non-commercial")]
pct = lambda s: 100 * s.mean()
q = df[(df.screen_type.eq("question")) & df.phase.eq("onboarding")]
topics = {"Sex": q["data:sex/partner"].sum(), "Mood": q["data:mental health/mood"].sum(),
          "Contr.": q["data:contraception"].sum(), "Diet": q["data:diet/food"].sum(),
          "Weight": q["data:body (weight/height)"].sum(), "Sleep": q["data:sleep"].sum()}
prod = (app.groupby("app_name").productivity_optimisation.mean() * 100).reindex(
    ["Lively", "Flo", "Clover", "Clue", "Stardust", "P Tracker", "Euki", "drip"])

P = [dict(aspect="MODE OF SUBJECTION", gloss="why we accept the obligation",
          big=f"{pct(com.medical_authority):.1f}%", line1="of commercial screens invoke a",
          line2=f"clinician; {pct(non.medical_authority):.0f}% in Euki and drip.",
          quote="“I always recommend Flo\nto my patients… this helps\nthem plan their lives better.”", who="— obstetrician on Flo's\n   medical board",
          kind="pair", vals=(pct(com.medical_authority), pct(non.medical_authority))),
     dict(aspect="ETHICAL SUBSTANCE", gloss="the part of the self worked on",
          big=f"{int(topics['Sex'])}", line1=f"of {len(q)} onboarding questions ask about",
          line2="sex: more than mood, diet or sleep",
          quote="“Does your sex drive\nfluctuate throughout\nthe month?”", who="— Flo and Clover, word for word",
          kind="topics", vals=topics),
     dict(aspect="ETHICAL WORK", gloss="the practice repeated on the self",
          big=f"{int(com.fear_anxiety.sum())}", line1="screens use fear language, led by",
          line2=f"“irregular”; {int(non.fear_anxiety.sum())} in Euki and drip.",
          quote="“Up to 70% of women\nwith PMOS may not know\nthat they have this feature”", who="— Clover's Health Assistant",
          kind="pair", vals=(pct(com.fear_anxiety), pct(non.fear_anxiety))),
     dict(aspect="TELOS", gloss="the subject one aims to become",
          big=f"{prod['Lively']:.0f}%", line1="of Lively's screens speak of",
          line2=f"productivity (Flo {prod['Flo']:.0f}%)",
          quote="“Your brain may feel\nespecially focused,\nproductive, and mentally\nfast today.”", who="— Clover, “Cycle decode”",
          kind="apps", vals=prod)]

fig = plt.figure(figsize=(7.6, 4.9))
fig.text(0.02, 0.985, "Subjectivation, measured", fontsize=15, fontweight="bold", color=INK, va="top")
fig.text(0.02, 0.925, "Foucault's four aspects of the ethical subject, read off 312 screens of eight period-tracking apps",
         fontsize=9, color=MUTED, va="top")
W = 0.235
for i, p in enumerate(P):
    x = 0.02 + i * (W + 0.012)
    fig.add_artist(Rectangle((x, 0.165), W, 0.715, transform=fig.transFigure, facecolor="#fbf3f3", edgecolor="none", zorder=-5))
    fig.add_artist(Rectangle((x, 0.872), W, 0.008, transform=fig.transFigure, facecolor=RED, edgecolor="none", zorder=-5))
    fig.text(x + 0.012, 0.852, f"{i+1}  {p['aspect']}", fontsize=7.4, fontweight="bold", color=RED, va="top")
    fig.text(x + 0.012, 0.817, p["gloss"], fontsize=7.0, style="italic", color=MUTED, va="top")
    fig.text(x + 0.012, 0.78, p["big"], fontsize=24, fontweight="bold", color=RED, va="top")
    fig.text(x + 0.012, 0.675, p["line1"] + "\n" + p["line2"], fontsize=7.0, color=INK, va="top", linespacing=1.2)
    # mini chart
    m = fig.add_axes([x + 0.012, 0.43, W - 0.024, 0.15]); m.set_zorder(5)
    if p["kind"] == "pair":
        c, nn = p["vals"]
        m.barh([1, 0], [c, max(nn, 0.15)], color=[RED, "#bdbdbd"], height=0.42)
        m.text(0, 1.38, "commercial apps", fontsize=6.8, color=INK, va="center")
        m.text(0, 0.38, "Euki and drip.", fontsize=6.8, color=MUTED, va="center")
        for yy, v in zip([1, 0], [c, nn]):
            m.text(v + 0.5, yy, f"{v:.1f}%" if v else "0%", va="center", fontsize=7, color=INK)
        m.set_xlim(0, 15); m.set_ylim(-0.35, 1.65); m.set_yticks([])
    elif p["kind"] == "topics":
        ks, vs = list(p["vals"]), list(p["vals"].values())
        m.bar(range(len(ks)), vs, color=[RED] + ["#e8b4b6"] * (len(ks) - 1), width=0.7)
        m.set_xticks(range(len(ks)), ks, fontsize=6.2)
        for xx, v in enumerate(vs): m.text(xx, v + 0.5, str(int(v)), ha="center", fontsize=7, color=INK)
        m.set_ylim(0, max(vs) * 1.3); m.set_yticks([])
    else:
        v = p["vals"]; names = ["Lively", "Flo", "Clover", "Clue", "Stardust", "Per. Tr.", "Euki", "drip."]
        m.bar(range(len(v)), v.values, color=[RED, MID, MID, MID, MID, MID, "#cfcfcf", "#cfcfcf"], width=0.7)
        m.set_xticks(range(len(v)), names, fontsize=6, rotation=45, ha="right", rotation_mode="anchor")
        m.text(0, v.iloc[0] + 1, f"{v.iloc[0]:.0f}", ha="center", fontsize=7, color=INK)
        m.set_ylim(0, 38); m.set_yticks([])
    m.tick_params(length=0); m.patch.set_alpha(0)
    for s in m.spines.values(): s.set_visible(False)
    if p["kind"] == "pair": m.set_xticks([])
    fig.text(x + 0.012, 0.375, p["quote"], fontsize=7.6, style="italic", color=INK, va="top", linespacing=1.15)
    fig.text(x + 0.012, 0.225, p["who"], fontsize=6.6, color=MUTED, va="top", linespacing=1.1)
# secrecy strip
fig.add_artist(Rectangle((0.02, 0.07), 4 * W + 3 * 0.012, 0.075, transform=fig.transFigure, facecolor=DEEP, edgecolor="none"))
fig.text(0.035, 0.1075, "AND BUILT IN:  SECRECY", fontsize=7.6, fontweight="bold", color="white", va="center")
fig.text(0.255, 0.1075, "Flo's “Secret Chats” and “Hide content”  ·  Clover's disguised app icons and access code",
         fontsize=7.4, color="#f6d5d7", va="center")
save(fig, "hero_four_aspects")
print("ok")
