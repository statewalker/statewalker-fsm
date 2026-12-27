#!/usr/bin/env bash
# compare.sh <W a> <W b>: P6's comparison of a run and its replay.
#   events: the driver's states, events and cells (.rec/events.jsonl), exactly
#   files:  every file of the run (supervisor's files, contracts, parts, the expert's answers, the merged model, the
#           compiled library, the generated paths, the check logs and the engine's traces of every path), exactly,
#           after one normalisation: run ids (uuids), ISO times, epoch-ms stamps and "<n> ms" durations. The engine's
#           own run store (merged/.home: run folders named by run id) is left out; its traces are in logs/check.
python3 -I - "$1" "$2" <<'PY'
import sys, os, re, json
a, b = sys.argv[1], sys.argv[2]
ev = [open(os.path.join(x, ".rec/events.jsonl")).read() for x in (a, b)]
print("events:", "identical" if ev[0] == ev[1] else "DIFFER", f"({ev[0].count(chr(10))} events)")
norm = [(re.compile(rb"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"), b"<uuid>"),
        (re.compile(rb"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z?"), b"<time>"),
        (re.compile(rb"\b1[78]\d{11}\b"), b"<epoch>"), (re.compile(rb"\d+(\.\d+)? ?ms\b"), b"<n> ms")]
def files(root):
    out = {}
    for d, ds, fs in os.walk(root):
        ds[:] = [x for x in ds if x not in (".rec", ".home", "node_modules")]
        for f in fs: out[os.path.relpath(os.path.join(d, f), root)] = os.path.join(d, f)
    return out
fa, fb = files(a), files(b)
diff, raw, polls = [], 0, []
for k in sorted(set(fa) | set(fb)):
    if k not in fa or k not in fb: diff.append(f"only in {'a' if k in fa else 'b'}: {k}"); continue
    x, y = open(fa[k], "rb").read(), open(fb[k], "rb").read()
    if x == y: continue
    raw += 1
    for r, s in norm: x, y = r.sub(s, x), r.sub(s, y)
    if x != y and re.search(r"logs/check/[^/]+\.txt$", k):
        # a hosted run's console: the poll lines ("Run control: ...", the run banner) print as often as the console polled
        cl = re.compile(rb"^(Run control:.*|.*\xe2\x94\x80\xe2\x94\x80 run <uuid>.*|)$", re.M)
        if cl.sub(b"", x).replace(b"\n", b"") == cl.sub(b"", y).replace(b"\n", b""): polls.append(k); continue
    if x != y: diff.append(f"differs: {k}")
print(f"files: {len(fa)} in the run; {raw} differ byte for byte, {len(diff)} after normalising ids and times")
if polls: print(f"console logs differing only in how often the console polled (no state): {len(polls)}")
for l in diff[:40]: print("  " + l)
sys.exit(1 if diff or ev[0] != ev[1] else 0)
PY
