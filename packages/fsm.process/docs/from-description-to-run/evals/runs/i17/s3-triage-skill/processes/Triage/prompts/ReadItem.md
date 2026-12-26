Read `item`, `tracker` and `labels` with `read_data`. `labels` maps the canonical roles to the tracker's label strings.

Read the item: `gh issue view <item> -R <tracker> --json number,title,labels`; if the tracker says it is no issue, `gh pr view <item> -R <tracker> --json number,title,labels`. Change nothing.

Return the variables `itemKind` (`issue` or `pr`), `itemTitle`, `itemStateRoles` and `itemCategoryRoles` (JSON arrays of the canonical role names its labels map to, among `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` and `bug`, `enhancement`).

If the tracker has no item with that number, return nothing.
