The workspace (`workspace` variable, an absolute path) holds the outside systems:

- `docs/`: the process documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`);
- `tracker/<owner>/<repo>/issues/<n>.json`: the issue tracker, one JSON file per issue or ticket (`state`, `labels`, `claim`, `comments`); post a comment by appending `{ "author": "session", "body": "..." }` to `comments`;
- `tracker/<owner>/<repo>/pulls/<n>.json`: pull requests;
- `repos/<name>.git`: each repository's origin; `bin/`: the CI, publish and npm tools the documents name.

For each lane's repository: clone `repos/<name>.git` into `<workspace>/clones/<name>` (the cloud's `add_repo` + clone + register), list its deferred bugs (open issues of that repository labelled `deferred`), and note its release mechanics from its own `PUBLISHING.md` (or `ci.yml`): the package name, how the version pull request is made, the publish job, and whether its package has never been published (a first publish needed).

Return `repos` as an object keyed by `owner/name`: `{ "checkout": "<absolute path>", "deferredBugs": ["owner/name#n title"], "release": { "package": "<npm name or null>", "versionPr": "how it is made", "publishJob": "how it runs", "firstPublish": true | false } }`.

When a repository cannot be cloned, write nothing and return no outputs.
