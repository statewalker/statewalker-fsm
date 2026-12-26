Read the item whose number is `item` on the issue tracker. Change nothing on it, and do not evaluate it.

1. Read `<repo>/<trackerConfig>`: the commands to use and how a bare number is resolved to an issue or a pull request. Name the repository in every command (`-R <tracker>`). An item named by number is read whoever its author is.
2. Read its labels, its author and its comments with their dates.

Return:

- `kind`: `issue` or `pr`; `title`: as the tracker shows it;
- `stateRoles`: every state role it carries, by canonical name (`labels` maps canonical names to the tracker's labels), all of them when there are several, an empty list for none;
- `currentCategory`: `bug`, `enhancement`, or empty;
- `hasNotes`: whether one of its comments holds `## Triage Notes`;
- `replied`: whether the reporter commented after the last such comment (false without one);
- `event`: `read`, also when it carries several state roles (the process flags the conflict); `notFound` when the tracker has no such item; `unreachable` when the config or the tracker cannot be read. In the last two cases return `kind` `none` and the rest empty or false.
