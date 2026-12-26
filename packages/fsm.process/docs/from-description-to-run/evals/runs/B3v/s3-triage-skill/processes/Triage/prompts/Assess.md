Assess the item in `item` for the maintainer. `fromState` is the state role it carries now. The document at `trackerConfig` says how to read the tracker (name its repository in every command); `repo` is the project's local clone. Read both; change neither.

1. Read the whole item: body, comments, labels, author, dates; for a pull request the diff too.
2. Read the prior triage notes among its comments. Keep what they settled, never ask it again, and check which of their questions the reporter has answered since.
3. Explore the codebase in the words of the project's glossary (`GLOSSARY.md` in `repo`), respecting the architecture decisions (ADRs) of the area.
4. Check for redundancy: search the codebase for an existing implementation of the requested behaviour by domain concept, not only by the request's wording.
5. Check for a prior rejection: read `.out-of-scope/*.md` in `repo` and note any that resembles this request.

When `direction` holds what the maintainer said, or you were sent back with a reason, follow it: read your previous `assessment.md` first, then rewrite it.

Write `assessment.md` with these sections, each a `##` heading:

- `## Request`: what is asked or claimed, by whom, when; for a pull request what the diff changes.
- `## Since the last triage notes`: what was established before, which questions were answered since and which are still open; "No prior triage notes." when there are none.
- `## Codebase`: a brief summary of the code the request concerns.
- `## Already implemented`: where you looked and what you found; the path when the behaviour already exists.
- `## Prior rejections`: each `.out-of-scope/` file that resembles the request and why it does; "None." otherwise.
- `## Recommendation`: the category and the outcome you recommend, and your reasoning.

Return the variables:

- `recommendedCategory`: `bug` (something is broken) or `enhancement` (new feature or improvement).
- `recommendedOutcome`: `needs-triage` (the maintainer still has to evaluate it), `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified for an agent working alone; for a pull request, an agent takes the next step on the diff), `ready-for-human` (needs a person; for a pull request, ready for a person to merge), `wontfix-implemented` (the behaviour already exists) or `wontfix-rejected` (turned down).
- `searched`: a list of the terms and folders you searched for an existing implementation.
- `implementedAt`: the path where the behaviour already lives, exactly as in `assessment.md`, or `""`. When it exists the outcome is `wontfix-implemented`, and only then.
- `event`: `assessed`.
