# Testing every path

An answers file plays the forms in order:

```json
{ "answers": [
  { "request": "details", "value": { "title": "Taxi", "amount": 12 } },
  { "request": "ok", "value": { "decision": "reject", "comment": "Add the receipt" } },
  { "request": "ok", "value": { "decision": "approve" } },
  { "request": "root.2/Cast/ballot", "value": { "choice": "no" } },
  { "request": "ok", "decline": "Not mine" } ] }
```

- `request` is the ask id for the root instance, or `<instance>/<State>/<ask id>` for a child (children are `root.1`, `root.2`… in spawn order).
- Write one file per end and per loop listed in `MAPPING.md` (`paths/approve.json`, `paths/reject-then-approve.json`), and one fresh `--home` per path.
- A run prints `run <id>: ended (<event>)` when the root ends. A run that stops without `ended` is waiting: `$FSM inspect <id> --home <home>` shows the state it waits in and its open requests; `--history` shows every step and failed check.
- When stdin is not a terminal, keep it open until the run ends, or the CLI may quit while an agent works: `(sleep 600; echo quit) | $FSM run …`.
- To try a real agent instead of the stand-in: `--agent claude`.
