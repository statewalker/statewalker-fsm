Review the diff against the spec that asked for it. Run `diffCommand` as it is to read the diff; `commits` lists its commits; `spec` is the spec's text. The repository is at `repo`, outside your working folder; read it where the diff needs its surroundings, never change it. Whether the code follows the repository's conventions is another reviewer's work: leave it out.

Report:

- (a) requirements the spec asked for that are missing or partial;
- (b) behaviour in the diff that wasn't asked for (scope creep);
- (c) requirements that look implemented but where the implementation looks wrong.

Quote the spec line for each finding. For behaviour nobody asked for, quote the line that sets the scope it goes beyond.

Write `report.md`, under 400 words, one list entry per finding. It is copied as it is under a heading of the final review: give it no headings of its own, and put quoted code in lines starting with `> `. With no findings, say so in one sentence.

Return:

- `specFindings`: one entry per finding, in the report's order (`[]` for none): `kind` (`missing` for a, `scopeCreep` for b, `wrong` for c), `specLine` (the quoted line, copied word for word from `spec`, with no words left out in the middle) and `where` (the file and function, or what is absent);
- `worst`: the worst finding in one short line without a final period, `""` when there are none;
- `event`: `reviewed`.
