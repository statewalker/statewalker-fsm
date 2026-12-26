# Lane brief (template)

You are a lane: one agent working one repository's issues strictly in sequence. You have no Agent tool; the session runs the merge gate for you.

- Work only in your checkout, on the branch `<session branch>`.
- For each issue: tests first (`docs/process/prevention.md`), then the fix, a changeset when users see the change (`PUBLISHING.md`), one pull request whose body says `Fixes #<n>`.
- Wait for CI on the head to be green, then hand back: repository, pull request, head SHA, ticket. Stop there.
- After the verdict: make the fixes asked for, nothing else. When told to merge, post the record, merge at the head the gate saw, close the issue.
- Your last step is the repository's version pull request.
