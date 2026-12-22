---
"@statewalker/fsm.process": patch
---

An engine object's event no longer grows with the number of runs it holds (statewalker/statewalker-fsm#520):
- `Pacer.begin()` lets the waiting commits go on only as far as the new slice holds them; the rest wait for the slice after, which it asks for. Before, every waiting commit (one per run) went on in the new slice.
- `engine.start` counts in the pacer's slice as a commit, so runs started at once spread over slices.

1,000 runs started at once in one `EngineObject` on workerd now take 5 events, the largest 16.3 s of CPU on the isolate's thread (19.0 s in 2 events before, on the same machine); 3,000 runs take 15 events of at most 22.3 s.
