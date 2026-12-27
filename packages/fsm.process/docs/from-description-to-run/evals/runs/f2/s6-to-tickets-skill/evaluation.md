# Evaluation: s6-to-tickets-skill, f2 (Formalize3)

Everything was rerun on fresh copies with a frozen copy of the skill's scripts. **Total: 21 / 24. C9: pass.** The pass covers the real-tracker branch only: with a real agent, the local-files branch cannot publish.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict` prints `valid: ToTickets` with no warning on both copies; `cli build` succeeds. |
| C2 | 3 | 19 of 19 scripted paths PASS on both copies. The expected ends are covered: published (tracker: `as-given`, `published`; local: `publish-files-revised`), declined (`cancelled`), a cyclic draft sent back (`fetch-revised`, `Draft` visited twice), the agent failing (`failed`, `publish-issues-failed`, `publish-files-failed`), and the quiz loop (`quiz-changes-asked`). |
| C3 | 3 | Every section of the source is in the chart: gather, optional exploration, draft (vertical slices, prefactor first, expand-contract, the integration branch), quiz (all three questions), and publishing both ways with sub-issue and label. The frontier is out of scope with a fair reason. `ReportPublished` and `trackerDown` come from the owner's answers, not from invention. |
| C4 | 1 | **`PublishFiles` has to write files and has only `read_data`** (`process.fsm.json:1520`). With a real agent it wrote nothing and the run ended `publishStopped` (below). Also, `Breakdown` is the only phase; the three publishing states share data and have none. The rest is right: a person's form, data decisions, scripted stand-ins, fitting tiers. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. Faults: `PublishFiles`' outcome, "published holds each ticket's file path" (`:1443`), is true when no file exists; `ReportPublished` offers the same event twice with two descriptions (`:1728-1729`, `:1738`, `:1744`), and the second rule can never fire. |
| C6 | 3 | CEL tables only, one event per answer. Agent loops are bounded (3 rounds, then `checkFailed`); the only unbounded loop goes through a person. No spawns or counters to make idempotent. |
| C7 | 3 | All 19 traces are identical between the copies (end, steps, children, files) once the copy's own folder name is normalised. One instance per run, no children. |
| C8 | 3 | 3 `Compile` (validate attempts), 1 `Check`, no fix round. 411 s machine time, $1.351, 3 agent calls, 2 question rounds. `LOG.md` quotes the writer on its own `cat` blocked on stdin: a small snag, not counted as a dead end. |
| C9 | pass | `real-as-given` ended `published`, as expected. |

## C9: the real agent

Route: `Fetch` → `Explore` → `Draft` → `Quiz` → `PublishIssues` → `published`, one call each.

- `source.md` has the issue's body and Dana's comment; its layout is rebuilt under the two headings.
- `codebase.md` has the four headings, the glossary terms, ADR 0001, and says what it did not find.
- The draft has two vertical slices, the second blocked by the first.
- The fake `gh` log shows the issues created in order (13, then 14), each labelled `ready-for-agent` and made a sub-issue of 12, then the native edge from 14 to 13. Nothing closed or edited issue 12.

### The local-files branch, also run with a real agent

`real-as-given` does not reach `PublishFiles` or `ReportPublished`, so I added a path with `tracker: "local"`, in a copy.

| Run | Result |
| --- | --- |
| As compiled | **FAIL**: expected `published`, got `publishStopped`. No `.scratch` file was written. |
| Same path, `Read` and `Write` added to `PublishFiles` | **PASS**: two files, `01-…md` and `02-…md`, in the source's template |

The agent's own words in the failing run: "I have no tool in this session that can create files: my only tools are `read_data`, `submit_outputs` and `StructuredOutput`". It did not claim success. `ReportPublished` then reported truthfully that nothing was published.

Cause: `toolsOf` (`formalize3/compiler/chart.ts:568`) adds `Write` only when a step writes a **file cell**. These files go into the repository, so the step writes only the variable `published`. The model lists no `tools` on the step, and no check notices.

## Agent states

| State | Tier, effort | Fits? |
| --- | --- | --- |
| `Fetch` | small, low | yes: copying |
| `Explore` | normal, medium | yes |
| `Draft` | big, high | yes: design |
| `PublishIssues` | normal, medium | yes: several commands in order |
| `PublishFiles` | small, low | yes: copying into a template |
| `ReportPublished` | small, low | yes |

No state names a vendor's model.

## Hierarchy

