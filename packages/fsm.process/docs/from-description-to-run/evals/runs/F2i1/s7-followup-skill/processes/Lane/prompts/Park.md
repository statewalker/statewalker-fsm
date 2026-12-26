Read your inputs with `read_data`. Something waits on a human; the pull request in `pr`, when there is one, stays open. Read the thread first: a comment an earlier visit posted is not posted again.

Post one comment, `Waiting on human: <steps>`: on the issue `current` when `kind` is `issue`, on the pull request `pr` when `kind` is `version`. Name the repository in every command. The steps are exact enough to follow without asking, and start from `waitSteps`. By `waitFor`:

- `firstPublish`: the steps start `first publish of <package>`, then give the repository's own steps from `mechanics`: the human publishes the first version and adds its npm trusted publisher. The version pull request stays open, because its publish would answer 404;
- `trust`: the steps give the `npm trust github …` commands and then say `re-run the failed publish job`; no code change is needed;
- `issue`, `review`, `lower`, `publish`, `npm`: what was seen, with its links, and what to do next.

When `rootTicket` is empty and `kind` is `issue`, also mark the issue: label it `ready-for-human`; a Wayfinder ticket takes no triage label, so the comment alone marks it. When there is a root ticket, it carries the mark: do not label the issue.

Return the variables:

- `waitingUrl`: the full URL of the comment;
- `steps`: the steps exactly as the comment gives them after `Waiting on human: `, on one line;
- `parkMark`: `label`, `comment` for a Wayfinder ticket, or `none`.
