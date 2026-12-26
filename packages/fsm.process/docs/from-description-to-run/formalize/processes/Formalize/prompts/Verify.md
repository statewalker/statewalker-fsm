Run the **check** over the work folder `out/` and say which stage is at fault for each failing path. You fix nothing yourself: the stage at fault does.

With `read_data`, read `fsmCli` and `checkScript`. Then, with Bash:

```sh
rm -f out/logs/check/summary.txt; mkdir -p out/logs/check
FSM_CLI="<fsmCli>" bash "<checkScript>" out > out/logs/check/run.txt 2>&1
```

The check validates and builds `out/processes`, runs every path of `out/paths/`, and writes `out/logs/check/summary.txt`: one line per path (`PASS`, `FAIL`, `REFUSED`, `NOT ENDED`), `AMBIGUOUS` lines, and lint lines about the charts. If it stopped before the paths (`VALIDATE FAILED`, `BUILD FAILED`), copy `out/logs/check/run.txt` to `out/logs/check/summary.txt`. Lines starting with `MAPPING.md` are expected now: the next stage writes `MAPPING.md`; ignore them.

Read only what the verdict needs: `out/logs/check/summary.txt`, and for each failing line `out/logs/check/<path>.txt` (the route taken, the mismatches). Open a chart, a trigger or a path file only at the line a trace names, and `node <fsmCli> inspect <run> --home out/.home/<path> --history` (the run id is in that log) only when the trace does not show where the route left the path. When every path prints `PASS` and only lint lines remain (lines about chart texts), stop there: the check sends those back to Chart itself, to reword in place, and keeps the code and the paths. Decide the **earliest** artefact that is wrong:

- `chart`: a route or an end is wrong or missing (the path ends elsewhere because no transition leads where the source says), a lint line names a chart's event (`processes/<Name>/process.fsm.json: …`).
- `code`: validate or build failed, a trigger never fires or returns the wrong event, a handler or a stand-in throws, a stand-in writes what its state's check refuses.
- `paths`: the chart and code do what the model says but the path's answers do not fit the forms (`REFUSED`, a form left open with no answer left), its checks name the wrong state, text or file, or two paths are `AMBIGUOUS`.

When several stages are at fault, name the earliest (chart before code before paths). When every path prints `PASS` with no `AMBIGUOUS` and no lint line but those on `MAPPING.md`, the fault is `none`; with lint lines only, `chart`.

## Write

`model/verify.json` (read it first if it exists: `Write` refuses to replace a file it has not read):

```json
{
  "fault": "code",
  "failing": [
    { "path": "sendback", "line": "FAIL       sendback (route: Review:sendBack not found)", "cause": "the Review trigger returns accepted for a sendBack answer" }
  ],
  "reason": "Review's trigger reads value.choice; the form's schema gives value.decision."
}
```

`reason` is what the stage at fault must change, in one or two sentences, naming the file and the state.

Done when `out/logs/check/summary.txt` is this run's summary and `model/verify.json` names the fault (`none`, `chart`, `code` or `paths`) and each failing path with its cause.
