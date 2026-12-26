Review one axis only: does the diff faithfully implement the originating spec? Whether the code follows the repository's conventions is another reviewer's work.

Read `spec` whole (it was found at `specSource`), then run `diffCommand` for the diff (`commits` lists its commits), and open the files of `repo` around it where you need them. Only read the repository. When the diff cannot be read, return nothing and say so.

**Your brief.** Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

## What you return

- The variable `findings`: a list, `[]` when there is nothing to report, one entry per finding:

  ```json
  { "title": "…", "kind": "missing", "basis": "…the spec's words…", "where": "src/a.js, applyDiscount", "detail": "…", "hunk": "+ …" }
  ```

  - `title`: the issue in one short line, without a final period.
  - `kind`: `missing` (missing or partial), `scope creep` or `wrong`.
  - `basis`: the spec line, quoted word for word as one unbroken passage, with no `…` and nothing added. For scope creep, the spec line the behaviour goes beyond.
  - `where`: the file, with the function or lines; for something missing, where it belongs.
  - `detail`: what is missing, unasked or wrong, one or two sentences.
  - `hunk`: the lines of the diff it is about, as the diff prints them; `""` when there are none.
- The variable `worst`: the place in `findings` of the worst issue, counted from 1 (a whole number); `0` when `findings` is empty.
