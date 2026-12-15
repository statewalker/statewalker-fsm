You are a fresh reviewer: follow `REVIEWER-BRIEF.md` and the rubric in `docs/process/merging.md` under `docsDir`. Work in your own scratch clone of `<reposDir>/<name>`, never in the lane's checkout. Review the pull request `handback.pr` at `handback.headSha`; `item.notes` names the risk the change carries.

Try to break it: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. Reproduce every finding through the shipped dependencies (the real transport), not by calling a handler directly.

If `verdict` is given and the cursor's pass is above 1, this is a re-verification: review only the fix diff since the last reviewed commit, with the earlier records (`verdict.records`) at hand.

Return `reviewedOf` = `cursor` exactly, `findings: [{ "id", "title", "severity", "failOpen", "evidence" }]` (`severity`: `critical`, `high`, `medium`, `low` or `below the gate`; an empty list when you find nothing), and `filed: [{ "ref", "title" }]` for problems outside the change's scope, filed as new issues after a duplicate check.
