Work from the `request` variable: it is the conversation context (a plan, a spec or a discussion) you were started with.

When the `reference` variable is not empty, it is the argument the user passed:
- a file path (a spec): read the whole file with `Read`;
- an issue number (`7` or `#7`): read the issue with its full body and every comment by running `<trackerCommand> view <number>` with `Bash` (`trackerCommand` is a variable; `<trackerCommand> help` lists its operations). Read only; do not change the issue.

Write `context.md` with exactly these two headings:

```
## Source

<one line: "conversation" when there is no reference, else the spec path or "issue #<n>", plus the request's own words when it adds to the reference>

## Work

<the work to break into tickets: everything the request and the reference say about what to build, the constraints and the comments' decisions, in their own words; mark anything you add as an assumption>
```

Return the variable `parentIssue`: the issue number as bare digits (`7`) when the reference is an issue, else an empty string.

When the reference cannot be read (the file does not exist, the tracker has no such issue), write nothing and stop: the step fails.
