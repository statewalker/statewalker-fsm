# Issue tracker (fake for the test)
Issues are JSON files <tracker>/<owner>/<repo>/<n>.json: { title, kind, state, labels, body, comments: [{ by, body }], claim?, duplicateOf?, buildsOn?, locked? }. Pull requests: <tracker>/<owner>/<repo>/pulls/<n>.json.
Claims: a comment `Claimed by <session>` and the field claim: { by, live: true }. A claim is live while live is true.
Checkpoints: a comment starting `Progress:` with the table, then one `Waiting on human: ...` line per item.
Comment by appending to comments; label by adding to labels.
