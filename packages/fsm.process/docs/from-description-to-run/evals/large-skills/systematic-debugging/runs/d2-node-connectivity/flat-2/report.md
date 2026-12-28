# `approximation.node_connectivity` could exceed the exact value

## Root cause
The global branch of `node_connectivity` (`networkx/algorithms/approximation/connectivity.py`) starts K at an upper bound and lowers it with pairwise lower bounds. Two errors let K stay too high. The pairwise function `local_node_connectivity` showed no overestimate in testing.

1. **The starting bound was total degree.** In a digraph, removing only the predecessors (or only the successors) of `v` isolates it, so the bound is `min(in, out)`. In the reported graph `0→2→1`, node 0 has total degree 1 but in-degree 0. `G.degree` also counts self-loops and parallel edges, so the same line made undirected graphs with either overestimate too.
2. **Only one direction was tested against non-neighbours.** The code computed `v→w` but never `w→v`. In `0⇄1→2⇄3`, fixing the bound alone still gives 1; the exact value is 0.

## Fix
- K starts at the number of distinct neighbours excluding `v`; for digraphs, the smaller of the predecessor and successor counts.
- For digraphs, both `(v, w)` and `(w, v)` are computed.

This follows what the exact `nx.node_connectivity` already does.

## Review points
- **Some directed results drop below the exact value where they used to match it.** This happened in 22 of 30,000 random digraphs: the extra pairs expose the heuristic's underestimates. It is still a valid lower bound. In the same sample the old code overestimated 9,699 times.
- **Directed graphs cost more:** up to twice as many pairwise calls for non-neighbours. I did not benchmark this.
- **Undirected simple graphs:** results were identical to the old code on 30,000 random graphs.
- The docstrings say "strict lower bound", but the result can equal the exact value. I left the wording unchanged.

## Verification
- **Reproduction:** the reported graph now gives 0 (was 1).
- **New tests** (`approximation/tests/test_connectivity.py`): 6 cases (both directed causes, and self-loops with parallel edges on four graph types). All failed before the fix and pass after it.
- **Random comparison with exact `nx.node_connectivity`:** no overestimates in 60,000 simple graphs and digraphs (up to 9 nodes), or in 30,000 graphs with self-loops and multi-edges (up to 7 nodes).
- **Test suite:** the full run had 9,497 passed and 1 failed. The failure, `drawing/tests/test_pylab.py::test_edge_label_label_pos[-0.1]`, also happens on an untouched copy of `HEAD`. The approximation and connectivity tests and the module doctests pass.
- **Lint:** `ruff format --check` passes. `ruff check` reports 22 findings in the approximation package, the same count as on `HEAD`.

The changes are uncommitted. I worked offline, so I did not check for an existing upstream issue or PR; do that, and read the automated contributions policy named in `AGENTS.md`, before submitting.
