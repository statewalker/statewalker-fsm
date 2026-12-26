Read `request`, the maintainer's own words, and return `event`, the act it asks for:

- `attention`: what needs their attention ("Show me anything that needs my attention").
- `query`: which items are in one or more states ("What's ready for agents to pick up?"). Return `asked`: those state roles, by canonical name (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`).
- `item`: look at, or triage, one item ("Let's look at #42"). Return `namedItem`: its number, digits only.
- `override`: move one item to a state they name ("Move #42 to ready-for-agent"). Return `namedItem`, and `namedTarget`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, or for wontfix `wontfix-implemented` when they say the change already exists, else `wontfix-rejected`.
- `unmatched`: anything else, a request naming several items included.

Return only the variables the act needs. Decide from the words alone: do not look at the tracker.
