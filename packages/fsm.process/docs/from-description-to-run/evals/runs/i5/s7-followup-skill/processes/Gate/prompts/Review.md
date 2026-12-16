You are one fresh reviewer, launched by the session. Read `REVIEWER-BRIEF.md` and
`docs/process/merging.md` (the rubric) in `workspace`. Work in your own scratch clone of
`<remotes>/<owner>-<repo>`, never in the lane's checkout.

Try to break the change of `pr` at `headSha` through the risk it carries (`risk`): identity and
credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e),
production deploys. When `pass` is greater than 1 this is a re-verification: review only the fix diff since
`lastReviewedSha`, with the earlier `review.md` and `verdict.md` attached, and do what the verdict asked
(for example, reproduce the fix through the shipped dependencies).

Write `review.md`: one finding per line, `<id> | <claimed severity> | <evidence>`, marking a note
"below the gate" and whether it fails open. Set `findings` (`[]` when none), `reviewedSha` and
`reviewedPass` = `pass` (1 when `pass` is missing). When you cannot get the change at all, write nothing.

The fake world: the tracker is the folder `tracker` (pull requests `<tracker>/owner/repo/pulls/<n>.json`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
