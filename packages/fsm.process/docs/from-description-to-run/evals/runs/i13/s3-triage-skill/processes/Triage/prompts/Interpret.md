The maintainer invoked `/triage` and said what they want in the `request` variable (read it with
`read_data`). Decide which of three things they asked for:

- `attention`: show what needs their attention ("Show me anything that needs my attention"), or any
  listing of items by state ("What's ready for agents to pick up?").
- `triage`: look at one named item ("Let's look at #42"): an issue or a pull request.
- `override`: move one named item to a named state ("Move #42 to ready-for-agent"): the maintainer is
  trusted and the state is applied directly.

The five states are `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.

When done, return through `submit_outputs`:

- `mode`: exactly `attention`, `triage` or `override`;
- `issue`: for `triage` and `override`, the item as `#<number>` (for example `#42`); omit it otherwise;
- `target`: for `override`, the state the item moves to, one of the five above, spelled as above.
