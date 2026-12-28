"""Flanker analysis: SOA x congruency x previous congruency. Run: python analysis.py"""
import json, sys, itertools
from pathlib import Path
import numpy as np, pandas as pd, scipy, statsmodels, pingouin as pg
from scipy import stats, optimize
from statsmodels.stats.anova import AnovaRM
from statsmodels.stats.multitest import multipletests
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent
sys.path.append(str(ROOT / ".claude/skills/statistical-analysis/scripts"))
try:
    from assumption_checks import check_normality, detect_outliers
except ImportError:
    check_normality = detect_outliers = None
SOAS = [-100, -50, 0, 100]

d = pd.read_csv(ROOT / "data/flanker.csv").sort_values(["Participant", "Trial Number"])
d["block"] = (d["Trial Number"] - 1) // 120 + 1
assert not d.isna().any().any() and (d.groupby(["Participant", "block"]).SOA.nunique() == 1).all()
g = d.groupby("Participant")           # "previous" from the full record
d["prev"] = g.Congruency.shift()
d["prev_acc"] = g.Accuracy.shift()

# exclusions, counted sequentially
keep = pd.Series(True, index=d.index); flow = {}
for name, bad in [("first trial of block", (d["Trial Number"] - 1) % 120 == 0),
                  ("error trial", d.Accuracy != 1), ("after an error", d.prev_acc == 0),
                  ("RT < 200", d.RT < 200), ("RT > 1500", d.RT > 1500)]:
    flow[name] = int((keep & bad).sum()); keep &= ~bad
a = d[keep].copy(); a["prev"] = a.prev.astype(int)
print("flow", flow, "kept", len(a), "of", len(d))
cells = a.groupby(["Participant", "Congruency", "prev", "SOA"]).RT.agg(["mean", "size"])
counts = cells["size"]
print("trials per cell: min", counts.min(), "median", counts.median(), "n cells", len(counts))

def array(tab):                       # participants x cong x prev x soa
    ids = sorted(tab.index.get_level_values(0).unique())
    idx = pd.MultiIndex.from_product([ids, [1, 0], [1, 0], SOAS])
    v = tab["mean"].reindex(idx); assert v.notna().all()
    return v.to_numpy().reshape(len(ids), 2, 2, 4), ids
Y, ids = array(cells)

def helmert(k):                       # orthonormal contrasts, k x (k-1)
    q, _ = np.linalg.qr(np.column_stack([np.ones(k), np.eye(k)[:, :k-1]])); return q[:, 1:]

def np2_ci(F, df1, df2):              # 95% CI from noncentral F
    def ncp(p):
        f = lambda l: stats.ncf.cdf(F, df1, df2, l) - p
        if stats.f.cdf(F, df1, df2) < p: return 0.0
        return optimize.brentq(f, 1e-9, max(50, 5 * F * df1 + 200))
    return [l / (l + df1 + df2 + 1) for l in (ncp(.975), ncp(.025))]

def anova(Y):
    n = len(Y); out = {}
    facs = {"cong": 0, "prev": 1, "soa": 2}; lv = [2, 2, 4]
    for r in (1, 2, 3):
        for combo in itertools.combinations(facs, r):
            M = np.ones((1, 1))
            for f, k in zip(facs, lv):
                M = np.kron(M, helmert(k) if f in combo else np.ones((k, 1)) / np.sqrt(k))
            X = Y.reshape(n, -1) @ M
            df1 = X.shape[1]; df2 = df1 * (n - 1)
            ssh = n * np.sum(X.mean(0) ** 2); sse = np.sum((X - X.mean(0)) ** 2)
            F = (ssh / df1) / (sse / df2)
            S = np.atleast_2d(np.cov(X, rowvar=False))
            eps = np.trace(S) ** 2 / (df1 * np.trace(S @ S))
            out["*".join(combo)] = dict(F=F, df1=df1, df2=df2, eps=eps,
                p_uncorrected=stats.f.sf(F, df1, df2), p=stats.f.sf(F, df1 * eps, df2 * eps),
                partial_eta_sq=ssh / (ssh + sse), ci=np2_ci(F, df1, df2))
    return out
