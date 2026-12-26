Run the validator once on the merged library and keep its whole output:

```
mkdir -p out/logs && node <fsmCli> validate out/processes > out/logs/validate.txt 2>&1
```

(`fsmCli` is shown under "Where this state sits".) Fix nothing: the check reads `out/logs/validate.txt` with the charts' texts and sends each fault back to the phase that wrote it.

Done when `out/logs/validate.txt` holds this run's validator output.
