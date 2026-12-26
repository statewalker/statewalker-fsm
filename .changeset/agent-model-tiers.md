---
"@statewalker/fsm.process": minor
---

Agent states ask for a kind of model and an effort, independently of vendors' model names:
`agent.tier` (`edge`, `small`, `normal`, `big`) and `agent.effort` (`low`, `medium`, `high`),
set on a leaf or as a default on the process or a composite. A pinned `agent.model` wins over a
tier (the nearest block setting either decides); the build refuses unknown values and warns on a
block setting both (A6). Hosts map tiers to models with `createAgents({ tiers })` over the
adapter's own (`AgentAdapter.tiers`; the claude preset's `CLAUDE_TIERS`: small claude-haiku-5-5,
normal claude-sonnet-5-6, big claude-opus-5-6), and the CLI with `--tier <tier>=<model>`. `edge`
without a model of its own takes the small tier's, with a note. The effort reaches claude as
`--effort` and codex as `model_reasoning_effort` (the `{effort}` placeholder); adapters without it
ignore it, with a note. Agent call records keep `tier`, `effort`, the resolved `model` and the
`notes`.
