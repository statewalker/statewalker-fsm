Category: enhancement
State: needs-info
Already implemented: no

## Reasoning

The issue asks for new behaviour (a dark appearance for reports), so it is an enhancement, not a bug. It currently has no category label; it should get `type: enhancement`.

It is not ready for work: the body is one sentence and the codebase has no rendered report to theme. The only output is CSV export (`src/export.js`), which has no colours, and "report" shows up only as the context for the totals row. An agent or human couldn't act on it without knowing what surface is meant. Nothing in `.out-of-scope/` or the ADRs rules it out, so `wontfix` isn't justified either. This is the first triage pass (no earlier Triage Notes), so moving from `needs-triage` to `needs-info` is the normal transition.

Questions for the reporter (sam):
1. Which "report" do you mean, and where do you view it (a screen in the app, an exported file, a printout/PDF)? The app currently only exports CSV.
2. What should dark mode cover: the whole report view, or just the table and totals row? Should it follow the OS/browser setting or be a manual toggle?
3. Is there a specific problem behind the request (e.g. eye strain, matching a dark OS theme) that would help us pick the scope?

## Codebase

rows-app (v2.3.1) is a small JS module set: CSV import (`src/import.js`, `src/dates.js`), CSV export (`src/export.js` `exportCsv`), text search (`src/search.js`) and the report's totals row (`src/totals.js` `total`). It has no UI, HTML/CSS, view layer or theme setting, and a search for dark/theme/color/style/css finds nothing. Dark mode is not implemented, and today there is no visual report to add it to.
