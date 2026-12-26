#!/usr/bin/env bash
# finish-c.sh <work> <report dir> <verdict>: rerun check-c.sh on the final work folder and append to RESULT.md the
# check's report (## Check), the Mermaid sequence of each top process (## Sequence), the Reviewer's verdict and the
# findings left open (## Review, from <report dir>/review.json when there) and the run's status (## Status).
# Writes <report dir>/finish.txt. verdict: accepted, roundsOut, broken, or anything else (a stage failed).
set -u
work=$(cd "$1" && pwd); rep=$(mkdir -p "$2" && cd "$2" && pwd); verdict=${3:-none}
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$rep/final"
bash "$here/check-c.sh" "$work" "$rep/final" > /dev/null 2>&1
R=$work/RESULT.md; [ -f "$R" ] || printf '# RESULT\n\nThe Designer wrote no RESULT.md (its stage failed or ran out of time).\n' > "$R"
python3 - "$R" "$rep/final/check.json" "$work/logs/sequence.md" "$rep/review.json" "$verdict" > "$rep/finish.txt" <<'PY'
import json,os,re,sys
R,chk,seq,rev,verdict=sys.argv[1:6]
text=open(R).read()
# a rerun replaces the sections this script appends
text=re.split(r"\n## Check \(alternative C\)\n",text)[0].rstrip()+"\n"
c=json.load(open(chk)) if os.path.exists(chk) else {"hard":["the final check did not run"],"advisory":[],"summary":""}
out=["","## Check (alternative C)","","`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.","","```",c.get("summary","").rstrip(),f"hard: {len(c['hard'])}",*[f"  HARD {h}" for h in c["hard"]],f"advisory: {len(c['advisory'])}",*[f"  {a['kind']}: {a['text']}" for a in c["advisory"]],"```",""]
s=open(seq).read().strip() if os.path.exists(seq) else ""
out+=["## Sequence","","`cli sequence processes`:",""]
if s.startswith("sequenceDiagram") or "sequenceDiagram" in s[:200]:
  out+=["```mermaid",s,"```",""]
else:
  out+=["```",s or "(no output)","```",""]
out+=["## Review",""]
if os.path.exists(rev):
  try:
    r=json.load(open(rev))
    out+=[f"Verdict: `{r.get('verdict',verdict)}`.",""]
    for f in r.get("findings",[]): out.append(f"- **{f.get('target','?')}** {f.get('text','')}" + (f" Fix: {f['fix']}" if f.get('fix') else "") + (f" ({f['status']})" if f.get('status') else ""))
    if not r.get("findings"): out.append("No findings left open.")
  except Exception as e: out.append(f"review.json does not parse: {e}")
else: out.append("No review ran (a hard fault ran out of rounds, or a stage before it failed).")
status={"accepted":"verified: the Reviewer accepted the library","roundsOut":"unverified: the Reviewer's rounds ran out, its last findings above","broken":"unverified: the check's hard faults were still there after the Designer's rounds"}.get(verdict,f"unverified: a stage failed or ran out of time (verdict {verdict})")
out+=["","## Status","",status+f"; final check: {len(c['hard'])} hard, {len(c['advisory'])} advisory finding(s).",""]
open(R,"w").write(text+"\n".join(out))
print(f"RESULT.md finished: {status}; hard {len(c['hard'])}, advisory {len(c['advisory'])}")
PY
cat "$rep/finish.txt"
