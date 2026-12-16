The maintainer invoked `/triage` with the words in `request`. Decide what they want:

- `attention`: they want to see what needs their attention ("Show me anything that needs my attention").
- `triage`: they want one issue or PR triaged ("Let's look at #42").
- `override`: they tell you to move an item to a state ("Move #42 to ready-for-agent"); `target` is that state role, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `ready`: they ask what is ready for agents to pick up.

`item` is the item's number, digits only (`"42"`), for `triage` and `override`. Write `mode` always; write `item` and `target` only when the mode needs them.
