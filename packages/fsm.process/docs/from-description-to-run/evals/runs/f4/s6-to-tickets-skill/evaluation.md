# Evaluation: s6-to-tickets-skill, f4 (Formalize3 compiler)

Total: **23 / 24**. C9: **pass**. Everything was rerun on fresh copies `a` and `b`, one after the other, with a frozen copy of the skill's scripts. The process follows the source closely and the real agents published correct tickets. Its weak spots are the record kept when publishing fails, and generated paths that never check the published result.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: ToTickets`, exit 0, no warning; `cli build` exit 0. |
| C2 | 3 | 24 of 24 scripted paths PASS on both copies. Expected ends and loops: published on a real tracker (`published`, `as-given`) and as local files (`publish-files-revised`); declined at the quiz (`quiz-cancelled`); quiz loop (`quiz-changes-asked`, two rounds); a cycle sent back (`fetch-revised`) and failed after 3 calls (`draft-check-failed`, tickets 1 and 2 blocking each other); agent failing (`draft-failed`, `fetch-failed`, `publish-*-failed`). |
| C3 | 3 | Every stage is present: setup check, reference, optional exploration, draft with the expand, migrate and contract sequence, quiz, both trackers. Both templates, the label, sub-issues and the parent rule are in the publishing prompts. `AskReference` and `alreadyPublished` come from the owner's answers (`logs/expert/r1-answers.txt`), not from invention. The frontier is out of scope with a reason. |
| C4 | 3 | The person is an `asks`; four data decisions are event tables; agents hold the tools they need (`Bash` for the tracker, `Write` for files). Numbering in dependency order is a rule (`b < t.number`, chart line 1249), so a cycle cannot reach the quiz. No child per ticket, which the expectations allow; MAPPING.md does not argue the choice. |
| C5 | 2 | Descriptions are imperatives, events name one fact, composite outcomes come from their children. One point off: the end `notPublished` and `TellProblem` promise what was and was not published, which is false when `PublishIssues` ends `checkFailed` or `failed` (finding 1). |
| C6 | 3 | CEL tables only, one event per rule; agent steps are limited to 3 calls; the unbounded loops pass through a person. The only TypeScript is the stand-in player. One rule is too loose (finding 3). |
| C7 | 3 | Same 24 ends on `a` and `b`; the final `.md` files are identical by hash and every run has one instance (41 compared items, 0 differences). |
| C8 | 3 | `logs/metrics.json`: 2 `Compile`, 1 `Check`, no `Fix`, no dead end; 317 s machine time, 2 agent calls, $1.426, 1 question round (3 answers). The writer says its own first check run gave five findings; those runs are not logged and not counted. |
| C9 | pass | See below. |

## Hierarchy and context

`Source` (fetch, ask for another reference) and `Breakdown` (draft, quiz, draft again) are real phases: each has one purpose, a loop, a description, an outcome and declared `outputs` its leaves write. Exploring and publishing stand at the root, which fits. From `agent.Draft.1.json` of `as-given`:

> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each with its blocking edges, and publish them to the configured tracker. Expected outcome: published lists the approved tickets on the tracker with their blocking edges; […]
> - Inside ToTickets › Breakdown — Draft the vertical slices and quiz the user on them, redrafting until the user approves. Expected outcome: tickets holds the breakdown and verdict what the user decided on it.

Context comes from ancestors and inputs. The prompts list the inputs a second time under "What to read" and show the raw CEL check; this is long but harmless.

## Agent tiers

| State | Tier / effort | Judgement |
| --- | --- | --- |
| `Fetch` | small / low | copying a reference: fits |
| `Explore` | normal / medium | reading and judging code: fits |
| `Draft` | big / high | design of the breakdown: fits |
| `PublishIssues` | normal / medium | ordered outside effects with a read-back: fits |
| `PublishFiles` | small / low | filling a template: fits |

No state names a vendor's model.

## Real agent (C9)

`check.sh <copy> claude real-as-given`: `PASS real-as-given (published)`. Four agent states ran once each, none sent back.

- `fetched.md` holds issue 42's body and comment; `codebase.md` has its four headings and names the append-only ADR.
- Two vertical slices were drafted, the second blocked by the first.
- The fake's log shows two creates in order, one native blocking edge and two sub-issue links, then read-backs. Nothing edited or closed issue 42 apart from linking the sub-issues, which the source asks for.
- The issue bodies follow the template: `## Blocked by` is omitted because the edges are native.
- `PublishFiles` was not run by a real agent.

## Path checks

- No `AMBIGUOUS` line. Route and visits make the paths distinct.
- `vars` pins `featureSlug`, `verdict` and `feedback`, equal on nearly every published path: these tell little. `published` and `tickets` are never pinned (finding 2).
- The `quiz#2` and `quiz#3` checks include the accidental words 'drafted' and 'change' (finding 4).
- `problem.md` checks pin the misleading text of finding 1 as expected.
- One of 41 pairs is unproved: `Breakdown/Quiz:reask`. Its speculative path was dropped after the run.

### Evaluator's extra runs (on separate copies)

| Change | Result |
| --- | --- |
| Stand-ins return issue 777 with parent 999, and other local file names | both paths PASS |
| `feedback` and `tickets` removed from Draft's inputs | `quiz-changes-asked` PASS, warnings D2 and D5 |
| Quiz answered 'too coarse', edges wrong, 'split 1', approve | ends `published` |

