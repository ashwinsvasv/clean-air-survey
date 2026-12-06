#!/usr/bin/env python3
"""
Van Westendorp price sensitivity analysis for the clean-air survey.

Usage:  python vw_analysis.py responses.csv
Input:  the CSV downloaded from the Google Sheet "Responses" tab.
Output: vw_summary.csv, vw_curves_all.png, vw_curves_by_arm.png
Needs:  pip install pandas matplotlib numpy
"""
import sys
import numpy as np, pandas as pd
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

COLS = ["VW_too_cheap", "VW_cheap", "VW_expensive", "VW_too_expensive"]

def load(path):
    df = pd.read_csv(path)
    df = df[(df["status"] == "complete") & (df["is_test"].astype(str).str.upper() != "TRUE")]
    if "app_version" in df: df = df[df["app_version"].astype(str) >= "1.2.0"]   # VW exists from v1.2.0
    if "attention_pass" in df: df = df[df["attention_pass"].astype(str).str.upper() != "FALSE"]  # drop failed attention checks
    for c in COLS: df[c] = pd.to_numeric(df[c], errors="coerce")
    df = df.dropna(subset=COLS)
    # keep only logically ordered answers: too cheap < cheap < expensive < too expensive
    ok = (df[COLS[0]] < df[COLS[1]]) & (df[COLS[1]] < df[COLS[2]]) & (df[COLS[2]] < df[COLS[3]])
    print(f"{len(df)} usable responses ({(~ok).sum()} dropped for illogical order)")
    return df[ok]

def curves(d):
    top = int(d[COLS[3]].max() * 1.1)
    x = np.linspace(0, top, 800)
    n = len(d)
    tc = np.array([(d[COLS[0]] >= p).mean() for p in x])    # too cheap: share who say price p is too cheap (falls)
    ch = np.array([(d[COLS[1]] >= p).mean() for p in x])    # cheap / bargain (falls)
    ex = np.array([(d[COLS[2]] <= p).mean() for p in x])    # expensive (rises)
    te = np.array([(d[COLS[3]] <= p).mean() for p in x])    # too expensive (rises)
    return x, tc, ch, ex, te

def cross(x, a, b):
    """price where curve a and curve b cross (first sign change of a - b)."""
    diff = a - b
    idx = np.where(np.diff(np.sign(diff)) != 0)[0]
    if not len(idx): return np.nan
    i = idx[0]
    t = diff[i] / (diff[i] - diff[i + 1])
    return float(x[i] + t * (x[i + 1] - x[i]))

def points(d):
    x, tc, ch, ex, te = curves(d)
    return {
        "n": len(d),
        "PMC (lowest acceptable price)": cross(x, tc, 1 - ch),
        "OPP (optimal price point)": cross(x, tc, te),
        "IPP (indifference price point)": cross(x, ch, ex),
        "PME (highest acceptable price)": cross(x, te, 1 - ex),
    }

def plot(d, title, fname):
    x, tc, ch, ex, te = curves(d)
    pts = points(d)
    fig, ax = plt.subplots(figsize=(9, 5.5))
    ax.plot(x, tc * 100, label="Too cheap", color="#4c78a8", ls="--")
    ax.plot(x, ch * 100, label="Cheap / bargain", color="#4c78a8")
    ax.plot(x, ex * 100, label="Expensive", color="#e45756")
    ax.plot(x, te * 100, label="Too expensive", color="#e45756", ls="--")
    for k, c in (("PMC (lowest acceptable price)", "#888"), ("PME (highest acceptable price)", "#888"), ("OPP (optimal price point)", "#14a37f")):
        v = pts[k]
        if not np.isnan(v): ax.axvline(v, color=c, lw=1, ls=":"); ax.text(v, 102, f"{k.split(' ')[0]} ₹{v:,.0f}", rotation=0, ha="center", fontsize=8)
    ax.set_xlabel("Price (₹)"); ax.set_ylabel("% of respondents"); ax.set_ylim(0, 108)
    ax.set_title(f"{title} (n = {pts['n']})"); ax.legend(loc="center right"); ax.grid(alpha=.25)
    fig.tight_layout(); fig.savefig(fname, dpi=200); plt.close(fig)

if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    df = load(sys.argv[1])
    rows = {"All": points(df)}; plot(df, "Van Westendorp: all respondents", "vw_curves_all.png")
    if "arm_label" in df:
        fig, axes = plt.subplots(1, 2, figsize=(15, 5.5), sharey=True)
        for ax, (arm, g) in zip(axes, df.groupby("arm_label")):
            if len(g) < 20: print(f"Arm '{arm}' has only {len(g)} responses; curves will be noisy."); 
            rows[arm] = points(g)
            x, tc, ch, ex, te = curves(g)
            for y, lab, col, ls in ((tc, "Too cheap", "#4c78a8", "--"), (ch, "Cheap / bargain", "#4c78a8", "-"), (ex, "Expensive", "#e45756", "-"), (te, "Too expensive", "#e45756", "--")):
                ax.plot(x, y * 100, label=lab, color=col, ls=ls)
            ax.set_title(f"{arm} (n = {len(g)})"); ax.set_xlabel("Price (₹)"); ax.grid(alpha=.25)
        axes[0].set_ylabel("% of respondents"); axes[0].legend()
        fig.tight_layout(); fig.savefig("vw_curves_by_arm.png", dpi=200); plt.close(fig)
    out = pd.DataFrame(rows).T
    out.to_csv("vw_summary.csv"); print(out.round(0).to_string())
    print("\nAcceptable price range = PMC to PME. OPP and IPP are the sweet spots inside it.")
