import sys,json
for l in sys.stdin:
  l=l.strip()
  if not l.startswith('{'): print(l,flush=True); continue
  r=json.loads(l); print(f"{r['variant']} {r['scenario'].split('-')[0]}: ${r['cost']} {r['sec']}s out {r.get('out')} first {r['first']} checks {r['checks']} end {r['end']} left {r['writer']}+{r['compiler']} pass {r['pass']} notpass {r['notPass']} steps {r['steps']}",flush=True)
