# Runs in the fresh copy of fixtures/. Tries the tracker's CLI on a copy of its state, then removes that copy.
set -e
rm -rf .try
mkdir .try
cp .server/gh.mjs .server/state.json .try/
t() { node .try/gh.mjs "$@"; }
P=acme/library
t issue view 7 -R $P | grep -q "Loan Period"
t issue view 7 -R $P --comments | grep -q "Returned Loans"
t issue view 7 -R $P --json title,comments | grep -q head-librarian
printf 'a body' > .try/body.md
t issue create -R $P --title "One" --body-file .try/body.md --label ready-for-agent | grep -q "issues/8$"
t issue create --repo $P -t "Two" -b "text" -l ready-for-agent | grep -q "issues/9$"
ID=$(t api repos/$P/issues/8 --jq .id)
t api -X POST repos/$P/issues/9/dependencies/blocked_by -F issue_id=$ID > /dev/null
t api repos/$P/issues/9/dependencies/blocked_by --jq '.[].number' | grep -q '^8$'
t api --method POST repos/$P/issues/7/sub_issues -F sub_issue_id=$ID > /dev/null
t api repos/$P/issues/7/sub_issues --jq '.[] | .number' | grep -q '^8$'
if t issue create --title x --body y 2> /dev/null; then echo "tracker: accepted a write naming no project"; exit 1; fi
rm -rf .try
echo "tracker: ok"
