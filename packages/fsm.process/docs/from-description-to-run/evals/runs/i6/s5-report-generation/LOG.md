# LOG: eval i6, s5-report-generation

- 01:01:23 Start. `pnpm install` at the root: done in 3.7s (2 warnings: fsm-process bin missing in apps/*, dist not built; harmless here).
- 01:01:23 Read SKILL.md: `cat .claude/skills/fsm-process-from-description/SKILL.md`: 6 steps, refs chart/patterns/code/testing.
- 01:01:32 Read reference/chart.md, patterns.md, code.md, testing.md, check.sh, example/paths, examples Summarize + TeamPoll: done.
- 01:01:40 Read the source: `source.md` (5 stages, 2 ends: approved, abandoned).
- 01:02:42 Created work folder, .gitignore (.home/), LOG.md.
- 01:03:42 Step 1: wrote MAPPING.md (19 stage rows, 8 content rows, ends, 5 loops, people, no outside resources).
- 01:04:38 Step 2: wrote processes/Report (process.json, process.fsm.json: Brief, Planning{Outline,ApproveOutline}, Sections, Assembly{Collect,Frame,Join}, FinalApproval) and processes/Section (Write, Review, Publish).
- 01:04:38 validate #1: `$FSM validate processes` → 11 errors, all P1 (no triggers yet): step 2 done. Output: logs/01-validate.txt
- FRICTION: the skill says "Done when validate reports only P1 errors", but the root of an end via an engine event (`failed`, `timedOut`) leaving a composite is not described: whether `["Planning","failed",""]` at the root is needed or the event bubbles. I routed it explicitly at both levels (inner leaf → "" and composite → "").
- FRICTION: chart.md says an agent's `timedOut` comes from a leaf `timeout` and also lists `agent.timeout` (ms) as giving `failed`; SKILL rule 5 says "give an agent state in a loop a `timeout` and route `timedOut`" without saying which of the two. I used the leaf `"timeout": "30m"` and routed `timedOut`.
- 01:04:38 Step 3: added Goals to MAPPING.md (root, Planning, Assembly, Section): every fact has a child, every child serves a fact.
- 01:06:53 Step 4: wrote triggers/handlers (Report, Section), prompts (Outline, Frame, Write, Review), scripted stand-ins (report.ts, section.ts).
- 01:06:53 validate #2: `$FSM validate processes` → `valid: Report, Section`, no warnings. Output: logs/02-validate.txt
- FRICTION: code.md says an agent state with every output optional that writes nothing "sends no event and waits for its timeout", and suggests a `status: "failed"` output; but rule 1 forces every output of a looping agent state to be optional. Every agent state here is in a loop, so I relied on the leaf `timeout` (routed `timedOut`) and on the Outline trigger returning `failed` for a malformed outline, instead of adding a status output to each.
- 01:06:58 check #1: `check.sh . scripted approved` → PASS approved. Output: logs/03-check-approved.txt
- 01:07:42 Step 5: writer stand-in now also applies reviewer fixes on a redone section; wrote 11 more paths (12 total: approved, outline-revise, outline-revise-same, outline-cancel, outline-decline, brief-decline, brief-too-many, final-changes, final-changes-same, final-unknown-section, final-cancel, final-decline).
- 01:08:08 check #2: `check.sh .` → 12/12 PASS, no AMBIGUOUS/VACUOUS (20 s). Output: logs/04-check-all.txt
- 01:08:53 negative control: a scratch copy of final-changes with `"Sections": 5` → FAIL (visits Sections: 2, expected 5): the checks are live. Output: logs/05-check-negative-control.txt
- FRICTION: patterns.md says a reason "also reaches the next visit of the state that sent it"; that is easy to miss for a form. FinalApproval's `changes` comments came back as its own `previousReason` on the next visit, so its message wrongly said "Last time: <comments>". I moved the "answer could not be used" text into a variable (`finalProblem`, set on `unusable`, cleared on `changes`).
- 01:08:53 validate #3: → `valid: Report, Section`. Output: logs/06-validate.txt
- 01:08:53 check #3: `check.sh .` → 12/12 PASS, no AMBIGUOUS/VACUOUS. Output: logs/07-check-all.txt
- 01:09:04 Step 5b: wrote paths/real-sections.json (2 questions: a cost and a risk section, so a real reviewer has reason to ask for figures and owners); running `check.sh . claude real-sections` in the background.
- 01:11:47 check #4 (real agent): `check.sh . claude real-sections` → PASS real-sections (approved), ~2.7 min. Cost section: 1 fix round (reviewer: wrong one-off totals, missing assumptions, no owners for next steps); risk section accepted first time. Output: logs/08-check-real-sections.txt
- 01:12:18 `$FSM inspect <run> --home .home/real-sections --history` to read the reviewer's reason. Output: logs/09-inspect-real-sections.txt. Read report.md and outline.md against MAPPING outcomes: all parts present; no appendix (no notes remained).
- FRICTION: testing.md says to quote "the real agent's reason for each loop it took (quoted from the run)", but `inspect --history` truncates `facts.reason` ("…"). I read the full notes from `.home/<path>/runs/<run>/instances/root.1/jobs/agent.Review.1.json` instead. This location is not documented.
- FRICTION: SKILL.md step 5 asks for "one that repeats each loop with unchanged data", and the Section fix loop is agent-driven. I could not give "unchanged data" to an agent loop from a path file (no answers reach a child), so the unchanged repetition is covered by the requester's loops (outline-revise-same, final-changes-same, brief-too-many) and the child loop's bound by the stand-in's judgement table.
- FRICTION: check.sh writes its summary.txt only for full runs; a single-path run (`check.sh . scripted approved`) also overwrote logs/check/summary.txt (harmless, as the full run came after).
- 01:12:18 Step 6: wrote RESULT.md (scripted summary, real-agent run, counts, outside resources: none, untested routes, ambiguities).

## Totals

- validate attempts: 3 direct (`$FSM validate`: #1 P1 only, #2 and #3 valid), plus 5 inside check.sh
- check.sh attempts: 5 (single path approved; full scripted ×2, both 12/12 PASS; negative control on a scratch copy, FAIL as intended; real agent real-sections, PASS)
- paths: 12/12 PASS (scripted) + 1/1 PASS (real agent)
- wall time: 01:01:23 → 01:12:18 (about 11 minutes)
