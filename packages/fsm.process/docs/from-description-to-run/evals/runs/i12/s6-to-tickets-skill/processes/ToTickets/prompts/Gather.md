Work from the `request` variable (read it with `read_data`): it is the plan, spec or conversation to break into tickets.

If the `reference` variable is set, fetch it and read its full body and comments:

- a path (such as `docs/spec.md`) is a file in the codebase at the `repo` path: read it there;
- an issue number (`#7` or `7`) is an issue on the tracker: run `node <trackerCli> view <number> --comments` (the `trackerCli` variable is the path to the tracker's command line; `node <trackerCli> help` lists its commands). Only read: do not change the issue;
- a URL: fetch it with the tools you have.

Write `context.md`: the work to break down, in your own words, then, when a reference was given, a section starting with the line `## Reference` holding the reference's full body and every comment, as you read them.

If the reference cannot be found or read, write nothing: do not write `context.md`.
