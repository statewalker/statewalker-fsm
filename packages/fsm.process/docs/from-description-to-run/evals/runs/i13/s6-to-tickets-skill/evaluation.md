# Evaluation: i13 / s6-to-tickets-skill

Evaluator rerun (frozen copy of the skill's scripts at `/tmp/claude-0/s/095379950585/scratchpad/eval-i13/s6-to-tickets-skill/scripts`, `FSM_CLI` set). The work folder was copied to `…/a` and `…/b`, `.home` and `logs/check` removed, and `check.sh` run on each, one after the other.

**Total: 21 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` in both copies: `valid: ToTickets`, no warnings; `validate: ok; build: ok`. |
| C2 | 3 | Both copies 9/9 PASS, no AMBIGUOUS line: published (`local-explore`, `issues-subissues`, `setup-missing`, `revise-repeat`, `revise-merge-check`), declined at the quiz (`quiz-declined` → `cancelled`), cycle (`draft-bound`: `Draft -checkRejected-> Draft -checkRejected-> Draft -checkFailed->`, 3 `agent.Draft.*.json` jobs, problem `ticket 1 is blocked by 2, which is not numbered before it`), agent failing (`missing-spec` → `failed`). Both loops have paths: the person's revise loop (`revise-repeat`, `revise-merge-check`) and the bounded check loop (`revise-merge-check` fails once, `draft-bound` reaches the bound). |
| C3 | 2 | Every stage is in MAPPING.md and the chart: gather (with reference/issue reading), optional explore, draft with edges and expand–contract, quiz loop with feedback reaching Draft (`Quiz` trigger assigns `feedback`, an input of `Draft`), publish branch (local files at `.scratch/<slug>/issues/<NN>-<slug>.md`, or a tracker reached by an agent with `Bash`), the parent never written (prompt rule, and on the real path the fake's log has no `close`/`edit`/`comment`). A cycle is caught: the `blockedBy < number` rule (triggers/to-tickets.ts:27) rejects any back edge. **−1 omission**: the source's "otherwise set each ticket's Blocked by" for a tracker with no native links has no route. `RenderIssues` always omits the section (handlers/main/to-tickets.ts:162-171; MAPPING "the text form is not run"), so such a tracker would get no edges at all. The setup form, `unclear` re-ask and `cancelled` end follow the rubric's allowances. |
| C4 | 3 | People are `asks` (`setup`, `breakdown`). Data decisions are triggers (`CheckSetup`, `ExploreDecision`, `PublishRoute`). Agent work has prompts, stand-ins and tools (`Gather`/`Explore` have `Write`; `PublishIssues` has `Bash` for the tracker CLI). Computed-path files are written by a handler (`WriteLocal`). Publishing in dependency order is one agent walking a list the Draft check keeps ordered, reasoned in MAPPING.md. No child processes are needed. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable facts (e.g. Draft's outcome lists exactly what `ticketProblems` checks). Minor gaps: `PublishIssues.checkFailed` "Some ticket has no issue; posted says which exist" names two facts. The `Quiz` outcome says `quizDecision is approve or revise`, but the trigger also assigns `declined`. Quiz outputs `tries`, a Draft-loop counter. |
| C6 | 3 | Triggers read only watched keys (Gather watches `var:parentIssue` without reading it, which is harmless). Each returns one event. Handlers write fixed paths and assign whole values. The person-less loop is bounded at 3 (`tries >= 3`, line 80). The only import is `@statewalker/fsm.process/triggers`. |
| C7 | 3 | Copies a and b: same end on every path, the same number of run files per path, no children, and an identical concatenated `.md` output hash on 8/9 paths. `local-explore` differs only in `context.md`'s Source line, which holds the run's own `$FIXTURES` home path (`…/a/.home/…` vs `…/b/.home/…`). |
| C8 | 2 | LOG.md: 4 direct validates (01 is the P1 run that step 2 expects; 02 found a real P2; 03 and 04 were valid), 6 check.sh runs, about 13 minutes. There was one small dead end: the stand-in read an absent `exploration.md` as present, which caused 3 FAILs in `logs/05-check.txt`. 4 attempts falls in the ≤ 6 band. |
| C9 | pass | `check.sh a claude real-issues` → `PASS real-issues (published)`, with all five agent visits run by claude. Route: Explore → Draft → Quiz:revise → Draft → Quiz:approved → PublishIssues:published. The real Draft made 8 tickets: 2 prefactor, expand, 3 migrate, contract, plus the requested changelog ticket blocked by 1–7. It took no check loop. The fake's log has 8 `create` with `ready-for-agent`, 15 `block` links that match `blockedBy` exactly (ticket n → issue n+7), 8 `sub-issue` of #7, `view` only on #7 and the new issues, and no `close`, `edit` or `comment`. `posted` maps all 8 tickets. |

## Expectations

- Sequence gather → explore (optional) → draft → quiz → publish: met (route in `logs/check/local-explore.txt`).
- Quiz loop driven by a person, feedback reaching the next draft, decline ends with nothing published: met (`revise-repeat`, `revise-merge-check`, `quiz-declined`). The absence check covers only one file, not `!.scratch`.
- Drafting is agent work with title, blocked by, what it delivers, criteria and the expand/migrate/contract sequence: met (Draft prompt and check; `issues-subissues` pins `issueBodies.3.blockedBy: [2,3]`).
- Publishing branches on a tracker given at start. Local files are written one per ticket with `NN` in dependency order; the tracker is reached by an agent with Bash: met. The "no native links" variant is missing (C3).
- Dependency order: met (the Draft check enforces blockers-first numbering, and the real run's `create` order is ticket order).
- A cycle is caught: met (`draft-bound`).
- The parent is never changed: met by the prompt rule plus the real path's `!"op":"close"`/`edit`/`comment` checks.
- Ends: published, declined, cycle failed, agent failing: all run. A partial publish (`PublishIssues:checkFailed`) is drawn but has no path.
- Outside resources are start inputs (`request`, `reference`, `repo`, `tracker`, `trackerCommand`): met.

## Path checks

Each path pins its distinct route. There is no AMBIGUOUS line, and `forms` is used where repeats must be told apart (`revise-repeat` breakdown#2–#4). Weak spots:
- `setup-missing` does not check that the setup form's message tells the user to run `/setup-matt-pocock-skills`, though RESULT.md claims it.
- `quiz-declined` checks the absence of one file instead of the whole `.scratch` folder.
- `draft-bound` pins `tries: 3` but not the cycle problem.

## Findings

See `evaluation.json` for the full text and fixes. In short:

1. **skill, high**: an "otherwise" capability branch (native links vs a Blocked-by text section) was dropped because the fake had only the native form. Fix: patterns.md "Outside systems" and the MAPPING "Otherwise" step.
2. **skill, medium**: testing.md:42's "share one failing path per end" let the partial-publish failure of an outside-system agent go untested. Fix: such checks get their own path with a fake switch.
3. **skill, medium**: the stand-in's read of an absent optional file, the real path's feedback in the stand-in, and normalisation in handlers. Supporting FRICTION lines: "does not say what reading an absent optional input file gives … took a wrong branch on 3 paths"; "The skill could say the stand-in must handle the real path's feedback"; "the pattern only names triggers, not handlers". Fix: code.md:126, code.md:139, testing.md:71.
4. **skill, low**: path checks for notices, "nothing published" ends and bound paths.
5. **scenario, medium**: s6 has leaked into the skill's examples (`issues/03-<slug>.md`, `tickets → ticketList`, "split ticket 3", the `unconfigured` notice), so it is no longer unseen.
6. **scenario, low**: C8 counts the step-2 validate, which the skill mandates to fail.
