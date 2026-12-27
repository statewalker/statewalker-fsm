# Evaluation: s6-to-tickets-skill (f5, Formalize3)

Total **22/24**, C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies, no warning line; the 17 table leaves pass the cases layer. |
| C2 | 3 | 31 of 31 scripted paths PASS on both copies. Expected ends: published to local files (`published`) and to a real tracker (`as-given`); declined (`quiz-cancelled`); quiz loop (`quiz-changes-asked`); a cyclic draft sent back (`fetch-revised`) and failed after 3 calls (`draft-check-failed`); agent failing (`draft-failed-2`, `fetch-failed-2`, `publish-failed-2`). |
| C3 | 3 | Every stage, decision and wait of the source is in the chart, and MAPPING.md matches it. The extra failure steps and ends carry the expert's answers and are marked assumed. The frontier and the front matter are out of scope with a fitting reason. One declared departure (see below). |
| C4 | 3 | The person is asked (`Quiz`, `AskReference`), decisions read data, one child per ticket file, publishing by an agent in dependency order. Tiers fit. `GatherContext` and `Breakdown` are real phases with outcomes and outputs. Minor: no phase around publishing. |
| C5 | 2 | Descriptions are imperatives and outcomes checkable, but `notice` ("What the user is told when the work cannot go on") holds a failure text on runs that end `published`, the real-agent run included. |
| C6 | 2 | CEL tables only, one event at a time, `rounds: 3` on every agent, fixed spawn keys (`ticket-file-01-v1`). But `ReportUnpublished` reads `created` from an answer the check refused and reports a ticket as created that is not known to be. |
| C7 | 3 | Same ends, instance counts and final file contents (md5) on both copies, for all 31 paths. |
| C8 | 3 | 3 `Compile`, 1 `Check`, no dead end; 413 s machine time, $1.705, 3 agent calls, 2 question rounds. |
| C9 | pass | `real-as-given` ended `published` in 70 s, each agent state in one call. |

## Expectations

- Context, optional exploration, draft, quiz, publish: met. A reference that names nothing is asked again.
- Quiz loop: met. `feedback` reaches the next `Draft` prompt, both as an input and under "How the previous visit ended". Declining ends `cancelled` with nothing published.
- Draft outputs: met. Expand, migrate and contract is in the brief, and those tickets are ordinary entries of `tickets`.
- Tracker branch and dependency order: met. Local files are `.scratch/<slug>/issues/<NN>-<slug>.md`.
- Blocking cycle: caught. Each blocker must have a lower number (`b < t.number`), so no cycle can pass.
- Parent never closed or changed: met. The brief forbids it, and the C9 log's only POSTs on issue 12 are sub-issue links, which the source asks for.
- Resources and tools: met. `trackerDoc`, `codebase` and `reference` are start inputs.

## Agent states

| State | Tier, effort | Fit |
| --- | --- | --- |
| `Fetch` | small, low | yes, copying |
| `Explore` | normal, medium (from the role) | yes |
| `Draft` | big, high | yes, design |
| `Publish` | normal, medium (from the role) | yes |
| `FindCreated` | small, low | yes, lookup and compare |

No state has `agent.model`.

"Where this state sits", from `Draft`'s second call on `quiz-changes-asked`:

> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets the user approves, and publish them to the configured tracker. Expected outcome: published names every approved ticket in the tracker when it ends published; […]
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them, again until the user approves. Expected outcome: tickets holds the breakdown the user approved.

## The real-agent run (C9)

Route: `Fetch:issueFetched`, `Explore:explored`, `Draft:drafted`, `Quiz:approved`, `Publish:published`.

- `material.md` holds the issue's body and rosa's comment; `codebase.md` has the four headings and correct findings on the glossary, the ADR and the prefactoring.
- Three tickets, prefactor first, in a chain. Issues 13, 14 and 15 were created in order, each with the template's sections and real blocker numbers, and linked to issue 12.
- `FindCreated` was not run by a real agent.

## The refused list in the report

Path `find-created-check-failed`: all three `FindCreated` answers give both tickets the identifier 13 and are refused. The run then writes:

```
## Created

- 01: Share the order status wording (13)
- 02: Cancel an order that has not shipped (13)

## Not known to be published

None
```

The path passes because it checks only the headings and the notice.

## What the model could not express

- Declared departure: ticket files go to the run's shared data, not the repository's working tree, because code writes only inside the run. Someone must copy the folder.
- Not declared: a value set when an agent step sends `failed` or `checkFailed`. The writer worked around it with texts set beforehand, which causes the stale `notice`.
- Not declared: "at least one of these fields" in a form's answer, so "too coarse" alone is asked again.
- Lacking in the library: nothing else the source asks for.

## Top three changes

