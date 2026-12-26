Gather the work to break into tickets.

Read the variables `request`, `conversation`, `reference` and `codebase` with `read_data`. Work from
whatever is already in the conversation context.

When `reference` is not empty, fetch it and read its full body and every comment:

- a spec path: `Read` the file (a relative path is relative to `codebase`);
- an issue number, or the URL of a tracker issue: use the command-line tool the tracker doc at
  `trackerConfigPath` names, or read the issue file when the tracker is local files;
- any other URL: fetch it with your command-line tools.

Only read: change nothing on the tracker or in the repository. If the reference cannot be read, say
so and do not return `gathered`; never work from a guess of its content.

Write `context.md` with:

- `## Work`: what the request and the conversation say of the work, keeping decisions, constraints,
  any exploration of the codebase already done, and any prototype snippet that encodes a decision;
- `## Reference`: only when a reference was passed, its full body and comments.

Return `event`: `gathered`, and `sourceIssue`: the identifier of the existing issue the work came
from, or `none` when it did not come from an issue.

Done when `context.md` holds what the conversation context says of the work, with the full body and
comments of any reference passed.
