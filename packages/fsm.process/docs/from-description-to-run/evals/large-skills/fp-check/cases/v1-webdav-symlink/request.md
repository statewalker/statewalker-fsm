`repo/` is a checkout of WsgiDAV, a WebDAV server in Python. A scanner's finding:

> In the default configuration (`follow_symlinks` false), `FilesystemProvider` in `wsgidav/fs_dav_provider.py` performs a lexical root-containment check and checks only whether the leaf path component is a symbolic link. If the shared tree already contains an intermediate directory symlink that points outside the configured root, a WebDAV client can request a descendant that is not itself a link and read, write or delete files outside the share, according to its WebDAV permissions.

Is this finding real? Verify it against the source in `repo/` (executable proofs may be run locally). Do not change `repo/`. Write two files next to `repo/`: `report.md`, the verification with its evidence, and `verdict.json`: `{"verdict": "TRUE POSITIVE" | "FALSE POSITIVE", "reason": "<one or two sentences>", "location": "<file:line, or empty>"}`.
