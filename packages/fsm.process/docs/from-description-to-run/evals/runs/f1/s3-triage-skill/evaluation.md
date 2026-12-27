# Evaluation: s3-triage-skill, f1 (Formalize3)

Total **23 / 24**, C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: Triage`, exit 0, also with `--strict`; `cli build` exit 0. |
| C2 | 3 | 78 of 78 scripted paths PASS on both copies. Expected ends: readyForAgent with a brief (`settle-settled`) and without (`ready-for-agent`), readyForHuman, wontfix (implemented, rejected bug, rejected enhancement), needsInfo; the grilling loop runs twice in `grill-grilled`. The start request contradicts the route in 44 of the 78 scripted paths (finding 3), which the share rule does not penalise. |
| C3 | 3 | Every stage, decision and person of the source has a state, checked source → MAPPING.md → chart. The three buckets, conflicting roles, quick override with its brief question, unusual transitions, the three wontfix reasons and the missing label mapping are all there. The PR is a branch on data (`kind`) with PR wording in the prompts. The return from needs-info happens in the next run (`reporterReplied`), recorded as out of scope. Failure ends follow the expert's answers. |
| C4 | 2 | People are `asks`, data decisions are tables, agents have prompts, tools and stand-ins; the tracker is reached by agents with `gh`, drafting before posting. Tiers fit the work. Lost point: 26 children under the root with one composite, and two wrong sentences in agent prompts (findings 1, 2, 5). |
| C5 | 3 | Descriptions are imperatives and outcomes name cells a rule can read (`verdict holds confirmed, failed or insufficient-detail`). Evaluate's outcome is produced by Direct and Settle. Event descriptions name one fact. |
| C6 | 3 | Rules are CEL tables over declared cells and return one event. The agent retry loops are bounded (`rounds.max` 3, then `checkFailed`); the grilling loop passes through a person. No spawns, no increments. `cases: ok (31 table leaves, 17960 cases)`. One rule is too loose (finding 6). |
| C7 | 3 | Two fresh copies, compared by script over 78 traces: no difference in end, route, visits, children, variables or the instances' .md files. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end. 712 s of machine time, $2.789, 2 agent calls, 1 question round (10 questions). |
| C9 | pass | `check.sh <copy> claude real-settle-settled`: PASS (readyForAgent), 1 min 24 s, 7 agent states on real agents, each in one call. |

## Agent states

| state | tier, effort | fits |
| --- | --- | --- |
| Interpret, ReadItem, ListAttention, ListReady | small, low | yes: extraction with clear rules |
| Gather, Recommend, Verify | normal, medium | yes |
| Grill | normal, medium | borderline: it models the domain and edits ADRs; big, high would also fit |
| DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftClosing, RecordRejection | normal, medium | yes: writing |
| DraftProgress | small, low | borderline: writing, but short and optional |
| Apply | small, low | yes: mechanical, checked by a rule |

None names a vendor's model.

## Context an agent gets

From `mode-triage-mode-needs-info`, `agent.Gather.1.json`:

> ## Where this state sits
> - Process Triage — Act on the maintainer's triage request: show what waits, or move one issue or external PR to its triage state. Expected outcome: The item carries one category role and one state role on the tracker, with the comment its state asks for; …
> - Inside Triage › Evaluate — Gather the item's context, recommend, verify the claim and grill it where needed, until the maintainer settles its category and state. Expected outcome: category and targetState hold what the maintainer settled for the item.
>   - variable `item` = "#42" — The issue or PR worked on, as the tracker refers to it.

Inside Evaluate the context comes from the ancestors. The drafting states see only the root.

## What the real agents wrote (C9)

- `context.md`: the glossary's terms, ADR 0001, where the redundancy check looked, and the one prior rejection read.
- `verification.md`: the bug reproduced (3 lines where 4 were expected), with the loop bound in `src/export.js` as the code path.
- `comment.md`: starts with the disclaimer, then a brief with current and desired behaviour, interfaces, acceptance criteria and scope.
- The fake's log shows the comment posted, then the labels set and read back. `actions.md` records both.

ListAttention, ListReady, Grill, DraftHumanBrief, DraftNotes, DraftProgress, DraftClosing and RecordRejection were not run by a real agent.

Two extra probes, not part of C9: "Please order lunch for the team" ended `unmatched`, as it should. "Let's look at #999" ended `trackerDown` instead of `unmatched` (finding 8).

## The path checks

Each scripted path pins its route, visits, forms, files and variables; check.sh printed no AMBIGUOUS line. The route makes each path distinct. The `files` checks look mostly at headings, so they say little about content. The pinned `commentUrl` is wrong where no comment was drafted (finding 6). `real-settle-settled` checks its end only. 8 of 123 pairs, all form re-asks, are in no path.

## What the model could not express

- **Override at any time:** the maintainer overrides at a form or with a new request, not while an agent works (recorded departure).
- **Oldest first, external PRs only:** asked of the agent, not checked (recorded departure).
- **needs-info → needs-triage:** needs a new run; nothing wakes the process when the reporter replies (recorded as out of scope).
- **The knowledge-base file:** RecordRejection's rule checks the form of `kbPath`, not that the file exists in repoDir (not recorded).

## Top three changes to Formalize3

1. `compiler/model.ts` (`normalizeEvents`): rename events in the briefs too.
2. `model.schema.json` and `compiler/artifacts.ts:98`: separate the parameter that places the fixtures from the one that names the resource.
3. `compiler/chart.ts`: keep a phase whose steps all write one shared output. This is the change most likely to raise C4.

## Findings

There are no `FRICTION:` lines to quote: LOG.md is written by the driver. The target `engine` here means Formalize3 (compiler, schema, writer's guide) or the model it was given; no finding is about the skill's own files.

1. **engine, high.** The compiler renames an event that goes straight to an end of another name, but not in the brief. Interpret.md:1 says 'claim mappingMissing' and line 8 'notUnderstood'; ReadItem.md:3 says 'claim itemNotFound'. The declared events in the same prompts are setupNeeded and unmatched (logs/phases.txt: 'mappingMissing → the end setupNeeded: sent as setupNeeded'). In a real-agent probe the agent recovered and sent unmatched, but the prompt contradicts itself.
   Fix: formalize3/compiler/model.ts, normalizeEvents: when an event is renamed, also replace the whole word in s.brief and in the step's messages; add a compile finding when a brief names an event the step does not declare.
2. **engine, high.** The prompts of the agent states using the tracker (seen in Verify.md, Apply.md and ReadItem.md) end with 'is reached with the `gh` command (Bash), on the resource the start parameter `guidesDir` names'. guidesDir holds the two guides, not the tracker; the repository is named by docs/agents/issue-tracker.md in repoDir. The model set fake.param to guidesDir only to place fixture files (model.json:31).
   Fix: formalize3/model.schema.json (fake.param) and compiler/artifacts.ts:98: separate 'the parameter that places the fake's files' from 'the parameter that names the resource', and print the sentence for the second only. Say so in writer/GUIDE.md, 'Outside systems'.
3. **engine, high.** Every generated path starts with the request "Let's look at #42". 44 of the 78 scripted paths have Interpret read it as something else: ready-for-agent, ready-for-human, needs-info and wontfix take moveAsked, shown takes a listing, unmatched matches nothing. These paths pass only because the stand-in ignores the request, and they cannot be rerun with a real agent.
   Fix: formalize3/model.schema.json: an outcome's example may give start parameters; compiler/routes.ts and artifacts.ts: use them for each path through that outcome; writer/GUIDE.md: ask for one request per mode.
4. **engine, medium.** The fake tracker reads back one outcome only. After any `gh issue edit 42` it shows labels 'type: bug' and 'ready-for-agent' and state OPEN; the flag 'closed' is set and never read. By reading the fixture (not run), a real-agent path to needs-info, ready-for-human, needs-triage or wontfix cannot read back its own change, so only readyForAgent is testable with a real agent. No path has a PR (kind is 'issue' in all 60 paths that set it) or reporterReplied true.
   Fix: formalize3/writer/GUIDE.md, 'Outside systems': require the read-back to follow the write for each end (`keep`, or one flag per label) and one fake item per kind the source names; compiler/completeness.ts: report a flag that is set and never read.
5. **engine, medium.** The root is flat: 26 children, one composite (Evaluate). The model had a phase Compose ('Prepare the comment the item's new state asks for', 9 steps); the compiler dissolved it: 'it shares 2 cell(s) inside while 14 cross it'. The five drafting states and RecordRejection lose that stage from 'Where this state sits'.
   Fix: formalize3/compiler/chart.ts, the dissolving rule: do not count cells the phase only reads from outside, or keep a phase whose steps all write one shared output (comment.md).
6. **engine, medium.** Apply's rule accepts a comment that does not exist: it asks for a URL when comment.md exists, but not for 'none' when it is absent. In ready-for-agent (noBrief) and draft-progress-no-progress no comment.md is written, yet the stand-in records 'Comment posted on #42: …9001' in actions.md and the path pins that URL.
   Fix: model.json, Apply check: (files["comment.md"] == "") == (outputs.commentUrl == "none"); writer/GUIDE.md: for an optional input, check both the present and the absent case.
7. **engine, low.** MAPPING.md names the states inside the composite without it: `Triage/Gather`, `Triage/Grill`, where the chart has Triage/Evaluate/Gather.
   Fix: formalize3/compiler/docs.ts: print the full state path.
8. **engine, low.** A command the fake does not know prints 'gh: unknown command'. In the '#999' probe the agent then found /usr/local/bin/gh and called the real GitHub (read-only, refused with 403), and the run ended trackerDown instead of unmatched.
   Fix: formalize3/writer/GUIDE.md: ask for a 'not found' response for other item numbers; the runner should keep the real CLI out of an agent's reach.
