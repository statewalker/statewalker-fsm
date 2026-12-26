Read the variable `request`, the maintainer's own words, and decide which triage action it asks for. Do not look anything up and do not act on it.

Write `request.json`:

```
{ "route": "…", "itemNumber": null, "state": null, "reason": null, "reasonWords": null }
```

- `route`:
  - `attention`: what needs the maintainer's attention ("Show me anything that needs my attention").
  - `roleList`: which items carry one state role ("What's ready for agents to pick up?" is `ready-for-agent`).
  - `triage`: look at or evaluate one item ("Let's look at #42").
  - `override`: put one item in a state now ("Move #42 to ready-for-agent", "close #42 as wontfix").
  - `unclear`: it is ambiguous, names several items, lacks the number or state its action needs, or fits no triage action. Do not pick the likeliest: the maintainer is asked.
- `itemNumber`: the bare number, for `triage` and `override`.
- `state`: for `roleList` and `override`, exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Map the request's wording to the nearest one.
- `reason`: only for an override to `wontfix`, and only when the request says why: `alreadyImplemented`, `rejectedBug` or `rejectedEnhancement`. When it does not say, or it does not say whether a bug or an enhancement is rejected, leave null.
- `reasonWords`: what the request says of the reason or of the comment to post, copied word for word, else null.
