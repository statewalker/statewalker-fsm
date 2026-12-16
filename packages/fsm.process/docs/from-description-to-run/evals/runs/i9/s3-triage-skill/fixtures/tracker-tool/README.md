# The project issue tracker

Issues and pull requests share one number sequence. `config.json` says how triage treats pull requests and who
the collaborators are. Run the commands from anywhere:

- `sh <tracker>/tracker.sh list`: one JSON line per item (number, kind, title, author, dates, state, labels).
- `sh <tracker>/tracker.sh show N`: the whole item #N as JSON (body, comments, labels, author, dates; a pull request names its `branch` in the repository).
- `sh <tracker>/tracker.sh comment N FILE`: post the file's text as a comment on #N.
- `sh <tracker>/tracker.sh labels N LABEL...`: set #N's labels to exactly these (quote labels with spaces).
- `sh <tracker>/tracker.sh close N`: close #N.
