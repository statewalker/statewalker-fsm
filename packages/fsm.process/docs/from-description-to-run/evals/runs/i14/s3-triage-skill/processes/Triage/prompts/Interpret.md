The maintainer invoked `/triage` and wrote the request in `request`. Interpret it as one of three modes:

- `attention`: they want to see what needs work ("Show me anything that needs my attention", "What's ready for
  agents to pick up?"). Return `listOf`: `attention` for the three triage buckets, or the canonical state role
  they ask about (`ready-for-agent` for "what's ready for agents").
- `triage`: they name one issue or PR to look at ("Let's look at #42"). Return `item`.
- `override`: they tell you to move one item to a state ("Move #42 to ready-for-agent"). Return `item` and
  `target`, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented`
  (they say it already exists), `wontfix-rejected` (any other wontfix).

Return the variable `mode` (one of the three words), and `item` as a bare number (no `#`), `target` and
`listOf` as the bare words above, when the mode needs them. When the request fits none of the modes, return
`mode` as `unknown`.
