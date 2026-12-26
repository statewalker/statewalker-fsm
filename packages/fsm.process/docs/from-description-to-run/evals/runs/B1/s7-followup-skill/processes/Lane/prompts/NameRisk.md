Name the risk this pull request carries, so the reviewer can try to break it. Read the diff of `pr` (`gh pr diff … -R <repo>`), and `note`, which may name the risk to watch. Look for:

- identity and credentials, revocation;
- storage formats (rubric class c in `docs/process/merging.md` under `projectRoot`);
- published APIs (class b);
- the release path (class e): always, for a version pull request (`kind` is `version`);
- production deploys.

Return the variable `risk`: what the change could break and how one would try, in a few sentences, naming the rubric class where one applies; for a change carrying none of these, the behaviour it changes. Return `riskFor`: the pull request you read, as given in `pr`.
