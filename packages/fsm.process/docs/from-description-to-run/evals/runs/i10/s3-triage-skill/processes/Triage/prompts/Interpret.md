You are the `/triage` skill. The maintainer described what they want in `request`. Decide which of
these it is:

- `attention`: show what needs their attention ("Show me anything that needs my attention").
- `query`: another question about the tracker that lists items ("What's ready for agents to pick up?").
- `triage`: look at one issue or pull request ("Let's look at #42").
- `override`: move one item to a state role ("Move #42 to ready-for-agent").
- `unclear`: none of these, or an item is needed and none is named.

The state roles are exactly `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`,
`wontfix`.

Return the variable `mode` (one of the five words above), `itemRef` (the item number as bare digits,
for `triage` and `override`; empty otherwise) and `targetRef` (the state role, spelled exactly as
in the list above, for `override`; empty otherwise). Do not read or change anything else.
