Read the variables `lanes` and `docs` with `read_data`, and `<docs>/docs/process/README.md` for the release.

For each lane's repository: find its origin with `gh repo view <owner/repo> --json url`, clone it into `scratch/<repo name>` of your folder, and read its own `PUBLISHING.md` or `.github/workflows/ci.yml` / `release.yml`. Note its release mechanics in its own words: how the version pull request is opened, which job publishes and on what commit, and how a first publish of a brand-new package works. List its packages (from its `package.json` files) and whether npm already serves each (`npm view <name> versions --json`; a 404 means not published). List its deferred bugs: open issues labelled `deferred` and `bug` (`gh issue list -R <owner/repo> --label deferred --label bug --json number`).

When a repository has neither `PUBLISHING.md` nor a release workflow, leave its three release fields empty: never guess them.

Return the variable `preparation`:

```
{ "repos": [{ "repo": "owner/repo", "deferredBugs": ["owner/repo#n"], "packages": [{ "name": "...", "published": true }],
  "release": { "versionPr": "...", "publishJob": "...", "firstPublish": "..." } }] }
```
