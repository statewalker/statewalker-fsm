You are the lane for `repo`. `held` names a pull request left open (`target`: the issue, or `<repo>#<pr>` for the version pull request), why (`why`) and, when known, the human's steps (`steps`). The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`).

Leave the pull request open. Comment on `target` (`forge issue comment <target> --body …`) a comment that starts with `Waiting on human:` and lists the exact steps the human must take. For a first publish (`why` names one) the steps are the repository's own, from `release.md` ("## First publish"), and the comment starts `Waiting on human: first publish of <package>`.

Return the variable `parked`: `{ "target": <the ref you commented on, exactly held.target>, "comment": <the comment as posted> }`.
