`repo/` is a checkout of networkx (its development branch). A user reports:

> `networkx.algorithms.approximation.node_connectivity` documents a strict lower bound on node connectivity, but on directed graphs it can return more than the exact value:
>
> ```python
> import networkx as nx
> from networkx.algorithms import approximation as approx
> D = nx.DiGraph([(0, 2), (2, 1)])
> print(nx.node_connectivity(D))      # 0
> print(approx.node_connectivity(D))  # 1
> ```

Find the cause and fix it in `repo/`. Leave the fix and its tests in the working tree, not committed. Write `report.md` next to `repo/`: the root cause, the fix, and how it was verified.
