Read `request` with `read_data`. It is what the maintainer typed after `/triage`; `Question:` and `Answer:` lines after it are clarifications already given, the latest one winning.

Choose one intent:

- `attention`: show what needs attention ("Show me anything that needs my attention").
- `triage`: look at one issue or PR ("Let's look at #42").
- `override`: move one item to a named state right away ("Move #42 to ready-for-agent").
- `query`: any other question about the tracker ("What's ready for agents to pick up?").
- `unclear`: you cannot tell what is asked, which item is meant, or to which state it should move. Do not guess.

Return with `submit_outputs`:

- `intent`: the bare word.
- `itemNumber`: for `triage` and `override`, the number alone (`42`).
- `targetState`: for `override`, one bare canonical name: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`.
- `clarifyingQuestion`: for `unclear`, one question that would settle it.

Write no file and change nothing.
