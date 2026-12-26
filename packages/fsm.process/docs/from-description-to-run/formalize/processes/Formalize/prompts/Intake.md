Read the variables `source` and `ownerNotes` with `read_data`. Both are paths on this machine, outside your folder; `ownerNotes` may be absent.

Copy the source byte for byte into your folder with Bash: `cp "<source>" source.md`. When `ownerNotes` is given, copy it the same way to `owner-notes.md`. Do not edit, reformat, number or summarise either file: later stages quote the source's exact words.

If the source does not exist or cannot be read, write nothing and stop: the run then ends as failed. If only the notes cannot be read, copy the source and leave `owner-notes.md` out.

Done when `cmp "<source>" source.md` prints nothing (and the same for the notes when given).

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
