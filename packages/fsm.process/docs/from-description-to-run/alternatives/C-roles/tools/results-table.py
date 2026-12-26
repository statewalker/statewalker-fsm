#!/usr/bin/env python3
# results-table.py <tag>...: the per-scenario table of RESULTS.md (score, C9, machine time, cost, calls, reworks) from
# evals/runs/<tag>/<scenario>/evaluation.json and logs/metrics.json, with the baselines; then the per-stage Bash+Read
# table of each run against Formalize v1's re-measure (v1m) where there is one.
import json,os,sys
E=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../../evals")
SC=["s1-purchase-request","s2-incident-runbook","s3-triage-skill","s4-code-review-skill","s5-report-generation","s6-to-tickets-skill","s7-followup-skill","s8-onboarding"]
BASE={"s1":(23,23,"22 (7.2 min, $2.35)"),"s2":(24,23,"15 (30 min, $7.49)"),"s3":(21,22,"–"),"s4":(23,22,"–"),"s5":(23,24,"–"),"s6":(22,23,"–"),"s7":(24,21,"–"),"s8":(20,22,"–")}
def load(tag,sc):
  d=os.path.join(E,"runs",tag,sc); ev=m=None
  try: ev=json.load(open(os.path.join(d,"evaluation.json")))
  except Exception: pass
  try: m=json.load(open(os.path.join(d,"logs","metrics.json")))
  except Exception: pass
  return ev,m
for tag in sys.argv[1:]:
  print(f"\n### {tag}\n\n| Scenario | Score | C9 | Machine | Cost | Calls | Reworks | End | Skill i16 / i17 | Formalize v1 |\n|---|---|---|---|---|---|---|---|---|---|")
  tot=0;n=0;cost=0;sec=0
  for sc in SC:
    ev,m=load(tag,sc)
    if not ev and not m: continue
    s=ev.get("total") if ev else None
    if s is not None: tot+=s;n+=1
    c9=ev.get("C9","–") if ev else "–"
    if m: cost+=m["costUsd"]; sec+=m["machineSec"]
    b=BASE[sc[:2]]
    print(f"| {sc} | {s if s is not None else 'not scored'} | {c9} | {round(m['machineSec']/60,1) if m else '–'} min | ${m['costUsd'] if m else '–'} | {m['agentCalls'] if m else '–'} | {m['reworkCalls'] if m else '–'} | {m['end'] if m else '–'} | {b[0]} / {b[1]} | {b[2]} |")
  print(f"\nTotal: {tot}/{n*24} over {n} scored runs; machine time {round(sec/60,1)} min; cost ${round(cost,2)}.")
