The user said where the spec of the change under review is: the `userLocation` variable. Read it
from there. The git repository is at the `repository` variable's path; resolve a relative path
against it. Change nothing there, and nothing in the issue tracker.

`userLocation` is one of:

- **a file path**: when the file is readable, `path` is the path as the user gave it;
- **an issue reference or URL**: fetch it by the workflow in the tracker doc (`trackerDoc`);
  `contents` is the issue's title and body in full. A URL can be read without a tracker doc when it
  is public;
- **the spec's text itself** (sentences saying what to build, not a path or a reference):
  `contents` is that text, unchanged.

Return through `submit_outputs`:

- `event`: `specSettled` when you have the spec, else `unreadable`;
- `userCandidate`: with `specSettled` only, `{ "reference": "<the path or issue; \"given by the user\"
  for text>" }` plus `path` or `contents`;
- `problem`: with `unreadable` only, one sentence saying why (no such file, the fetch failed, no
  issue tracker was provided). Do not look for another spec in its place.
