#!/usr/bin/env python3
# table.py <tag>...: one row per staged F1 run (evals/runs/<tag>/<scenario>/): score, C9, end, machine minutes,
# cost, agent calls, reworks, restarts by level, depth, root parts, flattened composites, slot waits.
import json, os, sys, glob
E = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "evals", "runs")
def load(p):
    try: return json.load(open(p))
    except Exception: return None
print("| tag | scenario | score | C9 | end | machine min | cost $ | calls | reworks | restarts (level: n) | depth | parts | flattened | slot wait s |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|")
for tag in sys.argv[1:]:
    for d in sorted(glob.glob(os.path.join(E, tag, "s*"))):
        sc = os.path.basename(d); ev = load(f"{d}/evaluation.json") or {}; m = load(f"{d}/logs/metrics.json") or {}
        lv = load(f"{d}/logs/levels.json") or {}; f1 = load(f"{d}/logs/f1.json") or {}
        rs = {}
        for r in lv.get("restarts", []): rs[r["level"]] = rs.get(r["level"], 0) + 1
        print(f"| {tag} | {sc.split('-')[0]} | {ev.get('total','–')} | {str(ev.get('C9','–')).split(' ')[0].rstrip(':;,')} | {m.get('end','–')} | {round(m.get('machineSec',0)/60,1)} | {m.get('costUsd','–')} | {m.get('agentCalls','–')} | {m.get('reworkCalls','–')} | {', '.join(f'{k}: {v}' for k,v in sorted(rs.items())) or '0'} | {lv.get('depthReached','–')} | {len(f1.get('parts',[]))} | {len(f1.get('flattened',[]))} | {m.get('slotWaitSec','–')} |")
