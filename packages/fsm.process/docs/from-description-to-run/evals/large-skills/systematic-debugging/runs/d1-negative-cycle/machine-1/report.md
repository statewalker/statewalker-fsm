# `find_negative_cycle` fails to return a negative cycle

**Status: resolved.** The fix and a regression test are in `repo/`, uncommitted (base commit `b8ddbea`).

## Symptom

On the reported graph, `nx.find_negative_cycle(G, 0)` raised `NetworkXError: Negative cycle is detected but not found`, on 30 of 30 runs.

The same code could also return a wrong answer without any error. For the edges below, with source 0, it returned `[0, 0]`, a self-loop of weight 0:

```
(0,0,0), (0,3,-1), (1,3,-1), (2,0,-2), (2,1,-3), (3,0,-1), (3,2,4)
```

## Root cause

`find_negative_cycle` assumed that the node returned by `_inner_bellman_ford` lies on the negative cycle. Detection only shows that a cycle exists, and the returned node may merely be reachable from it.

On the reported graph the enqueue-count check (`count_v == n`) returned node 3. Node 3 has no outgoing edges, so the search for a path from 3 back to 3 could not succeed, although the predecessor data did hold the cycle 0 -> 2 -> 1 -> 0 (weight -3).

Two related problems in the state left at detection:

- The count check returned before recording the improving edge in the predecessor data.
- The predecessor lists could still hold other entries (stale ones or equal-distance ties), which the search could follow.

The recent commits `c70ef2a` and `576e37e` did not introduce the reported error: it also occurs on the code from before both. When it first appeared could not be determined, because the clone is shallow.

## Fix

In `networkx/algorithms/shortest_paths/weighted.py`, both detection returns in `_inner_bellman_ford` (the count check and the heuristic check) now go through a new helper, `_node_on_negative_cycle`. It:

1. records the improving edge `u -> v`;
2. follows predecessors back from `v` until a node repeats, which gives a node on the cycle;
3. reduces the predecessor entries of the cycle's nodes to their predecessor on the cycle;
4. returns that node.

`find_negative_cycle` itself is unchanged, and callers that only test for `None` see the same behavior. The docstring's Returns line is updated.

The regression test is `test_find_negative_cycle_downstream_of_cycle` in `networkx/algorithms/shortest_paths/tests/test_weighted.py`. It checks that the result is closed, is a simple path in `G`, and has negative weight.

## Verification

| Check | Result |
|---|---|
| New test, before the fix | failed (exit 1) |
| New test, after the fix | 1 passed |
| Reported graph, 30 runs after the fix | `[2, 1, 0, 2]` every time: closed, follows edges, weight -3 |
| Zero-weight example above | before: `[0, 0]` (weight 0); after: `[0, 3, 0]` (weight -2) |
| `python -m pytest networkx` | 9518 passed, 79 skipped, 741 xfailed |
| Doctests of `weighted.py` | 25 passed |

A randomized run was also made when the fix was written, and was not repeated afterwards. It used 300,000 graphs of 2 to 12 nodes (`DiGraph`, `Graph`, `MultiDiGraph`, `MultiGraph`). All 188,812 returned cycles were closed, simple and negative, with no errors. For the other 111,188 graphs no negative cycle was reported, and `negative_edge_cycle` on the reachable subgraph agreed.

## Limits

- If the predecessor chain held no cycle at detection, the helper would return `v` as before. A probe of about 370,000 detections never saw this, but it is not proven impossible.
- The regression test covers the reported graph. There is no separate test aimed at the heuristic check or at the zero-weight example.
