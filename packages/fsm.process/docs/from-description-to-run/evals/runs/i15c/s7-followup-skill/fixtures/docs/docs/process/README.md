# The standard procedure (short fake)

Issues land per repository in layer order (docs/projects.md): a lower layer merges and releases before a higher one depends on it.
Every pull request passes the merge gate (merging.md) before it merges. Tests come first (prevention.md).
Each repository is released after its issues merge: its "version packages" pull request goes through the gate, is merged, the publish job publishes, and `npm view` confirms the versions.
