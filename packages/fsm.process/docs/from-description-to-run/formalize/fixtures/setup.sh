# Builds the fake sources from the stand-ins' JSON copy, so the real agent and the stand-in read the same texts.
mkdir -p sources target
node -e 'const fs=require("fs");const s=require(process.argv[1]);for(const[n,t]of Object.entries(s))fs.writeFileSync(`sources/${n}`,t)' "$WORK/processes/Formalize/scripted/sources.json"
# fz8: the Detail child's checks are a copy of Formalize's lib/checks.ts (a process imports only its own files): when
# they differ, checks-stale.txt says so (the path formalized fails).
cmp -s "$WORK/processes/Formalize/lib/checks.ts" "$WORK/processes/Detail/lib/checks.ts" || echo "Detail/lib/checks.ts differs from Formalize/lib/checks.ts" > checks-stale.txt
