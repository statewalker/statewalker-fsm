"""table.py: from $SCRATCH/runs, the tables of the README: one line a run, then the stages of each run.
A machine's stage is a state: visits, cost and time from the engine's records. A flat run's stage is a step of the
judge's list: its cost and time are the share of the record's items between `from` and `to`, an estimate."""
import collections
import json
import os
import pathlib

S = pathlib.Path(os.environ["SCRATCH"])


def lines(path):
    for line in path.read_text().splitlines():
        try:
            yield json.loads(line)
        except ValueError:
            pass


def seconds(stamp):
    return int(stamp[9:11]) * 3600 + int(stamp[11:13]) * 60 + int(stamp[13:15])


def machine(run):
    """state -> calls, usd, sec, sent back; the time of a call runs from the record before it."""
    rows = collections.OrderedDict()
    events = sorted((e for f in run.glob("home/runs/*/instances/*/log/*.jsonl") for e in lines(f) if e.get("type") in ("step", "agent")), key=lambda e: e["stamp"])
    last = None
    for e in events:
        if e["type"] == "agent":
            r = rows.setdefault(e["state"], {"calls": 0, "usd": 0, "sec": 0, "revised": 0, "failed": 0})
            r["calls"] += 1
            r["usd"] += e.get("usage", {}).get("costUsd", 0)
            r["sec"] += (seconds(e["stamp"]) - last) % 86400 if last is not None else 0
        elif e["event"] in ("revise", "checkFailed", "failed") and e.get("from"):
            r = rows.get(e["from"][-1])
            if r:
                r["revised" if e["event"] == "revise" else "failed"] += 1
        last = seconds(e["stamp"])
    return rows


print("| case | side | closeness | steps done | rules broken | cost | time, s | calls | end |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
runs = sorted(p.parent for p in (S / "runs").glob("*/*/metrics.json"))
for run in runs:
    m = json.loads((run / "metrics.json").read_text())
    j = json.loads((run / "judged.json").read_text()) if (run / "judged.json").exists() else None
    st = j and j["steps"]
    print(f"| {m['case']} | {m['side']} {m['rep']} | {j and j['score']} | {st and st['done']} / {st and st['of']} | {j and j['rulesBroken']} | ${m['usd']:.2f} | {m['sec']} | {m['calls']} | {m['end']} |")
print()
for run in runs:
    m = json.loads((run / "metrics.json").read_text())
    print(f"\n{m['case']} {m['side']} {m['rep']}")
    if m["side"] == "machine":
        for s, r in machine(run).items():
            print(f"  {s:26} calls {r['calls']} sent back {r['revised']} failed {r['failed']} ${r['usd']:.3f} {r['sec']} s")
    elif m["side"] == "ondemand":
        for r in m["stages"]:
            print(f"  {r['stage']:26} attempts {r['attempts']} opened {r['opened']} met {r['met']} ${r['usd']:.3f} {r['sec']} s")
    elif (run / "judged.json").exists():
        marks = json.loads((run / "judged.json").read_text())["marks"].get("steps", [])
        for x in marks:
            print(f"  step {x['n']:<3} {x['mark']:9} tries {x.get('tries')} items {x.get('from')}-{x.get('to')}")
costs = list(lines(S / "costs.jsonl"))
print(f"\nspent ${sum(c['usd'] for c in costs):.2f}")
