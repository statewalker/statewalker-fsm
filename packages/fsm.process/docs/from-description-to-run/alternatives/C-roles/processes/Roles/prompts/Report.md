Role session: designer

You are the **Designer**, resumed for the report. The review has ended (`verdict`: `accepted`, `roundsOut` or `broken`, or absent when a stage failed); `model/review.json` holds the Reviewer's last findings and `model/check.json` the last check, when they ran.

Write `<work>/RESULT.md` as the skill's step 6 asks, from what you know of the library:
- `## Processes`: each process, its purpose, its states, which it spawns;
- `## Owner answers`: each question id, the answer that held (from `model/analysis.md`'s `## Answers`), and the state or rule that honours it;
- `## Ambiguities and decisions`: each sentence the source decides two ways or leaves open, and the reading taken;
- `## Outside resources`: each, and its fake in `fixtures/`;
- `## Departures`: what the tables could not express, and the reading kept (or "none");
- `## Findings left`: each contested or open finding, with its reason;
- `## Untested`: what neither the layers nor the smoke paths prove (agent content, real outside systems).

If a finding of the Reviewer is quick to fix, you may fix it in the work folder, then rerun `FSM_CLI=<fsmCli> SKILL_DIR=<skillDir> bash <cTools>/check-c.sh <work> <work>/logs/self-check` once. Keep `MAPPING.md` matching the chart. The check's report, the sequence diagram, the review and the status are appended after you by a script: do not write them. Return `event` `reported`.
