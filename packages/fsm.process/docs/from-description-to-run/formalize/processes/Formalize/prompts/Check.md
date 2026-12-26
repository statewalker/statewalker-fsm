Run the **check** once over the work folder `out/`, **in the background**, poll until it ends, and stop. Do not read, judge or fix anything: the next stage reads the summary.

`fsmCli` and `checkScript` are shown under "Where this state sits" (the process's inputs). Start it with one Bash call (it returns at once):

```sh
rm -f out/logs/check/summary.txt out/logs/check/exit.txt; mkdir -p out/logs/check
( CHECK_LIMIT=120 FSM_CLI="<fsmCli>" bash "<checkScript>" out > out/logs/check/run.txt 2>&1; echo $? > out/logs/check/exit.check; mv out/logs/check/exit.check out/logs/check/exit.txt ) > /dev/null 2>&1 &
```

Then poll, one Bash call at a time (each returns within 9 minutes, under the Bash cap), until `out/logs/check/exit.txt` exists:

```sh
for i in $(seq 1 54); do [ -f out/logs/check/exit.txt ] && break; sleep 10; done; tail -3 out/logs/check/run.txt
```

When it exists: `[ -s out/logs/check/summary.txt ] || cp out/logs/check/run.txt out/logs/check/summary.txt`.

- Keep `CHECK_LIMIT` at 120 (seconds a path may take): the check itself stops a path that waits on a form it cannot leave, or on nothing at all (`NOT ENDED … waits on nothing: <state>`), after a few quiet seconds, so a longer limit only delays a stuck path.
- Never stop the check early, never kill it, never start a second one while one runs: polling is all you do. If this state runs out of time, the run goes to the report with what the check wrote so far.

**After a chart-only fix**: when `model/verify.json` exists with `"fault": "chart"` and failing paths, first run only those (the same command with their names after `out`, `bash "<checkScript>" out <name> <name>…`, in the background and polled the same way). If any of them still fails, stop there: that summary is this round's. Only when they all pass, run the full command above.

**The layers first**: `check.sh` checks the routes (layer 1: every state reached, every exit led somewhere, the traces replayed) and the rules (layer 2: every table leaf over generated cases and `out/processes/cases.json`) before any path. A finding there ends the run with `LAYERS FAILED` and one `ROUTE …` or `RULE …` line per finding, naming the leaf and the case; no path runs, and the next stage sends it to the chart (or, for a rule that needs a hand case, to the paths) without your judgement.

Done when `out/logs/check/summary.txt` and `out/logs/check/exit.txt` are this round's, and `out/logs/check/<path>.txt` holds each path's log.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
