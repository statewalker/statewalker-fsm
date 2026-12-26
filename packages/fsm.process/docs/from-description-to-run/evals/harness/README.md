# Evaluation harness (Formalize and alternatives)

Copied from the session that ran fz1–v1. Paths inside the scripts point at that session's
scratchpad (`/tmp/claude-0/s/095379950585/scratchpad`); set your own.

- `run-fz8.sh <tag> <scenario>`: start Formalize on a scenario in a fresh engine home
  (`RUNROOT` = a repository checkout or worktree, `CHECK_JOBS`), answer every owner-question
  form through a fresh-context expert agent (`expert-prompt.md`), then write `metrics.json`
  (`metrics.mjs`) and stage the export into `evals/runs/<tag>/<scenario>/`.
- `run-any.sh <library> <process> <params.json> <tag> <scenario>`: the same for any formalizer
  library (any form is answered by the expert).
- `metrics.mjs <home>`: per-stage agent calls, seconds, tokens, cost and models from a run's
  history.
- `eval-prompt.sh <tag> <scenario>`: render `../evaluator-prompt.md` for a run; a fresh
  evaluator agent follows it (C1–C8, 3 points each, plus C9: a real-agent run).
- `expert-prompt.md`: the expert's rules (answers from the source only; declines when the
  source is silent and a default exists).
