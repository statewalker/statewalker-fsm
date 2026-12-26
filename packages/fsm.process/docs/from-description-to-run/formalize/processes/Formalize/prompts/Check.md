Run the **check** once over the work folder `out/`, as one foreground Bash call, and stop. Do not read, judge or fix anything: the next stage reads the summary.

`fsmCli` and `checkScript` are shown under "Where this state sits" (the process's inputs). Run, with Bash and its `timeout` parameter at `600000`:

```sh
rm -f out/logs/check/summary.txt out/logs/check/exit.txt; mkdir -p out/logs/check
CHECK_LIMIT=60 FSM_CLI="<fsmCli>" bash "<checkScript>" out > out/logs/check/run.txt 2>&1; echo $? > out/logs/check/exit.txt
[ -s out/logs/check/summary.txt ] || cp out/logs/check/run.txt out/logs/check/summary.txt
tail -3 out/logs/check/run.txt
```

**After a chart-only fix**: when `model/verify.json` exists with `"fault": "chart"` and failing paths, first run only those (the same command with their names after `out`, `bash "<checkScript>" out <name> <name>…`). If any of them still fails, stop there: that summary is this round's. Only when they all pass, run the full command above.

If the Bash call times out (the check still running), run `for i in $(seq 1 55); do [ -f out/logs/check/exit.txt ] && break; sleep 10; done; tail -3 out/logs/check/run.txt` until `out/logs/check/exit.txt` exists. Never start a second check while one runs.

Done when `out/logs/check/summary.txt` and `out/logs/check/exit.txt` are this round's.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
