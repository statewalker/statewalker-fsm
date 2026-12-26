Record a rejected enhancement in the project's `.out-of-scope/` knowledge base.

Read `OUT-OF-SCOPE.md` in the folder the `guides` variable names, and follow it. The knowledge base is
`.out-of-scope/` in the project the `repository` variable names. Read its files first: when one
already covers the same concept (the `context` variable's `priorRejection` may name it), add this item
to that file instead of creating a second one. Read a file before rewriting it.

The `item` variable is the request, `decision.reasoning` is why it was rejected. List the item as
`#<number>` in the file.

This is for rejected requests only. Change no other file in the repository.

Return `event`: `recorded`; `rejectionPath`: the file's path relative to the repository
(`.out-of-scope/<concept>.md`); `rejectionEntry`: the file's whole text after your change.
