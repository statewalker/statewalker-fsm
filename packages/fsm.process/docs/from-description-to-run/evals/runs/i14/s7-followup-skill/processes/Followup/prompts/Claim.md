Claim every issue of `laneList` as `docs/agents/issue-tracker.md` (in the folder of the `docs` variable)
defines a claim: the comment and the label it names, posted with `gh`. The session name is
`followup-session`. Claim nothing else.

Return the variable `claims`: `[{ "ref": "acme/core#1", "comment": "<the comment text you posted>" }]`,
one entry per issue you claimed. An issue you could not claim gets no entry.
