# ADR 1: notes are never deleted

Status: accepted

The application never removes a note's row. A change of a note's standing is recorded as a date on the row, so it can be undone and we can tell when it happened. A boolean flag is not enough.
