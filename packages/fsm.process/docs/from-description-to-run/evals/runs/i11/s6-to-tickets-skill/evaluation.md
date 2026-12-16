# Evaluation: i11 / s6-to-tickets-skill

Evaluator rerun on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i11/s6-to-tickets-skill/{a,b}`) with a frozen copy of the skill's `scripts/`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: ToTickets`, no warnings. |
| C2 | 3 | 11/11 scripted paths PASS on both copies (published ×6, checkFailed, failed ×2, cancelled, unconfigured). Every expected end and loop covered: published (`local-csv`, `github-refactor`), declined (`quiz-cancel`), bad blocking order sent back / bound (`draft-wrong-once`, `draft-bound` self-block, `revise-then-check` dangling blocker), agent failing (`gather-failed`, `post-refused`), person-driven revise loop (`ask-tracker-revise-twice`, same feedback twice) and asked-until-given (`unusable-feedback`). No `AMBIGUOUS` line. |
| C3 | 2 | All source stages are in MAPPING.md (25 rows) and the chart. Gaps: (1) Explore is always run and `repo` is required (MAPPING.md:14, process.json:15), while the source makes exploration optional ("if you have not already explored") and the expectations list the codebase as optional; reasoned but loses the condition. (2) The source's "otherwise set each ticket's Blocked by" branch for trackers without native blocking has no route: `RenderIssues` never renders `## Blocked by` (MAPPING.md:36), and the `tracker` enum is only local/github. Inventions (`unconfigured`, `cancelled`, `checkFailed`, `unclear` re-ask) are allowed patterns. |
| C4 | 3 | Two `asks` (AskTracker choice, Quiz questions); data decisions are triggers (CheckTracker, Where, Draft checks); agent states Gather/Explore/PostIssues have `Write`/`Bash`, Draft returns variables; code renders files and issue bodies before the outside effect (check before effect). Flat publish in dependency order is reasoned (MAPPING.md:3, row 21). |
| C5 | 2 | Descriptions imperative, outcomes checkable, events name one fact. Defect: MAPPING ends table says `failed` = "nothing published" (MAPPING.md:60), but `post-refused` leaves #10 and #11 created before failing; the end's promise is false for PostIssues. |
| C6 | 3 | Triggers read only their watch keys (e.g. Draft: `tickets`, `featureSlug`, `tries`), return one event; handlers write fixed paths, set rather than increment; the only agent loop is bounded (`tries >= 3` → `checkFailed`); triggers import only `@statewalker/fsm.process/triggers`. Cycle detection is sound: every blocker must have a lower number. |
| C7 | 3 | Copies a and b: same 11 results, 1 instance per path, identical `data/` folders and tracker logs for every path. |
| C8 | 3 | LOG.md: 3 direct validates, 2 scripted check.sh runs (first 9/11, typos in expected strings), 1 real run; 11 min 39 s; no dead end. |
| C9 | pass | Rerun `check.sh a claude real-github-refactor`: `PASS real-github-refactor (published)`, agents Gather, Explore, Draft×2, PostIssues all claude. The revise feedback was applied (ticket 5 "Migrate billing and shipping to account_id"); 7 issues #10–#16 created in dependency order, each `parent: 7`, `ready-for-agent`, native `blockedBy` (#16 by 14,15); tracker log has one `view` of #7 and no `close`/`edit`/`comment`. The agent wrote body files to `/tmp/pi_scripts/` outside the run folder (harmless here). |

Total: 22 / 24.

## Path checks

Each path pins what makes it distinct by `route` (e.g. `Draft:sendBack` counts, `Quiz:unclear`, `!WriteLocal`) and files. Weak checks: `local-csv`'s `vars.quizAnswer: approve` is passed by every published path (the route and files carry the distinction); `real-github-refactor` checks `posted.md` only for existence (the tracker log checks carry it). Scripted github paths check only the stand-in's own `posted.md` wording; the "parent not changed" rule is checked only in the real path.

## Findings

1. **skill, high**: `reference/code.md:122` (unchanged output = no revision) conflicts with `reference/patterns.md:43` (same person answer twice). FRICTION: "With the same feedback, a correct agent returns the same breakdown again, so the unchanged-output check would send good work back … The skill does not say which wins." Fix: scope code.md:122 to check-/reviewer-requested revisions; a person-requested revision is always shown to the person again.
2. **skill, medium**: no guidance on ends reached after a partial outside effect; the session wrote "nothing published" for `failed` while `post-refused` leaves issues behind. Fix: patterns.md: such an end says what was done (a variable) and MAPPING's "Required of it" reflects it.
3. **skill, medium**: no pattern for optional steps conditioned on the caller's history. FRICTION: "The skill says nothing about optional steps whose condition depends on the caller's earlier history." Fix: patterns.md: a start parameter plus a decision trigger that skips the step; the resource parameter stays optional.
4. **skill, medium**: SKILL.md step 4 gate passes before prompts exist. FRICTION: "validate cannot tell a missing prompt from a code state with no handler." Fix: require prompts and stand-ins before the gate; engine: validate warns on `agent` states without a prompt or stand-in.
5. **skill, low**: patterns.md:42 `checkFailed` routing ambiguous (FRICTION 2). Fix: spell the transition and the resulting root end.
6. **engine, low**: check.sh:44 copies fakes to `<home>/fixtures/`, leaking "fixture" into what real agents read (FRICTION 9). Fix: neutral folder name.
7. **skill, low**: testing.md: pin outside-effect results through the structured output variable (`vars`), not the stand-in's description lines (FRICTION 4, logs/04-check.txt).
