Find the mapping of the canonical triage roles to the tracker's label strings.

Read the variables `repository` and `trackerConfigPath` with `read_data`. List the folder `trackerConfigPath` inside the repository `repository`, and `Read` its files. Change nothing there.

The canonical roles are two category roles, `bug` and `enhancement`, and five state roles, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. A label string may differ from its role's name. Take each label from the config's mapping only; never guess one from a role's name or from the tracker's labels.

Return:

- When the mapping gives a label for each of the seven roles: `event` = `mappingFound`, and `roleLabels`, an object keyed by the seven canonical role names with the mapped label strings.
- When the folder or the mapping is absent, or it leaves a role out: `event` = `setupMissing`, and `message`, one or two sentences that say what is missing and tell the user to run `/setup-matt-pocock-skills`.

When the previous visit was sent back, change only what the reason names.

Done when `roleLabels` holds a label for each canonical role, or `message` tells the user to run `/setup-matt-pocock-skills`.
