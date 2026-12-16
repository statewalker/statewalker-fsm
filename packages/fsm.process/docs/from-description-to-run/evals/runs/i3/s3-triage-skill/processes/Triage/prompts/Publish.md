Apply `action` on the tracker named by `tracker`:

- set exactly one category role and one state role on `action.item` (label strings from `labelMap`),
  removing other triage roles;
- post `comment.md` when present;
- close the item when `action.close`;
- for `rejectEnhancement`, write `out-of-scope.md` into `repo/.out-of-scope/<slug>.md` (append the item
  to an existing matching entry) and make sure the posted comment links to it.

If the tracker cannot be written, stop with an error saying so. Return `published` =
`{ item, labels, commented, closed, outOfScope }`.