1. `formalize3/compiler/routes.ts`, with the rule in `formalize3/writer/GUIDE.md`: flag a cell an agent returns that is read after its `checkFailed` (C6).
2. `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`: allow `set` on `failed` and `checkFailed` (C5).
3. `formalize3/compiler/simulate.ts` and `artifacts.ts`: pin list data in written files and make a revised round differ. This raises no score by itself, but it would have exposed the first defect.

## Findings

No skill session ran, so there are no `FRICTION:` lines to quote; `skill` findings target Formalize3.

1. **skill, high.** Refused agent output is used as if it had passed. The engine keeps an agent's returned values in the variables even when the events table refuses the answer, and `FindCreated` and `Publish` return `created` directly. On `FindCreated:checkFailed`, `ReportUnpublished` prints the refused list: rerun path `find-created-check-failed` writes `## Created - 01 … (13) - 02: Cancel an order … (13)` and `## Not known to be published None`, although the check refused exactly that list. The user would not publish ticket 02. The compiler did not flag it and the generated path passes.
   - Fix: formalize3/compiler/routes.ts (data check): report a FIX when a cell in an agent step's `writes` is read on a route after that step's `checkFailed`. formalize3/writer/GUIDE.md (agent): return such a value under its own name and copy it into the shared cell with the outcome's `set`, as this model already does for `fetchedIssue` → `sourceIssue`.
2. **skill, high.** A successful run ends with a failure text in its declared output `notice`. The schema's `next` maps `failed`/`checkFailed` to a target only, with no `set`, so the writer preset the failure text in earlier decisions (`Reference`, `Explored`, `TrackerKind`) and nothing clears it. Both the scripted `as-given` run and the real-agent run end `published` with notice "Publishing stopped, and which issues were created could not be read from the tracker…"; `published` ends with "The agent drafting the tickets stopped without a breakdown…". The generated `vars` checks pin these wrong values.
   - Fix: formalize3/model.schema.json and formalize3/compiler/chart.ts: let an agent step give `set` (and `reason`) for `failed`, `checkFailed` and `timedOut`. Until then, formalize3/writer/GUIDE.md: a write step words its own fallback; never preset a failure text before the work.
3. **skill, medium.** Generated path checks are weak where it matters. (1) `quiz-changes-asked` asks to split ticket 02, but drafts 2 and 3 are identical to draft 1, and quiz#1, #2 and #3 are all checked for "Order cancelling", which every quiz shows; no path shows that feedback changes the draft. (2) `find-created-check-failed`, `find-created-created-found`, `find-created-revised` and `publish-failed-2` have the same vars, files and forms checks; `report.md` is checked for headings and the notice, not for which ticket is listed where, so the false report above passes. (3) `setup-needed` and `configured-setup-needed-arm-1` take the same route and differ only in an unread `triageLabels` value. check.sh prints no AMBIGUOUS line because route and visits tell most of these apart.
   - Fix: formalize3/compiler/simulate.ts: the lines kept for a written file (`values`) use only string cells; include strings inside list cells, with the heading they stand under. formalize3/compiler/artifacts.ts: a later round of a step reached through a person's change request plays a second example, and each form check pins a line that differs from the round before. Drop a path whose route and checks equal another's.
4. **skill, medium.** A revised draft equal to the refused one is accepted. The compiler adds a 'must have changed' condition for files (`sentFetch`, `sentExplore`) but not for variables, so `Draft` may return the same `tickets` after `changesAsked`; `quiz-changes-asked` shows this happening twice.
   - Fix: formalize3/compiler/chart.ts (`sentOf`): apply the same condition to a required variable when the step is re-entered with a reason.
5. **skill, low.** The source's step 5 (publish) has no composite. `TrackerKind`, `WriteFiles`, `Publish`, `FindCreated`, `ReportUnpublished` and `ReportFiles` are flat under the root, so the `Publish` prompt gets only the root's context, while steps 1, 3 and 4 have `GatherContext` and `Breakdown`.
   - Fix: formalize3/writer/GUIDE.md: a source stage that becomes three or more steps is a phase.
6. **skill, low.** In the quiz, "too coarse" or "too fine" with no text in `changes` is asked again (probe: route `Quiz -reask-> Quiz`), although that is a full answer to the source's first question.
   - Fix: formalize3/writer/GUIDE.md (forms): a revise answer needs any one of its change fields, not one fixed field; allow an `anyOf` in `require` in formalize3/model.schema.json.
7. **skill, low.** Prompts that only read (`Fetch`, `Explore`, `FindCreated`) end with "Before you create or change anything outside the run…", next to a brief saying to change nothing.
   - Fix: formalize3/compiler/artifacts.ts:104: add that paragraph only to steps with an effect outside the run.
8. **skill, low.** `WriteFiles:childFailed` and `ReportFiles` are reported as unproved. A probe with an over-long title reached them, and the report was right: 01 listed as created, 02 as remaining.
   - Fix: formalize3/compiler/children.ts: generate a failing child for a write step, so this route is run.
