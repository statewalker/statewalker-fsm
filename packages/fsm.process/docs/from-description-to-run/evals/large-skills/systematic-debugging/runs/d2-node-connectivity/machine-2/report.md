# Approximate `node_connectivity` overestimates on directed graphs

**Status: resolved** for simple graphs, including the reported case. A related overestimate with self-loops and parallel edges is not fixed (see "Not covered").

## Problem

`approx.node_connectivity` is documented as a lower bound, but it could exceed the exact value on digraphs:

```python
D = nx.DiGraph([(0, 2), (2, 1)])
nx.node_connectivity(D)      # 0
approx.node_connectivity(D)  # 1 before the fix, 0 after
```

It failed in 20 of 20 runs at commit `0c3f0e8`. Of 3000 random simple digraphs with 2 to 7 nodes, 1045 were overestimated; of 3000 undirected ones, none were.

## Root cause

The global branch of `node_connectivity` in `networkx/algorithms/approximation/connectivity.py` applied undirected assumptions to digraphs:

1. **Degree bound.** It picked the node `v` and the starting bound `K` from `G.degree()`, which is in-degree plus out-degree. In a digraph, removing only the predecessors or only the successors of a node can cut it off, so the bound is `min(in_degree, out_degree)`.
2. **Pair order.** It checked each non-neighbor `w` of `v` only as `(v, w)`, never `(w, v)`, so a missing path toward `v` went unnoticed.

In the reported graph, `v = 0` has no predecessors but got `K = 1`, and only the pair `(0, 1)` was checked, which has a path. The pair `(1, 0)` has none.

The exact `node_connectivity` in `networkx/algorithms/connectivity/connectivity.py` does both things for digraphs.

## Fix

In the directed case only:

- `v` and `K` now come from `min(in_degree, out_degree)`.
- Both `(v, w)` and `(w, v)` are checked for each non-neighbor `w`.

The undirected computation is unchanged. Both changes are needed. Overestimates among 3000 random simple digraphs, for three random seeds:

| Variant | Seeds 1 / 2 / 3 |
|---|---|
| Original | 1045 / 1034 / 1137 |
| Degree bound only | 2 / 3 / 1 |
| Pair order only | 827 / 827 / 895 |
| Both | 0 / 0 / 0 |

## Tests

`test_directed_node_connectivity_not_strongly_connected` was added to `networkx/algorithms/approximation/tests/test_connectivity.py`. It has three cases that are not strongly connected, including the reported one, and expects 0 for each.

## Verification

| Check | Result |
|---|---|
| New test (3 cases) | 3 passed |
| `approximation` and `connectivity` test packages | 487 passed, 4 skipped |
| Full `networkx` test suite | 9494 passed, 79 skipped, 741 xfailed, 1 failed |
| Doctests of the changed module | 3 passed |
| Reported case, 20 runs | exact 0, approx 0 every time |
| 3000 random simple graphs of each kind (seed 1) | no overestimates, directed or undirected |

The one full-suite failure, `drawing/tests/test_pylab.py::test_edge_label_label_pos[-0.1]`, also happens without the fix.

## Not covered

- **Self-loops and parallel edges** can still cause overestimates, on undirected graphs as well as directed ones, because they are counted in the degree. Before the fix, `K5` with a self-loop on every node gave exact 4 but approx 6 (`Graph`) and 10 (`DiGraph`). `K5` with every edge duplicated gave exact 4 but approx 8 (`MultiGraph`) and 16 (`MultiDiGraph`). With the fix, the same four cases give 6, 5, 8 and 8: the directed ones are lower but still above 4. This is separate from edge direction and was left unchanged.
- The random comparisons used graphs of at most 7 nodes, so they are evidence, not proof.
- The result can still be lower than the exact value, which is allowed for a lower bound.
- When the bug was introduced is unknown: the checkout's history is shallow.

The fix and test are in the `repo/` working tree, not committed.
