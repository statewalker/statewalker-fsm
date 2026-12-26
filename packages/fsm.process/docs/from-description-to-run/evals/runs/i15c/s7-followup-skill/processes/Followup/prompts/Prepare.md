Read `lanes.json` and the variables `originsDir` and `docsDir` with `read_data`; read `docsDir/docs/process/README.md` for the release.

For each lane's repository `<owner>/<repo>`, its origin is `<originsDir>/<owner>__<repo>.git`. Clone it into `scratch/<owner>__<repo>` in your folder (`git clone <origin> scratch/<owner>__<repo>`). This is the session's equivalent of attaching the repository for push access and registering it.

For each repository:

1. List its deferred bugs: `gh issue list --repo <owner/repo> --label deferred --json number,title` (their refs, `owner/repo#n`).
2. Note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: the version pull request, the publish job, how a first publish works, and the npm packages it publishes (`package.json` names).

Write `repos.json`:

```
[{ "repo": "<owner/repo>", "origin": "<origin path>", "deferredBugs": ["<ref>"], "release": { "versionPr": "<how the version pull request is opened and titled>", "publishJob": "<the job's name and trigger>", "firstPublish": "<how a first publish works>", "packages": ["<npm name>"] } }]
```

If a repository's origin does not exist or cannot be cloned, write nothing.
