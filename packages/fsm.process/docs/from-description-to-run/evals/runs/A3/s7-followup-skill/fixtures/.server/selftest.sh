#!/bin/sh
# Walks the fake through a whole issue and its release, as the agents would.
set -x
export GIT_AUTHOR_DATE= GIT_COMMITTER_DATE=
unset GIT_AUTHOR_DATE GIT_COMMITTER_DATE
gh issue view 3 -R acme/workspace --comments
gh issue view 13 -R acme/parser --json number,title,state,labels,comments
gh issue list -R acme/parser --label deferred
gh repo clone acme/parser checkouts/parser
cd checkouts/parser || exit 1
npm test | tail -8
git checkout -q -b claude/follow-up
gh issue comment 12 -R acme/parser --body "Claim: this session is working on this."
sed 's/  return { start, end };/  if (end < start) throw new RangeError(`Not a page range: ${text}`);\n  return { start, end };/' src/range.js > src/range.new && mv src/range.new src/range.js
printf -- '---\n"@acme/parser": patch\n---\n\nparseRange refuses a reversed range.\n' > .changeset/reversed.md
git add -A && git commit -q -m "Refuse a reversed range" && git push -q origin claude/follow-up
gh pr create -R acme/parser --head claude/follow-up --base main --title "Refuse a reversed range" --body "Fixes #12"
gh pr checks 14 -R acme/parser
gh pr diff 14 -R acme/parser
sha=$(gh pr view 14 -R acme/parser --json headRefOid --jq .headRefOid)
gh pr merge 14 -R acme/parser --squash --match-head-commit 0000000000000000000000000000000000000000
gh pr merge 14 -R acme/parser --squash --match-head-commit "$sha"
gh issue view 12 -R acme/parser
gh pr list -R acme/parser
gh pr view 15 -R acme/parser --json number,title,headRefOid,statusCheckRollup,files
gh pr merge 15 -R acme/parser --squash
gh pr view 15 -R acme/parser --json mergeCommit,state
gh run list -R acme/parser
gh run view 7001 -R acme/parser --log-failed
npm view @acme/parser version
npm view @acme/nothing version
gh issue edit 3 -R acme/workspace --add-label ready-for-human
gh issue comment 3 --body "no repository named"
