# RESULT

`ToTickets` turns a plan (the conversation, or a spec, issue or URL) into tracer-bullet tickets, has the user approve them, and publishes them: one file per ticket (child `TicketFile`), or one issue per ticket on a real tracker. Every leaf is an events table; there is no trigger or handler code.

## State of the work

| check | result |
| --- | --- |
| `validate --strict` | `valid: TicketFile, ToTickets`, no warning |
| `check.sh --routes --cases` | `routes: ok`, `cases: ok` (51 hand cases in `processes/cases.json`) |
| `check.sh --mapping` | `MAPPING.md: ok` |
| the shell's smoke path, generated in a scratch copy | PASS (`published`) |
| nine paths of my own, in a scratch copy, not kept here | PASS: see below |
| a real agent (step 5b) | not run |

By hand: 7 validate runs, 6 runs of the routes and cases layers, 2 of the mapping lint, 4 full check runs in scratch copies.

The nine paths, all with scripted stand-ins: local files with an approval refused, then a merge, then approval (3 files written, checked against the template); a GitHub issue as source; a tracker that refuses; a record that stays wrong; a wide refactor on an integration branch; no setup; no plan; an unreadable reference; a declined quiz. They showed one defect, now fixed: the reopened quiz repeated the user's own words. No run took the `revise`, `checkFailed` and `failed` exits of `Fetch`, `Explore` and `Draft`, the `failed` exit of `PublishIssues`, or the `fileMissing` and `childFailed` exits of `WriteTickets`: the routes layer covers them.

`fixtures/smoke-params.json` describes a plan in the conversation, a codebase already explored and a GitHub tracker, because the shell takes the chart's first covering route and that is the one. On that route the first record of the issues misses a blocker and is corrected once, so the stand-in does that too. The local files are therefore not on the smoke path.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the project's repository | `repo` | `fixtures/repo`: a small project with a glossary, an ADR, a spec and a passing test |
| the reference | `reference` | `fixtures/repo/docs/specs/saved-searches.md`; issue `#42` only in the stand-in rows |
| the issue tracker | `tracker` | none: only stand-in rows of `PublishIssues` |
| the tracker doc and the label vocabulary, which `/setup-matt-pocock-skills` makes | `tracker.doc`, `labels` | none: the source does not include them |

## Departures (what a table cannot do)

