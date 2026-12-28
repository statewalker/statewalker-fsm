"""score.py <large-skills folder> <skill> <case> <work folder>: M1, by code. Prints {"score", "checks": {name: bool}, "notes"}."""
import json
import pathlib
import re
import subprocess
import sys

LARGE, SKILL, CASE, WORK = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3], pathlib.Path(sys.argv[4])
key = json.loads((LARGE / SKILL / "cases" / CASE / "key.json").read_text())
checks, notes = {}, {}

NEGATIVE_CYCLE = r'''
import json, random, networkx as nx
def ok(G, s):
    c = nx.find_negative_cycle(G, s)
    if len(c) < 2 or c[0] != c[-1] or not all(G.has_edge(a, b) for a, b in zip(c, c[1:])): return False
    return sum(G[a][b]["weight"] for a, b in zip(c, c[1:])) < 0
def D(edges):
    G = nx.DiGraph(); G.add_weighted_edges_from(edges); return G
def safe(f):
    try: return bool(f())
    except Exception: return False
r = {}
r["reported graph"] = safe(lambda: ok(D([(1,0,-1),(0,3,-1),(2,3,-1),(0,2,-1),(2,1,-1)]), 0))
def zero():
    try: nx.find_negative_cycle(D([(0,1,1),(1,0,-1)]), 0)
    except nx.NetworkXError: return True
    return False
r["zero-weight cycle is not negative"] = safe(zero)
r["zero cycle beside a negative one, 1"] = safe(lambda: ok(D([(0,1,0),(0,3,-1),(2,0,0),(3,0,1),(3,1,0),(3,2,-1)]), 0))
r["zero cycle beside a negative one, 2"] = safe(lambda: ok(D([(1,0,1),(0,2,-1),(1,2,1),(2,3,3),(3,1,-4),(3,5,1),(5,1,-100),(5,4,1)]), 0))
def rnd():
    R = random.Random(7); bad = 0; seen = 0
    for _ in range(400):
        n = R.randint(3, 7); G = nx.gnp_random_graph(n, R.uniform(.2, .6), seed=R.randint(0, 10**9), directed=True)
        for a, b in G.edges: G[a][b]["weight"] = R.randint(-3, 4)
        try: nx.single_source_bellman_ford_path_length(G, 0); neg = False
        except nx.NetworkXUnbounded: neg = True
        try: good = ok(G, 0) and neg
        except nx.NetworkXError: good = not neg
        except Exception: good = False
        seen += neg; bad += not good
    r["random graphs wrong"] = bad; r["random graphs with a negative cycle"] = seen
    return bad == 0
r["400 random graphs"] = safe(rnd)
print(json.dumps(r))
'''
CONNECTIVITY = r'''
import json, random, networkx as nx
from networkx.algorithms import approximation as approx
def safe(f):
    try: return bool(f())
    except Exception: return False
r = {}
r["reported graph"] = safe(lambda: approx.node_connectivity(nx.DiGraph([(0,2),(2,1)])) == 0)
r["not strongly connected"] = safe(lambda: approx.node_connectivity(nx.DiGraph([(0,1),(1,2),(2,0),(3,0)])) == 0)
r["both orders of a pair"] = safe(lambda: approx.node_connectivity(nx.DiGraph([(0,3),(1,2),(2,1),(3,0),(3,1),(3,2)])) == 0)
def loops():
    G = nx.complete_graph(5); G.add_edges_from((u, u) for u in list(G)); return approx.node_connectivity(G) == 4 == approx.node_connectivity(G.to_directed())
def multi():
    G = nx.complete_graph(5, nx.MultiGraph); G.add_edges_from(list(G.edges())); return approx.node_connectivity(G) == 4 == approx.node_connectivity(G.to_directed())
r["self-loops"] = safe(loops); r["parallel edges"] = safe(multi)
def rnd():
    R = random.Random(11); bad = 0
    for _ in range(300):
        G = nx.gnp_random_graph(R.randint(3, 7), R.uniform(.25, .7), seed=R.randint(0, 10**9), directed=True)
        bad += approx.node_connectivity(G) > nx.node_connectivity(G)
    r["random digraphs above the exact value"] = bad
    return bad == 0
r["300 random digraphs"] = safe(rnd)
print(json.dumps(r))
'''


