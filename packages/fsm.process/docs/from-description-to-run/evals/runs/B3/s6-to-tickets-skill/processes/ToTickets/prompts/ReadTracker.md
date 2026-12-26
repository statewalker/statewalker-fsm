Read the input variables with `read_data`, and the tracker doc at `trackerDoc` when it is given.

Look at the project `trackerProject` on the tracker `tracker` with one read-only command (GitHub: `gh repo view <trackerProject>` or `gh issue list -R <trackerProject>`). Create, edit, label and comment on nothing.

Return the variable `nativeBlocking`: `true` when the tracker has a native "blocked by" relationship between issues that you can set from here, `false` when it has none. Follow the tracker doc; without one, go by what the tracker offers (GitHub has issue dependencies: `gh api repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by`).

Return `event`: `trackerReady` when the project answered; `trackerUnreachable` when it did not (no such project, no access, no tool to reach it).
