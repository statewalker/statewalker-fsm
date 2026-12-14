# Evaluation: i4 / s6-to-tickets-skill

Evaluator reruns are in `/tmp/claude-0/s/095379950585/scratchpad/eval-i4/s6-to-tickets-skill/` (`scripts/` is a frozen copy of the skill scripts, `a/` and `b/` are copies run with check.sh, `c/` is the real-agent run). The scores below rest only on those reruns.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` prints `valid: ToTickets` with no warnings; check.sh prints `validate: ok; build: ok` on both copies. |
| C2 | 3 | 16/16 PASS on both copies. Every expected end is covered: published local (local-plan, wide-refactor), published tracker (issue-to-tracker, spec-to-tracker), declined at the quiz (quiz-declined → `cancelled`), a cycle sent back (edges-cycle-once) and failed (edges-never-sound → `failed`), agents failing (reference-missing, tracker-down → `failed`). Both loops are covered: quiz revise (revise-split, revise-unchanged) and edges (edges-*). `timedOut` is untested, which RESULT.md says; the expectations do not list it. |
| C3 | 2 | The sequence, quiz loop, publish branch, dependency order, wide refactor, sub-issue, label and "never modify the parent" are all present (process.fsm.json; MAPPING rows 3–20). Minus one: the plan and reference come from a person's form (`AskSource`, process.fsm.json:116–156) rather than start inputs as the expectations ask, and this brings in a re-ask loop (`AskSource --empty--> AskSource`, :79–82) the source does not name. The session reasoned this (RESULT ambiguity 2). `CheckEdges` is an added step, but the expectations call for one. |
| C4 | 3 | People are `asks` (AskSource, Quiz). Data decisions are triggers (HasReference, RouteExplore, CheckEdges, RoutePublish). Agent work is prompts with stand-ins and tools, including `Write` and `Bash` where needed (:206–212, :325–331, :446–451, :703–710). PublishLocal is code. The source has no waits or parallel groups. A loop in dependency order (`frontierOrder`, handlers:29–39) is reasoned in MAPPING row 17. |
| C5 | 3 | Descriptions are imperatives. Outcomes are checkable ("breakdown.md lists…", "Each ticket has its own file, blockers numbered before…"). Each event names one fact. Composite outcomes are produced by their children (MAPPING "Goals"). |
| C6 | 2 | Triggers read only their `watch` keys and import only `@statewalker/fsm-process.core/triggers`. PublishLocal writes fixed paths. Minus one: `CheckEdges` bounds its retries by `state:visit` (triggers:90). CheckEdges is also re-entered by every quiz revision, so the bound counts the user's revisions too: revise-unchanged ends with `"CheckEdges":3`, and a cycle in a third draft there would go straight to `failed` with no retry. `round` is incremented in the triggers (`round: round + 1`, :92, :106); this is harmless because the state exits, but it is an increment. |
| C7 | 3 | Copies a and b give the same end and route on every path, identical visits, children `{}`, and identical `vars` lines except the absolute `$FIXTURES` path. `diff -r` of each run's `instances/root/data` is empty on every path. The tracker `issues.json` is the same. |
| C8 | 3 | LOG.md: 2 validates, 2 scripted check.sh runs (15/16 then 16/16, a path-file slug fix and two `visits` checks to remove AMBIGUOUS), 1 real-agent run, no dead end, 9 minutes. |
| C9 | pass | `check.sh c claude revise-split` (an agent loop: DraftSlices twice): `ended (published)`, route `DraftSlices -drafted-> CheckEdges -sound-> Quiz -revise-> DraftSlices -drafted-> CheckEdges -sound-> Quiz -approve-> … PublishLocal`, visits DraftSlices 2 / Quiz 2. check.sh prints FAIL only because the path's `files` check names the stand-in's ticket `04-restore-a-saved-cart.md`. The files meet the outcomes: draft 1 had 2 tickets (save+list, restore). The prompt for draft 2 carried "Your previous attempt was rejected / Too coarse: split listing and restoring", and draft 2 had 3 tickets (save, list, restore), each blocked by the one before. Three files were written: `01-save-the-current-cart.md` with "None (can start immediately)", `02-list-saved-carts.md` with "**Blocked by:** 01 (Save the current cart)", and `03-restore-a-saved-cart-into-the-current-cart-merge.md` with "02 (List saved carts)". These are vertical slices with acceptance criteria and no file paths. |

**Total C1–C8: 22 / 24.**

## Expectations

- Sequence gather → explore (optional) → draft → quiz → publish: met (root and composite transitions, process.fsm.json:5–61).
- Quiz is a person-driven loop with feedback reaching the next draft: met. Quiz returns `facts.reason` = feedback (triggers:105), and the next DraftSlices prompt shows it (seen in the job record of C9's draft 2). A decline goes to `cancelled` with no file written (quiz-declined: `!PublishLocal`).
- Drafting is agent work producing tickets and the wide-refactor sequence: met (DraftSlices prompt; wide-refactor path: contract blocked by 02 and 03).
- Publishing branch local / tracker; local `.scratch/<slug>/issues/<NN>-<slug>.md` in dependency order; tracker agent with Bash: met.
- Dependency order: met (handler `frontierOrder`; PublishTracker prompt "work the frontier").
- Cycle caught: met, with the counting flaw in C6.
- Parent never written: a prompt rule. It is checked only in the session's real-agent run (no `changes.log`). The scripted stand-in never touches the fake, so no scripted path checks it.
- Ends: all present. Outside resources: `repo` and `tracker`/`trackerCli` are start params, and agents list their tools. The plan is a form, not a start input (C3).

## The path checks themselves

- Distinct and well pinned: local-plan (`!ExploreCode`, `!FetchReference`, `visits AskSource 1`, two files); edges-cycle-once and edges-never-sound (visits 2/2 and 3/3, `!Quiz`); source-empty-once and source-empty-twice (`visits AskSource` 2 and 3); revise-split (visits plus the 04 file, which exists only if the feedback reached the stand-in); wide-refactor (slug, contract blocked by both batches).
- Weak or vacuous:
  - unconfigured-explore exists to show the setup notice, but no check pins it (trace.mjs has no notice check). Its `**Status:** ready-for-agent` holds on every local path.
  - revise-split's `vars quiz.decision = approve` holds on every published path.
  - issue-to-tracker's `published` var checks the stand-in's own return value (the scripted PublishTracker creates nothing on the fake), so it shows neither "blockers first on the tracker" nor "parent untouched".
  - explore-failed cannot say `exploration.md` is absent (no negated file check).
  - edges-cycle-once does not check that the published tickets are the second, acyclic draft (no `files`).
  - No path revises and then tangles, which would expose the C6 bound.
  - Stand-in data pinned in `vars`/`files` makes every real-agent rerun FAIL (session: `published`, `parentIssue`; mine: the 04 file name).

## Findings

1. **skill, high**: the bounded-loop rule (`reference/patterns.md:33`: "its trigger reads `state:visit` and sends `failed` … after three attempts") is wrong when the checking state is also re-entered by a person's loop. Fix: count the machine loop's own attempts in a variable that the person's step resets, and add a path that revises and then tangles.
2. **skill, high**: path checks mix structure with stand-in data, so `check.sh … claude <path>` reports FAIL for runs that ended as expected (session FRICTION: "reuses a scripted path whose `vars` checks pin the stand-in's values, so check.sh prints FAIL although the run ended as expected"). Fix in testing.md / SKILL.md / check.sh: a `standIn` block skipped for real agents. Also stop one-path runs overwriting `summary.txt` (FRICTION 1).
3. **skill, medium**: vacuous checks and stand-ins that skip the fake (see above). Fix in testing.md: every check must fail on some other path (extend `trace.mjs ambiguous`), and a stand-in acting on an outside system writes to the run's fake. Engine: `!path` file checks and a notice check in trace.mjs.
4. **skill, medium**: failure paths are steered by magic names (FRICTION: "steered by the parameter's *name* (`no-such-repo`, a command not named `tracker.sh`)"). Fix: a documented `fault` knob, or file access under `$FIXTURES` for stand-ins.
5. **skill, low**: which `timeout` sends `timedOut`, and how to shorten it in tests; untyped agent outputs (FRICTION: `parentIssue` 12 vs "12"). Fix in chart.md.
6. **scenario, low**: should the plan be a start input, or may it be a form at the start? Clarify in expectations.md.
