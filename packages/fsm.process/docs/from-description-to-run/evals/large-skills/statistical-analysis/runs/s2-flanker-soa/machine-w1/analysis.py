"""Reproduce the flanker analysis reported in report.md and write results.json.

Run:  python analysis.py
Needs data/flanker.csv and analysis/run_tests.py next to this file.

analysis/run_tests.py holds the exclusions, every planned test (A1-A12b), the
bootstrap intervals (S1) and the follow-ups of the non-significant results. This
script runs it, adds the descriptives, exclusion counts and assumption screens
that the report quotes, and writes results.json. The plots in analysis/ are not
regenerated.
"""
import json
import runpy
from pathlib import Path

import numpy as np
import pandas as pd
import pingouin as pg
from scipy import stats

HERE = Path(__file__).resolve().parent
T = runpy.run_path(str(HERE / "analysis" / "run_tests.py"))  # prints the results

raw, cells, S, main, ct = (T[k] for k in ("raw", "cells", "S", "main", "ct"))
SOAS, ALPHA = T["SOAS"], T["ALPHA"]

# ----------------------------------------------------------------- exclusions
print("## Exclusions, counted in order, each trial once\n")
remaining = pd.Series(True, index=raw.index)
for label, mask in [("first trial of a block", T["first"]), ("error", T["error"]),
                    ("follows an error", T["after_error"]), ("RT < 200 ms", raw["RT"] < 200),
                    ("RT > 1500 ms", raw["RT"] > 1500)]:
    print(f"{label}: {int((remaining & mask).sum())}")
    remaining &= ~mask
print(f"retained: {int(remaining.sum())} of {len(raw)}")
assert remaining.sum() == len(T["kept"])

# ---------------------------------------------------------------- descriptives
print("\n## Cell means (ms): M, SD, n over participants; retained trials per cell\n")
print(cells.groupby(["soa", "cong", "prev"]).agg(
    M=("rt", "mean"), SD=("rt", "std"), n=("rt", "size"),
    trials_min=("size", "min"), trials_max=("size", "max")).round(1).to_string())

# ----------------------------------------------------------- assumption screens
def screen(label, x):
    w, p = stats.shapiro(x)
    print(f"{label}: W = {w:.3f}, p = {p:.4g}, skew = {stats.skew(x, bias=False):.2f}")


print("\n## Sphericity and normality screens\n")
for key, name in [("ce", "A1"), ("cse", "A4"), ("rt", "A7"), ("prevd", "A8")]:
    m = S[key]
    spher = pg.sphericity(m)
    print(f"{name} Mauchly W = {spher.W:.3f}, p = {spher.pval:.4g}")
    resid = m.sub(m.mean(axis=1), axis=0)
    resid = resid - resid.mean(axis=0)
    for s in SOAS:
        screen(f"{name} residuals at SOA {s}", resid[s])
for name, key in [("A3", "cse"), ("A5", "ce"), ("A6", "prevd")]:
    screen(f"{name} score averaged over SOA", S[key].mean(axis=1))
for k, (a, b) in T["pairs"].items():
    screen(f"{k} difference", S["ce"][a] - S["ce"][b])
for k, s in zip(["A2a", "A2b", "A2c", "A2d"], SOAS):
    screen(f"{k} congruency effect", S["ce"][s])
for k, s in T["csek"].items():
    screen(f"{k} CSE", S["cse"][s])

# ---------------------------------------------------------------- results.json
mean_cse = float(S["cse"].mean(axis=1).mean())
results = {
    "mean_rt": {"congruent": float(S["rt_con"].mean(axis=1).mean()),
                "incongruent": float(S["rt_inc"].mean(axis=1).mean())},
    "effects": {name: {"F": float(e["F"]), "p": float(e["p"]), "partial_eta_sq": float(e["np2"])}
                for name, e in main.items()},  # p is GG-corrected for effects with SOA
    "congruency_effect_by_soa": {str(s): float(S["ce"][s].mean()) for s in SOAS},
    "cse_by_soa_p": {str(s): float(ct[k]["p_holm"]) for k, s in T["csek"].items()},  # Holm over 4
    "overall_sequence_effect": bool(main["cong*prev"]["p"] < ALPHA and mean_cse > 0),
    "sequence_effect_depends_on_soa": bool(main["cong*prev*soa"]["p"] < ALPHA),
}
(HERE / "results.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
print("\n## results.json\n")
print(json.dumps(results, indent=2))
print(f"\nA11 exact p = {stats.wilcoxon(np.asarray(S['cse'].mean(axis=1)), method='exact').pvalue:.6f}")
