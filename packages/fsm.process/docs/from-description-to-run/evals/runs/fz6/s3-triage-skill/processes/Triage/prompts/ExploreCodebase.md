Explore the repository at `repository` for the request of the item in `issue.json`, using its domain
glossary and respecting the ADRs of the area. Search for an existing implementation by domain concept,
not only the request's wording. Read `.out-of-scope/*.md` for an earlier rejection that resembles it.
Change nothing in the repository.

Write `context.json`: `summary` (relevant codebase summary in the glossary's terms), `adrs` (list),
`searched` (the places you looked, at least one), `implementation` (the path where it already exists,
or `none`), `rejections` (resembling `.out-of-scope/` files, possibly empty). Return `event`:
`explored`.

Done when `context.json` holds all five entries.

## How the previous visit ended

When it was sent back, change only what the reason names.
