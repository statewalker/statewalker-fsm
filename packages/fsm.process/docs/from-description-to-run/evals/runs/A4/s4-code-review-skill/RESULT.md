# RESULT: the code-review skill as a process library

`processes/CodeReview` (the root) pins the fixed point, finds the spec and the standards files, runs one `AxisReview` child per axis in parallel, and puts the two reports side by side in `review.md`. Every leaf is an events table; the library has no code but the fixed stand-in player.

## Checks

The last full check (`logs/15-check.txt`, `logs/check/summary.txt`, without its "not generated" lines):

```text
validate: ok; build: ok
routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 28 pairs, 10 covering routes)
cases: ok (13 table leaves, 6660 cases, 12 from cases.json)
shared static: ok, 0 warning(s)
dataflow: ok (every required read written on every route into its reader)
proof: AxisReview 3/3 ends; CodeReview 7/7 ends reached by events the rules send
PASS       gen-reported (reported)
PASS       gen-unconfigured (unconfigured)
PASS       gen-unpinned-1 (unpinned)
PASS       gen-unpinned-2 (unpinned)
PASS       own-badref (unpinned)
PASS       own-emptydiff (unpinned)
PASS       own-incomplete (incomplete)
PASS       own-located (reported)
PASS       own-nospec (reported)
PASS       own-notnamed (unpinned)
PASS       own-unconfigured (unconfigured)
PASS       smoke (reported)
AMBIGUOUS  gen-reported (its checks also pass on smoke), own-notnamed (on gen-unpinned-2)
unproved   3 of 11 and 10 of 28 pairs no path takes: failures, exhausted checks, send-backs, AskSpec:reask
```

- Sequence diagram: `logs/check/sequence.md`. Proof per end: `logs/check/proof.md`. Real run: `logs/check/summary-claude-real-issue.txt`.
- Validate runs by hand: 2 (step 2's included). Runs of `check.sh`: 14 (two `--mapping`, two `--static`, two scripted on named paths, two with the real agents, six full ones, two of them stopped by hand).

## Ends and loops

| end, loop | shown by |
| --- | --- |
| `reported`, both axes, spec from the issue | `smoke`, and `real-issue` with the real agents |
| `reported`, no spec ("no spec available") | `own-nospec` |
| `reported`, spec where the user says | `own-located` |
| `unconfigured` | `own-unconfigured` (`notice.md`) |
| `unpinned`: bad ref, empty diff, no point named | `own-badref`, `own-emptydiff`, `own-notnamed` (`status` differs) |
| `incomplete` | `own-incomplete` (`missing` is `["spec"]`) |
| `failed`, `checkFailed`, `childFailed` | `proof.md` only: the engine sends them, no rule of the library decides them. `checkFailed` was also reached by the first real run |
| loop: the user points to a spec (`AskSpec`, `FindSpec`) | `own-nospec` (nothing there, asked again), `own-located` (found) |
| loop: an agent's malformed output (`revise`) | `own-located` (`Pin`, `ReviewStandards`), `own-incomplete` (`ReviewSpec`, to its bound) |
| `revise` of `FindSpec`, `FindStandards` | `FindSpec` in the first real run; `FindStandards` by the proof only (same engine event, same bound) |

## The real run

`paths/real-issue.json`: no fixed point given, the user names `main`, the spec comes from the issue a commit closes.

1. First run: ended `checkFailed` at `FindSpec`. The agent had found the right spec on both calls, but had to return its reference twice and wrote it two ways ("issue #42", "#42"), and the rule compared them. The process was wrong: the rule now takes `specRef` from the one entry found. Log: `logs/10-real-issue-run1.txt`.
2. Second run: PASS, `reported`, no send-back at any state, about 45 s.

`review.md` reported the faults put in the fake, each on its axis: `console.log`, the missing JSDoc and the fractional cents under Standards, citing `CONTRIBUTING.md`; expiry never checked, codes stacking, no rounding and the loyalty points under Spec, with the spec line quoted. Beyond the stand-in, it also found a commit naming no issue and one judgement call (Speculative Generality). The summary line gives five findings and one worst issue per axis. Each reviewer's prompt showed only its own material: no `spec` for the standards reviewer, no `standards` for the spec reviewer.

Not run by a real agent: the branches where no spec is found, a bad ref, an empty diff.

## Outside resources

| resource | fake |
| --- | --- |
| the git repository (`repo`) | `fixtures/setup.sh` builds `repos/shop`: `main` and two commits on `discount-codes` |
| the issue tracker (`trackerDoc`) | `docs/agents/issue-tracker.md` in that repository, issues as files in `repos/tracker/`. A tracker with a CLI (`gh`, `glab`) was not tried |
| `/setup-matt-pocock-skills` | none: only named to the user |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| no tracker: "tell the user to run `/setup-matt-pocock-skills`" | the review stops there (`unconfigured`), even when a spec path was passed | a setup asked for first; the source states it before any step |
| "A bad ref or empty diff should fail here" | one end `unpinned`, `status` naming the cause; the user is not asked for another ref | "fail"; the next act is the same in both, start again from another point |
| nothing on a user who declines to name a point | `unpinned`, `status` notNamed | the source's own non-success end |
| nothing on a user who declines to say where the spec is | as "there isn't one" | the review can do without it |
| nothing on a place that holds no spec | asked again, without limit | the user can answer "none" at any time |
| the Spec sub-agent "will skip and report" against "skip the Spec sub-agent" | no Spec child starts; `Report` writes "no spec available" | the second sentence is about the spawn itself; case in `cases.json`, path `own-nospec` |
| "Quote the spec line for each finding", scope creep included | the closest line, else the words "not in the spec" | nothing in the spec asks for scope creep |
| "The path or fetched contents of the spec" | always the contents | one form for the reviewer, whatever the place |
| "verbatim or lightly cleaned" | verbatim | no agent touches the reports |
| nothing on a review that never passes its check | the other axis finishes, the root ends `incomplete` | half a review is not presented as a whole one; the finished axis stays in the run's shared data |
| nothing on retries | two calls for `Pin`, `FindSpec`, `FindStandards`, three for each reviewer | bounded, no person in the loop |
| roles | "assistant" (assumed) for the skill's own agent; "standards reviewer", "spec reviewer" for its two sub-agents | the source names only the user and the sub-agents |

Owner questions: none asked. Departures: none.

## Not checked by a rule

- "Under 400 words": in the prompts only.
- That a finding is true, and that a smell the repository endorses is left out: the agent's judgement.
- That `FindSpec` read every issue reference before going on: it records what it tried, but the rule cannot see what it left out.
- A heading of level 1 in a report: the prompt forbids it, the rule catches level 2 only, since quoted code often has lines starting with `# `.

## Contested findings and paths taken over

- `own-incomplete` replaces `walk-incomplete`: the generator sets the join's children itself, and no stand-in made a child end that way.
- `own-unconfigured`, `own-badref`, `own-notnamed`, `own-emptydiff` check each cause by its `status`, which the generated paths do not. The first also stands for the generated one, which one check lost: the shared generator ran past its time limit, and the fallback `walk-unconfigured` failed (it ended `reported`).
- `smoke.json` is taken over: once `own-badref` existed, the generator gave the success route that path's fixed point, `no-such-branch`, and the run ended `unpinned`. Its `repo` and `fixedPoint` are set by hand.
- `AMBIGUOUS` (two lines), contested: both pairs are the same route played twice, once generated and once by hand.
- `unproved`: failures and exhausted checks are the engine's events; each is on a covering route and proved in `proof.md`. `AskSpec:reask` has a case in `cases.json`.
