# RESULT: incident runbook → `IncidentRunbook`

One process, 12 states, three ends (`resolved`, `falseAlarm`, `escalated`), no process code. It validates strictly, builds, has every end proved, and passes the smoke run and a real-agent run. Four data-flow findings remain, contested below.

## Checks (`logs/check/summary.txt`, last full run)

```text
validate: ok; build: ok
routes: ok (IncidentRunbook 38 pairs, 17 covering routes)
cases: ok (12 table leaves, 2856 cases, 8 from cases.json)
dataflow: 4 finding(s), advisory        (contested below)
proof: IncidentRunbook 3/3 ends reached by events the rules send
PASS       escalated-unacknowledged (escalated)
PASS       smoke (resolved)
  unproved  22 of 38 pair(s) no path's trace takes, each on a covering route
```

Validate runs: 2 on their own (the first failed on the two prompts not yet written), plus one inside each full `check.sh`. Check runs: 5 (`--mapping` 1, scripted 3, real agent 1).

Not run, only shown statically: the 15-minute timers, `falseAlarm`, `ConfirmByEngineer`, the SEV3 branch, a failing agent (`failed`, `checkFailed`), and declines after the acknowledgement.

## Proof per end (`logs/check/proof.md`)

- `falseAlarm`: PagePrimary:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:falseAlarm ✓
- `escalated`: PagePrimary:passed ✓ → PageBackup:passed ✓ → Escalate:escalated ✓
- `resolved`: PagePrimary:acknowledged ✓ → Diagnose:diagnosed ✓ → Decide:mitigate ✓ → Mitigate:recorded ✓ → ChooseConfirmer:commanderNeeded ✓ → ConfirmByCommander:confirmed ✓ → PostmortemDue:notNeeded ✓ → Close:resolved ✓

The `resolved` line takes each rule on its own: SEV1 (`commanderNeeded`) and SEV3 (`notNeeded`) cannot hold in one run. The routes that do occur are the smoke and real ones (SEV1, `due`, `written`).

## Real agent (`logs/check/summary-claude-real-rediagnosed.txt`)

`PASS real-rediagnosed (resolved)`; the engine log names the model as claude-sonnet-5-6. Three agent calls: `Diagnose` twice, `Postmortem` once, each accepted by its check the first time.

- Loops: `rediagnose`, because the engineer said the deploy was not the cause (rolled back, pool still full; the nightly-export job held 480 connections); `notBack`, because the commander said the EU region still failed. No `revise`.
- `diagnosis.md`: the second version names nightly-export as the cause, checkout-api and orders-db as affected, SEV1, and marks its assumptions.
- `postmortem.md`: the three sections, with both mitigation actions and their times; what the notes do not say is listed as open questions.
- Difference from the stand-ins: they fail the check once on a first visit, the real agent did not. So the `revise` loop ran only with stand-ins.

## Owner answers (`logs/owner-1.json`)

- `third-rediagnosis`: A. A third request is refused and the form asked again; pinned by a case in `cases.json`.
- `diagnosis-impossible`: B. Escalate, saying no usable diagnosis could be produced, with the alert and any partial diagnosis. The owner marked this as an assumption, not as something the text says.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "Page the on-call engineer" | the open form is the page; the host delivers it | no paging system is named |
| nothing on an engineer who refuses the page | the next person is paged at once | waiting out the 15 minutes helps nobody |
| "at most twice" | two new diagnoses after the first, three in all (`maxRediagnoses`, 2) | "tries again, at most twice" counts the retries |
| "they say why" | a request without a why is asked again | the assistant needs it |
| "the engineer who acknowledged" | later forms address both engineers' roles and name the one who acknowledged | an addressee is fixed in the chart; so the other engineer could answer |
| nothing on a service that is not back | back to `Mitigate` with the comment, no limit | the work is not done; each person can decline |
| "the engineer's own confirmation" | a form of its own after the notes | the same shape as the commander's |
| nothing on a decline after the acknowledgement | `escalated`, naming the step | the one end that hands the work on |
| nothing on a postmortem that cannot be produced | still `resolved`, with `postmortem` = `missing` | the service is back |
| "SEV1 to SEV3", undefined | SEV1 is the most severe | SEV1 has the strictest rules |
| nothing on a deadline after the acknowledgement | none | an engineer who goes silent leaves the run waiting |
| nothing on attempts at a well-formed file | three (`rounds`) | an agent loop must be bounded |

Assumed participants: none; every role is named in the source.

## Outside resources, departures

- Outside resources: none; the alert is a text parameter. No fakes.
- Departures: none. Every rule of the source is in a table.

## Contested

The 4 `FLOW UNSET` findings (`mitigation` in `Mitigate`; `acknowledgedBy`, `declinedStep`, `mitigation` in `Escalate`) are wrong. Each is an optional input (`"required": false`) read only behind `has(vars.x)`, which is the fix the finding itself proposes; the scan does not see the guard. The runs confirm it: smoke enters `Mitigate` with no `mitigation`, and `escalated-unacknowledged` enters `Escalate` with none of the three and writes a complete `escalation.md`. I wrote that path by hand, against testing.md's advice, because no static layer evaluates a composed file's content.

## Sequence (`logs/check/sequence.md`)

```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  IncidentRunbook->>Person: PagePrimary: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, correction)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, services, severity
  IncidentRunbook->>Person: PageBackup: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>Person: Decide: asks decision
  Person-->>IncidentRunbook: answers decision
  IncidentRunbook->>Person: Mitigate: asks record
  Person-->>IncidentRunbook: answers record
  IncidentRunbook->>Person: ConfirmByCommander: asks back
  Person-->>IncidentRunbook: answers back
  IncidentRunbook->>Person: ConfirmByEngineer: asks back
  Person-->>IncidentRunbook: answers back
  IncidentRunbook->>IncidentRunbook_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigation)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, Postmortem_rounds, postmortem
  Note over IncidentRunbook: again: PagePrimary —expired→ PageBackup
  Note over IncidentRunbook: again: Diagnose —failed→ Escalate
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —passed→ Escalate
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: Decide —declined→ Escalate
  Note over IncidentRunbook: again: Mitigate —declined→ Escalate
  Note over IncidentRunbook: again: ConfirmByCommander —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmByCommander —declined→ Escalate
  Note over IncidentRunbook: again: ConfirmByEngineer —confirmed→ PostmortemDue
  Note over IncidentRunbook: again: ConfirmByEngineer —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmByEngineer —declined→ Escalate
  Note over IncidentRunbook: again: Postmortem —written→ Close
  Note over IncidentRunbook: again: Postmortem —checkFailed→ Close
  Note over IncidentRunbook: again: Postmortem —failed→ Close
```
