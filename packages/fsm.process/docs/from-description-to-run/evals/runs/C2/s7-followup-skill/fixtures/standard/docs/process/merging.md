# Merging: the gate

Every pull request is reviewed by one fresh reviewer and judged by the session before it merges.

**Severity:** critical (data loss, a hole anyone can use), high, medium, low; below the gate: style and notes. Critical and high are fixed before the merge.

**Classes:** a behaviour, b published API, c storage format, d authority (who may do what), e release path.

**The record**, one comment on the pull request:

    | pass | commit | decision |
    | --- | --- | --- |
    | 1 | <head SHA> | merge |
    <!-- gate: <head SHA> pass=1 -->

Merge with the expected head SHA.
