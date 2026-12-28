"""Iconicity and visual lexical decision (BP). Run from this folder: python analysis.py
Writes results.json, diagnostics.png and prints every number used in report.md."""
import json, os, sys, warnings
os.environ["OMP_NUM_THREADS"] = os.environ["OPENBLAS_NUM_THREADS"] = "1"
from multiprocessing import Pool
from pathlib import Path
import numpy as np, pandas as pd, scipy, statsmodels, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy import linalg, optimize, sparse, stats
import statsmodels.api as sm
import statsmodels.formula.api as smf
from statsmodels.stats.outliers_influence import variance_inflation_factor

HERE = Path(__file__).resolve().parent
NAMES = ["length", "frequency", "distance", "iconicity"]
COLS = dict(zip(NAMES, ["ort_nlet", "freq_corp_log", "ort_neig_dl", "icon_m"]))
warnings.filterwarnings("ignore")


# ---------- registered exclusions ----------
def prepare(d, correct_only, sd_cut=2.5, verbose=False):
    steps = [("all", len(d))]
    if correct_only:
        d = d[d.answer == 1]; steps.append(("correct only", len(d)))
    d = d[(d.rt >= .2) & (d.rt <= 3.0)]; steps.append(("200-3000 ms", len(d)))
    if sd_cut:
        g = d.groupby("participant").rt
        d = d[(d.rt - g.transform("mean")).abs() <= sd_cut * g.transform("std")]
        steps.append((f"{sd_cut} SD", len(d)))
    d = d.copy()
    for n, c in COLS.items():
        d[n] = (d[c] - d[c].mean()) / d[c].std()
    d["rt_ms"] = d.rt * 1000
    if verbose: print(steps)
    return d


def design(d, fixed, slopes):
    """X, and Z = participant intercept+slopes blocks then word intercepts."""
    X = np.column_stack([np.ones(len(d))] + [d[f] for f in fixed])
    S = np.column_stack([np.ones(len(d))] + [d[f] for f in slopes])
    p = pd.factorize(d.participant)[0]; w = pd.factorize(d.word)[0]
    P = np.eye(p.max() + 1)[p]; W = np.eye(w.max() + 1)[w]
    Z = np.hstack([(P[:, :, None] * S[:, None, :]).reshape(len(d), -1), W])
    return X, Z, P.shape[1], S.shape[1], W.shape[1]


def lam(theta, np_, k, nw, corr):
    L = np.zeros((k, k))
    if corr:
        L[np.tril_indices(k)] = theta[:-1]
    else:
        L[np.diag_indices(k)] = theta[:-1]
    return linalg.block_diag(np.kron(np.eye(np_), L), theta[-1] * np.eye(nw))


def theta0(k, corr):
    if corr:
        i, j = np.tril_indices(k); t = np.where(i == j, .2, 0.)
        b = [(0, None) if a == c else (None, None) for a, c in zip(i, j)]
    else:
        t = np.full(k, .2); b = [(0, None)] * k
    return np.r_[t, .3], b + [(0, None)]


