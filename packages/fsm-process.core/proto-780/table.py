import json,sys
rows=[json.loads(l) for l in open('/tmp/claude-0/s/731387645006/scratchpad/proto-b/results/points.jsonl')]
def k(v): return f"{v/1024:.0f}K" if v<1024**2 else f"{v/1024**2:.1f}M"
print("| point | mode | entries | stored (all / .git) | files on disk | bytes written (wchar) | write syscalls | store calls w/a/r/l/e | CPU ms | wall ms | peak MiB | reload ms |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|")
for d in rows:
    p=json.dumps(d['point']).replace('"','')
    if 'error' in d: print(f"| {p} | {d['mode']} | ERROR: {d['error'][:120]} |"); continue
    w=d['work']
    print(f"| {p} | {d['mode']} | {d['entries']} | {k(d['storeBytes'])} / {k(d['gitBytes'])} | {d['storeFiles']} | {k(d['wcharBytes'])} | {d['writeCalls']} | {w['writes']}/{w['appends']}/{w['reads']}/{w['lists']}/{w['exists']} | {d['cpuMs']} | {d['wallMs']} | {d['peakMiB']} | {d['reloadMs']} |")
