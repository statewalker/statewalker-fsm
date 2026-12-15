# RESULT — code-review skill as an FSM process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (the two parallel
sub-agents, one child process each: each runs in a fresh agent context).

## Scripted run (`check.sh <work>`, logs/check/summary.txt)

```
PASS       ask-fixed-point (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       fixed-point-declined (cancelled)
PASS       issue-spec (reported)
PASS       no-spec (reported)
PASS       spec-bad-path (reported)
PASS       spec-declined (cancelled)
PASS       spec-unchanged-then-none (reported)
PASS       tracker-asked (reported)
PASS       tracker-declined (notConfigured)
```

## Real agent (`check.sh <work> claude real-spec-bad-path`, logs/check/summary-claude.txt)

```
PASS       real-spec-bad-path (reported)
```

Path `paths/real-spec-bad-path.json`: fixed point `checkpoint` (one commit, no issue reference), so the agent must ask for the spec; the person first names `design/nope.md`, then `design/slugify-notes.md`. Ended `reported`, with the same route as the stand-in: `Pin -pinned-> FindSpec -notFound-> AskSpec -given-> FindSpec -notFound-> AskSpec -given-> FindSpec -found-> FindStandards -> RunReviews -> Aggregate`.

The loop's reasons, from the real agent (form messages):
- askSpec#1: "Commit 1dd38dd "Add maxLength option to slugify" references no issue, no specPath or specHint was given, and no spec file matching the branch feature/slugify or the slugify feature exists under do[cs/, specs/ or .scratch/]"
- askSpec#2: "… design/nope.md does not exist in [the repository]"

What the files showed (review.md):
- `## Standards`: 6 findings, each tagged: 3 `[hard]` citing CODING_STANDARDS.md rules 1 and 2 and CONTRIBUTING.md's "no module-level mutable state" rule; 1 `[hard]` that the stand-in does not have (the commit message has no `(#n)`, from CONTRIBUTING.md); 2 `[judgement]` smells (Mysterious Name `n2`, Speculative Generality for the unused `calls` counter). Every finding is on the right axis; no spec findings.
- `## Spec`: 3 findings quoting the spec (design/slugify-notes.md): `[missing]` trimming, `[scope creep]` the maxLength parameter, and `[scope creep]` the `calls` counter. The last one is behaviour, not style, so it fits the Spec axis even though Standards also flags it.
- Summary line: a count and a worst finding per axis, with no single winner. One defect: "…keep functions pure.." because the agent's `worst` ended with a period. Fixed in `Aggregate` (trailing periods are stripped), then the scripted check ran again (11/11 PASS). The real agent did not run again after the fix.

Where the real agent went another way than the stand-in: more Standards findings (the commit-message rule), and `calls` read as Speculative Generality rather than only as a CONTRIBUTING.md breach. No routing differences.

## Effort

- `validate` runs: 5 (2 by hand: the chart with only P1, then the code with `valid:` on the first try; plus one inside each of the 3 `check.sh` runs).
- `check.sh` runs: 3 (2 scripted: 11/11 PASS both times; 1 real-agent: PASS).

## Outside resources and their fakes

| Resource | In the process | Fake |
| --- | --- | --- |
| The git repository under review | start parameter `repo`; used by the agent states `Pin`, `FindSpec`, `FindStandards`, `StandardsCheck`, `SpecCheck` (tool `Bash`) | `fixtures/repo`, built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repo.json`: `main` (README, CODING_STANDARDS.md, CONTRIBUTING.md, design/slugify-notes.md, src/index.ts), branch `feature/slugify` with "Add slugify helper (#12)" (tag `checkpoint`) and "Add maxLength option to slugify" |
| The issue tracker ("the tracker doc") | start parameter `tracker` (a sentence saying where issues are and how to fetch one); asked for by `Tracker` when missing | `fixtures/tracker/issues/12.md` + `README.md`, from the same JSON |
| `/setup-matt-pocock-skills` | named in the `Tracker` form's message (a notice), never run | — |
| The stand-ins' knowledge of the repository | `scripted/repo.json` (imported by CodeReview's stand-ins only); children's stand-ins judge from `commits` and `spec.text` | — |

## Where the source was ambiguous, and what I decided

1. **"The issue tracker should have been provided to you. If not, tell the user to run /setup-…"**: a later step (issue references) needs it, so per patterns.md it is a start parameter `tracker`; when missing, `Tracker` asks with the notice in the form's message; a decline ends `notConfigured`.
2. **"If they didn't specify one, ask for it"** (fixed point): start parameter `fixedPoint`, else a form. The source names no end for a decline: new end `cancelled`.
3. **"A bad ref or empty diff should fail here"**: two named ends `badRef` and `emptyDiff` (not the engine's `failed`), so the caller can tell them apart. Both are decided by the `Pin` agent (git runs only in agent work) and routed by its trigger.
4. **"If nothing is found, ask the user where the spec is"**: the answer is a path that must be checked in the repository, which code cannot do; so it goes back to `FindSpec` as `specHint` (a loop: a path that is not there sends `notFound` again, with "<path> does not exist in the repository" in the next form). The source's order (issues → argument → docs/specs/.scratch) is the prompt's order; the user's later answer is tried after the argument.
5. **"If they say there isn't one, the Spec sub-agent will skip and report 'no spec available'"**: a form choice `none` → `noSpec`; `RunReviews` spawns only `StandardsReview`; `Aggregate` writes "No spec available: the Spec review was skipped." under `## Spec`. A decline of the spec form ends `cancelled` (patterns.md: a declined form goes to an end), not "no spec".
6. **"Issue both sub-agent calls together, in the foreground, and aggregate the reports they return"**: one leaf spawns both children under fixed keys `standards` / `spec`, joining on `job:*`. A child gives its parent only how it ended, so each child's last state copies `report.md` and `{ findings, worst }` to the shared data (`reports/<axis>.md`, `.json`), which `Aggregate` reads.
7. **"End with a one-line summary: total findings per axis, and the worst issue within each axis"**: the count and the worst finding are each sub-agent's judgment (outputs `findings`, `worst`); `Aggregate` (code) only places them, so nothing is reranked across axes.
8. **"pasted in full (the sub-agent has no other access to it)"**: the smell baseline is pasted in full in `StandardsReview/prompts/StandardsCheck.md`, with the source's brief verbatim.
9. **Report shape**: the source says "verbatim or lightly cleaned"; the prompts fix one finding per line with a tag (`[hard]`/`[judgement]`, `[missing]`/`[scope creep]`/`[wrong]`) and no headings, so the aggregator can place them under its own headings. Each prompt says what belongs to the other axis and stays out.
10. **"Why two axes"**: rationale only, out of scope as a step.

## Untested routes

- `failed` (Pin, FindSpec, FindStandards failing) and `FindSpec`'s `timedOut`: no honest input makes them fail — the only failure is an unreadable repository or tracker, and a stand-in cannot tell that from its inputs without keying on the path's spelling (testing.md forbids it). The prompts ask the real agent to write nothing then, which fails the state.
- `childFailed` (a review sub-agent failing): same reason (an unreadable diff).
