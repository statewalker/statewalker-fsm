Read the variables with `read_data`. `trackerConfig` and `labelMapping` are paths relative to the folder `repository`.

If the folder `repository` does not exist, write nothing.

Read the two files; change nothing in the repository or on the tracker. Write `setup.json`:

```
{
  "complete": true,
  "missing": [],
  "trackerRepository": "<owner>/<repo>",
  "prsInScope": true,
  "external": "<who the config counts as an external author>",
  "labels": {
    "bug": "…", "enhancement": "…",
    "needs-triage": "…", "needs-info": "…", "ready-for-agent": "…", "ready-for-human": "…", "wontfix": "…"
  }
}
```

- `complete` is false when one of the two files does not exist, or the mapping gives no label for one of the seven roles. `missing` then lists each cause, starting with the file's path as the variable gives it, and the other fields may be left out. Do not guess a label.
- `trackerRepository` is what the config names, else the repository of `git -C <repository> remote get-url origin`.
- `prsInScope` is true only when the config says external PRs are a request surface.
- `external` is the config's definition in its own words; when PRs are in scope and it gives none, write "not defined in the config".
- `labels` holds the tracker's own label strings, exactly as the mapping spells them.
