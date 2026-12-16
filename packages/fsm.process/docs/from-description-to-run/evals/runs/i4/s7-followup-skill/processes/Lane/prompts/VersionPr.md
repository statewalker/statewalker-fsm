Every issue of the lane is handled. Open the repository's version pull request ("version packages", see `mechanics.versionPr`) on top of the merged work: add `prs["<repo>#version-packages"] = { kind: "version", packages, head, ci: "green" }` to the tracker.

Return `handback`: `{ issue: "release", pr: "<repo>#version-packages", sha: <head> }`.
