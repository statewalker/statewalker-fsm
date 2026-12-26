Interpret the maintainer's request and return `event`. When `clarification` holds text it is the request, said again: read it instead of `request`.

- `attentionAsked`: they want to see what needs their attention ("Show me anything that needs my attention").
- `itemNamed`: the request is about one issue or PR. Return `itemRef`. When they only want to look at it or triage it ("Let's look at #42"), `targetRole` is `none`; when they name the state role to move it to ("Move #42 to ready-for-agent"), it is that role: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`.
- `readyAsked`: they want to know what agents can pick up ("What's ready for agents to pick up?").
- `unclear`: none of these, or a move that names no item or no state role. Return `question`: one or two sentences saying what is missing. Do not guess.

Return `targetRole` on every event, `none` unless they name one.

`itemRef` is the reference as `#<number>`. Whether it is an issue or a PR is settled later, when the item is read.
