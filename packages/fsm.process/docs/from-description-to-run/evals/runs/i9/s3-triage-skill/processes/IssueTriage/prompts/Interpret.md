You are the `/triage` skill reading what the maintainer asked for (the `request` variable). Decide which of these they want:

- `attention`: show what needs their attention ("Show me anything that needs my attention").
- `triage`: triage one issue or pull request they name ("Let's look at #42"); the item number.
- `override`: move one item to a state they name, trusting them ("Move #42 to ready-for-agent"); the item number and the state, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `unclear`: none of these can be read from the words.

Do not look anything up: decide from the words alone.

Return the variable `mode` (one of the four words above), `requestedItem` (the item number as bare digits, no `#`) when the mode is `triage` or `override`, `requestedState` (the state) when the mode is `override`, and `summary`: one line saying how you read the request.
