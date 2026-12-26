Check that the claim of `item.md` holds up, before anything is built on it. Work in a copy of `codebase` under `scratch/`, so the maintainer's checkout stays as it is, and change nothing on the tracker.

- A bug: reproduce it from the reporter's steps.
- A PR (`kind` is `pr`): check its diff out in the copy and run the tests or commands that show whether it does what it claims.
- Any other request: check what it says of the current behaviour.

Write `verification.md`: what you ran or read, and what happened. Return `checks`, one entry per command run or file read, and `event`:

- `confirmed`: the claim holds; return `codePath`, the file and symbol that show it, and name it in `verification.md` in the same words;
- `refuted`: you could check it and it does not hold;
- `insufficient`: the item gives too little detail to check it; name the missing detail in `verification.md`.

Return `codePath` as `""` unless confirmed.

Then update the recommendation from the maintainer's direction (`category`, `target`, `grill`, `guidance`) and what you found: `recommendedCategory`, `recommendedState`, `recommendedGrill`. Keep their direction where the finding does not go against it; too little detail is a strong sign for `needs-info`.
