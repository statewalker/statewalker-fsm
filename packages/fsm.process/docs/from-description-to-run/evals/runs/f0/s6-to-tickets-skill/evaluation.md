# Evaluation: s6-to-tickets-skill (f0, Formalize3)

Total **20 / 24**, C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the scripts. The library was compiled from `model.json`, not written by a session following the skill, so there are no `FRICTION:` lines to quote; "skill" findings name the compiler, its schema or the writer's guide.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `validate: ok; build: ok`, with two D2 warnings (`exploration.md`, `source.md` "declare it lower"). Both are false (see the engine finding), but the rubric gives 2 for warnings. |
| C2 | 2 | 18 of 18 scripted paths pass on both copies. Published (issues, and local files), declined at the quiz, the quiz loop and an agent failing each have a path. The draft with a cycle has none: `fetch-reference-revised` sends back an answer with no outputs. |
| C3 | 3 | Every stage, the optional exploration, the quiz's three questions, the tracker branch, the expand-contract rules, both templates and "do NOT close or modify any parent issue" are in the chart or the prompts. The added steps (`AskReference`, `codebaseDown`, `trackerDown`) come from the owner's answers in `logs/expert/`. The three out-of-scope notes are reasoned. |
| C4 | 2 | People are `asks`, data decisions are CEL tables, publishing is a branch, and tools and tiers fit. Lost point: no composite at all (the phase `Breakdown` was dissolved), and the `codebaseDown` end does not declare the `tickets` it promises. |
| C5 | 3 | Descriptions are imperatives, outcomes name cells that can be checked, each event states one fact. Weak spot: a stale `notice` on some published runs. |
| C6 | 2 | Tables are pure, one event at a time; agent loops stop after 3 calls; `scripted/index.ts` imports only `../lib/standins.ts`. Lost point: a sent-back `PublishIssues` call is not idempotent and is not given what it already created. |
| C7 | 3 | Copies `a` and `b`: same end, route, visits, variables and file lists on all 18 paths, and identical fixture files. No path has children. |
| C8 | 3 | 3 `Compile`, 2 `Check`, no dead end; 382 s of machine time without the expert's wait, $2.03, 3 agent calls, 1 question round. |
| C9 | pass | `real-published` with claude: `ended (published)` in 43 s. |

## Real agents (C9)

- **The session's path.** Draft and PublishIssues ran. The gh log shows two `issue create` calls, blocker first, each with the label `ready-for-agent`, then the native `blocked_by` call on 44 with the id of 43. The Blocked by section is left out, as the source asks for native edges.
- **An extra path I added** (reference 42, no exploration notes, local tracker, one change asked at the quiz): `ended (published)` in 1 min 40 s, through FetchReference, Explore, Draft twice and PublishFiles. "Merge everything into one single ticket" gave a single ticket. The file `.scratch/share-note-by-link/issues/01-share-note-by-link.md` follows the template, and nothing else in the repository changed. Issue 42 was only read.
- Between the two runs all five agent states worked with a real model.

## Expectations

| Expectation | Verdict |
| --- | --- |
| Gather, explore optionally, draft, quiz, publish | met |
| Quiz loop; feedback reaches the next draft; declining publishes nothing | met (feedback shown by the real run, not by the scripted path) |
| Drafting is agent work, with tickets and the wide-refactor sequence | met: `kind` is expand, migrate, contract or integrate, and the check enforces their edges |
| Tracker branch, local file names, dependency order | met |
| A cycle is caught | met in behaviour: the check needs `b < t.number`. My probe: one cyclic draft is revised, then published; three end `checkFailed`. No path of the session covers it |
| The parent issue is never closed or changed | met; making each ticket its sub-issue is what the source asks |
| Resources are start inputs, and tools are listed | met: `reference`, `conversation`, `repository`, `tracker`, `trackerDoc` |

## Agent states

| State | Tier | Effort | Fit |
| --- | --- | --- | --- |
| FetchReference | small | low | fits: copying |
| Explore | normal | medium | fits: reading and summarising |
| Draft | big | high | fits: design |
| PublishFiles | small | low | fits: copying into a template |
| PublishIssues | normal | medium | fits: commands on an outside system |

No state names a vendor's model.

"Where this state sits", from `agent.Draft.2.json` of the extra real run:

> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each declaring its blocking edges, and publish the ones the user approves to the configured tracker. Expected outcome: published names every approved ticket's file or issue with its blocking edges; else notice tells the user why not every ticket is published, or the user cancelled before approving.

This is the whole section. With one level, no agent learns which phase it is in; the briefs carry that context.

## Path checks

- No `AMBIGUOUS` line. What tells the paths apart is `route` and `visits`.
- Many `vars` checks tell little: `featureSlug` and `explorationGap: ""` are the same on most published paths.
- `published`, the main result, is checked by no path, not even on `publish-files-revised`.
- `quiz-changes-asked` checks `changeNotes` but not that the draft changed; the stand-in returns the same tickets three times.
- `real-published` checks only `expect`.
- 10 of 43 pairs are taken by no path, among them `failed` and `checkFailed` of Explore, Draft and both publishing steps. `paths-needed` also reports `source.md` (FetchReference to Explore) as checked nowhere.

## What the model could not express

