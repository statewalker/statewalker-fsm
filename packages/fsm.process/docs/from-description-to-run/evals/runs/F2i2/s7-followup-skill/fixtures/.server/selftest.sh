# One pull request and its release through the fakes, in a copy of the world: run once by hand from setup.sh (SELFTEST=1).
W=$1
rm -rf "$W-selftest"; cp -r "$W" "$W-selftest"; cd "$W-selftest" || exit 1
chmod +x bin/*
PATH="$PWD/bin:$PATH"; export PATH
S=$PWD
cd repos/core
git remote set-url origin "$S/.server/git/acme/core.git"
echo "== issue"; gh issue view 14 -R acme/plan --comments; gh issue view 4 -R acme/core --json number,title,labels
gh issue list -R acme/core --label deferred-bug
echo "== claim"; gh issue comment 4 -R acme/core --body "Claim: x"; gh issue edit 4 -R acme/core --add-label claimed
git checkout -q -b work origin/main
sed -i 's/return sessions.get(id);/const s = sessions.get(id); return s \&\& s.expiresAt > now ? s : undefined;/' src/session.js
git commit -q -am "Refuse expired sessions"; git push -q -u origin work
echo "== pr"; gh pr create -R acme/core --title "Refuse expired sessions" --body "Closes #4" --head work --base main
gh pr checks 20 -R acme/core
gh pr view 20 -R acme/core --json number,state,headRefOid,statusCheckRollup,files
gh pr diff 20 -R acme/core
gh pr comment 20 -R acme/core --body "record"
gh pr merge 20 -R acme/core --squash --match-head-commit 000 ; echo "exit $?"
gh pr merge 20 -R acme/core --squash --match-head-commit "$(git rev-parse HEAD)"; echo "exit $?"
gh pr view 20 -R acme/core --json state,mergeCommit
gh issue view 4 -R acme/core --json state
echo "== version"; gh pr list -R acme/core --json number,title,headRefName,headRefOid
gh pr diff 21 -R acme/core
gh pr checks 21 -R acme/core
gh pr merge 21 -R acme/core --squash; echo "exit $?"
gh run list -R acme/core
npm view @acme/core versions --json; npm view @acme/core version; npm view @acme/none; echo "exit $?"
echo "== jq"; gh pr list -R acme/core --state all --json number,state --jq '.[].number'
gh issue comment 4 --body "no repo"; echo "exit $?"
