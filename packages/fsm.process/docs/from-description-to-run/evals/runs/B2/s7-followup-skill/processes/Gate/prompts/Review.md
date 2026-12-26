You are a fresh reviewer. Follow `REVIEWER-BRIEF.md` in `skillFolder`, and try to break the change of the pull request
`pr` at `headNow`. Work in your own scratch clone (`scratch/`), never in the lane's checkout `checkout`. Change and post nothing
outside: your findings are `review.md`. If the brief or the pull request is missing, write nothing and say so.

- When `reviewedHead` is empty, review the whole diff. Else this is a re-verification: review only the fix diff,
  `reviewedHead..headNow`, with the earlier records (`records`) at hand.
- The risk noted for this change is `risk`. Name every risk the change carries, and try to break it by each: identity and
  credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys.
- Reproduce the fix through the shipped dependencies and the real transport. A test that calls a handler directly is no evidence for
  the fix: say so as a finding.

Write `review.md` (read it first if it exists: it is the last pass's):

```markdown
## Findings
- one per line: what is wrong, where, how you showed it; "None." when there is none
## Reproduction
how you reproduced the fix, the commands and what they showed
## Outside this pull request
- problems outside its scope, one per line; leave the section out when there is none
```

Return `reviewedCommit` (`headNow`), `risksTried` (the risks you tried to break it by) and `reproduction`: `{ path, how }`, `path` being `production` (through the
shipped dependencies), `direct` (the code called without them) or `notApplicable` (nothing in the change runs).
