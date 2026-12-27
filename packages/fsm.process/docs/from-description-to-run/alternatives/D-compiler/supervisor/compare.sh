#!/usr/bin/env bash
# compare.sh <W a> <W b>: P6's comparison of a run and its replay.
#   events:  the driver's states, events and cells (.rec/events.jsonl), exactly (the `calls` counter, added to the
#            recording format during P5, is left out)
#   files:   every file of the run (the supervisor's files, the contracts, the parts, the expert's answers, the merged
#            model, the compiled library, the generated paths, the check logs, the engine's traces of every path:
#            states, visits, children, files, vars, instances, forms), exactly, after one normalisation: run ids
#            (uuids), ISO times, epoch-ms stamps and "<n> ms" durations
#   consoles: a hosted run's console log (logs/check/<path>.txt) shows the open forms whenever the console polled; a
#            difference there counts as display only when the path's trace (<path>.trace.json) is identical
#   engine store: merged/.home/<path>/runs/<run id>/... compared with the run id, the folder, the stamps and the
#            store commit normalised; the
#            store's git history (.git: commit hashes carry the time) and the CLI copy (_cli) left out
python3 -I - "$1" "$2" <<'PY'
import sys, os, re, json
a, b = sys.argv[1], sys.argv[2]
def evs(x):
    out = []
    for l in open(os.path.join(x, ".rec/events.jsonl")):
        if l.strip(): e = json.loads(l); e.pop("calls", None); out.append(e)
    return out
ea, eb = evs(a), evs(b)
print("events:", "identical" if ea == eb else "DIFFER", f"({len(ea)} events: {' '.join(e['state'] + '>' + e['event'] for e in ea)})")
for x, y in zip(ea, eb):
    if x != y: print("  ", x, "\n  ", y)
norm = [(re.compile(rb"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"), b"<uuid>"),
        (re.compile(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z?"), b"<time>"),
        (re.compile(rb"\d{8}T\d{9}Z-\d{6}"), b"<stamp>"), (re.compile(rb"\"commit\": \"[0-9a-f]{40}\""), b"\"commit\": <git>"), (re.compile(rb"\b1[78]\d{11}\b"), b"<epoch>"), (re.compile(rb"\d+(\.\d+)? ?ms\b"), b"<n> ms")]
def N(x):
    x = x.replace(a.encode(), b"<W>").replace(b.encode(), b"<W>")
    for r, s in norm: x = r.sub(s, x)
    return x
uuid = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
def files(root, store):
    out = {}
    for d, ds, fs in os.walk(root):
        ds[:] = [x for x in ds if x not in (".rec", "node_modules", ".git", "_cli") and (store or x != ".home")]
        for f in fs:
            k = os.path.relpath(os.path.join(d, f), root)
            if store != ("/.home/" in "/" + k): continue
            out[uuid.sub("<run>", k) if store else k] = os.path.join(d, f)
    # the store names its log files by time stamp: number them in order within their folder instead
    st = re.compile(r"\d{8}T\d{9}Z-\d{6}")
    groups = {}
    for k in sorted(out):
        if st.search(k): groups.setdefault(st.sub("<stamp>", k), []).append(k)
    for g, ks in groups.items():
        for i, k in enumerate(ks): out[g.replace("<stamp>", f"<stamp {i}>")] = out.pop(k)
    return out
for store in (False, True):
    fa, fb = files(a, store), files(b, store)
    diff, raw, consoles = [], 0, []
    for k in sorted(set(fa) | set(fb)):
        if k not in fa or k not in fb: diff.append(f"only in {'a' if k in fa else 'b'}: {k}"); continue
        x, y = open(fa[k], "rb").read(), open(fb[k], "rb").read()
        if x == y: continue
        raw += 1
        if N(x) == N(y): continue
        m = re.match(r"(.*logs/check/[^/]+)\.txt$", k)
        if m and (m.group(1) + ".trace.json") in fa and N(open(fa[m.group(1) + ".trace.json"], "rb").read()) == N(open(fb[m.group(1) + ".trace.json"], "rb").read()):
            consoles.append(k); continue
        diff.append(f"differs: {k}")
    what = "engine store (.home, run ids normalised)" if store else "files"
    traces = sum(1 for k in fa if k.endswith(".trace.json"))
    print(f"{what}: {len(fa)}{f' (with {traces} path traces)' if traces else ''}; {raw} differ byte for byte, {len(diff)} after normalising ids and times" + (f"; {len(consoles)} console logs differ in display only (their traces identical)" if consoles else ""))
    for l in diff[:40]: print("  " + l)
    if diff: bad = True
sys.exit(1 if ea != eb or "bad" in dir() else 0)
PY
