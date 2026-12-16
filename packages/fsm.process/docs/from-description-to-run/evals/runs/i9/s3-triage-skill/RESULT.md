# RESULT — `/triage` skill → `IssueTriage`

Library: `processes/IssueTriage/` (one process, no children: 24 leaves in 4 composites, 9 agent states, 9 forms of the maintainer, 1 code state). Mapping: `MAPPING.md`.

## Scripted paths (`check.sh <work>`, `logs/check/summary.txt`)

```
PASS       attention-none (listed)
PASS       attention-pick (needsInfo)
PASS       config-declined (notConfigured)
PASS       config-given-override (needsInfo)
PASS       draft-bound (failed)
PASS       draft-retry-once (readyForAgent)
PASS       grill-enough (readyForAgent)
PASS       grill-same-answer (readyForAgent)
PASS       interpret-bound (failed)
PASS       interpret-retry-once (readyForAgent)
PASS       override-brief (readyForAgent)
PASS       override-no-brief (readyForAgent)
PASS       override-unusual-rejected (cancelled)
PASS       override-wontfix (closed)
PASS       post-refused (failed)
PASS       tracker-missing (failed)
PASS       triage-already-implemented (closed)
PASS       triage-conflict (needsTriage)
PASS       triage-pr (readyForHuman)
PASS       triage-ready-for-agent (readyForAgent)
PASS       triage-rejected-bug (closed)
PASS       triage-rejected-enhancement (closed)
PASS       triage-resume (readyForHuman)
PASS       triage-verify-changes-choice (needsInfo)
PASS       unclear-declined (cancelled)
PASS       unclear-same-answer (listed)
PASS       verify-wrong (failed)
```

27/27 PASS, no AMBIGUOUS.

## Real agent (`check.sh <work> claude real-needs-info`, `logs/check/summary-claude.txt`)

```
PASS       real-needs-info (needsInfo)
```

Path: "Let's look at #4" (a vague "App is slow sometimes" report) → Interpret → Gather → Recommend → Direction → Verify → Confirm → Draft → Record → Post. About 1m40s (11:08:27 → 11:10:07), 6 agent states.

What the real agents wrote, read against the outcomes:

- Interpret returned `requestedItem` as the number `4`, not a string; the trigger normalises it.
- Gather: `context.md` has all five sections. It says where it looked (`src/*`, GLOSSARY, ADRs, `.out-of-scope/`) and found nothing redundant. `stateRoles: ["needs-triage"]` was read correctly through the label map. It also noticed, unprompted, the double-discount bug in `src/cart.js`, which belongs to item #1.
- Recommend: bug / needs-info, which matches the stand-in, but `needsGrilling: true` where the stand-in says false. The path's Confirm answer turns grilling off, so the route is the same.
- Verify: `Result: insufficient`. It timed every public operation on 100,000 records and found no slowdown.
- Draft: the comment starts with the disclaimer and follows the triage notes template. The established points come from the verification, and there are six specific questions for @kim, none of them "please provide more info".
- Post: `fixtures/tracker/log.jsonl` shows `labels [type: bug, triage: needs-info]`, then `comment` with the disclaimer, and no `close`.

The real agent drove no loop: Interpret and Draft were each right first time. The stand-ins test both loops (`interpret-*`, `draft-*`). Where the real agent differed from the stand-in: `needsGrilling` true, and `requestedItem` given as a number.

## Runs it took

