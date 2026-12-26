Read the variables with `read_data`. Read the file `trackerConfig` names: it says which tracker and command-line tool to use and how. Use only that tool, always for the tracker of `repository`, never one it finds by itself. `labelMapping` gives the tracker's label string for each canonical role; report roles by their canonical names, never by the label strings. If the config, the tracker or the item cannot be reached, invent nothing: write no output and stop.

Triage of the item starts now. Set the label of `needs-triage`, and remove the label of `needs-info` if the item carries it. Post no comment and change nothing else. Skip what is already so.

Then read the item back and return `stateRoles` as the tracker shows them, and `event`: `markedInTriage`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when the item carries `needs-triage` as its only state role.
