Read the variables `request`, `tracker` and `labels` with `read_data`. `request` is what the maintainer typed after `/triage`. `tracker` is the issue tracker's command-line client (run `<tracker> help`); `labels` maps each canonical role (`bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) to the label string the tracker uses.

Decide what the request asks:

- `attention`: show what needs the maintainer's attention ("Show me anything that needs my attention").
- `item`: triage one named issue or PR ("Let's look at #42").
- `override`: move one named item to a state role ("Move #42 to ready-for-agent").
- `unknown`: anything else, or an item number the tracker does not have.

For `item` and `override`, resolve the number with `<tracker> view <n>` (a bare `#42` may be an issue or a PR) and read its labels back to canonical roles through `labels`.

Return the variables:

- `mode`: the bare word `attention`, `item`, `override` or `unknown`.
- `issue`: the item's number, digits only (for `item` and `override`).
- `kind`: `issue` or `pr` (for `item` and `override`).
- `targetState`: for `override`, the canonical state role asked for: one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `currentStates`: for `item` and `override`, a JSON list of the canonical state roles the item carries now (`[]` when none).
- `currentCategory`: for `item` and `override`, `bug`, `enhancement` or an empty string.

Change nothing on the tracker.