- `validate`: 3 runs on their own (`logs/01..03-validate.txt`). The first had only P1 errors (chart step). The second was valid but had 17 A2 warnings. The third was valid with no warnings. Each check run also validates (3 more).
- `check.sh`: 3 runs. Scripted run 1 had 26 PASS, 1 FAIL from a wrong visit count in a path, and 2 AMBIGUOUS. Scripted run 2 had 27 PASS. The real run had 1 PASS.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker (items, labels, comments, config, close) | `tracker` | `fixtures/tracker/`, built by `fixtures/setup.sh` from `processes/IssueTriage/scripted/tracker.json` (the same JSON the stand-ins import). It has a CLI `tracker.sh` (list/show/comment/labels/close) that logs every write to `log.jsonl`. Locked items (server side, `fixtures/.server/locked/14`) refuse writes. |
| codebase | `repo` | `fixtures/repo/`: a git repository built by `setup.sh`, with `GLOSSARY.md`, `docs/adr/`, `.out-of-scope/dark-mode.md`, `src/*.js` and `test.sh`. Branches `pr-7` (an external PR with a rounding fix and a test) and `pr-8` (a collaborator's PR). |
| label mapping ("should have been provided to you") | `labelMap` | given in `params`; missing on `config-*` |
| AGENT-BRIEF.md (linked, not provided) | `briefGuide` | `fixtures/skill/AGENT-BRIEF.md`, a short fake with the sections Summary, Current behaviour, Desired behaviour, Acceptance criteria, Out of scope |
| OUT-OF-SCOPE.md (linked, not provided) | `outOfScopeGuide` | `fixtures/skill/OUT-OF-SCOPE.md`, a short fake |
| `/setup-matt-pocock-skills` | — | named only in AskConfig's message (the notice) |
| "grilling" and "domain-modeling" skills | — | Grill's prompt names them and says what to do when they are not installed; `agent.tools` lists `Skill` |

## Where the source was ambiguous, and what I decided

1. **"What's ready for agents to pick up?"** is one of the source's example requests, but no section of the skill says what it does: it is not the three attention buckets. Interpret has the modes attention, triage, override and unclear. A query like this reads as `unclear`, and the maintainer is asked again.
2. **Who decides "Grill (if needed)".** Recommend returns `needsGrilling`. The maintainer decides in the Confirm form, whose `grill` field defaults to that value.
3. **Verify runs after Direction on every route**, even when the direction is wontfix or needs-triage, because the source puts it before any grilling and gives no exception. The verification report then goes to a second form (Confirm) that keeps or changes the choice (patterns.md).
4. **Which wontfix comment** comes from the data: if Gather found `alreadyImplemented`, the comment is "already implemented"; otherwise it follows the chosen category (rejected bug or rejected enhancement).
5. **needs-triage**: "Optional comment if there's partial progress". No comment is written (action `roleOnly`).
6. **A human brief**: "note why it can't be delegated". Draft's prompt fixes this as a `## Why not delegated` section so the trigger can check it.
7. **Quick override to wontfix**: "Confirm what you're about to do (role changes, comment, close)" implies a closing comment. Action `closeOverride` posts a short one.
8. **Override plus a role conflict**: the conflict is flagged in the ConfirmOverride message together with any unusual transition, rather than in a separate ask: the maintainer has already named the state.
9. **The reporter's reply** ("needs-info returns to needs-triage once the reporter replies") is out of run. The run ends at `needsInfo`, and the next run's Gather and Recommend read the prior notes (path `triage-resume`).
10. **Declines**: every end the source names is a success, so a new `cancelled` end was added. Every declined form goes there, as does a rejected override. `cancelledAt` and `overrideAnswer` say which form it was.
11. **GLOSSARY.md and the `.out-of-scope/` entry** are files written into the user's project, so they are output files at the same relative paths in the run (Grill's `GLOSSARY.md`; Record writes `.out-of-scope/<slug>.md`). They are not pushed into the repository fake. "ADRs inline" is left to the Grill agent's own judgment, with no declared output: an ADR path would be computed (see LOG FRICTION).
12. **The label-mapping form** asks for the 7 labels as 7 required fields. If it is declined, the run ends at `notConfigured`.
13. **"oldest first"** is read as by creation date.

## Persons and roles

All forms are addressed to the maintainer (the skill's user). The reporter is out of run.

## Untested, and why

- The `timedOut` route on each of the 9 agent states (testing.md: no path needed).
- Checks that fail at once with no path of their own: ListBuckets (missing bucket heading or non-numeric candidates), Gather (missing section or value), Recommend (missing section or value), Grill (status outside its list), Plan (missing section or value), and Post's label or close mismatch. Every one leads to the same `failed` end, and these paths already cover that end: `tracker-missing` (Gather), `verify-wrong` (Verify's check), `post-refused` (Post), `interpret-bound` and `draft-bound`.
- Declines of Pick, AskConflict, Direction, Confirm, GrillAnswer, AskBrief and ConfirmOverride: they all go to `cancelled`, as on `unclear-declined`. ConfirmOverride's reject is tested on `override-unusual-rejected`.
- The disclaimer rule: no honest input breaks it. The stand-in takes the Draft loop on #13 (once) and #16 (to the bound). The real agent never took it.
