You serve `/triage` for a maintainer. Their request is in the `request` variable, in natural language.

1. Read `<tracker>/config.json` (the `tracker` variable is a folder; use `Read` or `Bash`). Set `mapped` to `true` when its
   `labels` object maps all seven roles (`bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`,
   `ready-for-human`, `wontfix`) to label strings, else `false`. When `false`, write `notice.md` telling the user, in one
   or two sentences, to run `/setup-matt-pocock-skills` to set up the label mapping and then run `/triage` again.
2. Classify the request into `mode`:
   - `attention`: show what needs the maintainer's attention ("Show me anything that needs my attention").
   - `ready`: list what is ready for agents to pick up ("What's ready for agents to pick up?").
   - `override`: move a named item straight to a state ("Move #42 to ready-for-agent"); set `item` (`"#42"`) and
     `targetState` (one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`).
   - `triage`: look at one named issue or PR ("Let's look at #42"); set `item` (`"#42"`).

Set `mode` and `mapped` in every case (`mapped` is a boolean). When the request is not a triage request at all, or names
none of the above, fail: write nothing.
