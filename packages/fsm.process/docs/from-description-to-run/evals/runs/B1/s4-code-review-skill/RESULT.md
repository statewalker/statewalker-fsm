# RESULT: the code-review skill as a process library

`CodeReview` pins the fixed point, finds the spec and the standards, starts one `AxisReview` child per axis at the same time, and writes `report.md`: the two reports side by side, then the summary line. `MAPPING.md` maps the source to the charts.

## State of the checks

| check | result |
| --- | --- |
| `validate --strict processes` | `valid: AxisReview, CodeReview`, no warning |
| `check.sh --routes --cases --paths-needed` | `routes: ok` (AxisReview 11 pairs, CodeReview 29 pairs), `cases: ok` (13 table leaves, 3597 cases, 28 from `processes/cases.json`) |
| `check.sh --mapping` | `MAPPING.md: ok` |
| data-flow crossings no path checks | 14, expected: this library has no path files |
| the real agent (step 5b) | not run |

Validate runs by hand: 5 (the first with errors, the second with one warning). Layer runs: 5 (two with findings).

Beyond the layers, a throwaway copy of the library ran six scripted paths, each ending as expected: `fixtures/smoke-params.json` to `reported`; a blank then a named fixed point, a place holding no spec, then no spec, to `reported` with one child; the user naming issue #12, to `reported` with two children; a bad ref to `noFixedPoint`; `HEAD` to `emptyDiff`; no tracker to `unconfigured`. In a second copy, a Standards report calling a smell a hard violation was sent back once, then accepted. These paths are not part of the library.

## Ends

| end | when |
| --- | --- |
| `reported` | `report.md` is written (the main success end) |
| `unconfigured` | no tracker doc was given; `notice` tells the user to run `/setup-matt-pocock-skills` |
| `noFixedPoint` | the fixed point does not resolve, or the user named none; `notice` says which |
| `emptyDiff` | nothing to review; `notice` says so |
| `checkFailed` | an agent's output failed its check three times |
| `failed`, `childFailed` | an agent could not work, in the root or in an axis's child |

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the git repository, only read | `repo` | `fixtures/setup.sh` builds `repo/` (branch `discount-codes`, three commits after `main`, fixed dates) |
| the issue tracker's doc and its issues, only read | `tracker` | `docs/agents/issue-tracker.md` in the fake repository, pointing at `fixtures/tracker/12.md` |

The skill `/setup-matt-pocock-skills` is only named to the user; the source does not include it.

## Ambiguities and decisions

| point | decision |
| --- | --- |
| Does a missing tracker stop the review? The source only says to tell the user to run the setup. | It stops, on `unconfigured`: the source puts the tracker before the process, and the skill's rule for a missing setup is an end. The other reading (go on without issue lookup) would drop the end and let `FindSpec` skip `commits`. |
| The bad ref and the declined question. | One end, `noFixedPoint`: the caller's next act is the same, naming a fixed point that resolves. The empty diff has its own end. |
| "the Spec sub-agent will skip and report "no spec available"" against "skip the Spec sub-agent and note this in the final report". | The sub-agent is not started; `report.md` says "no spec available". |
| The user declines the question about the spec. | Read as "there isn't one": the Standards axis alone goes on. |
| The user names a place that holds no spec. | They are asked again, with the place shown; no bound, since they can answer that there is no spec. |
| An issue reference that cannot be fetched. | It counts as not found, and the search goes on to the next place. |
| "work-in-progress changes" (when to use the skill) against `git diff <fixed-point>...HEAD`. | The command wins: uncommitted changes are not reviewed. |
| Who counts the findings and picks the worst. | Code counts the list each sub-agent returns beside its report; each sub-agent names the worst issue of its own axis. The source's briefs do not ask for either, so both prompts add them. |
| "Quote the spec line for each finding", for behaviour nobody asked for. | The line it goes beyond. |
| How often an agent's output may fail its check. | Three attempts, then `checkFailed`; the source gives no number. |
| "Under 400 words". | Asked in both prompts, not checked. |
| Verbatim or lightly cleaned. | Verbatim. |
| Model tiers. | `normal`, `medium` for judging; `Pin` is `small`, `low` (three git commands). |

