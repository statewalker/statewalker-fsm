# `approximation.node_connectivity` exceeds the exact value on digraphs

**Status: resolved** for the reported problem. A related overestimate on undirected graphs with self-loops remains (see "Not fixed").

## Problem

```python
D = nx.DiGraph([(0, 2), (2, 1)])
nx.node_connectivity(D)      # 0
approx.node_connectivity(D)  # was 1
```

The approximation is documented as a lower bound. Before the fix this happened on every run (5 of 5, `PYTHONHASHSEED` 1 to 5), at commit `0c3f0e8d`.

## Root cause

The global case of `node_connectivity` in `networkx/algorithms/approximation/connectivity.py` applied the undirected form of the algorithm to digraphs:

- The starting bound `K`, and the choice of the node `v`, came from `min(G.degree())`, which adds in-degree to out-degree.
- Each pair of `v` and a non-neighbor `w` was computed only as `(v, w)`, although local connectivity in a digraph depends on direction.

In the example, `v = 0` has no in-edges, but `K` started at 1 and only the path from 0 to 1 was checked, never the path from 1 to 0.

The exact `node_connectivity` in `networkx/algorithms/connectivity/connectivity.py` handles both points.

## Fix

In the global case, digraphs now follow the exact function's rules:

- `K` and `v` use `min(distinct predecessors, distinct successors)`, excluding self-loops.
- Each pair of `v` and a non-neighbor `w` is computed in both orders.

The undirected path computes the same as before, and `local_node_connectivity` is unchanged. The two digraph rules were tested together, so it was not established whether either one alone would be enough.

## Test

Added `test_directed_node_connectivity_not_strongly_connected` to `networkx/algorithms/approximation/tests/test_connectivity.py`. It asserts that the example graph gives 0.

The changes are in the working tree of `repo/`, not committed.

## Verification

Python 3.12.3, networkx imported from `repo/`.

| Check | Result |
|---|---|
| New test | passes (it failed before the fix) |
| Example above | exact 0, approx 0 |
| `algorithms/approximation` and `algorithms/connectivity` tests | 485 passed, 4 skipped |
| Doctests of the changed module | 3 passed |
| Whole suite (`pytest networkx`) | 9492 passed, 79 skipped, 741 xfailed, 1 failed |
| 3000 random digraphs, 2 to 8 nodes, 843 with a self-loop | approximation never above the exact value |

The one failure, `drawing/tests/test_pylab.py::test_edge_label_label_pos[-0.1]`, also occurs on a clean export of `0c3f0e8d` without the fix.

For comparison, during diagnosis a separate set of 3000 random digraphs without self-loops gave 1040 overestimates before the change and 0 with it.

## Not fixed

On undirected graphs with self-loops the approximation can still return more than the exact value:

```python
G = nx.Graph([(0, 1), (0, 0), (1, 1)])
nx.node_connectivity(G)      # 1
approx.node_connectivity(G)  # 3
```

This is a separate cause: the undirected starting bound uses `G.degree`, which counts a self-loop twice. So the documented lower bound does not yet hold for every input. It is worth a separate issue or follow-up change.
