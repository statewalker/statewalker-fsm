Apply the triage outcome for item `item` in the tracker (`node <tracker>/tracker.mjs`; `labels`
maps canonical roles to label strings, `role=label` per line):

1. Labels: the item must carry exactly one category role (`finalCategory`) and one state role
   (`finalState`): `label <n> --add <category label>,<state label> --remove <every other state or
   category label it carries>`.
2. When `comment.md` exists, post it as it is: `comment <n> --file comment.md` (with its path).
3. When `finalState` is `wontfix`, close it: `close <n>`.
4. When `outofscope.md` exists, write its content (without its first `<!-- path: … -->` line) to the
   file that line names in the repository at `repo` (add to an existing file's Requests when it is
   already there), and commit it.

Write `posted.md`: one line per thing done. Return `applied`: an object
`{ "category": <the category role now on the item>, "state": <the state role now on the item>,
"closed": <true|false>, "commented": <true|false> }`, read back from `show <n>` after acting.
