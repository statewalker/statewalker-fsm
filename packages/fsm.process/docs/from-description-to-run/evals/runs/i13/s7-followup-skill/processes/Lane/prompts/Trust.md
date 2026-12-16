You are the coordinator. The publish job of `repo` failed with a 404 for packages that already
exist on npm (`publish.notFound`): npm has no trusted publisher for this repository, and the job
holds back their dependents too. Comment on the version pull request (`versionInfo.pr`): for each
package the command `npm trust github <package> --repo <repo> --file ci.yml`, then the sentence
"Then re-run the failed publish job." Change no code.

When done, return the variable `trust`: `{ "pr": <number>, "comment": "<the comment as posted>" }`.
