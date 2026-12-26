Read `request`: what the maintainer wants from triage, in their own words. Decide which of these it is and return it as `event`.

- `list`: they want to see items. Return `askedView`: `attention` when they ask what needs their attention, else the one state role they ask about (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`). "What's ready for agents to pick up?" is `ready-for-agent`.
- `triageOne`: they want to look at, or triage, one issue or PR ("Let's look at #42").
- `move`: they name the state role one item should go to ("Move #42 to ready-for-agent"). Return `askedState`, that role. Closing an item as not to be done is `wontfix`. Return what they say beside it, and nothing they do not say: `askedCategory` (`bug` or `enhancement`), `askedWontfixWhy` (`already-implemented` or `rejected`, for `wontfix` only) and `askedNote`, their reason or instructions in their words; each an empty string when they do not say.
- `unmatched`: none of these, or no single item where one is needed. Return `unmatchedWhy`: one sentence on what the request lacks.

For `triageOne` and `move`, return `askedItem`: a hash sign and the number, such as `#42`.
