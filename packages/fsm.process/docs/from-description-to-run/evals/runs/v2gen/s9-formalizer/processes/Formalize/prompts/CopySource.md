Read the variables `source`, `engineCli` and `checkScript` with `read_data`.

1. Check that the source can be read: it is one existing, non-empty file.
2. Make a new work folder with `mktemp -d "${TMPDIR:-/tmp}/formalize-XXXXXX"`. It is outside your working directory and is never the target.
3. Copy the source byte for byte with `cp`, both to `source.md` in your working directory and to `<work folder>/source.md`.
4. Call each tool once with a harmless argument such as `--help` (a `.mjs` or `.js` file with `node`, a `.sh` file with `bash`, else directly). A tool can be run when it starts and answers, even with a usage message or a non-zero exit. It cannot be run when the file is missing, cannot be executed or crashes before answering. Never edit either tool.

Outputs:
- `event`: `copied` when the source is copied and both tools can be run; `unusable` when the source cannot be read or a tool cannot be run.
- `workFolder`: the absolute path of the work folder.
- `engineRuns`, `checkRuns`: what step 4 showed.
- `unusableReason`, only with `unusable`: which input, its path and the error observed.

After a send-back (`## How the previous visit ended`), change only what the reason names; keep the work folder you made.

Done when `source.md` here and in the work folder hold the source and both tools answered, or `unusableReason` says which input is unusable.
