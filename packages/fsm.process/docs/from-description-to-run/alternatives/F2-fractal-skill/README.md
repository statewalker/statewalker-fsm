# F2: the fractal loop as a skill procedure

One agent session (the **skill**: one session following written instructions) follows `SKILL.md`: a **rough** chart where every moving part is a **stub** (a placeholder leaf with one form picking its outcome), a **contract** per part (reads, writes, outcomes, spawns; checked by code), then **recursive refinement** of each part inside its frozen contract, and a **restart** at the owning level whenever a refinement needs a contract change. Sub-agents may refine independent parts. The base skill's references and scripts (`.claude/skills/fsm-process-from-description/`, v19 with `check.sh --static`) are used as they are.

| path | what |
| --- | --- |
| `SKILL.md` | the procedure (rough → contracts → refine → restart → converge) |
| `reference/stub.md`, `reference/contracts.md` | the stub shape; CONTRACTS.md, the change log, groups |
| `scripts/contract.mjs` | `show`, `freeze`, `diff` a work folder's contracts (the engine's data-scope analysis); `extract`/`splice` a part for a sub-agent |
| `scripts/ask-owner.sh` | questions to the process owner (`OWNER_CMD`) |
| `driver/run.sh <tag> <scenario>` | one session: `claude -p --output-format stream-json`, narrow allowlist plus the Agent tool, then `logs/metrics.json` |
| `driver/session-prompt.md`, `driver/expert.sh`, `driver/metrics.mjs`, `driver/eval-prompt.sh` | the session's prompt, the owner (a fresh expert on the source only), metrics (sub-agents, contract diffs, restarts, depth), the evaluator's prompt |
| `RESULTS.md` | scores, metrics, restarts against the baselines; lessons; verdict |

The driver is adapted from alternative A's (`claude/fsm-eval-alt-a`, `alternatives/A-skill/driver/`).

```sh
packages/fsm.process/docs/from-description-to-run/alternatives/F2-fractal-skill/driver/run.sh F2a s1-purchase-request
# work folder: evals/runs/F2a/s1-purchase-request/ (LOG.md, CONTRACTS.md, contracts.json, logs/session.jsonl, logs/metrics.json)
packages/fsm.process/docs/from-description-to-run/alternatives/F2-fractal-skill/driver/eval-prompt.sh F2a s1-purchase-request <scratch>
# a fresh evaluator sub-agent follows the rendered prompt and writes evaluation.md/.json into the work folder
```
