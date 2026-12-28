# Evaluation: s6-to-tickets-skill, n1 (Formalize3)

**Total 21 / 24. C9: pass.** Compiler output of `model.json`, judged from fresh copies with a frozen copy of the skill's scripts. The process covers the whole source, and real agents published correct tickets on both trackers. Two checks have holes, both reproduced below: the publish retry can go round without a bound, and naming one broken slicing rule turns off the other structural checks.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 valid and built | 3 | `valid: ToTickets`, no warning, also with `--strict`; `validate: ok; build: ok` on every copy. |
| C2 every path runs | 3 | 35 of 35 scripted paths PASS on both copies, no `AMBIGUOUS` line. Every expected end and loop has a path (below). |
| C3 fidelity | 3 | Every stage, decision and wait is in the chart; the only sentence left out is "Work the frontier", with the owner's reason. The added steps (`AskSource`, `Retry`, `Partial`, `Resume`) come from the owner's answers i3, i8 and the retry question. |
| C4 right primitives | 3 | Forms for people, tables for data decisions, agents with the tools they need, a counted loop. Hierarchy and tiers fit (below). |
| C5 goals and events | 2 | Two phase outcomes are false on their stopped exits, and four generated states repeat their outcome as goal and as acceptance (below). |
| C6 code | 2 | Tables only, `cases: ok (19 table leaves, 18914 cases)`. The person-free publish retry is not bounded in every case (probe 1). |
| C7 reproducible | 3 | The 35 traces of the two copies are identical (end, steps, visits, children, files, variables) once paths, ids and times are normalised. No children in either. The only file that differs is a git remote URL holding the copy's own path. |
| C8 effort | 2 | From `LOG.md`: 4 Compile (validate attempts), 3 Check, 766 s machine time, $4.85, 11 agent calls, 2 question rounds. No dead end. The rubric gives 3 only up to 3 attempts. |
| C9 real agent | pass | `PASS real-as-given (published)`. |

## C2: expected paths, and what the checks prove

