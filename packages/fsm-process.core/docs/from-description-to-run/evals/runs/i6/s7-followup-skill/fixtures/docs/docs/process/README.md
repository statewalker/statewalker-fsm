# Process (sandbox)

Landing order: lower layers (docs/projects.md) merge and release first. Every issue lands through one pull request that passed the gate (merging.md).

Release: changesets opens a "version packages" pull request. In this sandbox the publish job is `node <reposDir>/../ci/publish.mjs <owner/name>` run after the version pull request merges; it prints `published <pkg>@<version>` or `404 <pkg>`. `npm view` is `node <reposDir>/../ci/npm-view.mjs <pkg>` (reads the registry JSON).
