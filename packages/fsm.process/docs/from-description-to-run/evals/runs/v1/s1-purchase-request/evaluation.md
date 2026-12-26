# Evaluation: v1 / s1-purchase-request (final Formalize v1, ended `formalized`)

The work folder was copied to `eval/s1-purchase-request/{a,b}`, without its `logs/check` and `.home`. Both copies were checked with `frozen-v1`'s CLI and a copy of its `check.sh`, one after the other.

## Rerun

```
validate: ok; build: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 351 cases, 0 from cases.json; 35 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 3 paths: same-question
PASS       happy (ordered)
PASS       order-declined (rejected)
PASS       same-question (ordered)
  unproved  PurchaseRequest: 9 of 18 pair(s) no path's trace takes, each on a covering route: FillIn:rejected, FillIn:reask, ManagerReview:rejected, ManagerReview:reask, AnswerQuestion:rejected, AnswerQuestion:reask, FinanceReview:rejected, FinanceReview:reask, Order:reask
```

Copy `b` gives the same lines; only the timings differ. `cli validate a/processes --strict` gives `valid: PurchaseRequest`. `check.sh --mapping a` gives `MAPPING.md: ok`. No `AMBIGUOUS` line.

## Asked checks

- **RESULT.md sections**: it has `## Verification layers` (the routes, cases and paths-needed lines) and `## Sequence` (a ```` ```mermaid ```` `sequenceDiagram`).
  - The layers section quotes `out/logs/layers.txt` as Validate wrote it before any path existed: "paths-needed: 4 crossings, 0 covered, 4 no path checks; keep 0 of 0 paths:", with four `NEEDED` lines. The section itself notes they "appear to date from before the paths were made".
  - The Sequence diagram has one `actor Person` for four roles.
- **`validate --strict`**: clean (above).
- **Reads and writes**: every state declares its reads (`inputs`) and writes (`outputs`).
  - FillIn writes item, reason and amountEur.
  - ManagerReview reads those and writes managerQuestion.
  - AnswerQuestion reads all four and writes item, reason and amountEur.
  - CheckAmount reads amountEur.
  - FinanceReview reads item, reason and amountEur, and writes nothing beyond its event.
  - Order reads the same three and writes orderNumber.
  - The shared cells (item, reason, amountEur, managerQuestion) are in the root's `cells`. The chart is flat, so the root is their common parent. orderNumber is exported in the root's `outputs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok`; `--strict` clean. |
| C2 | 2 | All 3 paths pass in both copies. Covered from the expectations' minimum list: large approved by both and ordered (`happy`: route `…CheckAmount:aboveLimit, FinanceReview:approved, Order:ordered`); small ordered (`same-question`: `CheckAmount:withinLimit`, `!FinanceReview`); sent back then approved; and the robustness path (`same-question`: two `sentBack`, the second `answerQuestion` resubmitting exactly what was sent back, `visits {ManagerReview: 3, AnswerQuestion: 2}`, `!AnswerQuestion:reask`). Missing: **manager rejects** and **finance rejects**, which no path runs. Layer 1 puts both on covering routes and layer 2 evaluates their rules (`cases: ok`), so they are proved but not run. Four of six run, the other two proved by the layers: 2. |
| C3 | 3 | MAPPING.md traces every source sentence to a state; the orderer is a role of its own (an answered assumption). Nothing is invented: the orderer's decline is the expert's `states:decline-after:Order`, routed to `rejected` under "anyone rejects it". |
| C4 | 3 | Flat, 6 leaves: 5 `asks` (FillIn, ManagerReview, AnswerQuestion, FinanceReview, Order) and one CEL decision (CheckAmount: `vars.amountEur > params.financeThresholdEur`). No agents or children, which the expectations call scope creep. No composite is needed for 6 states that share every cell. No agent state, so there is no tier to judge and no "Where this state sits" to quote. |
| C5 | 2 | Descriptions are imperatives, outcomes are checkable, one fact per event, and the Goals name both ends. Lost point: the expert's `states:condition:AnswerQuestion` ("No, the request must differ from the one sent back") is overridden. Validate's lint removed the check (history step 41: "AnswerQuestion.events[0] (resubmitted) compares forms.answerQuestion.value.amountEur with vars.amountEur, which the form's defaults pre-fill: a rule may not require the person to change what they were shown unless the source says so; drop the comparison (a stricter reading is a Gaps question)"), and the departure is not in `logs/residue.json`. RESULT.md admits it. The library meets the expectations' robustness path, so this is a conflict between the scenario and the expert's answer (see findings). |
| C6 | 3 | No code. The only loop (ManagerReview ↔ AnswerQuestion) goes through people, either of whom can end it. |
| C7 | 3 | Both copies give the same summary and the same traces (`*.trace.json` equal, with run ids and times dropped). |
| C8 | 3 | `formalized` in 434 s machine time (450 s wall less 16 s expert wait = 7.2 min), $2.35, 18 agent calls, `reworkCalls` 1. There were two send-backs: Model's `redoStates` ("role finance team is named by item I12 … but no state has it") and Draw's Validate `sendBack` (the lint above). Validate ran twice and Verify once. That is within "≤ 3, no dead end". It is slower and costlier than fz8 (6.8 min, $2.24) and fz7 (5.2 min, $1.80), and the skill (3.5–5 min). |
| C9 | n/a | No agent state. |

**Total: 22 / 24. C9: n/a.**

Compared with fz8's 24/24 at 6.8 min and $2.24, v1 is 0.4 min slower and $0.11 dearer. It loses C2 (it relies on layers, not paths, for the rejection ends) and C5 (the overridden answer).

## Expert answers (3)

- `cast:who-orders`: honoured (`orderer` role on Order).
- `states:decline-after:Order`: honoured (Order `rejected` → `rejected`).
- `states:condition:AnswerQuestion`: **overridden** by Validate's lint (above). This is a C5 fault, recorded as a Formalize finding and a scenario finding.

## Findings

See `evaluation.json`. The three that matter most:

1. **Validate's invented-condition lint overrides an answered `states:condition:<State>`.** Fix in `formalize/processes/Formalize/triggers/formalize.ts:337-341`: exempt the rule when `model/answers.json` holds that answer with the stricter reading. Otherwise, demand a residue departure.
2. **No path for the manager's and finance's rejections.** Fix in `formalize/processes/Paths/prompts/WritePaths.md` and `Paths/handlers/main/paths.ts`: one path per end-producing person state the source names.
3. **The Verification layers section quotes the Validate-time `layers.txt`.** Fix in `formalize/processes/Formalize/prompts/Report.md:29`: read the final check's summary.
