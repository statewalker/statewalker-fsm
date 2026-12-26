Claim each issue of `lanes` on its tracker, exactly as `docs/agents/issue-tracker.md` of the hub defines a claim. Look at the
issue again just before: when another session holds a live claim on it by now, do not claim it.

Return `claims`: `[{ ref, url }]`, the claims you posted, and `taken`: `[{ ref, reason }]`, the issues another session
holds, the reason naming its claim (`[]` when none). Every issue of `lanes` is in exactly one of them.
