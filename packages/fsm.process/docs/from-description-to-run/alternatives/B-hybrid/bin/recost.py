#!/usr/bin/env python3
# recost.py <run folder>…: correct the cost of resumed calls in a staged run's logs/shell/calls.jsonl and metrics.json.
# `claude -p --resume` reports total_cost_usd cumulative over the session; a call's own cost is the rise since the
# session's previous call. Keeps the raw figure as sessionCostUsd, and the uncorrected total as costUsdReported.
import json, sys, os
for d in sys.argv[1:]:
    cf = os.path.join(d, "logs", "shell", "calls.jsonl"); mf = os.path.join(d, "logs", "shell", "metrics.json")
    if not os.path.exists(cf): continue
    calls = [json.loads(l) for l in open(cf) if l.strip()]
    last = {}
    for c in calls:
        if c.get("model") == "code": continue
        raw = c.get("sessionCostUsd", c.get("costUsd") or 0)
        own = raw - last.get(c.get("session"), 0) if c.get("resumed") else raw
        c["sessionCostUsd"] = raw; c["costUsd"] = round(max(0, own), 6); last[c.get("session")] = raw
    open(cf, "w").write("".join(json.dumps(c) + "\n" for c in calls))
    m = json.load(open(mf))
    m.setdefault("costUsdReported", m.get("costUsd"))
    per = {}
    for c in calls: per[c["state"]] = per.get(c["state"], 0) + (c.get("costUsd") or 0)
    for k, v in per.items():
        if k in m.get("perStage", {}): m["perStage"][k]["costUsd"] = round(v, 4)
    m["costUsd"] = round(sum(per.values()), 2)
    json.dump(m, open(mf, "w"), indent=1)
    print(f"{os.path.relpath(d, os.path.dirname(os.path.dirname(d)))}: {m['costUsdReported']} -> {m['costUsd']}")
