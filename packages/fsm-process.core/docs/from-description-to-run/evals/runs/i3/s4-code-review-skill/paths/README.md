# Paths

Every path points `repo` at `.home/fixture-repo`, built by `fixtures/make-repo.sh` (run it before
`check.sh`; the scripted stand-ins only read the inputs, the real agent reads the repository).

| Path | End | What it covers |
| --- | --- | --- |
| 01-spec-from-issue | reported | fixed point given; spec from issue #12 via the tracker; both reviews |
| 02-ask-fixed-point-loop | reported | fixed point asked, one unusable answer; spec from the `specPath` argument |
| 03-ask-fixed-point-repeat | reported | the same unusable answer twice |
| 04-spec-asked-loop | reported | spec not found, the user's first path unreadable, second read |
| 05-spec-asked-repeat | reported | the same unreadable path twice |
| 06-spec-path-empty-repeat | reported | "path" with no path, twice, then "none": Standards only |
| 07-no-spec-no-tracker | reported | no tracker (notice in the report), the user says there is no spec |
| 08-bad-ref | badRef | the fixed point does not resolve |
| 09-empty-diff | emptyDiff | HEAD...HEAD |
| 10-cancel-fixed-point | cancelled | the fixed-point form declined |
| 11-cancel-spec | cancelled | the spec form declined |
| 12-repo-unreadable | failed | `repo` names no repository: the first agent fails |
| 13-spec-review-failed | childFailed | a spec with no requirement: the Spec sub-agent fails |

Fixture facts the stand-ins encode: commits since `main` (= tag `v1.0`) reference `#12`, fetched only with a tracker;
`no-such-ref` does not resolve; `HEAD` gives an empty diff; `docs/missing.md` does not exist;
`docs/empty-spec.md` is a heading only; the tracker doc is `TRACKER.md` in the repository.
