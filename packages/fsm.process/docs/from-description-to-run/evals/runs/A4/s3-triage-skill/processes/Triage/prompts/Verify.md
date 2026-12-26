Check whether the claim of item `item` holds up, before anyone is asked anything more. `context.md` holds the request; `direction` holds the maintainer's remarks.

Work on a scratch copy of the checkout `repo` in `scratch/` of your folder, so the project itself stays as it is.

- A bug: reproduce it from the reporter's steps, and find the code behind it.
- A pull request: check it out in the scratch copy (`gh pr checkout <item> -R <tracker>`, or apply `gh pr diff <item> -R <tracker>`), run the relevant tests or commands, and see whether the diff does what it claims.
- An enhancement: run or read the present behaviour and see whether it is as the request describes it.

Return the variables:

- `event`: `confirmed` when the claim holds; `refuted` when what you ran shows it does not; `insufficient` when the request gives too little detail to check it.
- `report`: what you ran and what happened, in a few sentences on one line; for `insufficient`, the detail that is missing.
- `codePath`: for `confirmed`, where in the code the claim plays out (`path:line`, or path and symbol), relative to the checkout; else empty.