# ---------- linear mixed model (REML) with Satterthwaite df ----------
def lmm(d, y, fixed, slopes, corr=True):
    X, Z, np_, k, nw = design(d, fixed, slopes)
    y = d[y].to_numpy(); n, px = X.shape; q = Z.shape[1]
    ZZ, ZX, Zy, XX, Xy, yy = Z.T @ Z, Z.T @ X, Z.T @ y, X.T @ X, X.T @ y, y @ y

    def pls(theta):
        L = lam(theta, np_, k, nw, corr)
        C = linalg.cholesky(L.T @ ZZ @ L + np.eye(q), lower=True)
        a = linalg.solve_triangular(C, L.T @ ZX, lower=True)
        c = linalg.solve_triangular(C, L.T @ Zy, lower=True)
        R = XX - a.T @ a; r = Xy - a.T @ c
        beta = np.linalg.solve(R, r)
        rss = yy - c @ c - beta @ r
        return rss, beta, R, 2 * np.log(np.diag(C)).sum() + np.linalg.slogdet(R)[1]

    def profiled(theta):
        rss, _, _, ld = pls(theta)
        return ld + (n - px) * np.log(rss)

    t0, bounds = theta0(k, corr)
    opt = optimize.minimize(profiled, t0, bounds=bounds, method="L-BFGS-B",
                            options={"ftol": 1e-12, "gtol": 1e-7, "maxfun": 100000})
    th = opt.x
    rss, beta, R, _ = pls(th); sigma = np.sqrt(rss / (n - px))
    V = sigma**2 * np.linalg.inv(R)

    def dev(v):  # unprofiled REML deviance in (theta, sigma)
        rss_, _, _, ld = pls(v[:-1])
        return ld + (n - px) * np.log(v[-1]**2) + rss_ / v[-1]**2

    def vbeta(v):
        return np.diag(v[-1]**2 * np.linalg.inv(pls(v[:-1])[2]))

    v = np.r_[th, sigma]
    h = 1e-3 * np.maximum(np.abs(v), .1); E = np.diag(h); m = len(v)
    H = np.array([[(dev(v+E[i]+E[j]) - dev(v+E[i]-E[j]) - dev(v-E[i]+E[j]) + dev(v-E[i]-E[j]))
                   / (4*h[i]*h[j]) for j in range(m)] for i in range(m)])
    G = np.array([(vbeta(v+E[i]) - vbeta(v-E[i])) / (2*h[i]) for i in range(m)])
    ev, U = np.linalg.eigh((H + H.T) / 2)
    keep = ev > 1e-8 * ev.max()
    A = 2 * (U[:, keep] / ev[keep]) @ U[:, keep].T
    df = 2 * np.diag(V)**2 / np.einsum("ij,ik,kj->j", G, A, G)
    se = np.sqrt(np.diag(V)); t = beta / se
    tab = pd.DataFrame({"est": beta, "se": se, "df": df, "stat": t,
                        "p": 2*stats.t.sf(np.abs(t), df),
                        "lo": beta - stats.t.ppf(.975, df)*se,
                        "hi": beta + stats.t.ppf(.975, df)*se}, index=["intercept"] + fixed)
    L = lam(th, np_, k, nw, corr)
    b = L @ np.linalg.solve(L.T @ ZZ @ L + np.eye(q), L.T @ (Zy - ZX @ beta))
    fitted = X @ beta + Z @ b
    Sp = sigma**2 * (L[:k, :k] @ L[:k, :k].T); sd = np.sqrt(np.diag(Sp))
    info = {"sigma": sigma, "sd_word": sigma*th[-1], "sd_participant": sd,
            "corr_participant": Sp / np.outer(sd, sd), "converged": opt.success,
            "min_hessian_eig": ev.min(), "resid": y - fitted, "fitted": fitted}
    return tab, info


# ---------- logistic mixed model (Laplace approximation, as glmer nAGQ=1) ----------
class GLMM:
    def __init__(self, d, fixed, slopes, corr=False):
        self.X, self.Z, *self.dim = design(d, fixed, slopes)
        self.corr, self.names = corr, ["intercept"] + fixed
        self.y = d.answer.to_numpy(float)
        self.Zs = sparse.csr_matrix(self.Z)

    def dev(self, par, y):
        px = self.X.shape[1]; beta, th = par[:px], par[px:]
        A = (self.Zs @ sparse.csr_matrix(lam(th, *self.dim, self.corr))).tocsr(); At = A.T.tocsr()
        off = self.X @ beta
        def hess(mu):
            return (At @ A.multiply((mu*(1-mu))[:, None])).toarray() + np.eye(A.shape[1])
        u = np.zeros(A.shape[1])
        def obj(u):
            eta = off + A @ u
            return -2*np.sum(y*eta - np.logaddexp(0, eta)) + u @ u
        f = obj(u)
        for _ in range(50):
            mu = scipy.special.expit(off + A @ u)
            cf = linalg.cho_factor(hess(mu))
            g = At @ (y - mu) - u
            step = linalg.cho_solve(cf, g); s = 1.
            while obj(u + s*step) > f + 1e-10 and s > 1e-4: s /= 2
            u = u + s*step; fn = obj(u)
            done = abs(f - fn) < 1e-9; f = fn
            if done: break
        mu = scipy.special.expit(off + A @ u)
        return f + 2*np.log(np.diag(linalg.cholesky(hess(mu)))).sum()

    def fit(self, y=None, se=True, fix_zero=None, start=None):
        y = self.y if y is None else y
        px = self.X.shape[1]
        t0, tb = theta0(self.dim[1], self.corr)
        b0 = np.zeros(px); b0[0] = 3.5
        x0 = np.r_[b0, t0] if start is None else start.copy()
        bounds = [(None, None)]*px + tb
        if fix_zero is not None:
            bounds[fix_zero] = (0, 0); x0[fix_zero] = 0
        opt = optimize.minimize(self.dev, x0, args=(y,), bounds=bounds, method="L-BFGS-B",
                                options={"ftol": 1e-10, "gtol": 1e-5, "maxfun": 100000})
        x = opt.x
        if not se: return opt
        h = 1e-3; m = len(x)
        free = [i for i in range(m) if i < px or x[i] > 1e-3 or (bounds[i][0] is None)]
        E = np.eye(m)*h; f = lambda v: self.dev(v, y)
        H = np.array([[(f(x+E[i]+E[j]) - f(x+E[i]-E[j]) - f(x-E[i]+E[j]) + f(x-E[i]-E[j]))/(4*h*h)
                       for j in free] for i in free])
        V = 2*np.linalg.inv(H)
        b = x[:px]; s = np.sqrt(np.diag(V)[:px]); z = b/s
        tab = pd.DataFrame({"est": b, "se": s, "stat": z, "p": 2*stats.norm.sf(abs(z)),
                            "lo": b-1.96*s, "hi": b+1.96*s,
                            "OR": np.exp(b), "OR_lo": np.exp(b-1.96*s), "OR_hi": np.exp(b+1.96*s)},
                           index=self.names)
        return tab, x, opt


