Validate and build the library in `<workFolder>/library/` with the engine's command line at
`engineCli` (read both variables with `read_data`). Find its validate and build commands from its
usage text. Keep anything built inside the work folder. Change nothing in the library or the tool.

Run validate with `--strict` (a D or X warning, the data-scope rules, refuses the library as an error does), then build, and return their exit codes as `validateExit` and `buildExit`.

Return `event`:

- `valid`: both exit codes are 0.
- `refused`: the command line ran and rejected the library. Put its error lines, with the process
  and state each names, in `proveReason`.
- `unusable`: the command line itself cannot be run (missing, not executable, crashing before it
  reads the library). Put the command tried and its error in `proveReason`.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when the verdict says whether the engine accepts the library.
