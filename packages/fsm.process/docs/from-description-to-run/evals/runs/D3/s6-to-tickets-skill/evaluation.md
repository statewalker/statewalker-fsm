# Evaluation: s6-to-tickets-skill, run D3 (alternative D, the compiler)

**Total 21 / 24. C9: fail.** The chart is faithful and every scripted path passes twice. The real-agent run failed. In the prescribed run the first agent read every start parameter as null and ended the run at `referenceUnreadable`. The compiled chart does not show agents their start parameters. A separate bug in the skill's checker stopped my two repeats at `Draft`.

I reran everything on fresh copies with a frozen copy of the skill's scripts. This was not a skill session, so there are no `FRICTION:` lines to quote. The evidence is the driver's logs, the compiler's source and my reruns.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | Copies `a` and `b`: `validate: ok; build: ok`. My own `cli validate --strict` reports `valid: TicketFile, ToTickets`, with no warnings. |
| C2 | 2 | All 20 scripted paths pass. They cover 5 of the 6 expected routes; no path has a cyclic draft. |
| C3 | 3 | Every stage, decision, question and template of the source is in the chart. The gaps are listed as departures, and what the source leaves open was asked. |
| C4 | 2 | People, decisions, children, tools, tiers and efforts are right. The chart is flat (no composites), and agents are not given their start parameters as inputs. |
| C5 | 2 | Imperatives and one-fact events. Several outcomes are not checkable facts, and the root outcome is untrue when issue publishing stops half-way. |
| C6 | 3 | Ordered CEL tables only (`cases: ok (14 table leaves, 934 cases …)`). Agent rounds are bounded at 3; the quiz loop has a person in it. Spawn keys are fixed per ticket and visit. |
| C7 | 3 | `a` and `b` give the same 20 results, instance counts, file names and file contents. |
| C8 | 3 | `logs/d/ops.log`: 1 `compile --check`, 2 `check.sh`, no dead end. Machine time 176 s (187 s wall less 11 s for the expert), cost $1.61. |
| C9 | fail | `check.sh c claude real-published` → `FAIL real-published (expected published, got referenceUnreadable)`. |

## C2: expected routes

| Expected | Path | Result |
| --- | --- | --- |
| published, local files | `published-2` and six more | PASS |
| published, real tracker | `published` and seven more | PASS |
| changes asked, then a new draft | `quiz-changes-asked`, `-2` | PASS |
| declined at the quiz | `cancelled` | PASS |
| the agent failing | `failed` (at `Fetch`) | PASS |
| a cyclic draft caught | **none** | the chart does catch it (probe below) |

My probes, on a scratch copy, played a draft where 01 and 02 block each other:

- One cyclic draft is sent back: `Draft -revise-> Draft -drafted-> Quiz … published`.
- Three cyclic drafts end at `checkFailed`, before the quiz.
- A change request with blank text reopens the form.

They show the chart is right. They earn no C2 credit, because the run did not ship them.

### Path checks

- No `AMBIGUOUS` lines. Every scripted path pins its route, and looping states pin their visits.
- **The ticket files are never checked.** Four `NEEDED` lines say so (`ticket`, `blockers`, `featureSlug`, `status`). A broken template would pass all seven local paths. I read the files: they match the source's template.
- **The feedback loop is not shown to work.** `quiz-changes-asked` asks to split ticket 02, yet all three drafts are the same two tickets. The check on `feedback` proves it was stored, not that it changed a draft.
- **Checks that tell nothing:** the four `codebase.md` headings and `featureSlug` are the same on every published path.
- **`draft-revised` returns no tickets at all**, so it never exercises the rule on blocking edges.
- `real-published` checks only its end.
- 8 of 34 state and event pairs are taken by no path, including `PublishIssues:failed`.

## C3: fidelity

- The tracker check with its setup notice, the optional fetch and exploration, the slice and wide-refactor rules, the three quiz questions and both templates are all present.
- Nothing is invented. `referenceUnreadable` and `cancelled` come from the owner's answers.
- No step closes or edits the parent issue, and the prompt forbids it. In the published real runs no agent tried to edit or close #12. They did link sub-issues to it, as the source asks.
- One weakness, not scored: approving with text in `changes` publishes and drops that text silently. The generated paths do this: `paths/published.json` approves with "Split 02 into saving the setting and honouring it."

## C4: primitives, hierarchy, agents

**Hierarchy.** The 14 leaf states sit in two processes with no composite. The writer had one phase, `Breakdown`, and removed it because "the compiler was dissolving [it] anyway" (`logs/d/fix-transcript.txt:88`). So agents see only the root:

> ## Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each declaring the tickets that block it, and publish them to the configured tracker. Expected outcome: The tickets the user approved are published, as files or issues; else nothing is published.
>
> ## Inputs
>
> - none

That is `Fetch`, whose work is defined entirely by `reference`, `repository` and `trackerDoc`.

**Tiers and efforts.** All fit, and none names a vendor's model.

| State | Tier | Effort | Fits |
| --- | --- | --- | --- |
| `Fetch` | small | low | yes, a copy |
| `Explore` | normal | medium | yes |
| `Draft` | big | high | yes, design |
| `PublishIssues` | normal | medium | yes |

