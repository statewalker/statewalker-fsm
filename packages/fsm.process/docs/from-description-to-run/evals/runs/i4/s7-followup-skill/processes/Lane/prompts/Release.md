The version pull request `currentPr` passed the gate. Release the repository yourself:

1. If a package in `mechanics.packages` was never published (`published: false`), do not merge: a human must publish its first version and add its trusted publisher, and merging would make the publish job 404. Return status `firstPublish` with those packages.
2. Otherwise merge `currentPr` (tracker `prs`, `merged: true`) and wait for the `publish` job on the merge commit (in this environment: record `publish["<repo>"]`; a package whose `trusted` is false fails with a 404, which holds back its dependents too).
3. Confirm with `npm view` (the tracker's `npm` map): a green job is not proof. A 404 for a package that already exists means npm has no trusted publisher: status `noTrust` with those packages. Otherwise add the new versions to `npm` and status `released`.

Return `published`: `{ pr: <currentPr>, status: released | firstPublish | noTrust, versions: ["<name>@<version>"], packages: [names concerned] }`.
