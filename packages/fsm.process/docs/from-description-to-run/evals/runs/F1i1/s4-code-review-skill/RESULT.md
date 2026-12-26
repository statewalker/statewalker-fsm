# Result: `code-review` as a process library

**The final check did not complete.** `out/logs/check/summary.txt` does not exist, and the `--paths` step (generating and running one path per end and branch) never finished. No path has been run, so the library's behaviour at run time is unverified.

## Summary

The library reviews the diff from a fixed point to `HEAD` on two separate axes, Standards and Spec, and shows the user both reports side by side with a one-line summary.

- `CodeReview` (root): pins and checks the fixed point, finds the spec and the standards sources, starts the reviews, composes and presents the report.
- `AxisReview` (child): one review on one axis with a fresh context; `CodeReview` starts one for Standards and, when there is a spec, one for Spec.

## Verification

`out/logs/check/summary.txt` is absent, so there are no lines to quote from it. The workspace's `out/logs/check/static.out` and `static.txt` are empty.

The report step re-ran the checks on a scratch copy, with the CLI and check script named in the run's `params.json`. These logs are not part of the export.

- `tools/final-check.sh`: stopped by a time limit after 9 min 20 s. `validate` had passed (`valid: AxisReview, CodeReview`); there was no static summary.
- `check.sh --static` (without `--paths`), exit 0:

      static: ok, 0 warning(s) (2 processes, 18/18 states reached, 6 ends witnessed; 16 table leaves, 1450 cases (+1 events produced only with route data); 21 reads checked)

- `check.sh --static --paths`: **no `paths:` line.** The path generator used a full CPU core for about 90 s without writing a path, and was stopped.
- No `ERROR` or `warn` line was printed by the runs that completed.
- `check.sh --routes --cases --paths-needed`, exit 1:

      routes: ok (AxisReview 12 pairs, 6 covering routes; CodeReview 30 pairs, 11 covering routes; 7 ms)
      RULE  NO CASE     CodeReview/FindSpec: found: no case makes its rule hold (when outputs.event == "found" && trim(outputs.specSource) != "" && trim(files["spec.md"]) != ""); it reads outputs.specSource, files["spec.md"] together: give a case in processes/cases.json, or fix the rule
      cases: 1 finding(s) (16 table leaves, 1450 cases, 0 from cases.json; 132 ms)

  The case generator found no input for which `FindSpec` reports `found`. The rule reads as satisfiable (a non-empty `specSource` and `spec.md`), so a gap in the generated cases is the likely cause, but this is not proven. A case in `processes/cases.json` would settle it.
- `paths-needed`: 14 crossings and 4 decision branches, none covered by a path, because there are no paths.

## Hierarchy

- `Review` (the only part): depth 1, no sub-parts (`f1.json`, 1 round, 0 verify rounds).
- Composites flattened because they hid no data: none (`merge.json`).
- Unrefined or missing parts: none.
- `AxisReview` is a child process of `Review`, not a sub-part of the fractal loop.

## Restarts

none

## Ambiguities

- q1, "When no issue tracker has been provided, does the review stop after telling the user to run /setup-matt-pocock-skills, or carry on without tracker issues?"
  Answer used: carry on. Tell the user to run `/setup-matt-pocock-skills`, skip tracker issues and look for the spec in the other sources. The source says only "tell the user to run `/setup-matt-pocock-skills`", not to stop. This was a choice between the options: the tracker feeds only the first spec source, and the Standards review does not need it.

Assumptions recorded in the plan and the chart:

- A missing tracker document is reported in the question about the spec, at the top of the final report, or in the rejection message, not at the start of the run.
- The 400-word limit is a request in each reviewer's brief (`reportWordLimit`), not a check.
- The spec folders (`docs/`, `specs/`, `.scratch/`) and the required standards files (`CODING_STANDARDS.md`, `CONTRIBUTING.md`) are parameters with those defaults.
- A declined or expired question about the spec counts as "there is no spec". A declined or expired question about the fixed point ends as `fixedPointRejected`.

## Departures

- `CodeReview/AxisReview/Standards`: The findings count and the worst issue in the summary line are the reviewer's own claim: a table cannot count findings in the report's free text.
- `CodeReview/AxisReview/Spec`: The findings count and the worst issue in the summary line are the reviewer's own claim, and the quoting of a spec line per finding is not checked.
- `CodeReview/FindStandards`: That every file documenting how code should be written is listed cannot be checked; the rule only checks that each of standardsFiles the coordinator reports present is listed.

Noticed while writing this report, and not changed: `CheckDiff` builds `diffCommand` by putting `repoDir` and the ref between single quotes. A ref or folder name that itself contains a single quote would break out of the quoting when a reviewer runs the command.

## Sequence

`out/logs/sequence.md` was not produced, because the final check did not reach that step. The diagram below is from the report step's own `sequence` run on the scratch copy.

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>CodeReview_agent: CheckDiff (ref, repoDir)
  CodeReview_agent-->>CodeReview: CheckDiff_rounds, changedFiles, commits, diffCommand, rejection, resolvedSha, specPointer, specProblem
  CodeReview->>role_user: AskFixedPoint: asks point
  role_user-->>CodeReview: answers point
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, ref, repoDir, specDirs, specPath, specPointer, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, specProblem, specSource, specText, trackerNote, trackerUsable
  CodeReview->>role_user: TellRejected: asks rejected
  role_user-->>CodeReview: answers rejected
  CodeReview->>CodeReview_agent: FindStandards (repoDir, standardsFiles)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, standardsPresent, standardsSources
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  loop each item of vars.specText != "" ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repoDir, diffCommand, commits, standardsSources, specText, reportWordLimit)
      AxisReview->>AxisReview_agent: Standards (report.md, commits, diffCommand, repoDir, reportWordLimit, standardsSources)
      AxisReview_agent-->>AxisReview: report.md, Standards_rounds, findings, worst
      AxisReview->>AxisReview_agent: Spec (report.md, commits, diffCommand, repoDir, reportWordLimit, specText)
      AxisReview_agent-->>AxisReview: report.md, Spec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: Publish writes reviews/*.summary.txt
      Note over AxisReview: again: Spec —reviewed→ Publish
      Note over AxisReview: again: Spec —checkFailed→ GiveUp
    AxisReview-->>-CodeReview: failed | reported (Reviews joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/spec.summary.txt
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.summary.txt
  CodeReview->>role_user: Present: asks report
  role_user-->>CodeReview: answers report
  Note over CodeReview: again: CheckDiff —emptyDiff→ TellRejected
  Note over CodeReview: again: AskFixedPoint —named→ CheckDiff
  Note over CodeReview: again: AskFixedPoint —withheld→ TellRejected
  Note over CodeReview: again: AskSpec —located→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
  Note over CodeReview: again: Reviews —childFailed→ ReviewLost
```
