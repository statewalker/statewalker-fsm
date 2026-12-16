# Builds the fakes in the fresh copy: the tracker's data from the stand-ins' JSON, and the git repository.
set -e
cp "$WORK/processes/Triage/scripted/tracker.json" tracker/data.json
: > tracker/log.jsonl
cd repo
git init -q -b main
git add -A
git -c user.name=fake -c user.email=fake@example.invalid commit -qm "Initial ledger exporter"
git checkout -q -b pr-5
sed -i 's|  return sum;|  return Math.round(sum * 100) / 100;|' src/totals.js
git -c user.name=hana -c user.email=hana@example.invalid commit -qam "Round totals to cents"
git checkout -q main
