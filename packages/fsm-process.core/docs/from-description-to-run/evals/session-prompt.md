[FSM-eval] Test session: convert a written process into an FSM process with the skill `fsm-process-from-description`.

Repository: statewalker/statewalker-fsm, branch `{{SKILL_BRANCH}}` (checked out for you). Push your work to branch `{{OUT_BRANCH}}` and nowhere else. Do not open a pull request, do not comment on GitHub, do not claim tickets: this is an isolated test.

Your task:

1. Run `pnpm install` at the repository root.
2. Read the skill: `.claude/skills/fsm-process-from-description/SKILL.md` and the reference files it points to, when it points to them. Follow it as written.
3. The source to convert is `packages/fsm-process.core/docs/from-description-to-run/evals/scenarios/{{SCENARIO}}/source.md`. Read nothing else under `evals/` (the other files are for the evaluator).
4. Your work folder is `packages/fsm-process.core/docs/from-description-to-run/evals/runs/{{ITERATION}}/{{SCENARIO}}/`. Put everything the skill asks for there, with run homes under `<work>/.home/` (they are not committed: add a `.gitignore` with `.home/` in the work folder).
5. Log as you go, in `<work>/LOG.md`: one entry per action, with the time (`date +%H:%M:%S`), what you did, the command and a one-line result. Save the full output of every `validate`, `check.sh` and `run` in `<work>/logs/<nn>-<what>.txt` (`check.sh` also keeps its own in `logs/check/`). Log every place where the skill was unclear, wrong or silent, as `FRICTION: …`, with what you did instead. At the end of LOG.md write the totals: validate attempts, check.sh (or run) attempts, wall time from start to end.
6. Do not change anything outside your work folder (not the skill, not the engine). If the engine or the skill blocks you, log it as FRICTION and work around it inside the work folder.
7. When done, commit only the work folder (`git add <work>`), with the message `eval {{ITERATION}} {{SCENARIO}}`, and push to `{{OUT_BRANCH}}` (`git push -u origin HEAD:refs/heads/{{OUT_BRANCH}}`, retrying on network errors).

Finish with a short reply: the paths you ran and their ends, and the three most important FRICTION entries.
