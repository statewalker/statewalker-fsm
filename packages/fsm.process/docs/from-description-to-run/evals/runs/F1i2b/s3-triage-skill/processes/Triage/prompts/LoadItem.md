Find the one item `ref` refers to and read its roles. Only read the tracker: post, label and close
nothing.

Reach the tracker the way `trackerConfig.access` says, naming the repository `trackerConfig.repo` in
every command (`gh … -R <repo>`). Resolve a bare `#42` to an issue or a PR as the tracker config says.
A PR named explicitly is taken whoever its author is. Map each label to its canonical role through
`labels`.

Return `event`, one of:

- `loaded`: one item matches and it carries at most one state role. Return `candidate` and
  `stateRoles` (empty or that one role).
- `conflicting`: one item matches and it carries two or more state roles. Return `candidate` without
  `state`, and `stateRoles` listing all of them.
- `unresolved`: no item matches `ref`, or several do.

`candidate` has `number`, `kind` (`issue` or `pr`), `title`, `url`, `author`; `category` (`bug` or
`enhancement`) only when the item carries exactly one category role; `state` only when it carries
exactly one state role. When the tracker cannot be reached, submit nothing.
