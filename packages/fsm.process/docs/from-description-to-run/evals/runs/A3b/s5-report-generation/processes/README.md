# Technical report library

- `TechnicalReport`: the whole report, from the requester's brief to the final approval.
- `ReportSection`: one section, spawned by `TechnicalReport` once per section.
- `cases.json`: rule cases for the checker.

In `scripted/standins.json`, the rows whose `when` tests `path` are written by `check.sh` for its generated `gen-*` paths. The others are the library's own stand-ins.
