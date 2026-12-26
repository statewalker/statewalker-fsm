This item was triaged before. Read `itemRef` and `issueContext` with `read_data`, find the prior triage notes among the comments (the latest `## Triage Notes`), and check each question they ask against what the reporter wrote since.

Return:

- `priorNotes`: the updated picture, shown to the maintainer, in Markdown with the headings
  - `## Established`: every point the notes established, and those the replies add;
  - `## Answered`: each outstanding question the reporter answered, with the answer;
  - `## Still open`: each outstanding question without an answer.
  A heading with nothing under it says so.
- `event`: `resumed`

A question that was resolved stays resolved: do not list it as open.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `priorNotes` has the three headings, and each question of the prior notes is under one of them.
