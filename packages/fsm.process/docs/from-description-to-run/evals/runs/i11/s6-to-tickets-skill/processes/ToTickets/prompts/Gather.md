Gather what the tickets will be cut from.

- `request` is the plan, spec or conversation the user started with: restate it under `## Work`, keeping every requirement it names.
- `reference`, when given, is either a spec path inside the repository at `repo`, or an issue number (`7`, `#7`) or issue URL on the tracker. Fetch it and read its **full body and all its comments**: for a path, read the file under `repo`; for an issue, run `sh <trackerCmd> view <number>` (`trackerCmd` is an input variable). Quote the body and every comment under `## Reference`.

Write `context.md`:

```
# Context

## Work

<the request>

## Reference

<the reference's body, then each comment>
```

Leave out `## Reference` only when no `reference` was given. If the repository or the reference cannot be read (no such path, no such issue), write nothing at all and stop: the run then fails instead of breaking down a guess.
