#!/usr/bin/env bash
# eval-prompt.sh <tag> <scenario>: render the evaluator prompt for a Formalize export staged by run-fz.sh.
tag=$1; sc=$2; S=/tmp/claude-0/s/095379950585/scratchpad
E=/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/evals
o=$S/fzi/$tag/$sc/eval-prompt.md
sed -e "s#{{SCENARIO}}#$sc#g; s#{{ITERATION}}#$tag#g; s#{{SCRATCH}}#$S/fzi/$tag/$sc/eval#g" $E/evaluator-prompt.md > $o
cat >> $o <<'NOTE'

**This work folder was not made by a session following the skill.** It is the export of the **Formalize** process: an `@statewalker/fsm.process` HFSM that runs the skill's work as stages, each an agent with a short prompt followed by a code check. Its design is `packages/fsm.process/docs/from-description-to-run/formalize/DESIGN.md`.

There is no `LOG.md`. The run's engine record stands in for it:
- `logs/metrics.json`: wall time, time waiting on the expert, agent calls per stage, rework calls, tokens;
- `logs/formalize-run.txt`: the CLI output of the run (start, then each answer to a Clarify form);
- `logs/r<n>-questions.md`, `logs/r<n>-answers.json`: each question round and the outside expert's answers (a fresh agent that read only the source and the questions);
- `logs/model/`: Formalize's model files (answers.json, model.json, ...);
- `logs/formalize-history.txt`: the engine history (records cut at about 200 characters).

Score C1–C7 as for any session, and rerun the check yourself on fresh copies (an export's `logs/check/summary.txt` may predate the final MAPPING.md). Score C8 from `logs/metrics.json` and the history: stage send-backs and repeated agent calls count as reworks, Verify's rounds as check runs, machine time (wall less the expert's wait) as the time.

Also report, beside the JSON: whether the library honours each expert answer (an answer it overrode is a C1 or C5 fault), and the top three changes to Formalize itself (a prompt, a check, a stage) that would have raised the score, each with the file to change.
NOTE
echo $o
