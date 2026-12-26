# The merge gate

Every pull request is reviewed by a fresh reviewer at its head, with green CI. The coordinator judges each finding:

| class | what | lowest severity |
| --- | --- | --- |
| a | data loss | critical |
| b | a published API changes or breaks | high |
| c | a storage format changes | high |
| d | authority newly granted to requests that did not have it | critical |
| e | the release path | high |

Critical: fix, then a new pass. High: fix before merging. Medium and low: below the gate.

The record is a comment on the pull request:

```markdown
| finding | severity | outcome |
| --- | --- | --- |
| <finding> | <severity> | <fixed, accepted> |
<!-- gate: <head sha> <decision> -->
```
