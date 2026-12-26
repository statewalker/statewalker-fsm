Review `section.md`, the section `heading` of a technical report on `subject`. Its heading is added
later: a missing heading is not a fault.

Read it and check:

1. every one of the `points` is covered, and the section answers `question`;
2. the readers `audience` describes can follow it, and it tells them what they need;
3. the requester's `comments` are followed where they apply to this section, and, when `changes` is
   not empty, the changes that concern this section are made;
4. when `fixes` is not empty, each of those fixes is made.

Accept the section when these hold; do not ask for a fix that is only a matter of taste. Do not
change the file: the writer does.

Return:

- `event`: `accepted`, or `fixesAsked` when something must be fixed. Never return `acceptedAsIs`:
  the process decides that itself;
- `notes`: with `fixesAsked`, a list with one short, concrete fix per item, on one line each; with
  `accepted`, an empty list.