res = anova(Y)
# cross-check against statsmodels
chk = AnovaRM(cells.reset_index(), "mean", "Participant", within=["Congruency", "prev", "SOA"]).fit().anova_table
ren = {"Congruency": "cong", "prev": "prev", "SOA": "soa"}
for i, row in chk.iterrows():
    key = "*".join(ren[x] for x in i.split(":"))
    assert np.isclose(row["F Value"], res[key]["F"]), key
print(pd.DataFrame(res).T.to_string())

def summ(x):
    n = len(x); m = x.mean(); sd = x.std(ddof=1); h = stats.t.ppf(.975, n - 1) * sd / np.sqrt(n)
    t, p = stats.ttest_1samp(x, 0)
    return dict(mean=m, sd=sd, lo=m - h, hi=m + h, t=t, p=p, dz=m / sd,
                w_p=stats.wilcoxon(x).pvalue, positive=int((x > 0).sum()))

ce = Y[:, 1] - Y[:, 0]                # incongruent - congruent: n x prev x soa
cse = ce[:, 0] - ce[:, 1]             # after congruent - after incongruent: n x soa
ce_soa = ce.mean(1)
def table(mat, labels, holm=True):
    t = pd.DataFrame([summ(mat[:, j]) for j in range(mat.shape[1])], index=labels)
    if holm: t["p_holm"] = multipletests(t.p, method="holm")[1]
    return t
T_ce = table(ce_soa, SOAS); T_cse = table(cse, SOAS)
pairs = list(itertools.combinations(range(4), 2)); lab = [f"{SOAS[i]} vs {SOAS[j]}" for i, j in pairs]
T_ce_pairs = table(np.column_stack([ce_soa[:, i] - ce_soa[:, j] for i, j in pairs]), lab)
T_cse_pairs = table(np.column_stack([cse[:, i] - cse[:, j] for i, j in pairs]), lab)
T_cse_all = table(cse.mean(1)[:, None], ["overall"], holm=False)
T_prev = table(ce.mean(2), ["after congruent", "after incongruent"], holm=False)
for n_, t in [("CE by SOA", T_ce), ("CE pairs", T_ce_pairs), ("CSE by SOA", T_cse),
              ("CSE pairs", T_cse_pairs), ("CSE overall", T_cse_all), ("CE by previous", T_prev)]:
    print("\n" + n_); print(t.to_string())

desc = pd.DataFrame(Y.reshape(len(Y), -1), columns=pd.MultiIndex.from_product(
    [["con", "inc"], ["prevcon", "previnc"], SOAS])).agg(["mean", "std", "median"]).T
print(desc.round(1).to_string())
mean_rt = {"congruent": Y[:, 0].mean(), "incongruent": Y[:, 1].mean()}
print("mean_rt", mean_rt)

# assumption screens on the contrasts that carry the conclusions
screens = {f"CE {s}": ce_soa[:, j] for j, s in enumerate(SOAS)}
screens |= {f"CSE {s}": cse[:, j] for j, s in enumerate(SOAS)} | {"CSE overall": cse.mean(1)}
if check_normality:
    for k, x in screens.items():
        r = check_normality(x, name=k, plot=False); o = detect_outliers(x, plot=False)
        print(k, r["interpretation"], "IQR outliers:",
              [ids[i] for i in np.where(np.abs(stats.zscore(x)) > 3)[0]], "(|z|>3);", o.get("n_outliers"))

# smallest effect detectable with 80% power (dz, two-sided), and in ms
from statsmodels.stats.power import TTestPower
dz80 = TTestPower().solve_power(effect_size=None, nobs=len(Y), alpha=.05, power=.8)
print("dz80", dz80, "CSE overall ms", dz80 * cse.mean(1).std(ddof=1),
      "CSE pair ms", (dz80 * T_cse_pairs.sd).round(1).tolist())

