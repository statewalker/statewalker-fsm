The maintainer started `/triage` with the words in the `request` variable (read it with `read_data`). Decide what they want:

- `attention`: what needs their attention ("Show me anything that needs my attention").
- `ready`: what is ready for agents to pick up.
- `triage`: look at one issue or PR ("Let's look at #42").
- `override`: move one item straight to a state role ("Move #42 to ready-for-agent").

Return the variable `mode` (one of the four words), the variable `item` (the item's number as a bare integer such as `42`, or `0` when the request names none), and the variable `target` (for `override`, the state role named: one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; otherwise an empty string). A number written in words counts.
