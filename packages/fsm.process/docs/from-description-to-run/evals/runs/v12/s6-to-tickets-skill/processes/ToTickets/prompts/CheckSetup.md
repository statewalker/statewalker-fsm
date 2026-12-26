Check whether the issue tracker and the triage label vocabulary were provided. Change nothing.

Read the variables `codebase` and `trackerConfigPath` with `read_data`. Then read what the setup
skill left at `trackerConfigPath` (a relative path is relative to `codebase`): the tracker doc and
the triage label vocabulary.

- Both found: return `event`: `provided`, and `tracker`: `localFiles` when the tracker doc keeps
  issues as local files, `issueTracker` when it names a real issue tracker (GitHub, Linear, …).
- The tracker doc or the label vocabulary is not there: return `event`: `absent`, and no `tracker`.

Do not guess a tracker, do not create the configuration and do not run the setup skill.

Done when the tracker's kind is returned from the configuration found, or the setup is reported
absent.
