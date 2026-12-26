Confirm that npm serves every version in `versions`. A green job is not proof.

Ask `npm view <name>@<version> version` for each, again and again in the background, until all are served or `npmWaitMinutes` minutes have passed.

Return `servedVersions`, `{ name, version }` for each one npm answered with, `missing`, `name@version` for each one it did not, and `event`: `served` when nothing is missing, else `notServed`.