| Expected | Path |
| --- | --- |
| published, real tracker | `as-given`, `issue-retries-twice` |
| published, local files | `published` |
| declined at the quiz | `called-off` |
| quiz loop, feedback reaching the next draft | `quiz-changes-asked` (Draft 3, Quiz 3; `changes` checked) |
| blocking cycle sent back | `gather-revised` (Draft's first answer: 1 blocked by 2, 2 by 1) |
| cycle never corrected | `draft-stopped` (3 refused drafts, `workStopped`) |
| agent failing | `gather-failed`, `draft-failed`, `write-files-failed`, `publish-issues-failed` |

The paths pin the route, visits, files and variables, so each is distinct. Three weak spots:

- **The quiz form check tells nothing.** All 25 paths that reach the quiz check the same two strings, "Order history" and "Orders from the old shop are not shown.". No path checks that a ticket title, an edge or what it delivers is shown, which is what the source asks for.
- **The redraft never changes.** In `quiz-changes-asked` the user asks to split ticket 2; the stand-in returns the same two tickets all three times.
- **No path sees a ticket file.** None of the 37 `WriteFiles` stand-in rows writes a file, and the check only reads the paths the agent claims. `gather-revised` is also a misleading name for the only path where a cycle is sent back and corrected.

## C4: hierarchy, tiers, context

`Gathering` (Gather, AskSource), `Breakdown` (Draft, Quiz) and `Publishing` (Where, the two publishers, Retry) are the source's stages 1, 3 with 4, and 5. Each has a purpose and declares outputs its leaves write: `plan.md`, `tickets`, `published`.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Gather` | normal | medium | yes |
| `Explore` | normal | medium | yes |
| `Draft` | big | high | yes: it is the design step |
| `PublishIssues` | normal | medium | yes: many commands, with read-back |
| `WriteFiles` | normal | medium | acceptable; `small` would do, the text is a template |

No `agent.model` anywhere. The section as given to Gather in the C9 run (`agent.Gather.1.json`):

> - Process ToTickets — Break a plan, a spec or a conversation into tracer-bullet tickets with their blocking edges, and publish them to the configured tracker. Expected outcome: published lists every approved ticket on the configured tracker with its blocking edges when the run ends published; else the end says why it stopped and what is there.
> - Inside ToTickets › Gathering — Gather the work to break down, asking the user once when there is nothing. Expected outcome: plan.md holds the plan, or gatherNote says what is missing.

## C5: where the words are false or empty

- `Publishing`: "published holds every approved ticket, or those before the one refused three times." (`process.fsm.json:2183`). Not so after `PublishIssuesStopped` or `WriteFilesStopped`.
- `Breakdown`: "tickets holds the breakdown the user approved, or the user called it off." (`:1129`). Not so on `draftStopped`; in path `draft-stopped`, `tickets` holds the refused cyclic draft.
- `GatherStopped`, `DraftStopped`, `PublishIssuesStopped`, `WriteFilesStopped` (`:954`, `:2073`, `:3447`, `:3721`): goal, outcome and acceptance are one and the same sentence.

## Two defects, reproduced

Both probes ran on a scratch copy, with added paths and stand-in rows; charts and rules were untouched.

1. **The publish retry is not bounded.** `refused` resets the count when the refused ticket is not the one retried last (`:3001`, and `:3328` for files). Nothing requires the new record to keep the tickets accepted before. A publisher that reports ticket 2 refused, then ticket 1, and so on, never spends its retries: `PublishIssues` 13 visits, `Retry` 12, no person in between, and it stopped only because the probe's 13th answer was `published`. The step's criterion "the tickets published before it are kept", said to be proven by "a check on what PublishIssues returns", is therefore not checked. It takes an agent whose record shrinks, so it is unlikely, but the bound is there for that.
2. **One named rule turns off the rest.** Draft's check (`:1708`) skips the prefactor and expand–contract conditions once `rulesNamed` is not empty. After the user insisted on one oversized ticket, a later draft whose contract was blocked by nothing, with `brokenRules` "none", passed and was published. The compiler's reviewers found this in round 1; it was marked `"simple": false`, left open, and never sent to the writer.

Also open, from reading only: the publishers apply `readyLabel` exactly as given and never see `triageLabels`. If the vocabulary spells the ready label another way and the caller leaves `readyLabel` at its default, the wrong label is applied. The reviewers raised label handling three times in round 2.

## C9 and two extra real runs

- **`real-as-given`**: Gather, Explore, Draft and PublishIssues ran for real. Three issues, #41 to #43, each a sub-issue of #40, native edges 42 on 41 and 43 on 42, label `ready-for-agent`, bodies as the template says. The first link calls sent a whole JSON object as the id; the agent's own read-back found it and repaired it. No call edits or closes #40; it reads back the same.
- **`WriteFiles` is not covered by the generated real path**, and that path approves at once. My own path (a plan in the conversation, local files, one change round) ended `published`: the draft became the two tickets asked for, and two files stood under `.scratch/order-history-and-reorder/issues/` in the template's form, 02 blocked by 01.
- **A relative spec path** (`docs/spec.md`): Gather is not given `codebase` (`prompts/Gather.md`, "What to read"), so nothing says where the path starts. The agent did find the file, by searching with Bash. It works, but by luck of the layout.
- The generated answers are filler ("Granularity 1", "Edges 1"), and the approval also carries "Split ticket 2: …", a change that approving does not make.

## What the model could not express

`RESULT.md` lists no departure, and I found nothing the source asks that is missing from the library. Two things are weaker than they read: local ticket files live outside the run, so code checks only the paths the agent reports; and the exemption for broken rules is all or nothing, because `brokenRules` is free text and not a list of rules.

## Top three changes to Formalize3

1. **`formalize3/compiler/review.ts`** (line 156): send medium findings to the writer even when they are not `simple`. Eight were left open here, among them defect 2.
2. **`formalize3/compiler/completeness.ts`** (the `cycle-unbounded` check, about line 996): a loop counts as bounded once it is declared. Report a counter that a step inside the same loop sets back, unless a check makes progress certain. **`formalize3/writer/GUIDE.md`**, `loops`: a retry counted per item needs a check that the record keeps what was accepted before.
3. **`formalize3/compiler/completeness.ts`**: report a phase whose outcome does not hold on one of its generated `*Stopped` exits. **`formalize3/compiler/model.ts`** (about line 1064): give those states a goal of their own.

## Findings

The full list, with fixes, is in `evaluation.json`. There is no `FRICTION:` line to quote: this folder has no session log.
