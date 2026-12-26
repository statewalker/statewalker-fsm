Review the diff on one axis only: does the code faithfully do what the spec asked for? Whether it
follows the repository's conventions is another reviewer's work: leave it out.

Run `diffCommand` for the full diff; `commits` lists the commits in it. Work in `repo`, read only.
`spec` is the text of the spec.

Report:

- (a) requirements the spec asked for that are missing or partial (`missing`);
- (b) behaviour in the diff that wasn't asked for (`scope creep`);
- (c) requirements that look implemented but where the implementation looks wrong (`wrong`).

Quote the spec line for each finding; for scope creep, the line the added behaviour goes beyond.
Keep the whole report under 400 words.

## Return

- `specFindings`: a list, `[]` when there is nothing to report, each finding with
  - `title`: a few words on one line
  - `kind`: `missing`, `scope creep` or `wrong`
  - `specLine`: the line of the spec, copied word for word, without an ellipsis
  - `where`: the file and hunk ("src/order.js, line 12"); `""` for something missing altogether
  - `note`: what differs, in a sentence or two
- `specWorst`: the `title` of the worst finding, copied exactly; `""` when there is none
