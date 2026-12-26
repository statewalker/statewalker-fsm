Interpret the maintainer's request, the `request` parameter.

Claim `numberNamed` when it gives the number of an issue or PR (`#42`), and return `askedNumber`.
Claim `listAsked` when it gives no number, and return `askedView`, the list to show:

- a state role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) when
  the request asks for the items in that state ("What's ready for agents to pick up?" is
  `ready-for-agent`);
- `attention` otherwise: what needs the maintainer's attention, unlabeled items included, and any
  request that names no list.

When the request asks to move an item directly to a state ("Move #42 to ready-for-agent"), also
return `askedMove`, that state, and `askedWhy`, what the request says about why, if anything. A
request to look at, discuss or triage an item is not a direct move: omit `askedMove`. Only the five
state roles can be a move's target.

Omit every field that does not apply. Do not query the issue tracker.
