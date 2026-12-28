`repo/` is a checkout of networkx (its development branch). A user reports:

> `nx.find_negative_cycle(G, source)` returns wrong answers on some graphs. On this one a negative cycle exists (`bellman_ford_path_length` says so), but the function does not give me a cycle:
>
> ```python
> import networkx as nx
> G = nx.DiGraph()
> G.add_weighted_edges_from([(1, 0, -1), (0, 3, -1), (2, 3, -1), (0, 2, -1), (2, 1, -1)])
> print(nx.find_negative_cycle(G, 0))
> ```
>
> I expected a list of nodes that is a cycle of `G` (first node = last node) whose weights sum to less than zero.

Find the cause and fix it in `repo/`. Leave the fix and its tests in the working tree, not committed. Write `report.md` next to `repo/`: the root cause, the fix, and how it was verified.
