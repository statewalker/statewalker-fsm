# RESULT: to-tickets → `ToTickets`

One root process, ten leaves, no process code. It validates strictly, all seven ends are proved, the
smoke run ends on `published`, and the real-agent run ends on `published`, but **that run used a chart
with one addition**: a 30-minute leaf timeout on the four agent states (see "Real agent").

## Checks (`logs/check/summary.txt`, last run, on the delivered chart)

```
routes: ok (ToTickets 33 pairs, 14 covering routes; 4 ms)
cases: ok (10 table leaves, 2520 cases, 22 from cases.json; 266 ms)
dataflow: ok (every required read written on every route into its reader)
proof: ToTickets 7/7 ends reached by events the rules send (logs/check/proof.md)
smoke: paths/smoke.json generated: ToTickets to `published` through 7 steps, 1 answers
PASS       smoke (published)
  unproved  ToTickets: 17 of 33 pair(s) no path's trace takes, … (full line in the file)
```

The 17 pairs are proved by the static layers and were not taken by a run's trace.

Runs: `validate --strict` 2; `check.sh` 9 (1 `--mapping`, 4 full, 2 dry runs of the real path, 2 with the real agent).

## Proof per end (`logs/check/proof.md`)

- `noSource`: CheckSetup:configured → ChooseSource:noSource
- `unconfigured`: CheckSetup:unconfigured
- `failed`: CheckSetup:configured → ChooseSource:referenced → Fetch:failed (engine)
- `checkFailed`: CheckSetup:configured → ChooseSource:referenced → Fetch:revise (engine) → Fetch:checkFailed (engine)
- `cancelled`: CheckSetup:configured → ChooseSource:conversationOnly → CheckExplored:nothingToExplore → Draft:drafted → Quiz:cancelled
- `published`: … → Draft:drafted → Quiz:approved → ChooseTracker:localFiles → WriteTicket:published
- `partlyPublished`: … → Quiz:approved → ChooseTracker:issueTracker → Publish:partlyPublished

## Sequence (`logs/check/sequence.md`)

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  ToTickets->>ToTickets_agent: Fetch (reference.md, project, reference, repo, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: reference.md, Fetch_rounds, sourceIssue, status
  ToTickets->>ToTickets_agent: Explore (codebase.md, conversation, repo)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>ToTickets_agent: Draft (conversation, feedback, repo, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, tickets
  ToTickets->>Person: Quiz: asks breakdown
  Person-->>ToTickets: answers breakdown
  ToTickets->>ToTickets_agent: Publish (applyLabel, nativeBlocking, project, readyLabel, sourceIssue, tickets, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: Publish_rounds, published
  Note over ToTickets: again: Fetch —fetched→ CheckExplored
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Explore —checkFailed→ Draft
  Note over ToTickets: again: Explore —failed→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```

## Real agent (`paths/real-github.json`)

`logs/check/summary-claude-real-github.txt`:

```
PASS       real-github (published)
  agent    agent.Draft.1.json: claude
  agent    agent.Draft.2.json: claude
  agent    agent.Explore.1.json: claude
  agent    agent.Fetch.1.json: claude
  agent    agent.Publish.1.json: claude
```

- **First attempt: stopped, not failed.** `check.sh` ended it in `Explore` as `waits on nothing` while
  the agent was working. `trace.mjs` (line 282) counts a job as running when its status is `pending`,
  `blocked` or `running`; the engine writes `started`. An agent quiet for six seconds is stopped.
- **Second attempt: `published`.** The same check passes over a leaf with a `timeout`, so I added
  `"timeout": "30m"` to the four agent states for this run, then took it out again. The chart that ran is
  `workaround-real/process.fsm.json`; the four added lines are its only difference. The delivered chart
  has not itself been through a complete real run.
- **Loop**: the user's answer "Make sure the Loan Period ticket waits only for the tickets it cannot
  start without" changed ticket 3 from blocked by 1 and 2 to blocked by 2 only. No check sent an agent back.
- **What the tracker holds**: issues #8, #9 and #10, created in order, each labelled `ready-for-agent` and
  a sub-issue of #7; #10 natively blocked by #9. Bodies follow the template, without `## Blocked by`
  since the edges are native. Issue #7 has no edit, comment or state change.
- **What the files show**: `reference.md` has the full body and both comments; `codebase.md` has its four
  sections, with ADR 1 (UTC) and the glossary, and both carried into the tickets.
- **Different from the stand-in**: the stand-in's `Draft` first returns a one-layer slice and is sent back;
  the real one passed at once.
- **The fake showing through**: in the first attempt the fake `gh` refused a compound `--jq` expression the
  real tool accepts; the agent read the JSON instead.
- Not run by a real agent: the local-files branch, text edges, a wide refactor, a partial publish.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| codebase | `repo` | `fixtures/repos/library` (plain folder: I was told not to use git, so no `git init`) |
| tracker | `tracker`, `project` | `fixtures/bin/gh` over `fixtures/.server/`; `setup.sh` tries it before each run |
| tracker doc | `trackerDoc` | `fixtures/docs/issue-tracker.md` |
| reference | `reference` | issue 7 in the fake tracker |

Linked documents I lacked: the tracker doc (a parameter, since `Fetch` and `Publish` work from it) and the
skill `/setup-matt-pocock-skills` (context: the process only tells the user to run it).

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| tracker and labels "should have been provided … If not, tell the user to run" the setup | end `unconfigured` with `notice.md`; a real tracker without `project` counts as not configured | nothing can be published without them |
| "Use the platform's native blocking relationship where it has one", without saying how that is known | `nativeBlocking`, default true | GitHub and Linear, the two it names, both have one |
| "unless instructed otherwise" (the label) | `applyLabel`, default true | an instruction of the caller; local files always say `ready-for-agent`, as the template does |
| nothing on an empty conversation or a reference that is not found | end `noSource`, `status` naming which | drafting from nothing, or silently ignoring what the user passed, is worse |
| exploring is "(optional)" | a failed exploration goes on to `Draft`, which then looks at the code itself | the step is not required; the user is not told it failed |
| "a COMPLETE path through every layer" | the rule asks for two layers or more | no table knows a project's layers; the prompt asks for all of them |
| nothing on a user who stops | end `cancelled`, nothing published | no end of the source fits |
| nothing on a tracker refusing part of the work | end `partlyPublished`, `published` naming what exists | the effects cannot be undone safely |
| no bounds on the agents' corrections | three rounds for `Draft`, two for the others; the user's loop is unbounded | "Iterate until the user approves" |
| actors not named | roles `user`, `agent`, `issue tracker` | "ask the user"; the rest is the skill's agent |

No question went to the owner: each open point had a reading the source favours.

Two sentences deciding one case: "vertical slices" and "wide refactors are the exception". The exception
wins for `expand`, `migrate`, `contract` and `verify` tickets (case "wide refactor" in `cases.json`).

## Departures and narrowings

- **Local files stay in the run's folder.** `WriteTicket` writes `.scratch/<feature>/issues/<NN>-<slug>.md`
  as outputs at the source's relative path; a table cannot write into the user's project, so a host must copy them.
- **"Sized to fit in a single fresh context window"** is asked in the prompt and put to the user, not checked.
- **"Avoid file paths or code snippets"** is in the prompt only: it is a soft rule.
- **Trackers**: only GitHub was tried. Another one relies on its tracker doc.
- "Work the frontier" is out of scope: it is how tickets are worked after publishing.

## Contested findings

None left: the last run prints no finding.
