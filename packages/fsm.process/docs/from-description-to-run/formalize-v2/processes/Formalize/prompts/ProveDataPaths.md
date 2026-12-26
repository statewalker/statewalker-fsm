Run every path in `<workFolder>/paths/` end to end with the stand-ins of `<workFolder>/library/`,
through the engine's command line (`engineCli`) and the check script (`checkScript`); read the
variables with `read_data`. Keep run data inside the work folder. Change nothing in the library,
the paths or the tools.

`pathRuns` gets one `{ path, end, passed }` per path file, taken from the tools' verdicts: `passed`
is true only when the run reaches the end the path claims with the data it should carry. A path
the tools report nothing for is not passed.

Return `event`:

- `pathsPassed`: every path passed.
- `pathFault`: a path failed. `proveReason` names each failing path, where it stopped and what
  was wrong.
- `unusable`: the command line or the check script cannot be run at all. `proveReason` names the
  tool, the command tried and its error. A failing path is not this.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when every path has a verdict, or the tool that cannot be run is named.