## What the model could not express

- **One file per ticket in the repository composed by code** (departure): a write step has a fixed list of files, so an agent writes them and only the returned paths are checked.
- **Slice quality, a contract waiting for every migrate batch, an unmodified parent** (departure): asked of the agent, not checked. The rule only requires a contract to be blocked by some migrate ticket.
- **Not declared:** the partial record of a failed publication, a new draft that must differ after feedback, and an approval that contradicts its own answers.

## Top three changes to the compiler, schema or guide

1. `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`: a step with outside effects hands its partial record to `failed` and `checkFailed` too. This is the change that would have raised the score (C5).
2. `formalize3/compiler/simulate.ts:456-463`: check lists of objects in the generated paths' `vars`, at least the reached end's outputs. No score change here; it makes C2's passes mean more.
3. `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`: a check that skips itself on an empty cell says what the empty case requires. No score change here; it closes finding 3.

## Findings

There are no `FRICTION:` lines: this folder was not made by a session of the skill. Findings on the compiler carry the target `engine`.

1. **engine, high.** A failed publication loses its own record. In publish-issues-check-failed the variable `published` holds ticket 1 as issue 101, yet problem.md says 'This attempt has no record of a published ticket.' and then 'start again with the published tickets above', although none are listed. The end's description promises 'what was and was not published'. The same text tells a local-files run that its tickets 'stay on the tracker'. Only the trackerDown route is right, because only that outcome returns `created`.
   *Fix:* formalize3/writer/GUIDE.md (step kinds, agent; and 'Rules the checks hold you to'): a step with outside effects hands its partial record to `failed` and `checkFailed` as well, and the text written there reads every record it can have. formalize3/compiler/completeness.ts: add a FIX when `checkFailed` of a step that `uses` a system leads to a write that does not read the step's result cells. For this model, model.json TellProblem.files[0].content (line 1345): list `published` when `created` is absent, and word the local case by `params.tracker`.
2. **engine, high.** The generated paths do not check the main result. `published` and `tickets` are in no path's `vars`, because compiler/simulate.ts:456-463 skips every list of objects. Mutation tested: with ticket 1 stored as issue 777 under parent 999 (path published) and with other local file names (publish-files-revised), both paths still PASS.
   *Fix:* formalize3/compiler/simulate.ts:456-463: write lists of objects into `vars` too, at least for the cells in the reached end's outputs, compared as JSON; extend the skill's scripts/trace.mjs if its `vars` comparison does not take objects.
3. **engine, high.** The PublishIssues check accepts a false parent. It tests `vars.parentIssue == "" || p.parent == vars.parentIssue`, so with no parent issue any parent passes. The stand-in returns parent "42" in the no-reference runs (published, quiz-changes-asked: parentIssue is "" and published[].parent is "42") and nothing reports it. A made-up parent would be recorded as fact, next to the rule never to modify a parent issue.
   *Fix:* model.json line 1179: when parentIssue is empty require `!has(p.parent) || trim(p.parent) == ""`, and give the example without a parent. formalize3/writer/GUIDE.md (outcomes, `check`): a check with `cell == "" || …` also says what the empty case requires, with an example for each case. formalize3/compiler/completeness.ts: report a check that skips itself on an empty cell.
4. **engine, medium.** The feedback loop is only proved as a route. The three Draft stand-in rows of quiz-changes-asked are identical, and the drafted rule does not require a changed breakdown. Mutation tested: with `feedback` and `tickets` removed from Draft's inputs the path still PASSes (validate gives warnings D2 and D5 only). The form checks 'drafted' and 'change' are accidental: they are values of `event` and `verdict` that occur in 'Redrafted' and 'To change'.
   *Fix:* formalize3/compiler/artifacts.ts:153 (outcomeRow): vary the data of a later visit and echo the feedback the agent was given, as is done for children. formalize3/compiler/chart.ts: extend the 'sent back must change its document' rule to list cells after a person's send-back. formalize3/compiler/simulate.ts:289-301: leave out `event` and enum values from the generated form checks.
5. **engine, medium.** The quiz takes contradictory answers. An answer with granularity 'too coarse', edgesCorrect false, mergeOrSplit 'split 1' and verdict 'approve' ends `published` (evaluator's variant of paths/published.json). The user's objections are dropped and the tickets go to the tracker.
   *Fix:* formalize3/writer/GUIDE.md (form, answers): an approving answer states what its sibling fields must hold, else the form is asked again. model.json Quiz.approved: require granularity == right and edgesCorrect, or a confirming message.
6. **engine, low.** PublishFiles does not read `alreadyPublished`, though problem.md tells the user to start again with it, and its check sees only the returned paths, not the files (a stated departure). The stand-in writes no ticket file, so no scripted path shows a local ticket.
   *Fix:* formalize3/model.schema.json and compiler/chart.ts: let a write step take a `forEach` over a cell and a path in a repository parameter, so ticket files are composed by code. Until then, add `alreadyPublished` to PublishFiles.reads.
7. **skill, low.** check.sh prints no AMBIGUOUS line although no path checks the result the process exists for: `ambiguous` compares paths with each other only.
   *Fix:* .claude/skills/fsm-process-from-description/scripts/check.sh and trace.mjs: list each output of the reached end that no path of that end checks (paths-needed counts crossings between states, not the end's outputs).
