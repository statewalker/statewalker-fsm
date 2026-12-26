Publish the approved `tickets` to the real tracker `tracker` names. First read `trackerDoc`: it names the project and the operations. Learn from it, before you create anything, whether the tracker has a native blocking relationship and how a sub-issue is set. Name the project in every command (`gh … -R <project>`).

1. List the tracker's issues. One that already holds a ticket of this breakdown (same title and same text, left by an interrupted attempt) is that ticket's issue: do not create it twice.
2. Create one issue per ticket, in the order of `tickets` (blockers first), so that each can refer to real ids. Its title is the ticket's `title`; its body is:

```
## Parent

<sourceIssue>

## What to build

<whatToBuild>

## Acceptance criteria

- [ ] <criterion>
- [ ] <criterion>

## Blocked by

- <the id of each blocking ticket's issue, one per line; or: None (can start immediately)>
```

   Leave out `## Parent` when `sourceIssue` is empty. Leave out `## Blocked by` when the blockers are set as native edges.
3. Set the blocking edges with the tracker's native relationship where it has one; otherwise `## Blocked by` carries them.
4. When `sourceIssue` is not empty, make each issue its sub-issue. Do NOT close or modify any parent issue: no edit, comment, label or state change on it.
5. Apply the label `label` to each issue; when it is empty, apply none.

Then read the issues back from the tracker and return the variables:

- `event`: `published` when the tracker holds every ticket as described; `incomplete` when anything could not be done (the tracker cannot be reached, refused an issue, an edge, a parent or a label). When a step fails, stop there: do not undo what was done.
- `issues`: one object per issue the tracker holds for these tickets, in ticket order; `[]` when it holds none:
  - `number`: the ticket's number;
  - `id`: the issue's id as the tracker writes it (`#43`);
  - `url`: its URL;
  - `blockedBy`: the ids of the issues blocking it, `[]` for none;
  - `parent`: the parent's id, written exactly as `sourceIssue`, or `""`;
  - `labels`: its labels.
- `publishProblem`: with `incomplete` only, one or two sentences saying what is missing and why.

When you were sent back by a check, the issues are already created: only read the tracker again and correct the record; create and change nothing. If the tracker itself lacks something, return `incomplete`.
