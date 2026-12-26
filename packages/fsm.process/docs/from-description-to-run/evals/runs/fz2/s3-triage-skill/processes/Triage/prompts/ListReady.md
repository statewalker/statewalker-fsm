Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

List every open item, issue or PR, carrying the label `labelMapping` gives for `ready-for-agent`. Change nothing. If the tracker, the item or the folder `repository` cannot be reached, write no file, return nothing and say what is missing: never make up its content.

Write `ready.md`, one line per item and the count in the heading:

```
## Ready for agents (2)

- #55 [issue] Count the words of a note
- #56 [PR] Fix the typo in the help text
```

With no item: the heading with `(0)`, then the line `None.`

Return the variable `readyItems`, the same items as a list of `{ "number": "55", "title": "…", "type": "issue" }`, `type` being `issue` or `pr`; `[]` with no item.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.
