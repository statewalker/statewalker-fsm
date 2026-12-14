You are the evaluator of one test session of the skill `fsm-process-from-description` (statewalker-fsm, `.claude/skills/fsm-process-from-description/`). Your context is fresh on purpose: judge only from the files and from what you rerun.

- Repository: `/home/user/statewalker-fsm` (dependencies installed). The CLI: `node /home/user/statewalker-fsm/packages/fsm-process.core/scripts/cli.mjs`.
- Scenario: `packages/fsm-process.core/docs/from-description-to-run/evals/scenarios/{{SCENARIO}}/` (`source.md` and `expectations.md`).
- The session's work folder: `packages/fsm-process.core/docs/from-description-to-run/evals/runs/{{ITERATION}}/{{SCENARIO}}/` (`MAPPING.md`, `processes/`, `paths/`, `RESULT.md`, `LOG.md`, `logs/`).
- The rubric and the output format: `packages/fsm-process.core/docs/from-description-to-run/evals/criteria.md`. Read it first and apply every criterion.

Do this:

1. Read the rubric, the source, the expectations, then the work folder.
2. Rerun everything yourself, with run homes under `{{SCRATCH}}/{{SCENARIO}}/` (never inside the work folder): `validate`, `build` (`cli build <processes> --home <scratch home>`), every answers file in `paths/` on a fresh home, each twice (C7). For a run that does not end, use `cli inspect <run> --home <home> --history`. Run each path with `packages/fsm-process.core/docs/from-description-to-run/evals/run-path.sh <processes> <Process> <answers.json> <home> [<agent>]`: it keeps stdin open until the run ends and prints `ended (<event>)` or `NOT ENDED`; the full output is `<home>.txt`.
3. For C9 (only if the process has agent states): rerun one path that goes through the agent states with `run-path.sh … claude`, and say whether it ended as expected; if it failed, say why from `inspect --history`.
4. Check each expectation in `expectations.md` and each criterion; quote evidence (file:line, command output).
5. Write `evaluation.md` and `evaluation.json` into the work folder, in the format of `criteria.md`. Findings must be actionable: for `skill` findings name the skill file and the change; quote the session's `FRICTION:` lines that support them. Change nothing else in the repository.

Reply with the JSON's scores, total, C9, and the three findings that matter most for improving the skill.
