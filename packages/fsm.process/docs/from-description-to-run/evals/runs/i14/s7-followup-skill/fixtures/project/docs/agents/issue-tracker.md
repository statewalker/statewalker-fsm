# The issue tracker

All issues live in GitHub; use `gh` (`gh issue view`, `gh issue comment`, `gh issue edit`, `gh pr …`).

## Claims

A claim is a comment `Claimed: <session>` on the issue plus the label `in-progress`. A claim is live
until a later comment `Released: <session>` on the same issue. Claim an issue only if it carries no live
claim.

## Duplicates

An issue whose body says `Duplicate of <owner/repo#n>` is a duplicate of that issue.

## Checkpoints

A checkpoint is a comment on the root ticket starting `Progress:`, holding a table

    | issue | pull request | release |

and, after it, one line per item left to a person, each starting `Waiting on human:`.

## Labels

`ready-for-human`: the ticket has Waiting on human items. A ticket labelled `wayfinder` takes no triage
label: comment its `Waiting on human:` lines on it instead.
