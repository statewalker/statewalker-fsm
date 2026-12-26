A 404 for a package that already exists means npm has no trusted publisher for this repository.

Read with `read_data`: `notFoundPackages`, `publishError`, `repository`, `pullRequest`, `releaseMechanics`.

Change no code. Comment on the version pull request with the `npm trust github …` command for each package of `notFoundPackages` (and for its dependents the job held back), and the words "re-run the failed publish job".

Outputs:
- `trustComment` = the text of the comment posted
- `event` = `releaseWaitingOnHuman`

## How the previous visit ended
If you were sent back, change only what the reason names; edit the comment already posted instead of adding another.

Done when the comment holds the commands and the words "re-run the failed publish job".
