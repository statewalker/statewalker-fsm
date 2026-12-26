Confirm with `npm view` that npm serves the new versions. A green job is not proof.

Read with `read_data`: `packages`, `versionChecks`.

For each package of `packages`, run `npm view <name>@<version> version` once. Do not wait or loop here.

Outputs:
- `servedVersions` = one `{ "name", "served" }` per package of `packages`: the version npm returned, `""` when it returned none
- `event` = `released` when every `served` equals the version in `packages`, else `versionsMissing`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when every package has the version npm view returned.
