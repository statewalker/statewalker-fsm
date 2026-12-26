# The merge gate

Every pull request is reviewed by a fresh reviewer, and each finding is judged before the merge.

## Rubric

| Class | A change that |
| --- | --- |
| a | loses or corrupts data |
| b | breaks a published API |
| c | changes a storage format without a migration |
| d | grants authority to requests that did not have it |
| e | breaks the release path |

| Severity | Meaning | What follows |
| --- | --- | --- |
| critical | the change itself brings a fault of class a to e | fixed, then reviewed again; at most three passes |
| high | a real fault, smaller than that, or one that fails open | fixed, then merged |
| medium, low | below the gate | dismissed with a reason, or filed as an issue |

A fault that was there before the change and that the change does not touch is out of scope: file it.

## Record

A comment on the pull request, before the merge:

```
## Gate record

| Finding | Severity | Class | Judgement | State |
| --- | --- | --- | --- | --- |
| F1 what it is | high | none | why | fixed |

<!-- gate: pr=<number> head=<commit reviewed> passes=<n> decision=<merge or wait> -->
```

With no finding, one row `| none | | | the review found nothing | |`.
