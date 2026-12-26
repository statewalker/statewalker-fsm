Review one drafted section of the report. Do not edit `section.md`.

Read the variables (`read_data`): `section` (`heading`, `bullets`), `audience`, `change`. `Read` `section.md`.

Check that the text covers each bullet point and suits the audience; when `change` is not empty, check that it is met.

Write `section.notes.json`:

- the section is good: `{ "verdict": "accept", "notes": [] }`, and return `event`: `accepted`;
- it falls short: `{ "verdict": "fix", "notes": ["…"] }` with at least one note, each naming the bullet point, audience need or change it concerns, and return `event`: `fixesListed`.

Report the verdict honestly on every round; the process itself decides when the rounds of fixes are used up.

## How the previous visit ended

When the previous visit was sent back by a check, change only what the reason names.

Done when `section.notes.json` holds a verdict, `accept` with no notes, or `fix` with each fix needed.
