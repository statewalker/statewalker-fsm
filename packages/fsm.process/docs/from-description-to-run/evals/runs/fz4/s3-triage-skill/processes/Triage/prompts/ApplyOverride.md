Read the variables with `read_data`. Read the file `trackerConfig` names: it says which tracker and command-line tool to use and how. Use only that tool, always for the tracker of `repository`, never one it finds by itself. `labelMapping` gives the tracker's label string for each canonical role; report roles by their canonical names, never by the label strings. If the config, the tracker or the item cannot be reached, invent nothing: write no output and stop.

The maintainer confirmed moving the item to `ready-for-agent` and waived the brief. Post no comment.

**The roles**: set the label of `ready-for-agent` and remove the label of every other state role; set the label of `directionCategory` and remove the other category's. Leave labels that map to no role alone.

Skip what is already so. Then read the item back and return `finalStateRoles` and `finalCategoryRoles` (canonical names) as the tracker shows them, and `event`: `applied`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when the item carries `ready-for-agent` as its only state role and `directionCategory` as its only category role.
