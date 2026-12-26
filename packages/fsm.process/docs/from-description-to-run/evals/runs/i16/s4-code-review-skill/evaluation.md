# Evaluation: i16, s4-code-review-skill

I reran everything on copies, using a frozen copy of the skill's scripts (`scratchpad/eval-i16/s4-code-review-skill/{scripts,a,b}`, `FSM_CLI` set). Both copies were checked one after the other: each printed `validate: ok; build: ok` and 16/16 `PASS`, with no `AMBIGUOUS` line and no `MAPPING.md lacks` line, in about 49 s per run. The real-agent path passed too: `check.sh a claude real-ask-spec` printed `PASS real-ask-spec (reported)`, and claude ran all 7 agent jobs.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` gives `valid: CodeReview, SpecReview, StandardsReview` with no warnings, and `logs/check/build.txt` is clean. |
| C2 | 3 | Every end and loop in the expectations has a path, and I reran each one. **Ends:** `reported` (paths `issue`, `argument`, `ask-fixed-point`, `tracker-*`), `badRef` (`bad-ref`), `emptyDiff` (`empty-diff`). **No spec, so the Spec review is skipped:** `no-spec` (children `SpecReview: 0`) and `ask-spec-declined`. **Missing-spec loop until given or declined:** `ask-spec` (FindSpec 3 visits, AskSpec 4) and `ask-spec-declined`. **Asking for the fixed point:** `ask-fixed-point` and `fixed-point-declined`. **Extra paths:** the engine and bound paths `repo-missing` (failed), `resolve-bound`, `findspec-bound`, `standards-bound` (checkFailed) and `review-bound` (childFailed). |
| C3 | 3 | `MAPPING.md` covers every sentence of the source. Each stage has a row. Each sentence moved or left out is placed with a reason (`## Why two axes`, the frontmatter, and "in the foreground" as the source's runtime). The mapping keeps the spec search order: issue, then argument, then file, then the user's answer. Each of the four sources is reached by a path: `issue`/`tracker-missing`, `argument`, `ask-fixed-point` (the specfile repo), `ask-spec`. The repo-overrides-baseline conflict is resolved and tested: `issue` has `!Middle Man` and `argument` has `possible Middle Man`. The added `cancelled` end on a declined fixed point is allowed by the rubric. Two choices are interpretations, not inventions. First, "tell the user to run `/setup-matt-pocock-skills`" became a form asking for the tracker path, which people.md sanctions as a notice; declining it goes on without the tracker. Second, a declined spec form routes to `NoSpec`. |
| C4 | 3 | **People are forms:** `AskTracker`, `AskFixedPoint`, `AskSpec` are `asks`. **Data decisions are triggers:** `Tracker`, `FixedPoint`, `NoSpec`. **Parallel work is two children:** `Reviews` spawns them with fixed keys `standards`/`spec`, and spawns `spec` only when `specStatus === "found"` (`handlers/main/code-review.ts:43-49`). **Agent states:** each has its own prompt, a scripted stand-in and the tools it needs (Bash for git; Write where files are written: `FindSpec`, both `Review`s). **Smell baseline:** pasted in full in `StandardsReview/prompts/Review.md`. **Child results reach the parent:** through the shared files `reviews/<axis>.md`/`.json`, which `Aggregate` reads. **Start input:** `repo` is one, and real agents used it (`world/repos/plain`). |
| C5 | 2 | **What holds:** descriptions are imperatives. Event senders follow `Cast` and chart.md (user, reviewer, check, join, handler), and engine failures carry no domain wording (`CheckFailed`'s "The work failed."; `failed`/`childFailed` are not declared). Composite outcomes are produced by their children: `pin` is assigned by Resolve's trigger (`triggers/code-review.ts:66`), and `specStatus` by FindSpec/AskSpec. **Minor gaps:** `AskFixedPoint`'s outcome ("fixedPoint holds a non-blank ref the user gave") is false on its `cancelled` route, which SKILL.md step 3 asks to cover ("each outcome true on every route in"). `pinned` packs two facts into its description ("the fixed point resolved and the diff is non-empty"). |
| C6 | 3 | Triggers read only their `watch` keys and return one event at a time. Every loop without a person is bounded at 3 (`tries >= 3`). Spawn keys are fixed. `Publish` reads before it writes, using the shared file's version. The only package import is `@statewalker/fsm.process/triggers`. |
| C7 | 3 | Copies a and b agree on every path: same `end`, `children`, `files`, `visits`, `steps` and `instances` in each `*.trace.json`. That includes `review-bound`, despite its timing-dependent cancelled sibling. |
| C8 | 3 | The session ran `validate` 3 times by hand. `01` is the step-2 run, which reports only P1/A3 as expected, so 2 count (`02`, `07`). There was one check failure: the stand-in's draft quote at 00:36:57 needed a 30 s fix. One real-run cosmetic fix (the `..` in the Summary line) followed. No dead end. Wall time was about 16 min. |
| C9 | pass | Rerun `real-ask-spec` ended `reported`. Route: `FindSpec -notFound-> AskSpec -specGiven-> FindSpec -notFound-> AskSpec -specGiven-> FindSpec -specFound` (specSource `answer`, `notes/discount.md`). review.md has `## Standards`: CONTRIBUTING.md's JSDoc rule as `[hard]`, `possible Duplicated Code` and `possible Mysterious Name` as `[judgement]`, plus two `[hard]` commit-message findings. It has `## Spec` with `[missing] "Reject codes above 50%."`, one `[wrong]` and two `[creep]`, and a clean `Summary:` line per axis. The agent-checked `revise` loops were not taken (every check passed on the first try), as RESULT.md says. |

**Total: 23/24.**

## Path checks

- **The paths pin what makes them distinct.** Each pins its route and either `!` exclusions (`!AskSpec`, `!FindSpec`, `!Reviews`, `!Aggregate`) or child counts (`SpecReview: 0`). No `AMBIGUOUS` line was printed.
- **Weak checks:**
  - `tracker-declined`'s `review.md: "export default"` tells nothing; only its route and `trackerStatus` distinguish it.
  - The SpecReview bound is untested (RESULT.md states this).
  - The `Resolve`/`FindSpec` wrong-once loops are untested.
  - Every bound path relies on keyed stand-in quirks (`scripted/code-review.ts:18-23`), which no honest input reaches.
- **A check weaker than it looks:** the Spec check `/"[^"]+"/` (`SpecReview/triggers/spec-review.ts:19`) accepts any quoted text, not a spec line.
- **A check that trusts the agent:** the FindStandards check accepts the agent's own `mandatoryFound`. An agent that omits CONTRIBUTING.md from both lists passes.

## Cast

`MAPPING.md` has a `Cast` section naming the source's people as roles:
- the user;
- the reviewer, the agent running the skill;
- the standards and spec reviewers, the sub-agents.

Each role lists its states and the events it sends. Check and decision events have their own row. `unusable` is marked `(assumed)` the user's, and RESULT.md lists it.

The chart's `roles` name roles only. Every form's `addressee.roles` is `["user"]`, whose answer ends the state. Every event description names its sender in chart.md's terms ("The user gave…", "The reviewer's record says…", "The check found…", "The join found…", "The handler wrote…"). The engine's `failed` and `childFailed` carry no domain wording.

The cast rules cost no visible effort: no `FRICTION:` line concerns them, and the Cast was written in one pass at step 1.

## Findings

1. **skill, medium. reference/children.md contradicts itself.** Line 31 asks for "one path where they end differently, each child's end pinned with `route`". Line 18 says "never pin a cancelled sibling" on `childFailed`. LOG.md 00:42:23 FRICTION quotes the conflict.
   - Fix: add to line 31 "when the only differing end is childFailed, pin the failing child's route and the parent's childFailed, nothing of its siblings".
2. **skill, medium. agents.md line 21 ("a sentence another embeds has no final period") is a rule only a real agent breaks.** The stand-ins never broke it, so the doubled period appeared only in the first real run. LOG.md 00:40:30: "I only saw it after the real run; the stand-ins' `worst` had none, so scripted paths could not show it."
   - Fix: say the embedding step strips a final period itself, and that one stand-in returns a value with one.
3. **skill, low. SKILL.md step 3's key check cannot run at step 3.** It asks that every chart key be in MAPPING.md, but `check.sh` only runs that lint after a clean build. LOG.md 00:33:06 FRICTION.
   - Fix: run the `MAPPING.md lacks` lint before validate in `scripts/check.sh`, or add `--mapping`, and point step 3 at it.
4. **skill, low. Quote checks test only the shape.** The session's draft stand-in passed with a quoted hunk (LOG.md 00:36:57).
   - Fix: agents.md should say a check that an output quotes a source tests the quote against that source when the trigger can read it (here `var:specText`).
5. **skill, low. agents.md line 63 names `outcome.call` in job files without their layout.** LOG.md 00:42:23 FRICTION ("my first node one-liner used a relative path and failed").
   - Fix: list the fields (`outcome.call.adapter`, `.error`, `outcome.outputs`, `outcome.files`) with one example.
6. **skill, low. outside.md line 18 describes only a git host fake (bare origin plus CLI).** LOG.md 00:31:18 FRICTION.
   - Fix: add that a repository only read is a plain local repository built with fixed names and dates.

Two other FRICTION lines need no change:
- "9 reference files before writing": the branch files total 324 lines, an acceptable cost.
- `request` vs the user's words: agents.md line 5 already says "arguments it names (a commit, a spec path) are parameters of their own". At most it could add "no `request` when the opening words are only such arguments".