- **Departures:** one, and it only contests the two false D2 warnings. It is not a limit of the model.
- **Not recorded as a departure:** the rules check only the agent's record of what it published. The ticket files are in the repository, outside the run's files, so no rule can see that they exist or follow the template.
- **Lost in compiling:** the `Breakdown` phase, and `tickets` as an output of `codebaseDown`.
- **Missing from the library:** a safe second call of a step that acts on an outside system.

## Top three changes to the compiler, schema or guide

1. **Sent-back steps that act outside** (`formalize3/compiler/artifacts.ts`, `compiler/chart.ts`): give the next call its own earlier record and tell it to create only what is missing. Raises C6.
2. **Keep phases that hold a person's loop** (`formalize3/compiler/chart.ts`, `prunePhases`), and compile `ends[].outputs` into the root's outputs. Raises C4.
3. **A counter-example for each `check`** (`formalize3/model.schema.json`, `writer/GUIDE.md`, `compiler/artifacts.ts` `malformedRow`), played as the sent-back answer. Raises C2.

C1's lost point is an engine fix, not a compiler one: `src/definitions/scopes.ts:458`.

## Findings

- **skill, high.** A sent-back PublishIssues call can create the issues twice. The step's effect is outside the run, `revise` allows 3 calls, and `published` is not among its inputs. Probe (stand-in returns a record with one wrong blockedBy): the second call's prompt has no reference to the issues the first call created, yet says 'fix only what it names, keeping the rest'. Nothing tells the agent to look for existing issues.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts and compiler/chart.ts: for an agent step that `uses` a system and returns a record, add its own written cells as optional inputs of the next call, and add to the prompt: 'Your last call may already have acted: look up what exists and create only what is missing'. State the same rule in packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (Outside systems).
- **skill, high.** The chart is flat: 11 leaves under the root. The writer modelled the phase Breakdown (Draft and Quiz, the source's 'Iterate until the user approves the breakdown'), and the compiler dissolved it: 'it shares 1 cell(s) inside while 5 cross it' (logs/data.txt). Every agent prompt's 'Where this state sits' therefore names only the root.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts, prunePhases (the `contract >= 4 && contract > 2 * shared` test): keep a phase that holds a loop through a person, or do not count cells that are only read from outside; report the dissolved phase to the writer as a finding, not only as a note.
- **skill, medium.** No path drafts a blocking cycle, although the check that catches it is the main rule of Draft. Every `*-revised` path sends back an answer with no outputs at all (`malformedRow`), so the CEL `check` is never shown to refuse anything. My added paths prove the rule works: a cycle once is revised then published; three times ends checkFailed.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json and writer/GUIDE.md: give an outcome with a `check` a `counterExample` (cells that break it); packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts, malformedRow: play it as the sent-back answer.
- **skill, medium.** The loop path does not show that feedback reaches the next draft. quiz-changes-asked answers 'Changes 1' with granularity 'right', blocking edges 'correct', merge or split 'neither', twice, and the Draft stand-in returns the identical tickets all three times. (The real-agent probe shows that feedback does work.)
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts and compiler/routes.ts: on a revisit through a person's answer, vary the stand-in's text per visit and check the new text in the reopened form (`forms`: `quiz#2`); use non-default enum values on the answer that asks for changes.
- **skill, medium.** The end codebaseDown declares outputs notice and tickets in the model, and RESULT.md says it 'gives notice and tickets', but the root's outputs in process.fsm.json are only published and notice. `ends[].outputs` is checked in completeness.ts and never compiled.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts (root outputs, about line 752): add the union of `ends[].outputs` to the root's declared outputs.
- **engine, medium.** The two D2 warnings are false: Draft and Explore read source.md, and Draft reads exploration.md. `scopes.ts:455` counts an optional variable read of a leaf (`v.required !== false || node.isLeaf`), and `scopes.ts:458` drops an optional file read (`f.required !== false`). It cost a Fix round (56 s, $0.65), a departure and C1's third point.
  Fix: packages/fsm.process/src/definitions/scopes.ts:458: use the same condition as for variables, `f.required !== false || node.isLeaf`.
- **skill, low.** The prompts of FetchReference and PublishIssues end with a broken sentence that also ties the process to the fixture's tool: 'The real issue tracker the project uses (GitHub, Linear, ...), reached as trackerDoc says. is reached with the `gh` command (Bash).' On a Linear tracker this contradicts trackerDoc.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts:93: strip the description's final full stop, and leave the command out when a parameter (here trackerDoc) documents how the system is reached.
- **skill, low.** notice stays set on runs that end published: explore-codebase-unavailable and ask-reference-conversation-chosen end `published` with notice 'Notice 1', while the root's outcome says notice tells why not every ticket is published.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts: clear a result cell that the reached end does not list in `ends[].outputs`.
- **skill, low.** The generated real-agent path takes the shortest route, so it runs only Draft and PublishIssues; Explore, FetchReference and PublishFiles are never tried ('not run by a real agent here'), and it checks only `expect`.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: build the real path to pass through the most agent states, with one loop through a person, and add a second one for the other branch of a decision before the effect.
- **skill, low.** The fake tracker contradicts a real agent: `dependencies/blocked_by` always answers with the title 'Open a shared note by its link', and `gh issue view 43` prints nothing. The agent spent 10 of its 14 gh calls re-checking and told the user to check issue 43's title.
  Fix: packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (Outside systems): a fake's answers to a write must not name content the agent chooses, and created items need a read answer.
