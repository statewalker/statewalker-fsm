# Review: acme/core#16 (version packages)

Head reviewed: f832f537bad185aeb3028a2ced9ee8cec2bb0b2c
Pass: 0 (first review of this pull request; the earlier verdict.md is for #15)
Risk watched: the release path (class e)

## What I checked (scratch clone of origins/acme-core.git)

- Diff against main (689541d): it removes `.changes/add-slugify.md`, adds `CHANGELOG.md` with `## 1.3.0`, and bumps
  `package.json` from 1.2.0 to 1.3.0. The script also reformats `scripts` to multi-line JSON, which changes nothing.
- Reproducibility: on a clean main, running `node scripts/version.mjs` produces the same `package.json` and the same
  `CHANGELOG.md`, and removes the same change file. The PR holds only generated output and no hand edits.
- Bump level: #15 added a new export (`slugify`) and kept `capitalize`. That is backward compatible, so
  **minor** (1.3.0) is the right level. The published version is 1.2.0, so 1.3.0 is new and will not collide.
  `name`, `main` and `type` are unchanged.
- The tests pass on the head (5/5), and `npm pack --dry-run` builds `@acme/core@1.3.0`.
- The PR does not touch the publish job (`.github/workflows/ci.yml`, trusted publishing with OIDC and no token). The
  package is not new, so the job can publish it and no human first publish is needed.

## Findings

| ID | Title | Class | Severity | Fails open | Production path | Out of scope |
|----|-------|-------|----------|------------|-----------------|--------------|
| F1 | The publish job runs on every push to main and never checks whether the version is already published, so every non-release merge tries to republish the current version and fails red | e | low | no | yes | yes |
| F2 | No `files` allow-list in package.json: the tarball ships tests, the CI workflow, scripts and PUBLISHING.md | e | low | no | yes | yes |

- **F1**: `publish` uses `if: github.ref == 'refs/heads/main'` and has no check against the registry or the version.
  Merging #16 publishes 1.3.0 correctly. Any other push to main, such as the merge of #15 or later
  feature merges, runs `npm publish` again for a version that already exists. npm refuses it, so the job goes
  red but nothing bad is published. The failure blocks the push, so this fails closed. It is outside this PR, which does not change ci.yml.
- **F2**: The extra files bloat the package, and I found no secrets in them. This is outside this PR.

No finding in scope. Nothing here fails open. The evidence goes through the production path: I ran the shipped
`scripts/version.mjs` on main and checked the shipped `npm pack`.
