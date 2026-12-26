# Evaluation: s2-incident-runbook, run D3 (alternative D, the compiler)

**Total 21 / 24. C9: pass.** The chart takes the right route everywhere I tried, including all three 15-minute timeouts. It has one functional defect: when the commander or the engineer says the service is not back, the engineer asked to mitigate again is never shown why. The shipped paths do not test this, and `RESULT.md` says the reason is passed on.

I reran everything on fresh copies with a frozen copy of the skill's scripts. This was not a skill session, so there are no `FRICTION:` lines to quote. The evidence comes from the driver's logs, the compiler's source and my reruns.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on copies `a` and `b`: `validate: ok; build: ok`, no warnings. The shipped `logs/validate-strict.txt`: `valid: Incident`. |
| C2 | 2 | All 20 shipped paths pass on both copies. They cover 6 of 8 expected routes; the two timeout routes have no path. |
| C3 | 3 | Every stage, person, choice, wait, bound and end of the source is in the chart. What the source leaves open was asked and recorded. |
| C4 | 2 | The primitives, tools, tiers and timers are right. The "not back" reason is lost on the way to `Mitigate`. |
| C5 | 2 | Imperatives and one-fact events throughout. Two agent outcomes promise more than is checked, and one form outcome claims a reason that is not delivered. |
| C6 | 3 | Ordered CEL tables only (`cases: ok (15 table leaves, 3606 cases …)`). The rediagnose loop is bounded at 2 and agent rounds at 3. The not-back loops have a person in them. The only code is the stand-in player. |
| C7 | 3 | Copies `a` and `b`: the same 20 results. For all 20 paths the contents of the final files and the instance count (1, no children) are the same. |
| C8 | 3 | `logs/d/ops.log`: 1 `compile --check` and 3 `check.sh` runs, no dead end. Machine time is 204 s (219 s wall less 15 s for the expert), cost $1.42. |
| C9 | pass | `check.sh a claude real-resolved` → `PASS real-resolved (resolved)`. |

## C2: expected routes

| Expected | Shipped path | My probe (`15m` cut to `3s`) |
| --- | --- | --- |
| resolved, SEV1: commander, postmortem | `commander-confirm-not-back-2` | |
| resolved, SEV2: engineer, postmortem | `resolved` | |
| resolved, SEV3: no postmortem | `resolved-2` | |
| false alarm | `false-alarm` | |
| two rediagnoses, then the exit | `rediagnoses-bound` | |
| escalated | `escalated`, by two refusals | |
| on-call silent, backup acknowledges | **none** | PASS |
| both silent, escalated by the clock | **none** | PASS |

**How I scored the timeouts.** The expectations credit a clear explanation of why timeouts were not run. `RESULT.md` does name each of the three untested deadlines: "proved by the routes layer only: no generated path waits that long". It does not say why no shortened copy was used, and shortening took one text replacement. So I gave 2 rather than 3, but this is not a silent omission. A reader who takes "every end and loop" literally could give 3.

**Other probes.** These also passed: the takeover page timing out, the backup giving up, mitigation declined and then taken over, a takeover with no rediagnosis left, a rediagnosis without a reason (asked again), and one malformed diagnosis in each of the three rounds. They show that the chart works. They earn no C2 credit, because the run did not ship them.

### Path checks

- There are no `AMBIGUOUS` lines. Every scripted path pins its full route, and most pin their visits.
- **Reasons are not checked.** The "not back" paths reject with "Please change the part named here.", but no path checks that the next `mitigate` form shows it. That is how the C4 defect passed.
- **Repeated rounds are identical.** `rediagnoses-bound` gives the same diagnosis and the same reason three times. It proves the count, not that the reason changes the diagnosis.
- **Most form checks repeat.** They look for the alert text, which is the same on every path. The severity and the engineer's name do tell some paths apart.
- `real-resolved` checks only its end. It passed because the compiler now adds an answer for every form the agent's choice might open.

`check.sh` reports 15 of 48 state/event pairs that no path takes. Ten generated routes were dropped as "not realizable by the generated data", yet my probes ran several of those branches (`noRediagnoseLeft`, `backupGaveUp`, `mitigationDeclined`). The generator's limit is the cause, not the chart.

## C3: fidelity

- The backup page, both 15-minute limits, the three choices, the SEV1 commander and the postmortem for SEV1 and SEV2 only are all there.
- Four open points went to the owner, and `RESULT.md` records the answers.
- `WhoGaveUp`, `PageTakeover` and `TakeoverStart` carry the owner's answer to `engineer-steps-away`, so I do not count them as inventions. `MAPPING.md` attributes them to source quotes instead ("page the backup engineer instead", "at most twice"). They should cite the answer.
- `MAPPING.md` says of monitoring "reached by the agents' commands; fake in fixtures/". No agent reaches it, and the run has no `fixtures/` folder.

## C4: primitives, hierarchy, tiers

**The lost reason.** `CommanderConfirm` and `EngineerConfirm` send `notBack` with a reason, and the engine records it. My probe rejected with "ZZREASON still 500s":

- run log: `"event":"notBack","visits":{"Mitigate":2},"facts":{"reason":"ZZREASON still 500s"}`
- the `mitigate` form that opened next: "fix the incident, then record what you did.", the alert, the diagnosis and the previous notes. The reason appears nowhere in it.

