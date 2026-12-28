# `approximation.node_connectivity` returned more than the exact value

## Root cause

The fault is in the global branch of `node_connectivity` in
`networkx/algorithms/approximation/connectivity.py`. It takes the minimum of an
upper bound `K` (a minimum degree) and local connectivities for selected node
pairs. That is only a lower bound if `K` really bounds the connectivity and the
pairs include one that a minimum cut separates. Neither held.

1. **Wrong degree bound.** It used `G.degree`, which on a digraph is in-degree plus
   out-degree. In the reported graph `0 → 2 → 1`, node `0` has degree 1 but
   in-degree 0. Self-loops and parallel edges also inflate `G.degree`.
2. **One pair order only.** For a chosen node `v` and each non-neighbour `w`, it
   checked `v → w` but never `w → v`. Local connectivity in a digraph is not
   symmetric.

`local_node_connectivity` was not at fault: it never exceeded a brute-force value
in the random tests below.

**The problem is wider than the report.** Defect 1 also affects undirected graphs
with self-loops or parallel edges. For example, `complete_graph(4)` with a
self-loop on every node gave more than 3.

The exact `nx.node_connectivity` already handles both points.

## Fix

The approximation now follows the exact algorithm:

- The degree bound counts distinct neighbours, excluding the node itself. On
  digraphs it is the smaller of the in and out counts.
- On digraphs, both `(v, w)` and `(w, v)` are checked.
- The neighbour set is de-duplicated and excludes `v`.

Each of the first two changes is needed. With only the degree fix, random digraphs
still produced overestimates, and the same was true with only the pair-order fix.

## Behaviour changes

- Some results are now lower, which is the point of the fix.
- Simple undirected graphs without self-loops get the same results as before.
- Digraphs now make up to twice as many local calls for non-neighbours, so they
  can be slower. I did not benchmark this.

## Verification

- **New tests** in `approximation/tests/test_connectivity.py` cover the reported
  graph, a graph that only the pair-order defect gets wrong, self-loops, and
  parallel edges. All six cases failed before the fix and pass after it.
- **Existing tests:** `networkx/algorithms/approximation` and
  `networkx/algorithms/connectivity` gave 490 passed, 4 skipped. The doctests in
  the changed module passed (3). I did not run the rest of the networkx suite.
- **Brute-force comparison:** 40,000 random graphs with 2 to 7 nodes (`Graph`,
  `DiGraph`, `MultiGraph`, `MultiDiGraph`, with and without self-loops). There were
  no overestimates. The oracle removes node subsets and does not use networkx's
  flow code.
- **Underestimates** occurred in 47 of those 40,000. This is allowed for a
  lower-bound heuristic.
- **Lint and format:** the two changed files pass `ruff format --check`. The
  installed `ruff check` reports the same 5 findings on them before and after.

## Not changed

The docstrings call the result a "strict lower bound". It can equal the exact
value, so "lower bound" would be more accurate. I left the wording alone.