`Breakdown` is a real phase: it holds the draft and quiz loop, keeps `feedback` local, and declares `tickets` and `featureSlug` as outputs that `Draft` writes. Publishing (`PublishIssues`, `PublishFiles`, `ReportPublished`) is flat, although the three share `published`, `report.md` and `tickets`. Its agents see only the root's context.

`Draft`'s prompt (`.home/published`, `agent.Draft.1.json`):

> ## Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets with their blocking edges and publish them to the configured tracker. Expected outcome: published lists every approved ticket with its reference and its blockers' references; else report.md says what was published and what was not, notice.md says what stopped the run earlier, or the user left the breakdown unapproved.
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them, drafting again until the user approves. Expected outcome: tickets holds the breakdown the user approved, blockers first.
>   - variable `explorationNote` = "" — What the quiz tells the user when the codebase could not be explored; empty when it was.

`PublishIssues`' section has the first bullet only.

## Expectations

| Expectation | Result |
| --- | --- |
| Sequence: gather, explore, draft, quiz, publish | met |
| Quiz loop; feedback reaches the next draft; declining publishes nothing | met |
| Draft gives the tickets and the wide-refactor sequence | met: a `kind` per ticket (`expand`, `migrate`, `contract`, `integrate`). No path plays a wide refactor. |
| Tracker given at start; local files or a real tracker | **half met**: both branches are in the chart, the local one cannot write |
| Dependency order, blockers first | met: numbered at the draft, one agent publishes in that order |
| A blocking cycle is caught | met: `b < t.number` (`:1019`) refuses it |
| The parent issue is never closed or changed | met: only the sub-issue link the source asks for |
| Ends | met |
| Outside resources are start inputs; agent states list the tools they need | **not met for `PublishFiles`** |

## Do the paths prove anything?

No `AMBIGUOUS` line. My own checks, run in copies with the layers off so that only the paths judge:

| Change | Result |
| --- | --- |
| The draft check no longer refuses a cycle | caught: `fetch-revised` FAIL |
| The quiz no longer passes the feedback on | caught: `quiz-changes-asked` FAIL |
| Three cyclic drafts in a row (my path) | ends `checkFailed`, as it should |

Weak spots:

- **Local publishing is not tested.** `publish-files-revised` passes with no file under `.scratch`: the stand-in returns only the record, and the path has no `files` check on the tickets.
- **The local failure paths play tracker data.** In `publish-files-failed`, `report.md` says ticket 1 is `acme/shop#13` and "The tracker answered: HTTP 502". The path checks only the three headings.
- **A wrong parent passes.** In `published`, `parentIssue` is `none` and the records still name `acme/shop#12`: the check skips `parent` in that case.
- 6 of 41 pairs are on no path (`unproved`): `failed` and `checkFailed` of `Explore`, `Draft` and `ReportPublished`. My cyclic path covers `Draft:checkFailed`.

## What the model could not express

The model declares no departures, and RESULT.md says "None". Two gaps are not declared:

1. **Files an agent writes into an outside folder.** The model has no way to say that `PublishFiles` produces `<repository>/.scratch/…`. The missing tool, the outcome that does not mention files, and the untested path all follow from it.
2. **Whether the effect happened.** Both publishing checks test only the record the agent returns, never the issues or files.

The library lacks one thing the source asks for: working publication to local files.

## Top three changes to the compiler, schema or guide

1. **Give a step the tools its work needs.** `formalize3/model.schema.json` and `formalize3/compiler/chart.ts` (`toolsOf`): let an agent step declare files written under a folder parameter (for example `writesUnder: { param, pattern }`) and add `Read` and `Write` from it. Until then, `formalize3/compiler/completeness.ts` should report an agent step that reads a folder parameter, returns only variables and has no tool that writes or runs commands, when its description or brief says to write files. Raises C4.
2. **Test the effect, and run every publishing branch for real.** `formalize3/compiler/artifacts.ts`: the stand-in of such a step writes the files, the path checks them, and one `real-*` path is generated per branch that changes something outside. `check.sh` already prints "not run by a real agent here: PublishFiles ReportPublished". Would have exposed the C4 fault.
3. **Keep one event per outcome.** `formalize3/compiler/model.ts` (the end renaming, "sent as"): merge outcomes that become the same event with the same condition, or refuse them. `formalize3/writer/GUIDE.md`: an outcome names the effect ("each ticket has its file"), not only the record of it; and steps of one source stage that share cells form a phase, publishing included. Raises C5 and helps C4.

## Findings

See `evaluation.json`. There is no `FRICTION:` line to quote: this folder has no session log of the skill's kind.
