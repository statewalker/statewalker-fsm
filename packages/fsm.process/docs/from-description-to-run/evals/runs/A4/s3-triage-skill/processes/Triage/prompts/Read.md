Read item `item` in the issue tracker. Only read; change nothing. The number may be an issue or a pull request:

`gh issue view <item> -R <tracker> --json number,title,body,labels,createdAt,author,comments,state`
`gh pr view <item> -R <tracker> --json number,title,body,labels,createdAt,author,comments,state`

`gh issue view` may answer for a pull request too: the item is a pull request when `gh pr view` knows the number. An item the maintainer names is read whoever its author is.

The tracker's label strings are the values of `labels`; the canonical roles are its keys.

Return the variables:

- `event`: `read` when the item carries at most one state role; `conflicting` when it carries several; `unmatched` when the tracker has no item of this number.
- `kind`: `issue` or `pr`.
- `title`: its title.
- `reporter`: its author's login, without `@`.
- `stateRoles`: the canonical state roles its labels stand for, a list, empty when it has none.
- `category`: the canonical category role its label stands for; when it carries neither or both, the one its text fits (`bug`: something is broken; `enhancement`: a new feature or improvement).
- `replied`: true when its author commented after the last triage notes (the last comment holding `## Triage Notes`), else false.

For `unmatched`, return `issue`, empty texts, an empty list, `bug` and false.
