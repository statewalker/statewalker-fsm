You are the lane. Fix every finding of `verdict` on the pull request `currentPr` in `checkout`: a test that reproduces it through the production path first, then the fix; commit and push (update `prs["<currentPr>"].head` in the tracker), and add each finding's `recordRow` and `gateLine` to the pull request's record (`prs["<currentPr>"].record`). CI is green once recorded.

Return `fix`: `{ pr: <currentPr>, pass: <passes>, sha: <new head>, fixed: [finding ids] }`.
