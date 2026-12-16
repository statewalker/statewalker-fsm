# Context: #43

## Facts

- Kind: issue, number 43, state open.
- Title: "Dark mode for reports"
- Author: sam (not a listed collaborator; collaborators are maya, lin). Created 2026-11-03.
- Labels: `status: needs triage` (one state role: needs-triage; no category role yet).
- Body: "Reports should have a dark mode." — one sentence, no detail about which report, where it is viewed, or what "dark mode" should cover.
- Comments: none.

## Prior triage

None. The issue has no comments, so no `## Triage Notes` exist and the reporter has answered no earlier questions.

## Where I looked

- `GLOSSARY.md`: "report" is not a defined term on its own; it appears only in **Totals row** ("the last row of a report"). Domain terms are Project, Row, Export (CSV), Import (CSV), Activity log, Totals row. No term for a UI, view, theme or display.
- `README.md`: rows-app imports, edits and exports rows; no mention of a UI, rendered reports or themes.
- `docs/adr/0001-times-in-utc.md`: about showing activity-log times in UTC; nothing on appearance/theming, and nothing that constrains this request.
- `src/totals.js` (`total`): the only code referring to a report — computes the totals-row sum; no rendering.
- `src/export.js` (`exportCsv`): the only output path — plain CSV text, which has no visual styling to put in dark mode.
- `src/import.js`, `src/dates.js`, `src/search.js`: import/parse/search logic; no presentation.
- Repo-wide case-insensitive search for `dark`, `theme`, `color`/`colour`, `style`, `css`, `report`: only hits are the `totals.js` comment and the glossary entry. No HTML/CSS, no view layer, no theme setting, no light/dark toggle anywhere.

Result: no existing dark mode or theming (not implemented), and no rendered "report" surface in the codebase that a dark mode could apply to.

## Prior rejection

None. The only entry, `.out-of-scope/user-scripting.md`, rejects running user-provided code in the importer/exporter — unrelated to visual theming.
