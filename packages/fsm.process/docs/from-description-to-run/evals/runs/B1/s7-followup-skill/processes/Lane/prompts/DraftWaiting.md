`item` cannot go further without the human. Write the comment that tells them exactly what to do, in `waiting.md`, and change nothing outside. Read what `pr` and the item say now (`-R <repo>`). `cause` says why it stops, `detail` what was found; how the previous step ended is given above.

| `cause` | the steps to give |
| --- | --- |
| `criticalOpen` | the critical finding still open after the last review pass, and what the human must decide |
| `needsHuman` | the step in `detail` |
| `stuck`, `stopped` | what stopped the work, the state it left (branch, pull request, claim), and what to do to go on |
| `mergeRefused` | what the host answered, and what lets the merge through |
| `firstPublish` | a human must publish the first version and add its npm trusted publisher; the version pull request stays open, because its publish would 404. The first line is `Waiting on human: first publish of <package>`, followed by the repository's own steps from `releaseNotes` |
| `trustMissing` | the `npm trust github …` command of each package refused, then `re-run the failed publish job`; no code change is needed |
| `lowerLayer` | the gate passed `pr` at `headSha`, but the lanes of lower layers named in `detail` had not settled in the time allowed: once they have, post the record (`record.md` holds its rows), merge `pr` at `headSha`, and close the issue |
| `publishFailed` | which versions npm does not serve, what the job says, and what to do |

Read `waiting.md` first if it is there: it is about an earlier item, and you replace it whole. The new file starts with `Waiting on human: `, has the line `Item: <item>` on its own, with `item` exactly as given, and numbers the steps when there are several.

Return the variables `waitingFor`: the item, as in `item`; `waitingStep`: the same steps on one line, for the handoff's list.
