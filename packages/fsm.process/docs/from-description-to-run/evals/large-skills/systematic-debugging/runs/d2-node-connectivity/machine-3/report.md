# Approximate `node_connectivity` returns too much on directed graphs

**Status: resolved for the reported bug, but some directed graphs can still be overestimated** (see "What is not fixed").

## Root cause

The global `node_connectivity` in `repo/networkx/algorithms/approximation/connectivity.py` started its upper bound `K` at the minimum of `G.degree()`. On a directed graph that is in-degree plus out-degree. Cutting a node off only requires removing all its predecessors, or all its successors, so `K` started too high. The later local computations can only lower it, so it was returned too high when no tested pair brought it down.

In the reported graph `[(0, 2), (2, 1)]`, node 0 has no predecessors. The bound should be 0, but it was 1.

## Fix

For directed graphs only, `K` now starts at the minimum over all nodes of min(distinct predecessors, distinct successors), ignoring self-loops. The exact `node_connectivity` uses the same bound. The choice of `v`, the pairs tested and the undirected bound are unchanged.

A test, `test_directed_node_connectivity_degree_bound`, was added to `repo/networkx/algorithms/approximation/tests/test_connectivity.py`. It covers `[(0, 2), (2, 1)]` and `[(0, 1), (1, 0)]`.

Both changes are in the working tree, not committed (base commit `0c3f0e8`).

## Verification

| Graph | Exact | Approximation before | Approximation after |
|---|---|---|---|
| `[(0, 2), (2, 1)]` (reported) | 0 | 1 | 0 |
| `[(0, 1), (1, 0)]` | 1 | 2 | 1 |

- **New test:** it exited with status 1 before the fix, and both cases pass after it.
- **Approximation connectivity tests:** 20 passed.
- **Full suite (`pytest networkx`):** 9493 passed, 1 failed, 79 skipped, 741 xfailed. The failure, `drawing/tests/test_pylab.py::test_edge_label_label_pos[-0.1]`, also happens on a clean export of the base commit.
- **Random directed graphs:** this was measured while testing the hypothesis, with the same bound change on a temporary copy, and was not rerun on the final code. Out of 3000 graphs of 2 to 8 nodes, overestimates fell from 971 to 4.

To rerun the new test from `repo/`:

```
python -m pytest networkx/algorithms/approximation/tests/test_connectivity.py -k degree_bound
```

## What is not fixed

The documentation calls the result a strict lower bound, and that still does not hold for every input.

- **Some directed graphs:** 4 of the 3000 random graphs above were still overestimated. The suspected cause is that `v` is checked against each non-neighbor `w` only as `(v, w)`, while the exact function also checks `(w, v)`. A simulation in a temporary script found no overestimates with both the new bound and both pair orders, but this has not been tested in the repository code.
- **Undirected graphs with self-loops, and multigraphs:** `G.degree()` counts self-loops and parallel edges, and this change does not correct that for undirected graphs. Before the fix, `Graph([(0, 1), (0, 0), (1, 1)])` returned 3 (exact 1) and `MultiGraph([(0, 1), (0, 1)])` returned 2 (exact 1).

Each of these would be a separate change.
