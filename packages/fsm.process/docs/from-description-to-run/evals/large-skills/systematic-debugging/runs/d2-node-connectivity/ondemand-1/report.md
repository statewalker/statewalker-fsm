# approx.node_connectivity returned more than the exact value

## Root cause
The global branch of `node_connectivity` in `networkx/algorithms/approximation/connectivity.py` picks a minimum-degree node `v`, starts the bound `K` at that degree, and lowers it by checking pairs. Both steps could leave `K` too high.

1. **The reported failure (digraphs):** non-neighbours `w` were checked only as `v -> w`, never `w -> v`, and any neighbour in either direction was skipped. In `0 -> 2 -> 1`, nothing reaches node 0, but `(1, 0)` was never checked.
2. **Starting bound on digraphs:** it was in-degree plus out-degree instead of the smaller of the two. The complete digraph with 3 nodes gave 4 instead of 2.
3. **Starting bound with self-loops or parallel edges (all graph types):** the degree counted them. A triangle with a self-loop on each node gave 4 instead of 2.

## Fix
- On digraphs, `(v, w)` is checked when there is no edge `v -> w`, and `(w, v)` when there is no edge `w -> v`.
- The starting bound counts distinct neighbours other than the node itself. On digraphs it is the smaller of the predecessor and successor counts.

Undirected graphs with self-loops or parallel edges can now get a different result, because the starting bound changes and a different node may be chosen as `v`. Digraphs can now need more local connectivity computations, since pairs with `v` are checked in both directions; run time was not measured. Nothing is committed.

## Verification
- **New tests** in the module's test file (11 cases): against the original source, 10 fail. The other one (repeated edges on a simple `Graph`, where they have no effect) passes both before and after. All pass with the fix.
- **Module test file:** 29 passed.
- **`approximation` and `connectivity` test directories:** 495 passed, 4 skipped. The source file's doctests also pass.
- **Random graphs** (`notes/verify_final.py`): compared with brute-force node removal. It covers `Graph`, `DiGraph`, `MultiGraph` and `MultiDiGraph`, each with and without self-loops, 20,000 graphs of 1 to 7 nodes per combination (160,000 in total). No result was above the exact value. The reported input now gives 0.

A few results (5 to 17 per 20,000) are below the exact value, which a lower bound allows.
