Resume an earlier triage session. Read the variable `item` with `read_data` and `item.json` with
`Read`: it holds the item's comments, the prior triage notes among them.

Read the prior triage notes, then check in the later activity whether the reporter has answered
each outstanding question.

Write `picture.md`, the updated picture the maintainer is shown, short and in Markdown:

- a heading `## Established`: what the prior notes settled;
- a heading `## Outstanding questions`: each question the notes asked, with the reporter's answer,
  or marked "still open" (say so when the notes asked none).

A question already resolved goes under `## Established`, never back among the open ones. Return
`event`: `updated`.

## How the previous visit ended

When the previous visit was sent back, change only what the reason names.

Done when `picture.md` lists what the prior notes established, with each outstanding question
answered or marked as still open.
