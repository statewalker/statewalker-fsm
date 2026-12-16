Read `docs/process/README.md` under `docsDir` (landing order and release). The repository `repo` (`owner/name`) is the folder `<reposDir>/<name>`; clone it into your working folder (`git clone <reposDir>/<name>`).

1. Deferred bugs: list the repository's open issues labelled `deferred` in the tracker (`<tracker>/issues/<owner>__<name>__<n>.json`) as `deferredBugs: [{ "ref", "title" }]` (an empty list when none).
2. Release mechanics, from the repository's own `PUBLISHING.md` or `.github/workflows/ci.yml`: return `releaseMechanics: { "versionPr", "publishJob", "firstPublish", "packages": [{ "name", "published" }] }`, where `published` says whether the registry (`registry`, a JSON file keyed by package name) already serves the package.

If the repository folder does not exist or cannot be cloned, write nothing.