Assumed role: none. The reviewer is the skill's own agent; the two sub-agents are named by the source.

## Departures: what the tables cannot express

- **One kind of child per spawning leaf.** A table's `spawn` names one process, so the two sub-agents are one process, `AxisReview`, that routes by `axis`, not two processes. They still run at the same time, each agent with its own axis's inputs only.
- **Facts only the repository shows.** No rule can read the repository, so these rest on what the agents return: that every standards file was found (`conventional` proves the two named ones only as far as the agent lists them), that an earlier place really holds no spec, that a quoted hunk is in the diff, and that a repository standard overrode a smell.
- **A finding in the report but not in the list.** The rule checks that each listed finding is in `report.md`; it cannot check the reverse, so a finding left off the list would be missing from the count.

## Not proved by a run

The `failed`, `childFailed` and `checkFailed` routes, and the send-backs other than the one above, are on the covering routes and in the cases only. The stand-ins' findings come from reading the fake's own diff.

## Next step

Step 5b, the real agent, on the path it would take as `paths/real-discount.json`: the parameters of `fixtures/smoke-params.json` with `"expect": "reported"`, two children, and checks that `report.md` cites `CODING_STANDARDS.md` and quotes "code expired" from issue #12. It passes every agent state.

## Sequence

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>CodeReview_agent: Pin (point, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, changedFiles, commit, commits, diffCommand, notice, problem
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, repo, specPath, specPlace, tracker)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, searched, specSource
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  Note over CodeReview: again: AskSpec —placed→ FindSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, conventional, standards
  loop each item of vars.specSource != "" && "spec.md" in files ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repo, diffCommand, commits, standards, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes summaries/*.txt
      Note over AxisReview: again: ReviewSpec —written→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | reviewed (Reviews joins)
  end
  Shared-->>CodeReview: Compose reads reports/spec.md
  Shared-->>CodeReview: Compose reads reports/standards.md
  Shared-->>CodeReview: Compose reads summaries/spec.txt
  Shared-->>CodeReview: Compose reads summaries/standards.txt
  Note over CodeReview: again: AskFixedPoint —named→ Pin
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: AxisReview, CodeReview

## layers (check.sh --routes --cases --paths-needed)
routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 29 pairs, 12 covering routes; 5 ms)
cases: ok (13 table leaves, 3597 cases, 28 from cases.json; 185 ms)
  paths-needed: 14 crossings, 0 covered, 14 no path checks; keep 0 of 0 paths: 
  NEEDED      AxisReview: var findings (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: var worst (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: file report.md (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      CodeReview: var point (PointGiven, AskFixedPoint → Pin): no path checks it where it is used
  NEEDED      CodeReview: var diffCommand (Pin → Reviews): no path checks it where it is used
  NEEDED      CodeReview: var commits (Pin → FindSpec, Reviews): no path checks it where it is used
  NEEDED      CodeReview: var specSource (FindSpec, AskSpec → Reviews, Compose): no path checks it where it is used
  NEEDED      CodeReview: var searched (FindSpec → AskSpec): no path checks it where it is used
  NEEDED      CodeReview: var specPlace (AskSpec → FindSpec): no path checks it where it is used
  NEEDED      CodeReview: var standards (FindStandards → Reviews): no path checks it where it is used
  NEEDED      CodeReview: file spec.md (FindSpec → Reviews): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (Reviews → AxisReview/Axis, AxisReview/Publish): no path checks it where it is used
  NEEDED      CodeReview: parameter standards of AxisReview (Reviews → AxisReview/ReviewStandards): no path checks it where it is used
  NEEDED      CodeReview: parameter spec of AxisReview (Reviews → AxisReview/ReviewSpec): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
flow: ok (52 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: CodeReview, 7 steps to reported, 0 answers (fixtures/smoke-params.json)
  CodeReview/Reviews spawns AxisReview per item of vars.specSource != "" && "spec.md" in files ? ["standards", "spec"] : ["standards"]: answered for 2 items
  CodeReview/Reviews spawns AxisReview per item of vars.specSource != "" && "spec.md" in files ? ["standards", "spec"] : ["standards"]: answered for 2 items
FAIL       smoke (SpecSource/FindSpec: no state of that name in the library;route SpecSource/FindSpec:found: not found)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
