# tally

Sums time entries kept in a ledger file (JSON: a list of `{ "date", "project", "minutes" }`).

```sh
node src/cli.js ledger.json                 # a table
node src/cli.js ledger.json --format csv    # comma-separated values, for a spreadsheet
node src/cli.js ledger.json --format json   # machine-readable
```

Domain terms are in `GLOSSARY.md`, decisions in `docs/adr/`, rejected requests in `.out-of-scope/`.
