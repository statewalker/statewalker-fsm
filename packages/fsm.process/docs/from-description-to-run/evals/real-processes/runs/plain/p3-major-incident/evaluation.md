# Evaluation: p3-major-incident (Formalize3, `plain`)

Not a skill session: a writer agent wrote `model.json`, and the compiler generated everything else. Everything below was rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes` → `valid: Duty, Incident, Investigation, Repair`, no warning. `check.sh` → `validate: ok; build: ok`, `routes: ok`, `cases: ok`. |
| C2 | 1 | 36 of 38 delivered paths pass as delivered; the 2 deadline paths are `NOT ENDED` on the real 5m/30m timers and pass in the copies `short.ts` makes. All ends and all chart loops have a path. Of the ten minimum paths, though, few have one (table below). |
| C3 | 1 | The stages and roles are nearly all there, but there are three gaps: a silent expert blocks the IC, the escalated severity does not reach the other duties, and two interactions are only words in a message (below). |
| C4 | 2 | Good choices: forms for people, five duties as simultaneous children, experts and actions as per-item children, timers for 5m and 30m, results back through shared data. Faults: the end of the call does not end the duties, and "was anything announced?" is asked though the run knows it. |
| C5 | 2 | Imperative descriptions, one fact per event, composite outcomes produced by their children. Some criteria cannot be false, and some are false on a successful end (below). |
| C6 | 3 | No trigger code, only CEL tables. Every event tests its own form; spawn keys are fixed (`item`, `slug(item)`); every loop passes through a person. Asking the same expert twice, or giving the same action twice, was probed: both rounds run and both reports are kept. |
| C7 | 3 | Copies `a` and `b`: 38 paths compared on every `.md` file and the instance count, 0 differ. The 2 deadline paths also match in the shortened copies. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 427 s machine time, $1.974, 2 agent calls, 1 question round, no dead end. |
| C9 | n/a | No agent states. |

**Total: 18 / 24**

## C2: the ten minimum paths

I wrote each as an answers file on a copy (`probe/`). **All ten end `over`, so the chart supports them.** The gap is in the generated paths.

| # | Generated path |
| --- | --- |
| 1 bad deployment | Partial. `duty-delegate-delegated` investigates and `duty-tell-told` repairs; no path does both. |
| 2 no IC | Yes: `page-ic-paged`. |
| 3 experts unsure | Partial. `investigation-analyse-still-investigating` goes straight to `over`, with no repair. |
| 4 suggestion refused | No. |
| 5 severity rises | Partial. `duty-post-public-posted-twice` escalates and posts; `unsure` is in another path. |
| 6 over an hour, more people | Partial. Updates and paging are in separate paths. |
| 7 flood or outage | Partial. Same route as `duty-tell-told`; the check-then-act rule is only text in the form. |
| 8 proxy | No. Every path that joins answers `mode: both`, although it also names a proxy. |
| 9 sub-teams | Partial. `duty-decide-split-twice` splits, then declines to delegate each time; no sub-team works. |
| 10 still recovering | No. Every `over` answer says `recovered`. |

One is complete, six are partial and three are missing. Counting partial ones as half gives 4 of 10. I score 1 rather than 0 because every end and loop of the chart is covered and passes; a strict reading of the minimum paths alone would give 0.

## C3: against the source

- **A silent expert stops the response.** `Investigate` (`model.json:1394`) and `Act` (`model.json:1637`) wait for every child, and neither expert form has a deadline. Probe `x3-silent-expert`, one of two experts silent: `NOT ENDED`, `root.1: Duty/Command/Investigate (running)`. The IC cannot reach `Decide`, though the source says it is "the call of the IC on how to proceed in cases where the cause is not positively known" (i9, i10, d4, g8). The question o4 was not asked, and this is not listed under departures.
- **The new severity stays in one duty.** `Watch` sets `level` in the Severity child only. `Decide`, `Tell`, `PostUpdate` and `Mobilise` show `params.severity`, the level at the start, so executive updates after an escalation carry the old level.
- **Service owners (i11, i12)** are neither a role nor a step, only a phrase in the `Decide` message. The IC's free-text `note` can record what they said.
- **The IC's direction to page people (i18)** has no step: the internal liaison is told to page "as the Incident Commander directs", but the IC has nowhere to say it.
- One participant per run joins. Others joining or observing are not modelled, and the role text says only that "the first of them starts the run".
- A duty holder who declines leaves for good (`watchLeft`, `notesLeft`, `updatesLeft`, `mobiliseLeft`), and nobody replaces them or tells the IC. Escalations then go unreported.
- Not counted as inventions: the 5-minute page interval and SEV-3 to SEV-5, both declared as assumptions.
- Done well: `ongoing` cannot be `over`; no action without `Tell`; `unsure` announces; primary and backup paged together; the TODO notes reach `incident.md`.

## C4: hierarchy and agents

- `Command`, `Severity`, `Notes`, `Updates` and `CloseOut` are real phases, each with one purpose, a description, an outcome and declared `outputs` its leaves write. `Duty` itself is five unrelated jobs behind a `Which` decision; it works, but five child processes would each have their own contract.
- **Agent states: none**, so there is no tier or effort to list and no "Where this state sits" section to quote. That fits the source: every act belongs to a person.
- **The call's end does not reach the duties.** Four forms must each be told separately that the call is over; one forgotten form keeps the run open. The departure gives as its reason "Children running at the same time cannot stop each other". **That is a limit of the model, not of the engine.** On a copy I added one rule to `Note`, `"record/command.md" in shared → noteCallOver`, and gave the scribe no closing answer: `PASS scribe-says-nothing (over)`. `docs/authoring.md` documents this ("A rule reading `shared` watches the literal paths it names").
- `PublicWrapUp` asks the liaison whether anything was announced, while `publicVerdict` and the log already hold it.

## C5

- Criteria that cannot be false: `FollowUps` "said what remains, or left it unsaid"; `EnsureWrapUp` "confirmed the wrap-up, sent it back, or left it unconfirmed"; `UntilNextUpdateLate` "log keeps its value".
- Criteria false on a successful end: "Every duty … ran … until the call was over" and "The deputy watched the severity until the call was over". `duty-watch-watch-left` passes with the deputy having stopped.

## The path checks

- Most paths pin their own route through `root.N/State:event`, which is a strong check.
- `AMBIGUOUS over: its checks also pass on duty-note-notes-left, duty-start-bot-asked-once, duty-start-bot-bot-not-started, duty-until-next-update-updates-left, duty-watch-watch-left`. `over` pins no child route.
- **Shared-file checks keep only the first two lines** (`compiler/simulate.ts:209`, `.slice(0, 2)`): the heading and the first log line. So `record/notes.md` is checked identically in `over` and `duty-note-notes-left`, and `severity.md` in `over` and `duty-watch-watch-left`. The line that differs comes last and is never checked.
- The `forms` checks mostly repeat the start parameters. `NEEDED` lists 12 crossings no path checks, among them the service, task and action given to experts.
- The sample data contradicts itself: `over` says "do not announce", then wraps up publicly; `duty-tell-told` acts on an incident already `recovered`. The main path neither investigates nor repairs, because the shortest route declines `Delegate`.
- `duty-watch-escalated-twice` was dropped as "not realizable": from SEV-2 the only sample level is SEV-1, so a second escalation is impossible.

## What the model could not express

1. A person's form closed by a fact from a sibling child (declared as a departure; the engine can do it).
2. A form for one particular expert (declared as a departure).
3. A join that goes on without everybody: `spawn.join` has only `ends`, no deadline and no "enough". Not declared. A deadline on the child's own form would have avoided the block.
4. A value that changes in one child and is seen by the others (the severity). Not declared.

## Top three changes

1. **`formalize3/model.schema.json` and `compiler/chart.ts`**: let a form leave on data as well as on an answer, for example `until: { event, when: "\"record/command.md\" in shared" }`, and let messages read a shared value. This ends the duties with the call and shares the severity. Then remove the false reason from what writers are told: `writer/GUIDE.md` should say that running children can watch literal shared paths. (C3, C4)
2. **`formalize3/compiler/routes.ts` and `compiler/simulate.ts`**: generate a main path that takes the first, non-declined answer at every form, then one path per `enum` value of a form field that no route separates (`proxy`, `recovering`). Follow a loop back (`split`, `investigate`) with a delegated round. In `simulate.ts:209`, keep the lines that differ from the `over` path instead of the first two. (C2)
3. **`formalize3/writer/GUIDE.md` and `compiler/completeness.ts`**: report a joined child whose form has no deadline while the parent has a person who may go on without it, and require a `deadline` or a `questions` entry. (C3)

## Findings

See `evaluation.json`. There are no `FRICTION:` lines to quote: this run has no log of the skill's kind.
