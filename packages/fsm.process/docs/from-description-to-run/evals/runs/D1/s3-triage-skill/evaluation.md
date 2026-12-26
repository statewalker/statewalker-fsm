# Evaluation: D1 / s3-triage-skill (alternative D, the compiler)

**Total 16 / 24. C9: fail.**

The library validates, builds and passes its 14 generated paths, but its main route does not work. Every triage the maintainer directs to anything but `wontfix` ends `failed` when `Settle` opens, straight after `Verify`. The compiler's own path generator makes paths that show this, then drops them (`routes.slice(0, 14)`).

All reruns used a frozen copy of the skill's scripts and fresh copies of the work folder. "Evaluator's path" marks a path I wrote or changed on a copy; none is in the work folder.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate --strict processes`: `valid: Triage`, no warning. `cli build`: `Triage 5f5cd16aa815…`. |
| C2 Every path runs | 1 | 14 of 14 generated paths pass on both copies, but they cover about 3 of the 5 ends and loops `expectations.md` names. See "Coverage". |
| C3 Fidelity | 2 | Every stage, person and decision of the source has a state. One point off: a confirmed unusual transition is asked about twice, and the maintainer's `direction` text is not an input of the brief. See "Fidelity". |
| C4 Right primitives | 2 | People are `asks`, data decisions are tables, tracker effects are agent steps that return a record, and drafts come before effects. One point off for a flat hierarchy and `Grill`'s tier. See "Hierarchy" and "Tiers". |
| C5 Goals and events | 2 | Descriptions are imperatives and events name one fact. The `Apply…`/`Close` outcomes say the labels are the item's category and target state, but the rule only tests `size(outputs.appliedLabels) == 2`: any two labels pass. `DraftImplemented` must point to where the change lives, but only the disclaimer is checked. |
| C6 Code | 1 | Rules are pure and agent loops are bounded, but two kinds of expression read an absent file and raise an error. See "The absent-file fault". |
| C7 Reproducible | 3 | Copies `a` and `b`: same 14 ends, same file counts, same hashes of the final `.md` files on every path; `summary.txt` differs only in timings. No children. |
| C8 Effort | 2 | `LOG.md`: 5 validate attempts (`compile --check`), 4 check runs, 781 s machine time (801 s less 20 s for the expert), $3.76. One check run was lost to all 14 paths failing on a missing `request`. |
| C9 Real agent | fail | `real-ready-for-agent`: `NOT ENDED (expected readyForAgent; … Triage/Pick)`. See "Real agent". |

## The absent-file fault

`writer/GUIDE.md:22` says `files["<path>"]` is `""` when the file is absent. The engine leaves the key out (`src/core/table-trigger.ts:122-125`), so the read raises `No such key`. The compiler passes the expression through unguarded (`compiler/chart.ts:130`, `:188`).

1. **`Settle` never opens on its first visit.** Its message tests `files["grillNotes.md"] != ""`, and that file exists only after grilling. Evaluator's path `x-grill` ended `failed`:
   `the entry of Settle failed: asks.settle.message: No such key: grillNotes.md`.
   With `"grillNotes.md" in files &&` added on a copy, the same path passes: `Verify`, `Settle`, two grilling rounds, `Settle`, `DraftBrief`, `readyForAgent`.
2. **A move to `ready-for-agent` without a brief ends `checkFailed` with a real agent.** The rule tests `files["comment.md"] == "" || (… outputs.commentUrl != "")`. With no comment the left side errors and the right side is false. Evaluator's path `real-move`, against a tracker fake that keeps state: the labels were applied (`{"labels":["bug","ready-for-agent"]…}`), the agent answered correctly three times, and the run still ended `checkFailed`. The reason given was `readyForAgent: No such key: comment.md`.
   `ApplyNeedsTriage` after `noProgress` has the same rule.

The scripted `ready-for-agent` path hides the second case: its stand-in returns a comment address although no comment was written, so the right side is true.

## Coverage

| Expected | Path | Result |
| --- | --- | --- |
| `readyForHuman`, `needsInfo`, `wontfix` | `ready-for-human`, `needs-info`, `wontfix` | pass, all by the direct move |
| `readyForAgent`, with a brief | `ready-for-agent` | passes without a brief (`AskBrief:briefSkipped`) |
| `needs-info` returns when the reporter replies | none | `Path:needsTriageDue` is never taken |

The grilling loop has no path either. 11 of 39 leaves are never run: `MarkNeedsTriage`, `Verify`, `Settle`, `Grill`, `AnswerRound`, `SettledTransition`, `ConfirmSettled`, `ConfirmUnusual`, `DraftBrief`, `DraftBugRejection`, `RecordRejection`. The writer's last message says so; `RESULT.md` still opens with "Verified".