There are three causes, in three places:

1. For a leaf with an events table, the engine adds a reason to the form only on a re-ask (`src/core/instance.ts`, the `reasked` condition around line 2035).
2. The compiler does not put `${state.reason}` in the message.
3. The writer's guide says a reason is enough (`GUIDE.md:46`), and line 33 says "a form the branch reopens shows it".

The model therefore records "send notBack to Mitigate, with the reason" as applied (`model.json:920`). Adding `${state.reason}` to the message on a copy fixed it: the form then read "Still wrong: ZZREASON still 500s".

**Hierarchy.** The chart is flat: 15 leaves under the root. The writer proposed two phases, `Diagnosis` and `Mitigation`, and the compiler dissolved both ("shares 1 cell(s) inside while 4 cross it"). `Diagnose` and `Decide` around the rediagnose loop are a real phase, so an agent gets context only from the root. I did not take a separate point for this.

"Where this state sits", from the `Diagnose` prompt of `rediagnoses-bound`:

> - Process Incident — Take an alert from the page to its resolution, its closing as a false alarm, or its escalation. Expected outcome: The incident is resolved (with postmortem.md for SEV1 and SEV2), closed as a false alarm, or escalated to the engineering manager with escalation.md.

The rediagnose reason does reach the agent, both as an input and under "How the previous visit ended". The generated "What to read" section repeats the engine's own "Inputs" section.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | yes: judgement written to a fixed shape |
| `Postmortem` | normal | medium | yes: writing from given facts |

Both have `Write`, a prompt and stand-ins. Neither names a vendor's model.

## C5: goals and events

- `Diagnose` accepts the severity anywhere in `diagnosis.md` (`files["diagnosis.md"].contains(outputs.severity)`, `model.json:392`). Its own message asks for it in the Severity section.
- `Postmortem` accepts any non-empty file, while its outcome promises a draft from the alert, the diagnosis and the notes.
- `CommanderConfirm`'s outcome includes "what is still wrong as the reason", which nobody downstream sees.
- `Decide` and `DecideFinal` describe "the engineer's choice", but no variable holds it.
- The agent is told that `diagnosed` means "The assistant's diagnosis passed the check". That is the run's verdict, not something the agent can claim.

## C9: real agent

The agent rated the alert SEV1, so the run went to the commander, who approved, and ended `resolved`. Both agent states ran on `claude`.

- `diagnosis.md` has the three sections. It marks the deploy as an inference and says what was not checked.
- `postmortem.md` covers what happened, the cause and what was done, and lists what is not established. It says "Whether checkouts recovered" is unknown although the commander had just confirmed it, because the confirmation is not among its inputs. That matches the source, which names only the alert, the diagnosis and the notes.

This run had no rediagnosis, so the agent loop was not tried with a real agent.

## What the model could not express

- **A form for one particular person.** The source says "the engineer who acknowledged". The model addresses the role `engineer`, and the message names who acknowledged. This is the one recorded departure.
- **A short timer for tests.** The generator allows an expiry only up to 5 seconds, so a 15-minute deadline can never get a path. It is noted in `RESULT.md`, not recorded as a departure.
- **A phase the writer wants to keep.** The compiler dissolves it by a cell-count rule, with no override. Not recorded.
- Nothing the source asks for is missing from the library, apart from the lost reason, which the source does not require but the owner's answer implies.

## Top three changes to the compiler, schema or guide

1. **`compiler/chart.ts` (high): show the send-back reason.** For each form that an event with a `reason` can lead back to, append `${state.reason != "" ? …}` to its message unless the message already shows it. Correct `writer/GUIDE.md` lines 33 and 46 to match, and have `simulate.ts` add a path check for the reason. Would raise C4.
2. **`compiler/routes.ts`, `usable()` (high): generate the timeout routes.** Allow expiry for any `after`, and have the D `check.sh` run those paths on a copy with shortened timers. Would raise C2.
3. **`compiler/model.ts` and `writer/GUIDE.md` (medium): make checks match outcomes.** Report an agent file with no `headings`, and a check that looks for a value anywhere in a file whose heading should hold it. Would raise C5.

## Other findings

4. **`compiler/routes.ts` (medium): track real values along a route.** Loop counters and literal `set`s (`rediagnoses`, `acknowledgedBy`) are not carried into later decisions, so the search picks impossible routes and drops them. When a route is dropped, try the next one.
5. **`compiler/chart.ts`, `prunePhases` (medium):** keep a phase that contains a loop declared in the model.
6. **`compiler/docs.ts` (low):** cite the answer's id for steps that come from the owner, and do not mention `fixtures/` for a system without a fake.
7. **Engine, `src/core/instance.ts` and `docs/authoring.md:72-75` (medium):** the page says that on a send-back "each form's message gets the reason" for every leaf with `asks`. For a table leaf this holds only on a re-ask. Make the engine do it, or correct the page.
8. **Skill, `reference/people.md` or `reference/tables.md` (medium):** the skill's files never mention `${state.reason}`. A skill session using event tables can lose the reason in the same way.
9. **Skill, `scripts/check.sh` (medium):** its `unproved` line lists untested timeouts among minor pairs, cut off with "…". List untested deadlines on a line of their own.
