Run the **static check** once over the work folder `out/`, and stop. Do not read, judge or fix anything: the next stage reads its output.

`fsmCli` and `checkScript` are shown under "Where this state sits" (the process's inputs). One Bash call (a few seconds for the proof; the generated paths, each run once, at most a few minutes):

```sh
mkdir -p out/logs/check; rm -f out/logs/check/summary.txt out/logs/check/exit.txt
CHECK_LIMIT=120 FSM_CLI="<fsmCli>" timeout 540 bash "<checkScript>" --static --paths out > out/logs/check/run.txt 2>&1; echo $? > out/logs/check/exit.txt
cp out/logs/check/static.txt out/logs/check/summary.txt 2>/dev/null || cp out/logs/check/run.txt out/logs/check/summary.txt
```

The static check proves, with no agent and no written path, what paths used to show by running: `validate --strict`; every state and end reachable, each with a witness (a shortest event sequence from the start); every event a table leaf's transitions need produced by some input its schemas allow, the same input giving the same result, no rule reading the clock; every cell a state reads written on every route into it. `--paths` generates, in code, one path per reachable end of the root (each end a person's decision makes too: a reject, a cancel at the last approval), per decision branch no other path takes and per loop through a person taken once, writes them to `out/paths/gen-*.json` and runs each once. Its lines: `static: ok` or `static: <n> error(s)`, then one `ERROR <layer> <kind> <where>: <reason>` or `warn  …` line per finding, then `paths: <n> generated …` with one `PASS`/`FAIL paths/gen-….json` line per path and a `not generated …` line for each it could not make.

Never run it twice, never edit `out/`. Done when `out/logs/check/summary.txt` holds this round's `static:` line and `out/logs/check/exit.txt` its exit status.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