**What the cap hid.** With the slice removed, the same model gives an identical chart and 27 generated paths. Of the 13 dropped:

- 4 end `failed` on the `Settle` fault: `answer-round-round-answered`, `grill-request-shaped`, `confirm-settled-unusual-refused`, `confirm-unusual-unusual-refused`.
- 2 fail because the generator built them wrongly: `confirm-settled-unusual-confirmed` lacks an answer for `ConfirmUnusual`, and `outcome-closing-due` takes a route `ConfirmMove` cannot give.
- 7 pass.

## Path checks

- `check.sh` printed no `AMBIGUOUS` line; each path pins its `route`, which is what tells it apart.
- The `files` checks look only for headings the stand-in template always writes, and most `vars` checks repeat the stand-in's own sample. They tell nothing beyond the route.
- Some samples contradict each other: `pick-picked` has `conflictingRoles: "needs-info, ready-for-agent"` on an item read without a conflict.
- `check.sh` lists four values no path checks where they are used: `wontfixNote`, `direction`, `grillQuestions`, `grillAnswers`.
- `pick-picked` is described as sending `picked` "back to `ReadItem`"; it is a first visit, not a loop.

## Real agent

| Run | Setup | Result |
| --- | --- | --- |
| `real-ready-for-agent` (**C9**) | as generated | `NOT ENDED` at `Pick`. The path has no `request`, so the default ("Show me anything that needs my attention") was used. `Interpret` and `ListAttention` answered it correctly; the path has no answer for `pick`. |
| `real-move` (evaluator's) | `request` set | `checkFailed`. The generated `gh` fake never shows an edit, so the agent saw `"labels": []` after labelling; the absent-file fault also applies. |
| `real-move` (evaluator's) | `request` set, fake keeps state | `checkFailed`, from the absent-file fault alone. |
| `real-grill` (evaluator's) | `request` set, `Settle` patched, generated fake | `failed` at `MarkNeedsTriage`: the agent could not see its label and returned no event. |
| `real-grill` (evaluator's) | the same, fake keeps state | `Interpret` to `Recommend` worked; stopped by the checker while `Verify` was running. |
| `real-grill` (evaluator's) | the same, with the checker's `waits` corrected on my copy (finding 5) | **pass**, `readyForAgent`: `Verify`, `Settle`, `Grill`, `Settle`, `DraftBrief`, `ApplyReadyForAgent`, one call each. The tracker ends with `bug` and `ready-for-agent` and the posted brief. `Grill` found nothing to ask, so no real agent has run a question round. |

So the design works with real agents once the path, the fake and the `Settle` message are fixed.

What the agents wrote was good. `findings.md` names `src/export.js`, its `slice(0, -1)`, where it searched and the one unrelated prior rejection. `recommendation.md` gives `bug`, `ready-for-agent` with reasons. In the passing run `verification.md` reproduces the loss for four inputs with the code path, and `comment.md` opens with the disclaimer and has testable acceptance criteria.

## Fidelity

- **Asked twice.** Evaluator's path `x-unusual` shows the same question at `ConfirmUnusual` and again at `ConfirmSettled` ("Moving #42 from ready-for-agent to ready-for-human looks unusual. Go ahead?") for an unchanged target. The source asks once.
- **Direction only passed on indirectly.** `Direct` collects "Anything else to take into account", but only `Verify` reads `direction`. In the passing real run it reached the brief because `verification.md` happened to repeat it.
- **Covered well:** the PR deltas (`itemKind`, `[PR]` tags, external PRs only, check out and run), the disclaimer (a constant, checked on each draft), the three `wontfix` comments, conflicting roles, the setup message and resuming from notes.
- **Outside systems** are agent steps using `gh`, recorded in `RESULT.md`.

## Hierarchy

There is one composite, `Grilling`. It is a real phase: one purpose, an outcome, its own `grillQuestions` and `grillAnswers`, and a declared output `grillNotes.md`. The other 37 leaves sit directly under the root with 25 shared cells. "Apply the outcome" is a clear phase in the source (`Outcome`, `Closing`, seven drafts, five applies, all sharing `comment.md`) and is not one here.

So an agent's context is only the root's line. "Where this state sits", from `.home/ready-for-agent/runs/…/jobs/agent.ReadMove.1.json`:

> - Process Triage — Move an issue or external pull request through the triage roles, or show what needs attention. Expected outcome: The item carries one category role and one state role, with the comment its state asks for, or the list asked for is written; else nothing more is changed.

The inputs are declared, but each prompt then lists them again by hand under "What to read" and "What to produce". Every tracker prompt also carries a broken sentence: "The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command".

## Tiers

No state lacks a tier or effort, and none names a vendor model.

| Tier, effort | States | Fit |
| --- | --- | --- |
| small, low | `Interpret`, `AnswerQuery`, `MarkNeedsTriage`, `ApplyReadyForAgent`, `ApplyReadyForHuman`, `ApplyNeedsInfo`, `ApplyNeedsTriage`, `Close` | yes |
| normal, medium | `ListAttention`, `ReadItem`, `ReadMove`, `Explore`, `Recommend`, `DraftBrief`, `DraftHumanBrief`, `DraftNotes`, `DraftProgress`, `DraftImplemented`, `DraftBugRejection`, `RecordRejection` | yes |
| normal, medium | `Grill` | too low: it does the domain modelling and edits `GLOSSARY.md` and ADRs, so `big`, `high` |
| big, high | `Verify` | yes: it reproduces the bug or runs a PR's tests |

## What the model could not express

Recorded as departures, both fair:

- The wait for the reporter's reply: the run ends `needsInfo` and a later run resumes from the notes.
- "The maintainer can override at any time": only at a form or at the start.

Not recorded:

- **Which tracker labels were really applied.** The rule sees only what the agent returns. It could still compare that with `params.labelMapping`.
- **A fake with state.** `fake.responses` in the schema are fixed answers, so no agent can confirm its own edit.
- **The skills the source calls.** `Grill` has the `Skill` tool, but the model cannot supply "grilling" and "domain-modeling". The real agent noted they "were not available (unknown skill)" and went on; `RESULT.md` does not mention the dependency.

## Findings

The folder has no `FRICTION:` lines (the D pipeline does not write them); quotes are from the writer's transcript and the reruns.

1. **high, skill (D compiler):** optional files are read unguarded, so the main route fails. Fix in `compiler/chart.ts` (and `writer/GUIDE.md:22`): compile `files["x"]` for an optional read to `("x" in files ? files["x"] : "")` in messages, checks, sets and conditions.
2. **high, skill (D compiler):** `compiler/routes.ts:204` drops every route after the 14th without a word. Fix: remove the cap, or choose routes so every leaf and loop is covered, and report any dropped route as a finding. Writer: "the generator stops at 14 paths, and none of them goes through these steps."
3. **high, skill (D compiler):** the real-agent path is generated without `request` and with a fake that ignores edits. Fix: have `compiler/compile.ts:88-91` set each parameter from the model's `example` for that route, and add state to the fake in `model.schema.json` and `compiler/artifacts.ts`.
4. **medium, skill:** `scripts/cases.mjs` never evaluates a leaf's entry (form messages, defaults, writes), so it reported `cases: ok` on a form that cannot open. Fix: call `evaluateEntry` with each optional input present and absent.
5. **medium, skill:** `scripts/trace.mjs` `waits` treats `pending`, `blocked` and `running` jobs as active, but a working agent's job is `started`. A slow agent call is cut off as "waits on nothing". Fix: add `started`.
6. **medium, skill (D compiler):** stand-in samples contradict the route (a comment address with no comment), which hid a broken rule. Fix in `compiler/artifacts.ts`: leave out optional outputs the route does not produce, or require an `example` per outcome variant.
7. **medium, skill (D compiler):** the guide discourages phases, leaving 37 leaves flat. Fix in `writer/GUIDE.md`: ask for a phase where the source has a numbered step with several branches sharing a file.
8. **low, engine:** a missing file reads as an error in CEL, and `cli validate --strict` does not warn about an unguarded read of a `required: false` input. Fix: warn, or read it as `""`.
9. **low, skill (D compiler):** a custom outcome `message` replaces the list of required outputs, so a `ReadMove` answer missing `item.md` is told only to "Return conflictingRoles…". Fix in `compiler/chart.ts:133`: append it to the generated text.
10. **low, scenario:** `expectations.md` does not say whether the grilling loop needs a path. Fix: name it.

## Top three changes to the compiler

1. **Guard optional file reads**: `compiler/chart.ts`, and correct `writer/GUIDE.md:22`. Raises C6 and C2, and makes the main route run.
2. **Stop dropping routes silently**: `compiler/routes.ts:204`. The writer would have seen the first fault in its own check.
3. **Make the real-agent path and the fake playable**: `compiler/compile.ts:88-91`, `compiler/artifacts.ts` and `model.schema.json`. Needed for C9, together with change 1.
