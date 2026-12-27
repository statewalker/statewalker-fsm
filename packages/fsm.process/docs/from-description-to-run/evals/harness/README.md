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

## Formalize3

- `run-f3.mjs <repo copy> <tag> <scenario>`: one scenario end to end, without the real-agent trial, from a copy of the
  repository that holds no `evals/`. A fresh expert answers each round of questions. Stages the run, with `LOG.md` and
  `logs/metrics.json` (time and own cost of every call), in `evals/runs/<tag>/<scenario>/`; never replaces one.
- `eval-f3.sh <tag> <scenario>`: scores a staged run with a fresh evaluator.
- `batch-f3.sh <repo copy> <tag> <scenario>…`: both, two scenarios at once; run it again to go on.

All read `SCRATCH`, the folder for run homes and evaluators' copies.
