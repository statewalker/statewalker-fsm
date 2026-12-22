---
"@statewalker/fsm.process": minor
---

An original waits for its incomplete alternatives (statewalker-fsm#493). A run object keeps the
record of the alternatives restarted from its run into other objects that still read its history
(`/object/dependents/<alt>.json`, one file each, read and written only by
`durable-object/dependents-record.ts`). The alternative's object calls `begin` and `complete` on
its original through `dependentsClient` (`PUT`/`DELETE …/<run>/dependents/<alt>`), or
`withDependent`, which clears the entry when the restart fails. While the record is not empty, the
run's archive is refused with `IncompleteAlternativesError` naming them, and a begin during an
archive is refused with `BeginRefusedError`; a begin from an archived original answers `archived`.
The history takes the guard as its new `dependents` option (`DependentsGuard`).
