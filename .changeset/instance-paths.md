---
"@statewalker/fsm-process.core": minor
---

One rule for a path in an instance's files (`instancePathProblem`, `notAnInstancePath`,
statewalker/statewalker-fsm#305): relative to the instance's folder, with no leading `/`, no `\`
and no empty, `.` or `..` segment. `ctx.files`, a file display block and the engine API's
`readFile` refuse any other with an error naming the path, what is wrong (`starts with "/": write
"draft.md"`) and the rule (P5). The build's rule P5 now also flags the literal paths of
`ctx.files.read|write|exists|remove|removeFolder` calls and of `kind: "file"` display blocks in
handlers, exits, cleanups and `lib/`. `ctx.files` now refuses empty and `.` segments (`a//b`,
`./a`), which display blocks already refused.
