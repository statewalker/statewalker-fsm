Run exactly this one command from your working directory, and nothing else:

```sh
FSM_CLI=<fsmCli> SKILL_DIR=<skillDir> bash <cTools>/finish-c.sh <work> model <verdict>
```

with `<fsmCli>`, `<skillDir>`, `<cTools>` and `<work>` replaced by those parameters' values (shown under "Where this state sits" and "Inputs"), and `<verdict>` by the variable `verdict` (`none` when it is null). It writes `model/finish.txt`. Do not fix, edit or judge anything. When it has finished, return `event` `finished`.