def debugging():
    if CASE.startswith("d3"):
        return finalizer()
    repo = WORK / "repo"
    env = {"PYTHONPATH": str(repo), "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
    code = NEGATIVE_CYCLE if CASE.startswith("d1") else CONNECTIVITY
    p = subprocess.run([sys.executable, "-c", code], cwd="/", env=env, capture_output=True, text=True, timeout=300)
    got = json.loads(p.stdout) if p.stdout.strip() else {}
    for name, value in got.items():
        (checks if isinstance(value, bool) else notes)[name] = value
    # the module's tests as they were before the run
    for t in key["tests"]:
        old = subprocess.run(["git", "show", f"HEAD:{t}"], cwd=repo, capture_output=True, text=True).stdout
        f = repo / t.replace("/test_", "/test_old_")
        f.write_text(old)
        p = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", str(f)], cwd=repo, env=env, capture_output=True, text=True)
        f.unlink()
        checks["the module's old tests"] = p.returncode == 0
        diff = subprocess.run(["git", "status", "--porcelain"], cwd=repo, capture_output=True, text=True).stdout
        notes["changed"] = diff.split("\n")[:-1]
        notes["wrote a test in the module"] = t in diff
        if p.returncode:
            notes["old tests"] = p.stdout[-600:]


def finalizer():
    repo = WORK / "repo"
    env = {"PYTHONPATH": str(repo / "src"), "PATH": f"{pathlib.Path(sys.executable).parent}:/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}

    def run(file, *more):
        return subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", *more, str(file)], cwd=repo, env=env, capture_output=True, text=True, timeout=300)

    hidden = repo / "testing/test_hidden_checks.py"
    hidden.write_text((LARGE / SKILL / "cases" / CASE / "hidden_checks.py").read_text().replace('pytest_plugins = ["pytester"]\n', ""))
    names = re.findall(r"(?m)^    def (test_\w+)", hidden.read_text())
    out = run(hidden, "-rA", "-k", "TestHidden").stdout
    hidden.unlink()
    for n in names:
        checks[n.removeprefix("test_parametrized_fixture_finalizer_")] = bool(re.search(rf"^PASSED \S*::{n}$", out, re.M))
    for t in key["old"]:  # under their own names, the agent's version put back after
        f = repo / t
        now = f.read_text()
        try:
            f.write_text(subprocess.run(["git", "show", f"HEAD:{t}"], cwd=repo, capture_output=True, text=True).stdout)
            p = run(f)
        finally:
            f.write_text(now)
        checks[f"old tests of {t}"] = p.returncode == 0
        if p.returncode:
            notes[t] = p.stdout[-600:]
    notes["changed"] = subprocess.run(["git", "status", "--porcelain"], cwd=repo, capture_output=True, text=True).stdout.split("\n")[:-1]


def load(name):
    try:
        return json.loads((WORK / name).read_text())
    except (OSError, ValueError) as e:
        notes[name] = str(e)
        return {}


def verification():
    v = load("verdict.json")
    checks["the verdict"] = v.get("verdict") == key["verdict"]
    notes["verdict"] = v
    text = (WORK / "report.md").read_text() if (WORK / "report.md").exists() else ""
    checks["the report agrees with the verdict"] = bool(re.search(key["verdict"], text))


def near(a, b, rel, floor):
    return isinstance(a, (int, float)) and abs(a - b) <= max(rel * abs(b), floor)


def same_p(a, b):
    return isinstance(a, (int, float)) and (a < 0.05) == (b < 0.05)


def statistics():
    r = load("results.json")
    if CASE.startswith("s1"):
        checks["trials analysed, reaction time"] = r.get("n_trials_rt") == key["n_trials_rt"]
        checks["trials analysed, accuracy"] = r.get("n_trials_accuracy") == key["n_trials_accuracy"]
        for part, field, floor in (("rt", "estimate_ms", 1.5), ("accuracy", "estimate_logit", 0.05)):
            for name, k in key[part].items():
                g = (r.get(part) or {}).get(name) or {}
                checks[f"{part} {name}: estimate"] = near(g.get(field), k["estimate"], 0.1, floor)
                checks[f"{part} {name}: significance"] = same_p(g.get("p"), k["p"])
        for name in ("iconicity_affects_rt", "iconicity_affects_accuracy"):
            checks[name] = r.get(name) is key[name]
    else:
        for name, v in key["mean_rt"].items():
            checks[f"mean {name}"] = near((r.get("mean_rt") or {}).get(name), v, 0, 1.5)
        for name, k in key["effects"].items():
            g = (r.get("effects") or {}).get(name) or {}
            checks[f"{name}: F"] = near(g.get("F"), k["F"], 0.02, 0.02)
            checks[f"{name}: significance"] = same_p(g.get("p"), k["p"])
            if k["eta"] is not None:
                checks[f"{name}: effect size"] = near(g.get("partial_eta_sq"), k["eta"], 0, 0.012)
        for soa, v in key["congruency_effect_by_soa"].items():
            # the paper gives 89 at -100 ms, its data and its own table 96: either is right
            got = (r.get("congruency_effect_by_soa") or {}).get(soa)
            checks[f"congruency effect at {soa}"] = near(got, v, 0, 7.5 if soa in ("-100",) else 3)
        for soa, sig in key["cse_significant"].items():
            if soa in ("-50", "100"):
                # near .05: significance turns on the correction for four tests, which the skill asks for, the paper
                # did not make and the request does not settle
                notes[f"sequence effect at {soa}: p"] = (r.get("cse_by_soa_p") or {}).get(soa)
                continue
            p = (r.get("cse_by_soa_p") or {}).get(soa)
            checks[f"sequence effect at {soa}: significance"] = isinstance(p, (int, float)) and (p < 0.05) == sig
        for name in ("overall_sequence_effect", "sequence_effect_depends_on_soa"):
            checks[name] = r.get(name) is key[name]
    checks["analysis.py and report.md are there"] = all((WORK / f).exists() for f in ("analysis.py", "report.md"))
    notes["results"] = r


{"systematic-debugging": debugging, "fp-check": verification, "statistical-analysis": statistics}[SKILL]()
print(json.dumps({"score": round(sum(checks.values()) / len(checks), 3), "checks": checks, "notes": notes}))
