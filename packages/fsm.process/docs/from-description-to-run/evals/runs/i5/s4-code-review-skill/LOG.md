# LOG: eval i5 s4-code-review-skill

- 00:36:59 start. `pnpm install` at repo root: done (2 bin WARNs for apps' fsm-process bin, harmless).
- 00:37:10 read SKILL.md and reference/{chart,patterns,code,testing}.md; read source.md (a code-review agent skill).
- 00:39:47 step 1: wrote MAPPING.md (20 stage rows, 4 report-content rows, ends, loop, outside resources, goals).
- 00:40:50 step 2: wrote process.json + process.fsm.json for CodeReview, StandardsReview, SpecReview. `$FSM validate processes` → logs/01-validate.txt: only P1 (12 leaves without trigger). Step 2 done.
- 00:40:50 step 3: Goals section written in MAPPING.md (every fact has a child; each child serves one).
- FRICTION: source says "If not [tracker provided], tell the user to run /setup-matt-pocock-skills". patterns.md puts a notice on a state that waits for a person, but no such state is always visited here. Did instead: the notice is the first line of review.md (an output), as SKILL.md step 1 allows ("an output or a notice").
- FRICTION: the skill has no guidance on how a stand-in decides between repo-dependent outcomes (bad ref, empty diff, spec under docs/) when it cannot read the repo; testing.md's "JSON copy of the fake in scripted/" is the only hint. Did: one fake.json in CodeReview/scripted that both setup.sh and the stand-ins read.
- 00:42:20 step 4: wrote triggers, handlers, prompts (Pin, FindSpec, FindStandards, StandardsCheck with the smell baseline pasted in full, SpecCheck), stand-ins, scripted/fake.json, fixtures/setup.sh. `$FSM validate processes` → logs/02-validate.txt: valid, no warnings.
- 00:42:20 fixed Pin trigger to assign specRound=1 (FindSpec's round stamp). `$FSM validate processes` → logs/03-validate.txt: valid: CodeReview, SpecReview, StandardsReview.
- 00:42:43 step 5: wrote 12 path files.
- 00:43:12 `check.sh .` → logs/04-check.txt: 11 PASS, 1 FAIL (ask-spec-repeat: I miscounted visits, 3 answers = 3 AskSpec + 4 FindSpec), 1 VACUOUS (issue-spec: review.md "## Standards" holds on every reported path). Fixed both path files.
- 00:43:36 `check.sh .` → logs/05-check.txt: 12/12 PASS, no AMBIGUOUS/VACUOUS.
- 00:44:08 fixed the double period at the end of review.md's summary line (Report handler). `check.sh .` → logs/06-check.txt: 12/12 PASS.
- 00:44:08 step 5b: wrote paths/real-ask-spec-path.json (through the AskSpec→FindSpec loop, repo-nospec, the user names notes/export.md).
- 00:44:11 `check.sh . claude real-ask-spec-path` started (background).
- 00:45:25 real run → logs/07-check-claude.txt: PASS real-ask-spec-path (reported), route identical to the stand-ins'. But every log showed form spec#1 with my fallback "The spec search could not be completed." instead of FindSpec's notFound reason.
- FRICTION: patterns.md says "the rejecting trigger returns facts: { reason }; the engine gives it to the next visit" and code.md says previousReason is set by a trigger's facts.reason. In the engine (core/agent-states.ts exitReasons) the reason is stored only for states already visited (count before >= 1): a state entered for the FIRST time after the step (AskSpec after FindSpec:notFound) gets no previousReason. Did instead: FindSpec's trigger also assigns the reason to a variable `searchNote` (cleared on pathGiven); AskSpec's handler reads it first. Added a forms check to ask-spec-path.
- 00:45:57 read the real run's files (copied to real-output/run1/): review.md has ## Standards (2 hard violations citing CODING_STANDARDS.md rules, 1 Speculative Generality judgement call), ## Spec (quoted spec lines, (a)/(b)/(c)), summary line; spec.md = notes/export.md verbatim. Meets the outcomes. Rerunning the real path on the final code.
- 00:45:59 `check.sh . claude real-ask-spec-path` (2nd, final code)
- 00:45:40 `$FSM validate processes` → logs/08-validate.txt: valid, no warnings. `check.sh .` → logs/09-check.txt: 12/12 PASS; forms now show FindSpec's reason.
- 00:46:50 2nd real run → logs/10-check-claude.txt: PASS real-ask-spec-path (reported), same route; form spec#1 now shows "No spec was found in the commits, …". Files copied to real-output/run2/.
- 00:47:32 step 6: wrote RESULT.md (summary.txt, summary-claude.txt, run counts, fakes, ambiguities).
- FRICTION: testing.md asks a path to "check that file's required parts with files" for a state whose outcome names a file, but review.md's required parts (## Standards, ## Spec, Summary:) hold on every path ending `reported`, so check.sh flags them VACUOUS (logs/04-check.txt). Did instead: scripted paths check content only they produce (RATE_LIMIT_MAX, "no spec available", "Spec: review failed"); the required headings are checked on the real path only.
- FRICTION: code.md says a prompt asks the real agent to "fail by writing nothing" when it cannot do the work, but SKILL.md rule 5 says an agent that writes nothing when every output is optional sends nothing (no `failed`). FindSpec is in a loop so all its outputs are optional: a real agent following its prompt would hit the 10 m `timedOut`, not `failed`. Did: routed both `failed` and `timedOut` to AskSpec, so the end is the same; only `failed` (stand-in throws) is tested.
- FRICTION: testing.md wants one path per place `failed` leads to, steered by inputs a real agent also reads; for Pin and FindStandards no honest input makes them fail short of an unreadable repository (which the fake cannot be without breaking the run). Did: left their `failed` unrouted (the run fails) and listed it as untested in RESULT.md.
- FRICTION: a full `check.sh <work>` run deletes every logs/check/*.trace.json, including the real-* path's, so the real run's trace is lost if a scripted run follows it. Did: ran the real path again last.
- FRICTION: the skill does not say how to pass a parent's file (spec.md) to a child; rule 4 covers only the way back. Did: the Review handler reads spec.md and passes its text as the child parameter `spec`.

## Totals

- validate attempts: 4 explicit (logs/01, 02, 03, 08); 1 failed with the expected P1-only errors (step 2), 3 valid. (check.sh validates again on each of its runs.)
- check.sh attempts: 6 (4 scripted: logs/04 11/12 + 1 VACUOUS, 05, 06, 09 12/12; 2 real-agent: logs/07, 10 PASS).
- wall time: 00:36:59 → 00:47:32 (10 min).
