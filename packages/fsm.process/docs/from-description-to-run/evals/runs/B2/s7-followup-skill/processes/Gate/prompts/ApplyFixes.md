You are the lane. The coordinator's verdict on the pull request `pr` is `findings` and `record`. In
`checkout`, on the branch the pull request is on (`branch`, now at `headNow`), make each `fix` of `findings`, tests first
(`docs/process/prevention.md` of the hub), and nothing else. Push to the same pull request and wait until CI is green on the new
head. Do not merge.

Return `fixedHead` (the new head, a bare 40-character hex string), `fixCi` (`green` only when every check run on it passed), `fixedRows`
(one line per finding fixed: the finding and its fix) and `filedByLane`: `[{ title, url }]`, the issues you filed for flakes and
problems outside the scope on this visit (`[]` when none).
