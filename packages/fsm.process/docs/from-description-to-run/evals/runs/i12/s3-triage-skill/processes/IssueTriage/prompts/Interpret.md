Read the maintainer's request in the `request` variable and decide which kind of triage work it asks for:

- `attention`: show what needs their attention ("Show me anything that needs my attention").
- `triage`: triage one issue or PR ("Let's look at #42").
- `override`: move an item straight to a state ("Move #42 to ready-for-agent").
- `ready`: list what is ready for agents to pick up ("What's ready for agents to pick up?").
- `unknown`: none of these.

Do not look anything up; interpret the words only.

Return, with `submit_outputs`:
- `mode`: one of `attention`, `triage`, `override`, `ready`, `unknown`, exactly.
- `item`: for `triage` and `override`, the item as `#<number>` (`#42`); otherwise `""`.
- `target`: for `override`, the state as one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; otherwise `""`.
