Gather context on the item in `item.md` and recommend what to do with it.

1. **Mark it under evaluation.** `currentRole` is the state role that holds. If it is `none`, or it is `needs-info` and the reporter commented after the last triage notes, set the item's state role on the tracker to `needs-triage`, replacing `needs-info`. Otherwise keep the role. Leave no other state role on the item (the maintainer may just have settled a conflict). Post no comment. Commands are in `trackerConfig`, label strings in `labelMapping`; name `tracker` in every command. On a later visit, change only what is not so yet. Return `currentRole`, the role it carries now, and `reporterReplied`.
2. **Read the whole item**: body, comments, labels, author, dates; for a PR, the diff too. Parse any prior triage notes: which questions are resolved, and which the reporter has answered since. Resolved questions are not asked again.
3. **Explore the codebase** in `repository`, using the project's domain glossary and respecting the ADRs in the area.
4. **Redundancy.** Search for an existing implementation of the requested behaviour by domain concept, not just by the request's wording. Return `searched` (each place or search) and `implementedAt` (where it lives, or `""`).
5. **Prior rejection.** Read `.out-of-scope/*.md` in the repository and surface any entry that resembles this request.
6. **Recommend** a category (`bug`: something is broken; `enhancement`: new feature or improvement) and a state role:
   - `needs-triage`: the maintainer needs to evaluate;
   - `needs-info`: waiting on the reporter for more information;
   - `ready-for-agent`: fully specified, ready for an agent working alone (for a PR: an agent should take the next step on the diff);
   - `ready-for-human`: needs human implementation (for a PR: ready for a human to merge);
   - `wontfix`: will not be actioned. Already implemented makes it `wontfix` with `proposedReason` `implemented`.

Write `context.md` with these headings:

```markdown
## Established
(resolved questions, the reporter's answers, an updated picture; "Nothing yet." when none)

## Redundancy
(where you looked, what you found)

## Prior rejections
(the resembling entries with their paths, or "None.")

## Codebase summary
(brief, relevant to the request, including whether it is already implemented)

## Recommendation
(category, state role, reasoning)
```

Return `proposedCategory`, `proposedRole`, `proposedReason` (`implemented` or `rejected` for `wontfix`, else `none`) and `proposedWhy` (one or two sentences). When the repository or the tracker cannot be reached, write nothing and stop.
