---
"@statewalker/fsm.process": minor
---

A memory profile for the Durable Object hosts (statewalker-fsm#412). `DURABLE_OBJECT_MEMORY_PROFILE` is the profile `RunObject`, `RunDirectory` and `EngineObject` now use unless their options give another (`memory`):

- the SQL run store reads at most 1 MiB of content per query (`wholeReadLimit`; a longer read now also pages within it);
- the restore checkpoints are bounded to an estimated 16 MiB (`HistoryOptions.restoreCheckpointBytes`, the least recently used commits dropped first);
- the git layer writes bundles with a 16 MiB delta window and an 8 MiB delta cache, does not delta-search blobs over 1 MiB, and imports a bundle's pack with a 16 MiB base cache (`VcsOptions.memory`).

Other hosts keep their defaults.
