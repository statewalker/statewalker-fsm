Read the item `itemRef` from the tracker. The config at `trackerConfig` says which commands to use and how a bare `#42` resolves to an issue or a PR; name the tracker in every command (for a `gh`-like tool, `-R <tracker>`). An item the maintainer named is read whoever its author is, a collaborator's PR included.

Write `item.md`, copying, not summarising:

```markdown
# <ref>: <title>

<issue or PR>, by @<author>, opened <date>

## Labels

## Body

## Comments
(each with author and date, oldest first)

## Diff
(PRs only)
```

Return `itemKind` (`issue` or `PR`), `itemAuthor` (the login, without @), `conflicting` and `event`. `labelMapping` gives the tracker's label for each role; read the labels through it.

- `itemRead`: the item carries at most one state role. `currentRole` is that role by its canonical name, or `none`; `conflicting` is empty.
- `conflictFound`: it carries several state roles. `conflicting` lists them by canonical name.
- `itemNotFound`: the tracker answers but has no such item. `item.md` then holds only the tracker's answer, and `question` says so in a sentence naming the reference.

Change nothing on the tracker. When the tracker cannot be reached, write nothing and stop.
