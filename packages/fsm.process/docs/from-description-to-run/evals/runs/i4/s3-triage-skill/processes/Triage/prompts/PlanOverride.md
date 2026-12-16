The maintainer said to move an item to a state (`intent.target`, `intent.state`). Trust them: do not re-triage. The tracker is the folder named by `tracker` (`issues/<number>.json`); map its labels to canonical roles through `labels`. Do not change the tracker. If no item has that number, fail.

Plan the change: remove every current state role (`from`), add `to` = `intent.state`, keep the category (or `enhancement` when it has none). `close` is true when `to` is `wontfix`. Flag an unusual transition (`unusual`: true, `unusualWhy`: one phrase): the item is closed or wontfix, an unlabeled item skipping needs-triage, or conflicting state roles.

Return `overridePlan` as `{ "number", "kind", "category", "from": [], "to", "close", "unusual", "unusualWhy"? }`.
