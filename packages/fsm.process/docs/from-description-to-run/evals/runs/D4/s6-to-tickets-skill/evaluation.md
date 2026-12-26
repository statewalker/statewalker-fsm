# Evaluation: s6-to-tickets-skill, D4 (alternative D, the compiler)

**Total 20 / 24. C9: pass** (through the CLI directly; `check.sh … claude` cut the run off, see finding 1).

Everything was rerun on copies `a` and `b` with a frozen copy of the skill's scripts. Lines cited as `chart:` are in `processes/ToTickets/process.fsm.json`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: TicketFile, ToTickets`, no warning. `check.sh`: `validate: ok; build: ok`. (The joined-facts lint line comes from `check.sh`, counted in C5.) |
| C2 | 2 | All 13 generated paths PASS on both copies. Covered: published to issues and to local files, the quiz loop, declined, agent failing. **Not covered as such: a draft with a cycle.** `draft-revised` returns no `tickets` at all, so it proves the send-back but not the cycle rule. My probe with tickets 1 and 2 blocking each other was sent back (`Draft -revise-> Draft -drafted-> Quiz`), so the rule works; no session path shows it. 5 of 6 expected paths. |
| C3 | 3 | Setup, reference, exploration, draft, quiz, tracker branch and both ways to publish are all in the chart. The expand, migrate, contract and integrate-and-verify sequence is in `prompts/Draft.md`; sub-issues, native edges, the label and "Do NOT close or modify any parent issue" are in `prompts/PublishIssues.md`. "Work the frontier" is out of scope with a sound reason. `.scratch/` files land in the run's shared data, not the repository: a declared departure. Nothing is invented. |
| C4 | 2 | Right: the quiz is an `asks`, the routing is data decisions, there is one `TicketFile` child per ticket, and tiers fit the work. Gaps: (a) no composite at all: the model had `Breakdown` (Draft and Quiz) and the compiler dissolved it (`logs/phases.txt`), leaving ten flat leaves; (b) the local ticket files, the main result of that branch, are declared as no output of `WriteTickets` (chart:988) or of the root (chart:48), only in `TicketFile`'s `exports`. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. Gaps: chart:355 "The decision read no tracker or no triage labels." joins two facts (`check.sh` says so on every run; the writer left it). The root outcome (chart:4) says "else nothing is published", which is false when `PublishIssues` ends `checkFailed` or `failed` after creating some issues. |
| C6 | 2 | Rounds are bounded at 3, spawn keys are fixed (`ticket-file-<n>-v<visit>`), rules read declared cells. Gaps: (a) chart:807 accepts a contract ticket blocked by *any one* migrate ticket; the source says "every migrate batch". My probe, contract blocked by 2 but not by 3, ended `published`. (b) chart:1240 compares only the *number* of blockers and never `parent`. (c) `PublishIssues` retries an outside effect without `issues` among its inputs, so a second visit is not shown what the first created; only "never create one twice" in the prompt guards it. |
| C7 | 3 | Both copies: same end, instance count, final files and trace on all 13 paths, ids and times aside. |
| C8 | 3 | `LOG.md`: 1 validate attempt (`compile.ts --check`), 2 check runs, no dead end. Wall 200 s, machine 193 s, $1.85. The first check run failed because two files were read only on some routes; one model edit fixed it. |
| C9 | pass | `real-published` with `--agent claude`: `ended (published)`, about a minute. |

## Agent states

| state | tier | effort | verdict |
| --- | --- | --- | --- |
| `Fetch` | small | low | fits (copying) |
| `Explore` | normal | medium | fits |
| `Draft` | big | high | fits (design) |
| `PublishIssues` | normal | medium | fits; a little generous for work with clear rules |

None names a vendor's model.

## Context given to agents

From `.home/quiz-changes-asked/runs/<run>/instances/root/jobs/agent.Draft.2.json`:

> ## Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets with their blocking edges, and publish them to the configured tracker. Expected outcome: The tickets the user approved are published, one file or one issue each, with their blocking edges; else nothing is published.

That is the only ancestor. `Draft` is not told it is in a loop with the user until approval, which the dissolved `Breakdown` said. The feedback does arrive: `feedback` = "Granularity: right. Blocking edges: correct. Split ticket 2." The generated "What to read" section repeats the engine's own "Inputs" section.

## The real-agent run (C9)

