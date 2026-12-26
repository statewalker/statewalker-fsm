Run the validator once on the merged library, strict (its data-scope warnings D1 to D5 and X1 to X3 are reported; the check treats them as advisory), and keep its whole output, then, when it found no error, the static check (reachability, triggers, data flow, with no run) and keep its output:

```
mkdir -p out/logs && node <fsmCli> validate --strict out/processes > out/logs/validate.txt 2>&1
grep -q '^error' out/logs/validate.txt || FSM_CLI="<fsmCli>" bash "<checkScript>" --static out > out/logs/layers.txt 2>&1; true
```

(`fsmCli` and `checkScript` are shown under "Where this state sits".) Fix nothing: the check reads `out/logs/validate.txt`, `out/logs/layers.txt` (its `ERROR <layer> <kind> <where>` lines name the state) and the charts' texts, and sends each fault back to the phase that wrote it.

Done when `out/logs/validate.txt` holds this run's validator output and, when it holds no `error` line, `out/logs/layers.txt` this run's static output.
