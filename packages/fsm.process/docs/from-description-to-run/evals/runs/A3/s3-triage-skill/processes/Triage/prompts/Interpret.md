Read the variable `request` and say which triage work it asks for. Do not look anything up.

Return `event`:

- `attention`: show what needs attention ("Show me anything that needs my attention").
- `asked`: list items by some other criterion ("What's ready for agents to pick up?"). Return the question in `question`.
- `named`: look at or triage one numbered issue or pull request ("Let's look at #42").
- `override`: move one numbered item to a state the request names ("Move #42 to ready-for-agent").
- `unmatched`: none of these.

Return every variable, with its empty value when it does not apply:

- `number`: the number the request names (42 for #42), else 0.
- `question`: for `asked` only, else "".
- `outcome`: for `override` only, the state asked for (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`; "close it, we won't do this" is `wontfix`), else "".
- `why`: for an override to `wontfix` whose request says why: `implemented` (it already exists) or `rejected` (the project does not want it); else "".
- `words`: the reasons the request gives, in its own words, else "".
