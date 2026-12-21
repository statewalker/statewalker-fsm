import json,sys
for f in sys.argv[1:]:
  for l in open(f):
    if not l.startswith("P415 "): print(l.strip()[:300]); continue
    r=json.loads(l[5:])
    print("|",r["size"],"|",r["mode"],r["rep"],"|",r.get("error") or "", r["restartMs"],"ms | cpu",r["workerdCpuMs"],"| heap+",r["heapPeakAboveMiB"],"| buf+",r["withBuffersPeakAboveMiB"],"peak",r["withBuffersPeakMiB"],"| live+",r["liveAfterAboveMiB"],"| rss+",r["rssPeakAboveMiB"],"| sub",r["subrequests"],"| recv",r["receivedMiB"],"| clone",r["clonePackObjects"],r["clonePackMiB"],"| pre",r["prefetchObjects"],r["prefetchPackMiB"],"| lazy",r["lazyFetches"],"| lfs",r["lfsFetches"],r["lfsMiB"],"| store",json.dumps(r["store"]),"| reads",json.dumps([(x["ms"],x["lazyFetches"],x["subrequests"],x.get("error","")[:40]) for x in r["reads"]]))
