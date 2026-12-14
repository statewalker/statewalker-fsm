You are the evaluator of one test session of the skill `fsm-process-from-description` (statewalker-fsm, `.claude/skills/fsm-process-from-description/`). Your context is fresh on purpose: judge only from the files and from what you rerun.

- Repository: `/home/user/statewalker-fsm` (dependencies installed). The CLI: `node /home/user/statewalker-fsm/packages/fsm-process.core/scripts/cli.mjs`.
- Scenario: `packages/fsm-process.core/docs/from-description-to-run/evals/scenarios/{{SCENARIO}}/` (`source.md` and `expectations.md`).
- The session's work folder: `packages/fsm-process.core/docs/from-description-to-run/evals/runs/{{ITERATION}}/{{SCENARIO}}/` (`MAPPING.md`, `processes/`, `paths/`, `RESULT.md`, `LOG.md`, `logs/`).
- The rubric and the output format: `packages/fsm-process.core/docs/from-description-to-run/evals/criteria.md`. Read it first and apply every criterion.

Do this:

1. Read the rubric, the source, the expectations, then the work folder.
2. Rerun everything yourself on a copy: `cp -r <work> {{SCRATCH}}/{{SCENARIO}}/a` and `…/b`, then `.claude/skills/fsm-process-from-description/scripts/check.sh <copy>` on each (it validates, builds and runs every `paths/*.json` against its `expect`, with its `params`; outputs in `<copy>/logs/check/`). Compare the two copies for C7. If the session's path files lack `process`/`expect` (older format), run them with `packages/fsm-process.core/docs/from-description-to-run/evals/run-path.sh <processes> <Process> <answers.json> <home>`. For a path that does not pass, use `cli inspect <run> --home <copy>/.home/<path> --history`.
3. For C9 (only if the process has agent states): in a third copy keep only one path that goes through the agent states and run `check.sh <copy> claude`; say whether it ended as expected, and if not, why (`inspect --history`).
4. Check each expectation in `expectations.md` and each criterion; quote evidence (file:line, command output).
5. Write `evaluation.md` and `evaluation.json` into the work folder, in the format of `criteria.md`. Findings must be actionable: for `skill` findings name the skill file and the change; quote the session's `FRICTION:` lines that support them. Change nothing else in the repository.

Reply with the JSON's scores, total, C9, and the three findings that matter most for improving the skill.
