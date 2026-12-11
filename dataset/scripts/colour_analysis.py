"""Colour EDA of every recorded screen (onboarding + in-app; App Store rows excluded).

For each screenshot: crop away the phone frame, status bar and home indicator,
downsample, convert to HSV and classify every pixel as neutral (white/grey/black)
or into one of eight hue families. Outputs per-screen and per-app tables, a
palette of dominant colours per app, a Fisher test of 'pink/red/purple accent'
commercial vs non-commercial, and two figures.
"""
import json, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image
from scipy.stats import fisher_exact, mannwhitneyu

df = pd.read_csv("dataset_coded.csv")
df = df[df.phase.ne("store")].copy()

# hue families (degrees) and the swatch used to draw each one
FAM = [("Red", 330, 15, "#c62828"), ("Orange", 15, 40, "#ee8a2a"), ("Yellow", 40, 70, "#e8c82c"),
       ("Green", 70, 160, "#3fa34d"), ("Teal", 160, 195, "#1fa6a6"), ("Blue", 195, 240, "#2f6fd6"),
       ("Purple", 240, 290, "#7b4fd0"), ("Pink", 290, 330, "#ec6fa6")]
FEM = ["Pink", "Red", "Purple"]          # the 'stereotypically feminine' period-product palette

def fam_of(h, s, v):
    out = np.empty(h.shape, dtype=object)
    for name, lo, hi, _ in FAM:
        m = (h >= lo) & (h < hi) if lo < hi else (h >= lo) | (h < hi)
        out[m] = name
    # light, softened reds (coral, rose, blush) read as pink, not red
    out[(out == "Red") & (v >= 0.75) & (s < 0.65)] = "Pink"
    return out

def analyse(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    im = im.crop((int(w*.05), int(h*.07), int(w*.95), int(h*.94))).resize((90, 180))
    rgb = np.asarray(im).reshape(-1, 3) / 255.0
    hsv = np.asarray(im.convert("HSV")).reshape(-1, 3) / 255.0
    H, S, V = hsv[:, 0]*360, hsv[:, 1], hsv[:, 2]
    chrom = (S >= 0.22) & (V >= 0.25)
    r = {"neutral_light": float(((~chrom) & (V >= 0.8)).mean()),
         "neutral_dark": float(((~chrom) & (V < 0.3)).mean()),
         "chromatic": float(chrom.mean()),
         "mean_brightness": float(V.mean()),
         "dark_screen": bool(V.mean() < 0.4)}
    fams = fam_of(H[chrom], S[chrom], V[chrom])
    for name, *_ in FAM:
        r[f"hue_{name}"] = float((fams == name).mean()) if chrom.sum() else 0.0
    r["fem_share"] = sum(r[f"hue_{n}"] for n in FEM)
    r["dominant_hue"] = max((n for n, *_ in FAM), key=lambda n: r[f"hue_{n}"]) if r["chromatic"] >= 0.02 else "none (neutral)"
    return r, rgb[chrom]

rows, pix = [], {}
for _, s in df.iterrows():
    r, p = analyse(s.image)
    rows.append({"app": s.app, "app_name": s.app_name, "idx": s.idx, "phase": s.phase,
                 "model": s.model, "screen_type": s.screen_type, "image": s.image, **r})
    pix.setdefault(s.app_name, []).append(p)
C = pd.DataFrame(rows)
C.to_csv("colour_by_screen.csv", index=False)

ORDER = ["Flo", "Clover", "Clue", "P Tracker", "Lively", "Stardust", "Euki", "drip"]
huecols = [f"hue_{n}" for n, *_ in FAM]
col = C[C.chromatic >= 0.02]          # screens with any colour accent
app = pd.DataFrame({
    "screens": C.groupby("app_name").size(),
    "mean_chromatic_pct": C.groupby("app_name").chromatic.mean()*100,
    "dark_screens_pct": C.groupby("app_name").dark_screen.mean()*100,
    "pink_red_purple_pct_of_colour": col.groupby("app_name").fem_share.mean()*100,
    "screens_dominant_pink_red_purple_pct": (col.dominant_hue.isin(FEM)).groupby(col.app_name).mean()*100,
}).reindex(ORDER).round(1)
app["most_common_accent"] = col.groupby("app_name").dominant_hue.agg(lambda s: s.value_counts().index[0]).reindex(ORDER)
hue_by_app = (col.groupby("app_name")[huecols].mean().reindex(ORDER)*100).round(1)
hue_by_app.columns = [c[4:] for c in hue_by_app.columns]

# palette: 5 dominant chromatic colours per app (median-cut on pooled pixels)
palettes = {}
for a in ORDER:
    P = np.concatenate(pix[a]) if pix[a] else np.zeros((0, 3))
    if len(P) < 50:
        palettes[a] = []; continue
    q = Image.fromarray((P[None, :, :]*255).astype("uint8")).quantize(colors=6, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:18]).reshape(-1, 3)
    counts = np.bincount(np.asarray(q).ravel(), minlength=6)
    palettes[a] = ["#%02x%02x%02x" % tuple(pal[i]) for i in counts.argsort()[::-1][:5] if counts[i] > 0]
