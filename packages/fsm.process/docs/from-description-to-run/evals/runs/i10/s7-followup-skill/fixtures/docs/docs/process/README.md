# Process

Issues land in layer order: a lower layer (docs/projects.md) merges and releases before a higher one depends on it. Each repository releases through its version pull request ("version packages", changesets) once its issues have merged; the `publish` job on the merge commit publishes to npm with trusted publishing.
