Read the **check**'s summary of the work folder `out/` and say which stage is at fault for each failing path. You fix nothing yourself: the stage at fault does.

The previous stage (`Check`) ran the check once this round: never run it again, in full or in part, and never wait for it.

The check validated and built `out/processes`, ran every path of `out/paths/` (or, after a chart-only fix, the paths that fix named, when one still fails), and wrote `out/logs/check/summary.txt`: one line per path (`PASS`, `FAIL`, `REFUSED`, `NOT ENDED`), `AMBIGUOUS` lines, and lint lines about the charts. Lines starting with `MAPPING.md` are expected now: the next stage writes `MAPPING.md`; ignore them.

Read only what the verdict needs: `out/logs/check/summary.txt` (a `NOT ENDED` line is followed by inspect's lines, indented: where the run stopped), and for each failing line `out/logs/check/<path>.txt` (the route taken, the mismatches, the end of the run). Open a chart or a path file only at the line a trace names, and (`fsmCli` is shown under "Where this state sits") `node <fsmCli> inspect <run> --home out/.home/<path> --history` (the run id is in that log) only when the trace does not show where the route left the path. When every path prints `PASS` and only lint lines remain (lines about chart texts), stop there: the check sends those back to the phases' Detail children itself, to reword in place, and keeps the paths. The library has no code: every leaf is an events table. Decide the **earliest** artefact that is wrong:

- `chart`: a route or an end is wrong or missing (the path ends elsewhere because no transition leads where the source says), an events table's rule fires the wrong event or never holds (a table is the chart's: `events` in `process.fsm.json`), an agent prompt asks for the wrong thing, a lint line names a chart's event (`processes/<Name>/process.fsm.json: …`), a form in a loop's edit state asked again (`<State>:reask`) when the person resubmits the values it pre-filled, unchanged (a condition the source does not state, such as "the edit must differ"), or an event an answer in `model/answers.json` decided that the chart does not have.
- `paths`: the chart does what the model says but the path's answers do not fit the forms (`REFUSED`, a form left open with no answer left), a row of `scripted/standins.json` plays the wrong outputs or files or no row matches (`standins.json has no row for …`), its checks name the wrong state, text or file, or two paths are `AMBIGUOUS`, or no path's `route` (in `out/paths/*.json`) takes an event an answer decided (an event of `model/events.json` naming it in `answer`; for a decline of `states:decline-after:<State>`, `gap:decline-after-approval:<State>` or `gap:no-decline:<State>`, that state's decline), or a loop's repeat path gets past an edit state's re-ask with an extra answer instead of resubmitting the pre-filled values unchanged.

**Every path stopped in one state**: when every path is `NOT ENDED` in the same state (the same `waits on nothing: <state>`, or the same `root:` line), the fault is structural and the chart's: a form that never opens (a leaf with `asks` and no table reading it), a leaf without its table, a rule that never holds. Say so in `reason`, naming the state and its fix. Never answer such a summary with "no defect found", and never send it back unchanged: the check refuses a verdict that finds nothing wrong while paths fail, and the same send-back twice with nothing changed ends the run unverified.

**Layer faults never reach you**: a summary with `LAYERS FAILED` (a `ROUTE …` or `RULE …` line: a state no route enters, an exit leading nowhere, a rule no case makes hold, two rules that overlap, an input no rule takes) goes from Check straight to the chart's stage, with the leaf and the case, or to the paths' stage for a rule that needs a hand case in `out/processes/cases.json`. You judge the paths only: a `FAIL` whose route, files or variables do not match is `paths` when the path or its stand-in rows are wrong, `chart` when the chart does what the source does not say.

When several stages are at fault, name the earliest (chart before paths). When every path prints `PASS` with no `AMBIGUOUS` and no lint line but those on `MAPPING.md`, the fault is `none`; with lint lines only, `chart`.

## Write

`model/verify.json` (read it first if it exists: `Write` refuses to replace a file it has not read):

```json
{
  "fault": "chart",
  "failing": [
    { "path": "sendback", "line": "FAIL       sendback (route: Review:sendBack not found)", "cause": "Review's sendBack rule reads value.choice" }
  ],
  "reason": "Review's sendBack rule in Leave's chart reads forms.review.value.choice; the form's schema gives value.decision."
}
```

`reason` is what the stage at fault must change, in one or two sentences, naming the file and the state.

Done when `out/logs/check/summary.txt` is this run's summary and `model/verify.json` names the fault (`none`, `chart` or `paths`) and each failing path with its cause.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
