Read `item.md` and `context.md`, then check the item's claim against the project at the path in the `repo` variable, before anyone is asked anything about it. `trackerConfig` is the path of the file that says how to reach the tracker.

- For a bug: reproduce it from the reporter's steps.
- For a pull request (`kind` is `pr`): confirm that the diff does what it claims. Check it out in a copy and run the relevant tests or commands.
- For another request: check that what it says of today's behaviour is true.

Work on a copy of the repository in `scratch/` of your folder; leave the project and the tracker unchanged.

Write `verification.md` with a section `## What happened`: what you ran, what you saw, and whether the claim holds. Name the code path behind a confirmed claim.

Return the variables:

- `event`: `confirmed` when the claim holds, `notConfirmed` when you checked it and it does not hold, `insufficient` when the item gives too little detail to check it.
- `codePath`: for a confirmed claim, the code path as `file` or `file:line`, in the same words as in `verification.md`; empty otherwise.
- `suggestedState`: `needs-info` when the detail was insufficient; otherwise only when the check changes the state you would recommend.
- `fleshOut`: one sentence saying why the request still needs fleshing out before a brief can be written; empty when it does not.
