# `find_negative_cycle` returns wrong answers

## Root cause

`find_negative_cycle` rebuilds the cycle from the `pred` lists left by `_inner_bellman_ford`, and assumed two things that are not true.

1. **The returned node `v` is on the cycle.** It can be downstream of it. In your graph the helper returns node 3, while the cycle is 0→2→1→0. The search for a way back to 3 fails and raises `Negative cycle is detected but not found`.
2. **Any cycle in `pred` is negative.** `pred[x]` also holds equal-distance ties, which can close zero-weight cycles. For edges `(0,0,0), (0,1,-3), (1,0,1)` it returned `[0, 0]`, with weight 0.

A related problem in the helper: both of its early returns left out the relaxation that triggered detection (one did not record it, the other added it behind the old predecessor).

The second symptom is silent and was far more common than the error in random testing: about 4.6% of runs on graphs of up to 7 nodes (914 of 20,000), against 1 run raising.

## Fix

In `networkx/algorithms/shortest_paths/weighted.py`:

- `_inner_bellman_ford`: both early returns now set `pred[v] = [u]`. Its other callers only raise in this case, so they are unaffected.
- `find_negative_cycle`: the depth-first search is replaced by a walk from `v` along `pred[x][0]` until a node repeats. The repeated part is the cycle. The special case for self-loops is no longer needed.

## What to review

- **A returned cycle is negative by construction.** `pred[x][0]` is the last strict improvement of `x`, so a cycle of those links has weight below zero (exact arithmetic).
- **That the walk always reaches a cycle is tested, not proven.** The helper's early-detection shortcuts do not obviously guarantee it. If the walk dead-ends, the function raises `NetworkXError` as before rather than returning a wrong list. If you want a proof, the alternative is a separate round-by-round Bellman-Ford inside `find_negative_cycle`, which is more code.
- **Some outputs change.** Compared with the old code on 12,352 random graphs with a negative cycle: 12,118 gave the same list, 190 replaced an invalid result or error, and 44 returned a different list although the old one was also negative.

## Verification

- Your example now returns `[2, 1, 0, 2]` (weight -3).
- Three new parametrized tests in `tests/test_weighted.py` failed before the fix and pass after it. Existing tests, including those expecting exact cycles, pass unchanged.
- All 1,953,125 3-node digraphs with weights in {absent, -2, -1, 0, 1}: a valid negative cycle exactly when brute force says one exists.
- 30,000 random digraphs up to 40 nodes, including float weights and hidden edges: every returned list was a negative simple cycle. Here "no cycle" answers were not checked against brute force.
- 80,000 random graphs up to 7 nodes (directed, undirected and multigraphs): no failures against brute force.
- Full `networkx` suite: 9520 passed, 79 skipped, 741 xfailed. Shortest-path doctests pass.
- `ruff format --check` passes. `ruff check` reports 25 findings in the shortest-path folder, on lines this change does not touch.

## Notes

- Changes are uncommitted.
- `benchmarks/pyproject.toml` was already modified before I started: the symlink points to an absolute path outside this checkout. I left it alone; do not include it in a commit.
- If you send this upstream, `AGENTS.md` asks you to check the project's automated contributions policy and look for an existing issue or PR first. I worked offline and did neither.
