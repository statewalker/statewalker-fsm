The role-to-label mapping was not provided, so nothing can be triaged. Do not guess any label.

Write the reply to the maintainer in the variable `setupMessage`: say that the mapping from triage roles to tracker labels is missing, and to run `/setup-matt-pocock-skills`, named exactly so, before asking again. Mention their `request` so they know what to repeat. Do not run the skill yourself.

Return `event`: `told`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `setupMessage` names `/setup-matt-pocock-skills` as the command to run.
