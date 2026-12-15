Triage the item in `item` (a bare `#42` is resolved by the tracker folder: `issues/42.json`, `kind` says issue or PR).
The tracker is the folder in `tracker`; the project's codebase is the folder in `repo`.

1. **Gather context.** Read the whole item: body, comments, labels, author, dates; for a PR, its `diff` too. Find any
   prior triage notes (comments holding `## Triage Notes`) and check which of their questions the reporter has answered
   since: do not re-ask them.
2. **Explore the codebase** using the project's domain glossary (`GLOSSARY.md`) and respecting the ADRs (`docs/adr/`).
   (a) **Redundancy**: search for an existing implementation of the requested behaviour by domain concept, not only by
   the request's words; note every place you looked. If it exists, set `implementedAt` (file and symbol).
   (b) **Prior rejection**: read `.out-of-scope/*.md`; when one resembles this request, set `priorRejection` to its path.
3. **Roles.** An item should carry exactly one category role and one state role (label strings are in the tracker's
   `config.json` `labels`). If it carries more than one state role, set `roleConflict` to the roles, joined by ` + `.
   The normal transitions: unlabeled → `needs-triage` → `needs-info` | `ready-for-agent` | `ready-for-human` | `wontfix`;
   `needs-info` → `needs-triage` once the reporter replies. If your recommendation departs from these, set `unusual`
   to one sentence saying why.
4. **Recommend** a category (`bug` or `enhancement`) and a state (`needs-triage`, `needs-info`, `ready-for-agent`,
   `ready-for-human`, `wontfix`; already implemented means `wontfix`).

Write `context.md` with the sections `## Facts`, `## Prior triage`, `## Where I looked`, `## Prior rejection` (the
`.out-of-scope` path, or "None"). Write `recommendation.md` starting with the lines `Category: <category>`,
`State: <state>`, `Already implemented: yes, <where>` or `Already implemented: no`, then `## Reasoning` and
`## Codebase` (a brief summary of the code relevant to the request). Set `kind` (`issue` or `pr`), `title`, `category`,
`recommendedState`. Leave the optional outputs unset when they do not hold. Change nothing in the tracker or the repo.
If the item does not exist in the tracker, fail: write nothing.
