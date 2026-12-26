The publish job on `mergeSha` is green. That is not proof that npm serves the versions. Ask once for each of `packages`: `npm view <name>@<version> version --registry <npmRegistry>`.

Return `npmCommit` (`mergeSha`) and `servedVersions`: `name@version` for each version npm answered with, and only those; `[]` when it answered none. Do not wait and do not publish: the process asks again.