**Score.** I gave 2, and it is borderline. The primitives are right, but the two hierarchy and context gaps are real. A stricter reader could give 1.

## C5: outcomes that are not facts

- `ExplorationNeeded`: "An unexplored codebase is explored; an explored one goes straight to the draft." This describes routing. `TrackerKind` and `ReferenceGiven` are alike.
- Root: "else nothing is published". `PublishIssues` can fail after creating some issues. The run then ends `failed` or `checkFailed`, with issues on the tracker and none recorded.

## C9: real agent

| Copy | Library | Checker | End |
| --- | --- | --- | --- |
| `c` (the prescribed run) | as shipped | as shipped | `referenceUnreadable` |
| `e`, `f` | as shipped | as shipped | stopped at `Draft`: "waits on nothing" |
| `g` | parameters declared as inputs | as shipped | stopped at `Draft`: "waits on nothing" |
| `h`, `i` | as shipped | patched | `published` |
| `j` | parameters declared as inputs | patched | `published` |

**Cause 1, the library.** The prompt says to read `reference` "through `read_data`", but that tool takes only `file` or `shared` and returns null for a file that does not exist (`src/agents/tools.ts:72`). In `c` the agent called `read_data {"file": "reference"}`, got null, and reported "The run's `reference` start parameter is empty (null)". In `e` and `f` the agent first called it with no input, which lists the variables. So 1 of 5 runs of the shipped library failed this way. With the parameters declared as inputs, both `Fetch` calls passed and needed a single `read_data` call. That is a small sample.

**Cause 2, the skill's checker.** The engine marks a working job `started` (`job-records.ts:49, 206`). `trace.mjs:282` counts only `pending`, `blocked` and `running` as work, so a quiet agent call is stopped as idle. The `Draft` job was `started` in all three stopped runs. Adding `started` in a scratch copy fixed it; `Draft` needs 22 to 26 s.

**What the agents wrote** (`h`, read in full; calls also checked in `i` and `j`):

- `source.md` has the full body and the comment. `codebase.md` has all four headings, the glossary and the outbox ADR.
- The tickets are vertical slices with the prefactoring first, in dependency order, with testable criteria.
- Every issue was labelled `ready-for-agent`, created blockers first, made a sub-issue of #12 and linked with a native blocking edge.
- The fake `gh` keeps no state for reads: a created issue reads back as "Ticket", with no body or links. In `h` the agent then tried `gh issue edit` on 14 and 15, which the fake does not know.

## What the model could not express

Declared departures:

- Local ticket files go to `.scratch/` in the run's shared data, not in the repository. The path is the source's, and the skill's own `agents.md` allows this.
- Local files are written at the same time. Their numbers carry the order, which is reasoned and acceptable.

Not declared:

- Start parameters cannot be shown as an agent's inputs. The compiler drops them without a finding.
- A bad stand-in answer cannot be given, so no path can show a cycle being caught.
- A different answer per round cannot be given, so no path can show feedback changing a draft.
- A partly finished external effect has no record: issues created before a failure are lost to the run.

## Top three changes to the compiler

1. **Declare start parameters as agent inputs.** `compiler/chart.ts:334-335` filters reads to cells. Add the parameters in `reads` to `inputs.variables`, so the prompt shows their values. In `compiler/artifacts.ts:17`, stop naming `read_data` as the way to read them.
2. **Let an outcome carry counter-examples, and rounds differ.** `model.schema.json`: `badExamples` beside `example`, and an example per visit. `compiler/artifacts.ts:76` (`malformedRow`): play them in the `-revised` paths. `writer/GUIDE.md`: a `check` needs one bad example per rule.
3. **Check what children write.** `compiler/simulate.ts` follows no child and skips shared files. Evaluate the child's `write` for each item and add the result to the path's `files`. In the compiler's `check.sh`, treat `NEEDED` as a finding.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill | high | The checker stops healthy real-agent runs. | `scripts/trace.mjs:282`: add `"started"`. |
| skill | high | D compiler: agents are not given their start parameters. | `compiler/chart.ts:334-335`, `compiler/artifacts.ts:17`. |
| skill | medium | D compiler: no path shows a cycle caught or feedback changing a draft. | `model.schema.json`, `compiler/artifacts.ts:76`, `writer/GUIDE.md`. |
| skill | medium | D compiler: files written by children are unchecked, and `NEEDED` still prints `check: ok`. | `compiler/simulate.ts`, the compiler's `check.sh`. |
| skill | medium | D compiler: phases that group a real stage are dissolved, so agents see only the root. | `compiler/chart.ts` (`prunePhases`): report the dissolved phase and keep one the writer marks as a stage of the source. |
| skill | low | D guide: optional change text is lost on approval, and generated approvals include it. | `writer/GUIDE.md`, form; `compiler/artifacts.ts` (`formAnswers`): leave optional fields out of an answer that does not need them. |
| skill | low | D guide: fakes keep no state for reads, so agents see their own writes missing. | `writer/GUIDE.md`, "Outside systems": document `sets`, `when`, `unless` and `once`. |
| engine | medium | `read_data` returns null for an unknown file, even when a variable has that name. | `src/agents/tools.ts:72`: accept `variable`, or return an error naming it. |
| scenario | low | It is unclear whether a caught cycle needs its own path or only a working check. | `expectations.md`: say which. |
