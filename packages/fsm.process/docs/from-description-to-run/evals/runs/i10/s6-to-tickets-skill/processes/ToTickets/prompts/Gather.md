Gather the context the tickets will be drafted from.

1. The `request` variable is the plan, spec or conversation the user started with: copy it whole into `context.md` under `# Request`.
2. When `reference` is given, fetch it and read its full body and comments:
   - an issue number (`#7`, `7`) or an issue URL: run `<trackerDir>/tracker.sh view <number>` (Bash); it prints the body and every comment;
   - otherwise a spec path: read `<repo>/<reference>`.
   Copy the full body and every comment into `context.md` under `# Reference`.
3. When the reference cannot be found or read (no such issue, no such file), write nothing at all and stop: the run then fails, which is what must happen.

Return the variable `parentIssue`: the referenced issue's number, as bare digits (`7`), when the reference is an issue; else the word `none`.

When done, `context.md` exists and `parentIssue` is set.
