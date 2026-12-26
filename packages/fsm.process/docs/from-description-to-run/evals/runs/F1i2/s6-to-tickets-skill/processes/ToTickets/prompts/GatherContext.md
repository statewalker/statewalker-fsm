Gather what is to be broken down into tickets, then explore the codebase.

**Triage labels, first.** When the `triageLabels` variable is there, skip this step. When it is absent, look
for the vocabulary `/setup-matt-pocock-skills` provides (each triage role, such as `ready-for-agent`, with
the label the tracker uses for it) in the `conversation` variable, in the tracker doc the `tracker` variable
names in `operations`, and in the agent docs of the folder `codebase` (such as `docs/agents/`, or the agent
skills section of `CLAUDE.md` or `AGENTS.md`). Count only a vocabulary that is actually written there. When
none of those places holds it, stop and return `labelsAbsent`.

**Source.** Work from the `conversation` variable. When `reference` is not empty (a spec path, an issue
number or a URL), fetch it and read its full body and comments; for an issue, use the operations the
`tracker` variable describes. When `suppliedSource` is not empty, the user gave it because there was
nothing to break down: it is either the plan itself or a reference to fetch the same way.

**Codebase** (only as far as the conversation does not already cover it). Explore the folder `codebase`
to understand the current state of the code the work touches: the project's domain glossary, the ADRs of
that area, and opportunities to prefactor so that the implementation gets easier ("make the change easy,
then make the easy change"). Change nothing in the codebase or on the tracker.

Write `gathered.md` with two sections:

- `## Source`: the plan or spec in full enough detail to draft tickets from, comments included. Keep any
  prototype snippet that encodes a decision (state machine, reducer, schema, type shape), marked as coming
  from a prototype.
- `## Codebase`: the relevant current state, the glossary terms to use, the ADRs to respect, and the
  prefactoring opportunities.

Return `event`:

- `gathered` once `gathered.md` is written, with `featureSlug` (a short kebab-case name of the work) and
  `sourceIssue` (the identifier or URL of the existing issue the work came from; the empty string when the
  source was not an issue).
- `noSource` when there is no plan or spec to break down, or the reference cannot be read, with
  `sourceProblem` saying which.
- `labelsAbsent` when the triage label vocabulary was provided nowhere.
