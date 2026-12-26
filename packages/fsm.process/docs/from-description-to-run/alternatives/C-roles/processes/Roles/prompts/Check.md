Script: FSM_CLI={fsmCli} SKILL_DIR={skillDir} bash {cTools}/check-c.sh {work} model
Script outputs: {"event":"checked"}

(A host running alternative C's `tools/role-agent.mjs` runs the line above itself, with no model. Any other agent follows the instructions below.)

Run exactly this one command from your working directory, and nothing else:

```sh
FSM_CLI=<fsmCli> SKILL_DIR=<skillDir> bash <cTools>/check-c.sh <work> model
```

with `<fsmCli>`, `<skillDir>`, `<cTools>` and `<work>` replaced by those parameters' values (shown under "Where this state sits" and "Inputs"). It writes `model/check.json` and `model/check.txt`. Do not fix, edit or judge anything. When it has finished, return `event` `checked`.
