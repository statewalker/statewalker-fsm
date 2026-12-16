You are the evaluator of one test session of the skill `fsm-process-from-description` (statewalker-fsm, `.claude/skills/fsm-process-from-description/`). Your context is fresh on purpose: judge only from the files and from what you rerun.

- Repository: `/home/user/statewalker-fsm` (dependencies installed). The CLI: `node /home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.
- Scenario: `packages/fsm.process/docs/from-description-to-run/evals/scenarios/{{SCENARIO}}/` (`source.md` and `expectations.md`).
- The session's work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/{{ITERATION}}/{{SCENARIO}}/` (`MAPPING.md`, `processes/`, `paths/`, `RESULT.md`, `LOG.md`, `logs/`).
- The rubric and the output format: `packages/fsm.process/docs/from-description-to-run/evals/criteria.md`. Read it first and apply every criterion.

Do this:

1. Read the rubric, the source, the expectations, then the work folder.
2. Rerun everything yourself on copies, with a frozen copy of the scripts (the skill may change while you work): `cp -r .claude/skills/fsm-process-from-description/scripts {{SCRATCH}}/{{SCENARIO}}/scripts` and run it with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Copy the work folder (`cp -r <work> {{SCRATCH}}/{{SCENARIO}}/a` and `…/b`), then run `<scripts copy>/check.sh <copy>` on each, one after the other (it validates, builds and runs every `paths/*.json` against its `expect`, with its `params`; outputs in `<copy>/logs/check/`). Compare the two copies for C7. If the session's path files lack `process`/`expect` (older format), run them with `packages/fsm.process/docs/from-description-to-run/evals/run-path.sh <processes> <Process> <answers.json> <home>`. For a path that does not pass, use `cli inspect <run> --home <copy>/.home/<path> --history`.
3. For C9 (only if the process has agent states): run `<scripts copy>/check.sh <copy> claude <name>` on the session's real-agent path (`paths/real-*.json`; else one path through the agent states, ideally an agent loop), and read the files the agents wrote against the outcomes; say whether it ended as expected, and if not, why (`inspect --history`).
4. Check each expectation in `expectations.md` and each criterion; quote evidence (file:line, command output). Judge the path checks themselves: does each path pin what makes it distinct, and are any checks vacuous (see check.sh's `AMBIGUOUS` lines; a `forms` or `vars` check every path with the same end passes is a check that tells nothing)?
5. Write `evaluation.md` and `evaluation.json` into the work folder, in the format of `criteria.md`. Findings must be actionable: for `skill` findings name the skill file and the change; quote the session's `FRICTION:` lines that support them. Change nothing else in the repository and make no git commits.

Reply with the JSON's scores, total, C9, and the three findings that matter most for improving the skill.
