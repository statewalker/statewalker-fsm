# `approximation.node_connectivity` could exceed the exact value

## Root cause

The global computation in `networkx/algorithms/approximation/connectivity.py` takes the minimum of a degree bound and some local connectivities around a minimum-degree node `v`. It had two independent errors.

1. **Only one direction was checked.** In a digraph, local connectivity is not symmetric. For each non-neighbour `w`, only `v → w` was computed, never `w → v`. In the reported graph (`0→2→1`) the only check was `0 → 1`, which gives 1. `1 → 0` has no path and was never tried.
2. **The degree bound was too high.** It used `G.degree`, which is in + out degree for digraphs and also counts self-loops and parallel edges. The valid bound is the number of distinct neighbours excluding the node itself, taking `min(in, out)` for digraphs.

The second error also affects **undirected** graphs, beyond what the user reported. A triangle with self-loops returned more than 2, and a `MultiGraph` with repeated edges between two nodes could return 6 instead of 1.

The exact `nx.node_connectivity` already handles both points. The approximation did not.

## Fix

In `node_connectivity`, following the exact implementation:

- bound `K` by the distinct-neighbour degree (`min(in, out)` for digraphs) and choose `v` by it;
- check both `(v, w)` and `(w, v)` in digraphs;
- remove duplicates and `v` itself from the neighbour set.

`local_node_connectivity` is unchanged.

Returning 0 for digraphs that are not strongly connected would have fixed the example but not the bug. When tested alone, it still overestimated on 230 of 4,000 random digraphs.

## Verification

**Tests.** I added 7 test cases to `approximation/tests/test_connectivity.py`: the reported graph, a digraph where `v` has no predecessors (so the bound must be 0), a strongly connected digraph that needs the reverse direction, self-loops, and parallel edges. All 7 failed before the fix.

**Suites.**

| Run | Result |
|---|---|
| `approximation` + `connectivity` tests | 491 passed, 4 skipped |
| doctests (approximation connectivity module, `connectivity` package) | 336 passed, 3 skipped |
| full `networkx` suite | 9498 passed, 1 failed, 79 skipped, 741 xfailed |

The one failure, `drawing/tests/test_pylab.py::test_edge_label_label_pos[-0.1]`, also happens without my change. `ruff check` on the two edited files reports 5 warnings both with and without the change.

**Random graphs.** I compared against a brute force that removes node subsets, on 20,000 graphs (2–7 nodes) for each of `Graph`, `DiGraph`, `MultiGraph` and `MultiDiGraph`:

- the approximation never exceeded the true value;
- the exact `nx.node_connectivity` always matched it;
- `local_node_connectivity` never exceeded the exact local value (55,804 ordered pairs per graph type, from the first 3,000 graphs). This matters because the exact algorithms use it as a lower bound.

## Behaviour changes to know about

- **It is still an approximation.** It returned less than the true value on 43 of 20,000 undirected graphs and 26 of 20,000 digraphs.
- **A few results got lower.** Because `v` can now be a different node, some graphs that used to give the exact answer now give a smaller one: 10 `Graph` and 13 `DiGraph` cases out of 20,000 each. In the other direction, 496 and 3,947 previously wrong results are now exact.
- **Digraphs do more work.** Non-neighbours of `v` now need two local computations instead of one. I did not benchmark this.

The changes are left uncommitted in `repo/`.
