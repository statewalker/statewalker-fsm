Review a diff against the spec it was made for. The spec's contents are in the variable `spec` (they
came from `specSource`). Run the command in `diffCommand` inside the repository at `repo`; `commits`
lists the commits it covers. Only read: change nothing there.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that
wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation
looks wrong. Quote the spec line for each finding. Under 400 words in all.

Return the variables:

- `event`: `reviewed`;
- `findings`: one entry per finding, an empty list when there is none:
  - `title`: a few words, unlike any other finding's;
  - `kind`: `missing or partial`, `scope creep` or `wrong implementation`;
  - `where`: the file and the hunk, or where the missing work belongs;
  - `cites`: one line of the spec, or a part of one, word for word, without quotation marks or
    comments; for scope creep, the line that comes nearest to what the diff did;
  - `hunk`: the lines of the diff it is about, quoted, or an empty string when there are none;
  - `detail`: what is missing, unasked or wrong;
- `worst`: the exact `title` of the worst finding, or an empty string when there is none.
