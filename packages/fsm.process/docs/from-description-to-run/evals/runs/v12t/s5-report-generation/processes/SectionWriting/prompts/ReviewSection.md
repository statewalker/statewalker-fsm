Review one section of a technical report. You did not write it.

Read with `read_data` the variables `heading`, `points`, `audience`, `subject` and `changes`, and
`Read` `section.md`.

Check the section against:

1. each bullet of `points`: the text says what the bullet announces;
2. the `audience`: its terms, depth and tone suit those readers;
3. `changes`, when not empty: every change that concerns this section is made (`changes` covers
   every section the requester named; ignore what concerns only another one).

List only what is wrong in the text as it stands now. Your list may be kept beside the section in
the report's appendix, so word each item so that a reader of the report understands it.

Return:

- `event`: `accepted` when nothing is to fix, with `notes` an empty list;
- `event`: `fixesListed` otherwise, with `notes` holding one non-empty item per thing to fix.

## How the previous visit ended

When the check sent you back, change only what its reason names.

Done when the section is accepted, or what to fix in it is listed in `notes`.