# sensitivity (not in the plan): participant 35; cell medians
def brief(Y2, label):
    r = anova(Y2); c = Y2[:, 1] - Y2[:, 0]; k = c[:, 0] - c[:, 1]
    print("\nSENSITIVITY", label)
    for e, v in r.items(): print(f"  {e}: F={v['F']:.2f} p={v['p']:.3g} np2={v['partial_eta_sq']:.3f}")
    print("  CE by SOA", c.mean(1).mean(0).round(1), "CSE", k.mean(0).round(1), "overall", summ(k.mean(1)))
    print("  CSE by SOA holm p", multipletests([summ(k[:, j])["p"] for j in range(4)], method="holm")[1])
brief(Y[[i != 35 for i in ids]], "without participant 35")
med = a.groupby(["Participant", "Congruency", "prev", "SOA"]).RT.agg(mean="median")
brief(array(med)[0], "cell medians")
blk = d.groupby(["Participant", "block"]).agg(SOA=("SOA", "first"), acc=("Accuracy", "mean"), slow=("RT", lambda x: (x > 1500).sum()))
print(blk.loc[35])
print("P35 kept per cell min", counts.loc[35].min(), "share of all exclusions", int((~keep & (d.Participant == 35)).sum()), int((~keep).sum()))
print("block order by SOA (mean block no.)", d.groupby("SOA").block.mean().to_dict())

json.dump({"mean_rt": mean_rt,
  "effects": {k: {x: float(v[x]) for x in ("F", "p", "partial_eta_sq")} for k, v in res.items()},
  "congruency_effect_by_soa": {str(s): float(T_ce["mean"][s]) for s in SOAS},
  "cse_by_soa_p": {str(s): float(T_cse.p_holm[s]) for s in SOAS},
  "overall_sequence_effect": bool(res["cong*prev"]["p"] < .05),
  "sequence_effect_depends_on_soa": bool(res["cong*prev*soa"]["p"] < .05)},
  open(ROOT / "results.json", "w"), indent=2)

# figure: per-participant values and means with 95% CI
fig, ax = plt.subplots(1, 2, figsize=(10, 4.2), facecolor="#fcfcfb")
x = np.arange(4); rng = np.random.default_rng(1)
for a_, mat, title in [(ax[0], ce_soa, "Congruency effect (incongruent − congruent)"),
                       (ax[1], cse, "Sequence effect (after con. − after incon.)")]:
    a_.set_facecolor("#fcfcfb")
    for j in range(4):
        a_.plot(j + rng.uniform(-.1, .1, len(mat)), mat[:, j], "o", ms=3.5, color="#898781", alpha=.55, mew=0)
    t = table(mat, SOAS, holm=False)
    a_.errorbar(x, t["mean"], yerr=[t["mean"] - t.lo, t.hi - t["mean"]], fmt="o-", color="#2a78d6", lw=2, ms=8, capsize=4)
    a_.axhline(0, color="#c3c2b7", lw=1, zorder=0); a_.set_xticks(x, SOAS); a_.set_xlabel("SOA (ms)")
    a_.set_title(title, fontsize=10); a_.spines[["top", "right"]].set_visible(False)
ax[0].set_ylabel("ms (grey: participants; blue: mean, 95% CI)")
plt.tight_layout(); plt.savefig(ROOT / "figure.png", dpi=150)
print("versions", pd.__version__, np.__version__, scipy.__version__, statsmodels.__version__, pg.__version__)

q = pd.DataFrame(ce_soa, index=ids, columns=SOAS)
print("CE median by SOA", q.median().round(1).to_dict(), "\nparticipants with CE>50 at SOA 100", q[100][q[100] > 50].round(1).to_dict())
print("SOA marginal mean RT", dict(zip(SOAS, Y.mean((0, 1, 2)).round(1))))
