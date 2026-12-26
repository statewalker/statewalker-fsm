Read, in the folder `repository` and changing nothing there:

1. The issue-tracker config at `trackerConfigPath`.
2. The label mapping at `labelMappingPath`.

If the folder `repository` does not exist, or `trackerConfigPath` is given and there is no such file, return nothing and say what is missing.

Return the variable `trackerConfig`, an object:

```json
{
  "tool": "gh",
  "repo": "<owner>/<repo>",
  "prsInScope": true,
  "external": "<who counts as external, in the config's words>",
  "bareNumbers": "<how a bare number such as #42 resolves to an issue or a PR>"
}
```

- `tool`: the tool the config names, with any command it prescribes; when it names none, or there is no config, the tool of `issueTracker`.
- `repo`: the tracker's repository as the config names it, else from the `origin` of `repository`.
- `prsInScope`: `true` only when the config says external PRs are a request surface, else `false`.
- `external`, `bareNumbers`: what the config says; when it says nothing, write `not said`.

Return the variable `labelMapping` only when the mapping file exists: an object whose keys are the canonical roles (`bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) and whose values are the label strings the file gives, copied exactly. Leave out a role the file does not map; never guess a label. Without `labelMappingPath` or without the file, do not return `labelMapping`.

When a check sent the work back (`How the previous visit ended`), correct only what it names.