- `check.sh <copy> claude real-published` printed `NOT ENDED … waits on nothing: ToTickets/Draft` after about 8 s, while the agent was reading files. The job file had `"status":"started"`. The script stopped it; the process did not.
- The same path, library, answers and fixtures run with the CLI, stdin held open, ended as expected. It ran `Draft` and `PublishIssues`; the path skips `Fetch` and `Explore`.
- The tickets meet the outcome: two vertical slices, 2 blocked by 1, each with criteria, and the pricing ADR respected. The fake `gh` log shows two `issue create` calls, blocker first, label `ready-for-agent`, a native `blocked_by` edge, and no write to issue 42.
- Weak spot: the path passes `reference: ""` while its conversation says "Break issue 42 into tickets". `Draft` wrote into a published ticket "the text of issue 42 was not available; check it against the issue", and no ticket got a parent.

## Quality of the path checks

- No `AMBIGUOUS` line. `route` and `visits` tell the paths apart.
- `vars.featureSlug` is `order-templates` on every published path, so that check tells nothing.
- `quiz-changes-asked`: `Draft`'s stand-in returns the same tickets three times although the user asked to split ticket 2. The path proves `feedback` is stored, not that a new draft follows from it.
- `tracker-local-files` checks two children but not one ticket file: six `NEEDED` lines. I read the files; they match the source's template.
- `published` and five others record `parent: "#42"` with no `sourceIssue`, which the prompt forbids. They pass because nothing checks `parent`.

## Findings

There is no `FRICTION:` log for this alternative; the quotes are from the writer's transcript or the reruns.

1. **skill, high.** `scripts/trace.mjs:282` treats only `pending`, `blocked` and `running` jobs as live. The engine also uses `started` (`src/core/job-records.ts:49`), so `check.sh` kills a real agent after 6 quiet seconds. Fix: add `started`, and a test with a slow agent.
2. **skill (compiler), high.** `compiler/artifacts.ts:76` (`malformedRow`) only ever omits the outputs, so no path exercises an outcome's `check`. Fix: see change 1.
3. **skill (compiler), high.** Collection rules are written too loosely (`exists` for "every"), and nothing probes them. Fix: see change 3.
4. **skill (compiler), medium.** `compiler/chart.ts:447` (`prunePhases`) removes a real phase by counting cells. Fix: see change 2.
5. **skill (compiler), medium.** Shared files a child writes are not declared on the spawning step or the root, and no path checks their content. The writer saw it: "the text of the ticket files is unverified." Fix: in `chart.ts` lift `exports.shared` to those outputs; in `artifacts.ts` add a `files` check on spawn paths.
6. **skill (compiler), medium.** A publishing step that is retried does not read its own earlier record. Fix: in `chart.ts`, add an agent step's written variables as optional inputs when it can be sent back; in the guide, ask for the way to find what was already created.
7. **skill (compiler), low.** The generated real-agent path contradicts itself (no reference, a conversation naming issue 42). Fix: in `artifacts.ts`, take the route that uses the parameters' examples for `real-*` paths.
8. **skill (compiler), low.** The joined-facts lint line does not fail the check, so the writer left it: "which I left because you said to stop at `check: ok`". Fix: report it from `compile.ts --check`.

## What the model could not express

- Declared: local ticket files go under `.scratch/` in the run's shared data, not in the user's repository, because a write step reaches only the run's files.
- Not declared: the `Breakdown` phase the writer modelled and the compiler dropped.
- Missing from the library: a state for tickets partly published when `PublishIssues` fails; a check that a contract ticket waits for every migrate batch; a check that each issue's parent is the source issue.

## Top three changes to the compiler, its schema or the guide

1. **Counter-examples and per-round examples** (`model.schema.json`, `compiler/artifacts.ts`, `writer/GUIDE.md`). Let an outcome with a `check` give `counterExamples` (a cycle; a contract missing a batch) and play one in `<step>-revised`; let it give `examples` per round so a loop through a person shows a changed draft. Raises C2.
2. **Keep a phase that holds a loop through a person** (`compiler/chart.ts`, `prunePhases`). The function mirrors the validator's D5, so D5 in `src/definitions/scopes.ts` needs the same exception. Raises C4.
3. **Guide rules for checks** (`writer/GUIDE.md`, "Step kinds", agent). "Blocked by every X" is `xs.all(x, x.number in c.blockedBy)`, never `exists`; a record of an outside effect is checked against every fact the brief asks for (parent, which blockers); the root outcome must hold on failure ends too. Raises C6 and C5.
