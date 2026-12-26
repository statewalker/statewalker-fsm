Read `request` with `read_data` and decide what the maintainer wants. Look nothing up in the tracker.

Return:
- `reference`: the issue or PR as the request names it (`#42`); leave it out when none is named;
- `targetState`: for a move, the canonical state role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`); else leave it out;
- `maintainerWords`: the request, word for word.

Return the variable `event`, one of:

- `attentionAsked`: the request asks what needs the maintainer's attention.
- `readyAsked`: the request asks what is ready for agents to pick up.
- `moveAsked`: the request names an issue or PR and one of the five state roles to move it to.
- `itemNamed`: the request names an issue or PR and asks for no move.
- `notUnderstood`: none of the other four applies, a move without a target or to anything but the five state roles included.
