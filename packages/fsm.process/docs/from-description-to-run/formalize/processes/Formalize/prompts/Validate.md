Run the validator once on the merged library, strict (its data-scope warnings D1 to D5 and X1 to X3 fail it), and keep its whole output, then, when it passes, the layer checks (routes and rules, with no run) and keep theirs:

```
mkdir -p out/logs && node <fsmCli> validate --strict out/processes > out/logs/validate.txt 2>&1
grep -q '^valid:' out/logs/validate.txt && FSM_CLI="<fsmCli>" bash "<checkScript>" --routes --cases --paths-needed out > out/logs/layers.txt 2>&1; true
```

(`fsmCli` and `checkScript` are shown under "Where this state sits".) Fix nothing: the check reads `out/logs/validate.txt`, `out/logs/layers.txt` (its `ROUTE` and `RULE` lines name the state and the case) and the charts' texts, and sends each fault back to the phase that wrote it.

Done when `out/logs/validate.txt` holds this run's validator output and, when it starts with `valid:`, `out/logs/layers.txt` this run's layer output.
