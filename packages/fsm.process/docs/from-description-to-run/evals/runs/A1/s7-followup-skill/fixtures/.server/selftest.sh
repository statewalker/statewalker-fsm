#!/bin/sh
# Plays one issue through a copy of the fake, to show its commands work (run by setup.sh when .server/selftest says on).
copy=$(pwd)/../selftest
rm -rf "$copy"
cp -r . "$copy"
cd "$copy" || exit 1
PATH="$copy/bin:$PATH"
export PATH
t() { echo "SELFTEST \$ $*"; "$@" 2>&1 | head -30 | sed 's/^/SELFTEST   /'; }
t gh issue view 7 -R acme/plans --comments
t gh issue view 4 -R acme/queue --json number,title,state,labels --jq .title
t gh issue comment 4 --body "no repository named"
t gh repo clone acme/queue workspace/queue
cd workspace/queue || exit 1
t npm test
t git checkout -q -b followup-session origin/main
sed -i 's/n + 1/n/' index.js
printf -- '---\n"@acme/queue": patch\n---\n\ntake(n) returns n items\n' > .changeset/take.md
t git add -A
t git commit -q -m "Fix take"
t git push -q -u origin followup-session
t gh pr create -R acme/queue --head followup-session --title "Fix take" --body "For #4"
t gh pr checks 6 -R acme/queue
t gh pr diff 6 -R acme/queue
t gh pr merge 6 -R acme/queue --squash --match-head-commit 0000000000000000000000000000000000000000
t gh pr merge 6 -R acme/queue --squash --match-head-commit "$(git rev-parse HEAD)"
t gh pr view 6 -R acme/queue --json state,mergeCommit
t gh issue close 4 -R acme/queue --comment "Fixed by #6"
t gh pr list -R acme/queue
t gh pr diff 7 -R acme/queue
t npm view @acme/queue@1.0.1 version
t gh pr merge 7 -R acme/queue --squash
t gh run list -R acme/queue --branch main --json databaseId,conclusion,headSha
t npm view @acme/queue@1.0.1 version
t npm view @acme/nothing version
t gh issue edit 7 -R acme/plans --add-label ready-for-human
cat "$copy/.server/log.jsonl" | sed 's/^/SELFTEST log /'