app["palette_hex"] = [" ".join(palettes[a]) for a in ORDER]
app.to_csv("colour_by_app.csv")
hue_by_app.to_csv("colour_hue_share_by_app.csv")

# commercial vs non-commercial
cc = col.copy(); cc["fem_dom"] = cc.dominant_hue.isin(FEM)
t = pd.crosstab(cc.model, cc.fem_dom).reindex(index=["commercial", "non-commercial"], columns=[True, False], fill_value=0)
OR, p = fisher_exact(t.values)
u = mannwhitneyu(cc[cc.model.eq("commercial")].fem_share, cc[cc.model.eq("non-commercial")].fem_share)
res = {"screens_analysed": int(len(C)), "screens_with_colour": int(len(col)),
       "dominant_pink_red_purple": {"commercial": [int(t.loc["commercial", True]), int(t.loc["commercial"].sum())],
                                    "non_commercial": [int(t.loc["non-commercial", True]), int(t.loc["non-commercial"].sum())],
                                    "fisher_p": p, "odds_ratio": OR},
       "pink_red_purple_share_of_colour_mean": {"commercial": round(cc[cc.model.eq("commercial")].fem_share.mean()*100, 1),
                                                "non_commercial": round(cc[cc.model.eq("non-commercial")].fem_share.mean()*100, 1),
                                                "mannwhitney_p": u.pvalue},
       "dark_screens_pct": C.groupby("model").dark_screen.mean().mul(100).round(1).to_dict()}
json.dump(res, open("colour_results.json", "w"), indent=1, default=float)

# ---- Fig 6: hue mix per app (bar colours ARE the hue families being measured)
INK, MUTED, GRID = "#1f1f1f", "#6b6b6b", "#e6e6e6"
fig, ax = plt.subplots(figsize=(9, 4.4))
left = np.zeros(len(ORDER))
for name, *_, sw in FAM:
    v = hue_by_app[name].fillna(0).values
    ax.barh(range(len(ORDER)), v, left=left, color=sw, edgecolor="white", linewidth=1.5, label=name, height=0.62)
    left += v
ylabels = [f"{a}  (n={int(app.loc[a,'screens'])})" for a in ORDER]
ax.set_yticks(range(len(ORDER)), ylabels); ax.invert_yaxis()
ax.axhline(5.5, color=MUTED, lw=0.8, ls=":")
ax.set_xlim(0, 100); ax.set_xlabel("Share of each app's coloured (non-white/grey/black) pixels, %", color=INK)
ax.xaxis.grid(True, color=GRID); ax.set_axisbelow(True)
for s in ["top", "right"]: ax.spines[s].set_visible(False)
ax.set_title("Which colours the apps use", loc="left", color=INK, fontsize=12)
ax.legend(ncol=8, frameon=False, fontsize=8, loc="upper center", bbox_to_anchor=(0.45, -0.14), handlelength=1)
fig.text(0.01, -0.06, "Average over screens with any colour; pixels classified by hue in HSV space. Photos and illustrations are included.",
         color=MUTED, fontsize=8)
fig.tight_layout(); fig.savefig("fig6_colour_hues.png", dpi=200, bbox_inches="tight"); plt.close()

# ---- Fig 7: dominant palette swatches per app
fig, ax = plt.subplots(figsize=(7, 3.6))
for i, a in enumerate(ORDER):
    for j, hx in enumerate(palettes[a]):
        ax.add_patch(plt.Rectangle((j*1.05, -i - 0.4), 1, 0.8, color=hx))
ax.set_xlim(-0.1, 5.3); ax.set_ylim(-len(ORDER) + 0.4, 0.6)
ax.set_yticks([-i for i in range(len(ORDER))], ORDER); ax.set_xticks([])
for s in ax.spines.values(): s.set_visible(False)
ax.set_title("Five most frequent accent colours per app", loc="left", color=INK, fontsize=12)
fig.tight_layout(); fig.savefig("fig7_colour_palettes.png", dpi=200, bbox_inches="tight"); plt.close()

print(app.to_string()); print(hue_by_app.to_string()); print(json.dumps(res, indent=1, default=float))
