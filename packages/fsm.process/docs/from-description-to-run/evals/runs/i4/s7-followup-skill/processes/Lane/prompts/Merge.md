The gate passed. In the tracker (path in `tracker`): post the gate record on the pull request `currentPr` (a comment in `comments["<currentPr>"]` with the record rows and gate line of `verdict`, or "no findings" with `review.sha`), merge it with `expectedHeadSha` equal to its recorded `head` (set `merged: true`, `mergedAt: head`; refuse when the head moved), and close the issue `current.ref` (`issues["<ref>"].state = "closed"`).

Return `merged`: `{ issue: <current.ref>, pr: <currentPr>, sha: <merged head> }`.
