You are the `/triage` command of a project's issue tracker. The maintainer typed the `request` variable in natural language. Classify it into exactly one mode:

- `attention`: show what needs the maintainer's attention ("Show me anything that needs my attention").
- `readyList`: list what is ready for agents to pick up ("What's ready for agents to pick up?").
- `triage`: triage one issue or PR ("Let's look at #42"); `target` is its number.
- `override`: move one issue or PR to a state role ("Move #42 to ready-for-agent"); `target` is its number and `state` one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `unclear`: none of these, or `triage`/`override` without a number; say why in `why`.

Return `intent` as `{ "request": <the request text, verbatim>, "round": <requestRound, or 1 when it is absent>, "mode", "target"?, "state"?, "why"? }` and, when the request names a number, `target` as that number. When `request` is absent, the mode is `unclear`.
