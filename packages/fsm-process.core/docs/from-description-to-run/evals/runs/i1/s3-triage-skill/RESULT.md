# RESULT — Triage (s3-triage-skill)

Library: `processes/Triage` (one process; composites `Attention`, `Session`, `Override`; 33 leaves, 16 agent states with prompts and scripted stand-ins). `$FSM validate processes` → `valid: Triage` (logs/36-validate.txt).

`FSM="node <repo>/packages/fsm-process.core/scripts/cli.mjs"`; each run: `$FSM run Triage --library processes --answers paths/<path>.json --home .home/<path>` (wrapped by `./run-path.sh <nn> <path>`, which sends `quit` once the run ends). Final runs: logs/38…55.

| Path | Covers | Expected end | Actual end | Log |
| --- | --- | --- | --- | --- |
| `ready` | "What's ready for agents to pick up?" | `listed` | `listed` | logs/38-run-ready.txt |
| `attention-grill-agent` | attention buckets → pick #42 → verify needs grilling → **grill loop, 2 rounds** → ready-for-agent | `briefedForAgent` | `briefedForAgent` | logs/39-run-attention-grill-agent.txt |
| `attention-nothing` | attention → pick declined | `nothingPicked` | `nothingPicked` | logs/40-run-attention-nothing.txt |
| `item-human` | #31 → ready-for-human | `briefedForHuman` | `briefedForHuman` | logs/41-run-item-human.txt |
| `item-info-reply-agent` | #21 → needs-info notes → reporter replies → **loop back to Gather** → ready-for-agent | `briefedForAgent` | `briefedForAgent` | logs/42-run-item-info-reply-agent.txt |
| `item-info-wait` | #21 → needs-info notes → stop waiting | `askedForInfo` | `askedForInfo` | logs/43-run-item-info-wait.txt |
| `item-implemented` | #7 → wontfix, already implemented | `closedImplemented` | `closedImplemented` | logs/44-run-item-implemented.txt |
| `item-rejected-bug` | #31 → wontfix, bug | `closedRejectedBug` | `closedRejectedBug` | logs/45-run-item-rejected-bug.txt |
| `item-rejected-enhancement` | #55 (PR) → wontfix, enhancement, .out-of-scope | `closedRejectedEnhancement` | `closedRejectedEnhancement` | logs/46-run-item-rejected-enhancement.txt |
| `item-needs-triage` | #31 → needs-triage | `keptInTriage` | `keptInTriage` | logs/47-run-item-needs-triage.txt |
| `conflict-stop` | #13 two state roles → maintainer stops | `stopped` | `stopped` | logs/48-run-conflict-stop.txt |
| `conflict-go` | #13 two state roles → maintainer goes on → ready-for-human | `briefedForHuman` | `briefedForHuman` | logs/49-run-conflict-go.txt |
| `unusual-stop` | #99 wontfix → ready-for-agent flagged unusual → stop | `stopped` | `stopped` | logs/50-run-unusual-stop.txt |
| `unusual-go` | #99 unusual move confirmed → ready-for-agent | `briefedForAgent` | `briefedForAgent` | logs/51-run-unusual-go.txt |
| `override-brief` | "Move #42 to ready-for-agent" → brief wanted | `overriddenWithBrief` | `overriddenWithBrief` | logs/52-run-override-brief.txt |
| `override-nobrief` | override to ready-for-agent, no brief | `overridden` | `overridden` | logs/53-run-override-nobrief.txt |
| `override-wontfix` | override to wontfix (closed), no brief offer | `overridden` | `overridden` | logs/54-run-override-wontfix.txt |
| `override-stop` | override not confirmed | `stopped` | `stopped` | logs/55-run-override-stop.txt |

All 18 runs end with the event their path expects, and each consumed every answer in its file. Both loops of MAPPING.md ran: the grill loop (`moreRounds` then `grilled`, seen in `inspect --history`) and the needs-info loop (`replied` → `Gather` visit 2). There is no parallel group or per-item child in the source, so no child processes to check in `inspect`.

## Attempts

- validate: 5 (01 chart: P1 only as expected; 02 P2 undeclared event from a string literal; 03 valid; 34 and 36 valid after code fixes).
- run: 50 (04 `ready`; 05 `conflict-stop`; 06–21 first pass: 12 `failed` on a display path; 22–33 second pass: 1 `failed` on unchanged outputs; 35, 37 the needs-info loop until it ended; 38–55 the final full pass).

## Where the source was ambiguous, and what I decided

See MAPPING.md "Ambiguities and decisions". In short:
- Several entry points (attention / one item / override / ready list): one root, `Interpret` agent + code route; an unrecognised request shows the attention buckets.
- "Wait for direction": the direction is the maintainer's category and state; it decides the outcome, verification only informs it.
- "Grill (if needed)": Verify reports `needsGrilling`; grilling runs unless the direction is `wontfix`; rounds end when the maintainer says done.
- "Unusual transitions": a move away from `ready-for-agent`, `ready-for-human` or `wontfix` is unusual; overrides are never checked.
- Role conflicts are not checked in a quick override.
- `needs-info` → `needs-triage` on a reply: modelled inside the session as a wait on the reporter (`AwaitReply`), declining it ends with `askedForInfo`.
- Agent failure: the source says nothing, so `failed` is not routed.
- Referenced material not given (AGENT-BRIEF.md, OUT-OF-SCOPE.md, the grilling / domain-modeling skills, the tracker config and label mapping): named in the prompts only.
