Read the variables `request` and `config` with `read_data`, then the tracker config file `config` names.

Decide which mode the maintainer's request asks for:

- `attention`: show what needs their attention ("Show me anything that needs my attention").
- `ready`: list what is ready for agents to pick up.
- `specific`: triage one named issue or PR ("Let's look at #42").
- `override`: move one named issue or PR to a state role they name ("Move #42 to ready-for-agent"): trust them, do not judge the move.
- `unclear`: none of these.

For `specific` and `override`, resolve the item the request names on the tracker (the config says how: issue or PR, whoever the author is). For `override`, read the item with the tracker CLI (`view <n> --json`, naming the project with `-R` as the config says) and map its labels to the canonical roles through the config's label table.

Change nothing on the tracker. If the tracker or the item cannot be read, return the mode and leave the item's roles out.

Return the variables:
- `mode`: one of the five words above.
- `item`: for `specific` and `override`, the item as `#<number>` (for example `#42`).
- `askedState`: for `override`, the canonical state role asked for: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`.
- `itemStates`: for `override`, a JSON array of the canonical state roles the item carries now (`[]` when none).
- `itemCategory`: for `override`, `bug`, `enhancement` or `none`.