_SIM = {}


def _init(gm, null):
    _SIM.update(gm=gm, null=null)


def _one(seed):
    """One data set simulated with a zero iconicity effect; returns the LRT statistic."""
    gm, null = _SIM["gm"], _SIM["null"]
    rng = np.random.default_rng(seed)
    Lm = gm.Z @ lam(null[5:], *gm.dim, gm.corr)
    eta = gm.X @ null[:5] + Lm @ rng.standard_normal(Lm.shape[1])
    ys = (rng.random(len(eta)) < scipy.special.expit(eta)).astype(float)
    o = gm.fit(y=ys, se=False, start=null)
    r = gm.fit(y=ys, se=False, start=o.x, fix_zero=4)
    return max(r.fun - o.fun, 0)


def show(title, tab):
    print(f"\n### {title}\n{tab.round(5).to_string()}")


def main():
    raw = pd.read_csv(HERE / "data" / "trials.csv")
    print("versions", sys.version.split()[0], np.__version__, pd.__version__, scipy.__version__, statsmodels.__version__)
    print("missing", int(raw.isna().sum().sum()), "dup", int(raw.duplicated(["participant", "word"]).sum()))
    rt = prepare(raw, True, verbose=True)
    acc = prepare(raw, False, verbose=True)
    print("errors analysed", int((acc.answer == 0).sum()), "accuracy", acc.answer.mean())
    print("RT", rt.rt_ms.agg(["mean", "median", "std", "skew"]).to_dict())
    words = raw.groupby("word").first()
    print(words[list(COLS.values())].describe().T, words[list(COLS.values())].corr().round(2))
    print("VIF", {n: round(variance_inflation_factor(sm.add_constant(words[list(COLS.values())]).values, i+1), 2) for i, n in enumerate(NAMES)})
    for name, g in [("cond", "cond")]:
        print(rt.groupby(g).rt_ms.agg(["count", "mean", "std", "median"]))
        print(acc.groupby(g).answer.agg(["count", "mean"]))
    pm = rt.groupby("participant").rt_ms.mean(); pa = acc.groupby("participant").answer.mean()
    print("participant means", pm.agg(["mean", "std", "min", "max"]).to_dict(), pa.agg(["mean", "std", "min", "max"]).to_dict())

    # ---- primary models ----
    T, info = lmm(rt, "rt_ms", NAMES, NAMES)
    show("PRIMARY RT LMM (ms)", T)
    print({k: v for k, v in info.items() if k not in ("resid", "fitted")})
    gm = GLMM(acc, NAMES, NAMES)
    A, x, opt = gm.fit()
    show("PRIMARY accuracy GLMM (logit)", A)
    print("SDs participant (int, slopes), word:", x[5:], opt.success)
    red = gm.fit(se=False, fix_zero=4, start=x)
    lrt = max(red.fun - opt.fun, 0)
    print("accuracy iconicity LRT chi2(1)", lrt, stats.chi2.sf(lrt, 1))

    res = {"n_trials_rt": len(rt), "n_trials_accuracy": len(acc),
           "rt": {n: {"estimate_ms": float(T.est[n]), "p": float(T.p[n])} for n in NAMES},
           "accuracy": {n: {"estimate_logit": float(A.est[n]), "p": float(A.p[n])} for n in NAMES},
           "iconicity_affects_rt": bool(T.p["iconicity"] < .05),
           "iconicity_affects_accuracy": bool(A.p["iconicity"] < .05)}
    (HERE / "results.json").write_text(json.dumps(res, indent=2))

    print("\nMDE 80% power: RT ms", 2.8*T.se["iconicity"], "logit", 2.8*A.se["iconicity"])

    # ---- sensitivity analyses (not registered) ----
    out = []
    def add(label, tab, term="iconicity"):
        r = tab.loc[term]; out.append((label, term, r.est, r.lo, r.hi, r.p))
    for label, d_, f, sl, corr in [
            ("intercepts only", rt, NAMES, [], True),
            ("no SD trim", prepare(raw, True, None), NAMES, NAMES, True),
            ("+ trial number", rt.assign(trial=(rt.trial_n-rt.trial_n.mean())/rt.trial_n.std()), NAMES+["trial"], NAMES, True),
            ("without onomatopoeia", prepare(raw[raw.cond != "onom"], True), NAMES, NAMES, True)]:
        add("RT ms: " + label, lmm(d_, "rt_ms", f, sl, corr)[0])
    rt["logrt"] = np.log(rt.rt_ms); rt["invrt"] = -1000/rt.rt_ms
    for y in ["logrt", "invrt"]:
        t, i = lmm(rt, y, NAMES, NAMES); show("RT " + y, t)
        print("resid skew", stats.skew(i["resid"]))
    rt["high"] = (rt.icon_m > 4.5).astype(float)
    add("RT ms: rating split at 4.5", lmm(rt, "rt_ms", NAMES[:3]+["high"], NAMES[:3]+["high"])[0], "high")
    for d_ in (rt, acc):
        d_["onom"] = (d_.cond == "onom").astype(float); d_["icon"] = (d_.cond == "icon").astype(float)
    cf = NAMES[:3] + ["onom", "icon"]
    t = lmm(rt, "rt_ms", cf, cf)[0]; show("EXPLORATORY RT by word type (ref nicon)", t)
    a = GLMM(acc, cf, cf).fit()[0]; show("EXPLORATORY accuracy by word type (ref nicon)", a)
    for label, d_, sl in [("intercepts only", acc, []),
                          ("no SD trim", prepare(raw, False, None), NAMES),
                          ("without onomatopoeia", prepare(raw[raw.cond != "onom"], False), NAMES)]:
        add("acc logit: " + label, GLMM(d_, NAMES, sl).fit()[0])
    acc["high"] = (acc.icon_m > 4.5).astype(float)
    add("acc logit: rating split at 4.5", GLMM(acc, NAMES[:3]+["high"], NAMES[:3]+["high"]).fit()[0], "high")

    # by-word aggregates (words as the sampling unit, HC3)
    for y, d_, label in [("rt_ms", rt, "RT ms: by-word OLS HC3"), ("answer", acc, "acc proportion: by-word OLS HC3")]:
        it = d_.groupby("word")[[y] + NAMES].mean()
        m = smf.ols(f"{y} ~ " + " + ".join(NAMES), it).fit(cov_type="HC3")
        ci = m.conf_int().loc["iconicity"]
        out.append((label, "iconicity", m.params["iconicity"], ci[0], ci[1], m.pvalues["iconicity"]))
    g = smf.gee("answer ~ " + " + ".join(NAMES), "word", acc, family=sm.families.Binomial(),
                cov_struct=sm.cov_struct.Exchangeable()).fit()
    ci = g.conf_int().loc["iconicity"]
    out.append(("acc logit: GEE clustered by word", "iconicity", g.params["iconicity"], ci[0], ci[1], g.pvalues["iconicity"]))
    show("SENSITIVITY", pd.DataFrame(out, columns=["analysis", "term", "est", "lo", "hi", "p"]).set_index("analysis"))

    # cross-check of the LMM code against statsmodels (word + participant intercepts)
    s = smf.mixedlm("rt_ms ~ " + " + ".join(NAMES), rt, groups=np.ones(len(rt)), re_formula="0",
                    vc_formula={"p": "0+C(participant)", "w": "0+C(word)"}).fit()
    mine = lmm(rt, "rt_ms", NAMES, [])[0]
    print("\ncross-check statsmodels vs own\n", pd.DataFrame({"sm": s.fe_params.values, "sm_se": s.bse_fe.values,
          "own": mine.est.values, "own_se": mine.se.values}, index=mine.index))

    # null simulation for the accuracy test: iconicity slope set to 0, random effects redrawn
    null = x.copy(); null[4] = 0
    with Pool(4, initializer=_init, initargs=(gm, null)) as pool:
        z = np.array(pool.map(_one, range(100)))
    print("simulated null LRT: P(reject at .05)", np.mean(z > 3.84), "bootstrap p", (1+np.sum(z >= lrt))/(1+len(z)))

    # ---- the statistical-analysis skill's assumption screens ----
    helper = HERE / ".claude" / "skills" / "statistical-analysis" / "scripts"
    if helper.exists():
        sys.path.append(str(helper))
        from assumption_checks import check_normality, check_regression_diagnostics
        print("\nLMM residual normality:", check_normality(info["resid"], "RT residuals", plot=False)["interpretation"])
        for y, d_ in [("rt_ms", rt), ("answer", acc)]:
            it = d_.groupby("word")[[y] + NAMES].mean()
            diag = check_regression_diagnostics(sm.OLS(it[y], sm.add_constant(it[NAMES])).fit(), plot=False)
            print("by-word OLS", y, diag["interpretation"], diag["vif"], sep="\n")

    # accuracy exclusions if the 2.5 SD bounds came from correct trials only
    w_ = raw[(raw.rt >= .2) & (raw.rt <= 3)]
    g_ = w_[w_.answer == 1].groupby("participant").rt
    alt = w_[(w_.rt - w_.participant.map(g_.mean())).abs() <= 2.5 * w_.participant.map(g_.std())].copy()
    for n, c in COLS.items():
        alt[n] = (alt[c] - alt[c].mean()) / alt[c].std()
    t = GLMM(alt, NAMES, NAMES).fit()[0]
    print("alternative accuracy trim: n", len(alt), "errors", int((alt.answer == 0).sum()), t.loc["iconicity"].to_dict())

    # ---- diagnostics figure ----
    blue = "#2a78d6"
    fig, ax = plt.subplots(2, 3, figsize=(12, 7))
    ax[0, 0].hist(rt.rt_ms, 60, color=blue); ax[0, 0].set(title="Analysed correct RTs", xlabel="ms")
    ax[0, 1].hist(words.icon_m, 30, color=blue); ax[0, 1].set(title="Iconicity rating (120 words)", xlabel="rating")
    stats.probplot(info["resid"], plot=ax[0, 2]); ax[0, 2].set_title("RT model residuals, Q-Q")
    ax[0, 2].lines[0].set(color=blue, markersize=2); ax[0, 2].lines[1].set(color="#777")
    ax[1, 0].scatter(info["fitted"], info["resid"], s=3, alpha=.3, color=blue); ax[1, 0].set(title="Residuals vs fitted", xlabel="fitted ms", ylabel="residual ms")
    for a_, d_, y, lab in [(ax[1, 1], rt, "rt_ms", "Mean correct RT by word (ms)"), (ax[1, 2], acc, "answer", "Proportion correct by word")]:
        it = d_.groupby("word")[[y, "icon_m"]].mean()
        a_.scatter(it.icon_m, it[y], s=18, color=blue, alpha=.7); a_.set(title=lab, xlabel="iconicity rating")
    for a_ in ax.flat: a_.spines[["top", "right"]].set_visible(False)
    plt.tight_layout(); plt.savefig(HERE / "diagnostics.png", dpi=130)


if __name__ == "__main__":
    main()
