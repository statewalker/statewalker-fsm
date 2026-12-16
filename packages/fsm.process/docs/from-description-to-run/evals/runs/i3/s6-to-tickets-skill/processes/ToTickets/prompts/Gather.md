Work from the plan in the `plan` variable when it is given. When `reference` is given (a spec path,
an issue number or an issue URL), fetch it and read its full body and all its comments: a path with
`Read`; an issue with `gh issue view <ref> --comments` (Bash). A plan that is itself a reference is
fetched the same way.

Write `context.md`: the plan, then the fetched body and comments, verbatim where they decide something.
Return `feature` (a short kebab-case name of the work) and, when the reference is an issue, `parentIssue`
(its identifier, e.g. `#42` or the URL).

When the reference cannot be read (no such file, no such issue, no access), do not guess its content:
stop and report the failure, so the run ends `failed`.
