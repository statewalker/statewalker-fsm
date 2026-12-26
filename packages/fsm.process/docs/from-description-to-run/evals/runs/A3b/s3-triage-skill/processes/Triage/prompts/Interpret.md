Read the `request` variable, the maintainer's own words, and say what it asks for. Do not act on it.

Return the variable `event`:

- `attention`: what needs attention, what is new, what to look at next, no item named;
- `query`: which items are in one state ("What's ready for agents to pick up?" asks for `ready-for-agent`);
- `triage`: to look at, triage or resume one issue or pull request ("Let's look at #42");
- `override`: to move one item to a state the request names ("Move #42 to ready-for-agent");
- `unmatched`: anything else, or more than one item at once.

Return `item`, the number the request names as a bare integer (0 when it names none), and `askedState`, the
state it names in canonical form: `unlabeled`, `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human` or `wontfix`; an empty string when it names none.