- **Local ticket files go to the run's shared data**, at the source's path `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, not into the project's folder: a table writes only the run's own files. Someone copies them into the project.
- **"Do NOT close or modify any parent issue"** is an instruction in the prompt. No rule can see the parent issue.
- **The record of issues is the agent's own**: the rule checks that it is complete and consistent with the approved tickets, not the tracker itself.
- These stay in prompts, with no rule: the size of a slice (the user judges it in the quiz), the glossary and the ADRs, no file paths or snippets, green CI between batches, and that `source.md` holds the full text.
- The rule "a slice passes through every layer" compares lists the agent returns; it cannot see whether the slice really does.

## Decisions on what the source leaves open

I asked the owner nothing: each point below has an ordinary answer.

| point | decision |
| --- | --- |
| nothing given, or an unreadable reference | the end `noPlan`, told in `report.md`. An unreadable reference ends there even when the conversation holds text, since the user asked for that reference |
| a reference and a conversation | both are read |
| "optional" exploration against "if you have not already explored, do so" | explored unless `codebaseExplored` is true |
| which part of the setup is needed | the tracker's kind and the label for `ready-for-agent`; for a real tracker also its project, its doc and whether it has native blocking |
| "unless instructed otherwise" (the label) | the parameter `labelInstead`: another label, or `none`. Local files always carry the template's status `ready-for-agent` |
| the user declines the quiz | the end `cancelled`; nothing is published |
| approving while an answer asks for a change | the quiz is asked again. A text typed beside an approval with three good answers is not read; the form says so |
| rounds of the quiz | no limit: "until the user approves" |
| rounds of the agent's checks | three attempts; for the record of issues one correction, reading only |
| a publication that stops part way | the end `incomplete`: `report.md` lists what is recorded as published and what is not, and asks to check the tracker first |
| the integration branch | every ticket that carries the branch blocks the final `verify` ticket |
| "Work the frontier" | the process ends at publication; `report.md` names the tickets that can start now |
| the roles `user`, `agent` | `(assumed)`: "the user" is the source's word, the agent is the one that runs the skill |

A user who asks for something the source forbids, such as a slice of one layer, sends `Draft` against its own check: after three attempts the run ends on `checkFailed`.

## Next step

Step 5b would take the path `real-local-merge`: the spec in `fixtures/repo`, local files, and a quiz that asks for a merge, then approves. It needs no fake tracker. A second path, `real-github`, first needs a fake `gh` in `fixtures/bin/` and a tracker doc; until it has run, `PublishIssues` is untested against any tracker.

## Sequence

The diagram does not show that `Explore` and `Draft` read `source.md`, and `Draft` also `codebase.md`: the tool leaves out optional file inputs.

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Fetch (source.md, reference, repo, tracker)
  ToTickets_agent-->>ToTickets: source.md, Fetch_rounds, kind, parentIssue, readProblem
  ToTickets->>ToTickets_agent: Draft (conversation, feedback, repo, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, layers, tickets
  ToTickets->>ToTickets_agent: Explore (codebase.md, conversation, repo)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>Person: Quiz: asks breakdown
  Person-->>ToTickets: answers breakdown
  loop each item of vars.tickets.sortBy("number")
    ToTickets->>+TicketFile: WriteTickets spawns TicketFile (feature, number, title, build, blockedBy, criteria)
      TicketFile->>Shared: WriteFile writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteTickets joins)
  end
  ToTickets->>ToTickets_agent: PublishIssues (label, parentIssue, tickets, tracker)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues, problem
  Shared-->>ToTickets: TellShortfall reads .scratch/*/issues/*-*.md
  Note over ToTickets: again: Fetch —fetched→ CheckExplored
  Note over ToTickets: again: Fetch —unreadable→ TellNoPlan
  Note over ToTickets: again: Explore —mapped→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  Note over ToTickets: again: WriteTickets —childFailed→ TellShortfall
  Note over ToTickets: again: PublishIssues —created→ TellPublished
  Note over ToTickets: again: PublishIssues —stopped→ TellShortfall
  Note over ToTickets: again: PublishIssues —checkFailed→ TellShortfall
  Note over ToTickets: again: PublishIssues —failed→ TellShortfall
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: TicketFile, ToTickets

## layers (check.sh --routes --cases --paths-needed)
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 38 pairs, 17 covering routes; 5 ms)
cases: ok (15 table leaves, 4135 cases, 51 from cases.json; 284 ms)
  paths-needed: 17 crossings, 0 covered, 17 no path checks; keep 0 of 0 paths: 
  NEEDED      ToTickets: var tracksLocally (CheckSetup → ChooseTracker, TellPublished, TellShortfall): no path checks it where it is used
  NEEDED      ToTickets: var label (CheckSetup → PublishIssues): no path checks it where it is used
  NEEDED      ToTickets: var parentIssue (FindPlan, Fetch → PublishIssues): no path checks it where it is used
  NEEDED      ToTickets: var readProblem (Fetch → TellNoPlan): no path checks it where it is used
  NEEDED      ToTickets: var feature (Draft → Quiz, WriteTickets, TellPublished, TellShortfall): no path checks it where it is used
  NEEDED      ToTickets: var tickets (Draft → Quiz, WriteTickets, PublishIssues, TellPublished, TellShortfall): no path checks it where it is used
  NEEDED      ToTickets: var feedback (Quiz → Draft): no path checks it where it is used
  NEEDED      ToTickets: var issues (PublishIssues → TellPublished, TellShortfall): no path checks it where it is used
  NEEDED      ToTickets: var problem (PublishIssues → TellShortfall): no path checks it where it is used
  NEEDED      ToTickets: file source.md (Fetch → Draft): no path checks it where it is used
  NEEDED      ToTickets: file codebase.md (Explore → Draft): no path checks it where it is used
  NEEDED      ToTickets: parameter feature of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter number of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter title of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter build of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter blockedBy of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter criteria of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
flow: ok (41 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: ToTickets, 9 steps to published, 1 answers (fixtures/smoke-params.json)
PASS       smoke (published)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
