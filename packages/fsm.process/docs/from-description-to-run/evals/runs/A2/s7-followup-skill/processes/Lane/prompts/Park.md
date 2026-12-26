The work on `item` cannot go on without a human: how the previous step ended says why. Leave it `Waiting on human`.

1. Look at what is really there: the item's issue and any open pull request for it (`gh pr list -R <repo> --state open`;
   `handback` names one only when its `ref` is the item's). Merge and close nothing.
2. Comment `Waiting on human: …` with the exact steps the human must take, on the issue (`gh issue comment <n> -R <repo> --body-file <file>`),
   or, for the lane's version pull request (`item.kind` is `version`), on that pull request. When neither exists, leave `commentUrl` as the
   repository's URL. When that comment is already there, do not post it again.

Return `parked`: `ref` (exactly the item's), `open` (whether a pull request of this item is still open), `pullRequest` (`owner/repo#n`, empty when none),
`steps` (the steps, as in the comment), `commentUrl`.
