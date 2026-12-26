#!/usr/bin/env python3
# results.py <tag>…: the per-scenario table of the hybrid's runs (score, C9, machine time, cost, calls, reworks),
# from evals/runs/<tag>/<scenario>/evaluation.json and logs/shell/metrics.json, as Markdown.
import json, os, sys
E = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "evals", "runs")
SC = ["s1-purchase-request","s2-incident-runbook","s3-triage-skill","s4-code-review-skill","s5-report-generation","s6-to-tickets-skill","s7-followup-skill","s8-onboarding"]
for tag in sys.argv[1:]:
    print(f"\n#### {tag}\n\n| scenario | score | C1–C8 | C9 | end | machine | cost | calls | reworks | design turns |\n|---|---|---|---|---|---|---|---|---|---|")
    tot = 0; secs = 0; cost = 0; n = 0
    for s in SC:
        d = os.path.join(E, tag, s)
        if not os.path.isdir(d): continue
        try: ev = json.load(open(os.path.join(d, "evaluation.json")))
        except Exception: ev = {}
        try: m = json.load(open(os.path.join(d, "logs", "shell", "metrics.json")))
        except Exception: m = {}
        sc = ev.get("scores", {}); t = ev.get("total", sum(sc.values()) if sc else None)
        if isinstance(t, (int, float)): tot += t; n += 1
        secs += m.get("machineSec", 0); cost += m.get("costUsd", 0)
        print(f"| {s.split('-')[0]} | {t if t is not None else '–'} | {' '.join(str(sc.get(f'C{i}', '–')) for i in range(1, 9))} | {ev.get('C9', '–')} | {m.get('end', '–')} | {m.get('machineSec', 0)/60:.1f} min | ${m.get('costUsd', 0):.2f} | {m.get('agentCalls', '–')} | {m.get('reworkCalls', '–')} | {m.get('designTurns', '–')} |")
    print(f"| **total** | **{tot}**/{n*24} | | | | {secs/60:.0f} min | ${cost:.2f} | | | |")
