# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (3050 lines) into 51 files (20687 lines). 38 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Duty, Incident, Investigation, Repair
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Duty 62 pairs, 33 covering routes; Incident 27 pairs, 12 covering routes; Investigation 5 pairs, 3 covering routes; Repair 4 pairs, 2 covering routes; 8 ms)
cases: ok (33 table leaves, 5903 cases, 40 from cases.json; 283 ms)
  paths-needed: 32 crossings, 20 covered, 12 no path checks; keep 2 of 37 paths: duty-note-noted-twice, duty-post-public-not-posted-twice
  NEEDED      Duty: var experts (Delegate → Investigate, GatherFindings): no path checks it where it is used
  NEEDED      Duty: var task (Delegate → Investigate): no path checks it where it is used
  NEEDED      Duty: var actions (Tell → Act, GatherResults): no path checks it where it is used
  NEEDED      Duty: parameter service of Investigation (Investigate → Investigation/Analyse, Investigation/Publish): no path checks it where it is used
  NEEDED      Duty: parameter task of Investigation (Investigate → Investigation/Analyse): no path checks it where it is used
  NEEDED      Duty: parameter incident of Investigation (Investigate → Investigation/Analyse): no path checks it where it is used
  NEEDED      Duty: parameter severity of Investigation (Investigate → Investigation/Analyse): no path checks it where it is used
  NEEDED      Duty: parameter action of Repair (Act → Repair/CarryOut, Repair/Publish): no path checks it where it is used
  NEEDED      Duty: parameter incident of Repair (Act → Repair/CarryOut): no path checks it where it is used
  NEEDED      Duty: parameter severity of Repair (Act → Repair/CarryOut): no path checks it where it is used
  NEEDED      Investigation: var report (Analyse → Publish): no path checks it where it is used
  NEEDED      Repair: var result (CarryOut → Publish): no path checks it where it is used
  branches: 5 decision branches, 5 taken by a path
PASS       cancelled (cancelled)
PASS       duty-decide-investigate-twice (over)
PASS       duty-decide-public-unanswered (over)
PASS       duty-decide-public-unsure (over)
PASS       duty-decide-split-twice (over)
PASS       duty-decide-undecided-twice (over)
PASS       duty-delegate-delegated (over)
PASS       duty-mobilise-mobilise-left (over)
PASS       duty-mobilise-notified-twice (over)
PASS       duty-mobilise-paged-twice (over)
PASS       duty-note-noted-twice (over)
PASS       duty-note-notes-left (over)
PASS       duty-post-public-not-posted-twice (over)
PASS       duty-post-public-posted-twice (over)
PASS       duty-post-roles-already (over)
PASS       duty-post-roles-roles-not-posted (over)
PASS       duty-post-update-not-updated (over)
PASS       duty-start-bot-asked-once (over)
PASS       duty-start-bot-bot-not-started (over)
PASS       duty-tell-not-told-twice (over)
PASS       duty-tell-told (over)
PASS       duty-until-next-update-update-now-twice (over)
PASS       duty-until-next-update-updates-left (over)
PASS       duty-watch-watch-left (over)
PASS       ensure-wrap-up-sent-back (over)
PASS       ensure-wrap-up-unconfirmed (over)
PASS       follow-ups-not-named (over)
PASS       investigation-analyse-no-report (over)
PASS       investigation-analyse-still-investigating (over)
PASS       over (over)
PASS       page-ic-not-paged (over)
PASS       page-ic-paged (over)
PASS       public-wrap-up-not-wrapped-up (over)
PASS       public-wrap-up-nothing-announced (over)
PASS       repair-carry-out-not-done (over)
PASS       take-command-not-taken (over)
AMBIGUOUS  over: its checks also pass on duty-note-notes-left, duty-start-bot-asked-once, duty-start-bot-bot-not-started, duty-until-next-update-updates-left, duty-watch-watch-left (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Duty: 16 of 62 pair(s) no path's trace takes, each on a covering route: Command/Delegate:reask, Severity/DecidePublic:reask, Updates/PostUpdate:reask, Mobilise:reask, Notes/PostRoles:reask, Command/Investigate:childFailed, Command/Decide:reask, Severity/PostPublic:reask, Severity/Watch:reask, Updates/UntilNextUpdate:deadlinePassed, Updates/UntilNextUpdate:reask, Notes/StartBot:reask …
  unproved  Incident: 6 of 27 pair(s) no path's trace takes, each on a covering route: Join:reask, TakeCommand:deadlinePassed, PageIc:reask, Respond:childFailed, TakeCommandLate:noAnswer, CloseOut/FollowUps:reask
  unproved  Investigation: 1 of 5 pair(s) no path's trace takes, each on a covering route: Analyse:reask
  unproved  Repair: 1 of 4 pair(s) no path's trace takes, each on a covering route: CarryOut:reask
(the paths a deadline ends, the timers shortened:)
PASS       duty-until-next-update-deadline-passed-late (over)
PASS       take-command-late-no-answer (over)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `take-command-late-no-answer`, `duty-until-next-update-deadline-passed-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/Join: notJoined → the end cancelled: sent as cancelled
EVENT   Incident/Record: recorded → the end over: sent as over
```

## Acceptance criteria nothing proves

- `Investigation`: The expert suggests and does not act.

## Review

The library was not reviewed.

## Findings

- unchecked `needed:Duty`: var experts (Delegate → Investigate, GatherFindings): no path checks it where it is used
- unchecked `needed:Duty`: var task (Delegate → Investigate): no path checks it where it is used
- unchecked `needed:Duty`: var actions (Tell → Act, GatherResults): no path checks it where it is used
- unchecked `needed:Duty`: parameter service of Investigation (Investigate → Investigation/Analyse, Investigation/Publish): no path checks it where it is used
- unchecked `needed:Duty`: parameter task of Investigation (Investigate → Investigation/Analyse): no path checks it where it is used
- unchecked `needed:Duty`: parameter incident of Investigation (Investigate → Investigation/Analyse): no path checks it where it is used
- unchecked `needed:Duty`: parameter severity of Investigation (Investigate → Investigation/Analyse): no path checks it where it is used
- unchecked `needed:Duty`: parameter action of Repair (Act → Repair/CarryOut, Repair/Publish): no path checks it where it is used
- unchecked `needed:Duty`: parameter incident of Repair (Act → Repair/CarryOut): no path checks it where it is used
- unchecked `needed:Duty`: parameter severity of Repair (Act → Repair/CarryOut): no path checks it where it is used
- unchecked `needed:Investigation`: var report (Analyse → Publish): no path checks it where it is used
- unchecked `needed:Repair`: var result (CarryOut → Publish): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `over` | `over` | the shortest route to the end `over` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `page-ic-paged` | `over` | `PageIc` sends `paged` back to `TakeCommand` once |
| `page-ic-not-paged` | `over` | `PageIc` sends `notPaged` back to `TakeCommand` once |
| `ensure-wrap-up-sent-back` | `over` | `EnsureWrapUp` sends `sentBack` back to `PublicWrapUp` twice, the second round with the same answers |
| `take-command-late-no-answer` | `over` | `TakeCommandLate` sends `noAnswer` back to `PageIc` once |
| `take-command-not-taken` | `over` | `TakeCommand` sends `notTaken`, declined |
| `follow-ups-not-named` | `over` | `FollowUps` sends `notNamed`, declined |
| `public-wrap-up-nothing-announced` | `over` | `PublicWrapUp` sends `nothingAnnounced` |
| `public-wrap-up-not-wrapped-up` | `over` | `PublicWrapUp` sends `notWrappedUp`, declined |
| `ensure-wrap-up-unconfirmed` | `over` | `EnsureWrapUp` sends `unconfirmed`, declined |
| `duty-decide-investigate-twice` | `over` | one Duty: `Decide` sends `investigate` back to `Delegate` twice, on the route of `over` |
| `duty-decide-split-twice` | `over` | one Duty: `Decide` sends `split` back to `Delegate` twice, on the route of `over` |
| `duty-decide-undecided-twice` | `over` | one Duty: `Decide` sends `undecided` back to `Delegate` twice, on the route of `over` |
| `duty-tell-not-told-twice` | `over` | one Duty: `Tell` sends `notTold` back to `Decide` twice, on the route of `over` |
| `duty-post-public-posted-twice` | `over` | one Duty: `PostPublic` sends `posted` back to `Watch` twice, on the route of `over` |
| `duty-post-public-not-posted-twice` | `over` | one Duty: `PostPublic` sends `notPosted` back to `Watch` twice, on the route of `over` |
| `duty-note-noted-twice` | `over` | one Duty: `Note` sends `noted` back to `Note` twice, on the route of `over` |
| `duty-until-next-update-update-now-twice` | `over` | one Duty: `UntilNextUpdate` sends `updateNow` back to `PostUpdate` twice, on the route of `over` |
| `duty-mobilise-notified-twice` | `over` | one Duty: `Mobilise` sends `notified` back to `Mobilise` twice, on the route of `over` |
| `duty-mobilise-paged-twice` | `over` | one Duty: `Mobilise` sends `paged` back to `Mobilise` twice, on the route of `over` |
| `duty-delegate-delegated` | `over` | one Duty: `Delegate` sends `delegated`, on the route of `over` |
| `duty-tell-told` | `over` | one Duty: `Tell` sends `told`, on the route of `over` |
| `duty-watch-watch-left` | `over` | one Duty: `Watch` sends `watchLeft`, on the route of `over` |
| `duty-decide-public-unsure` | `over` | one Duty: `DecidePublic` sends `unsure`, on the route of `over` |
| `duty-decide-public-unanswered` | `over` | one Duty: `DecidePublic` sends `unanswered`, on the route of `over` |
| `duty-post-roles-already` | `over` | one Duty: `PostRoles` sends `already`, on the route of `over` |
| `duty-post-roles-roles-not-posted` | `over` | one Duty: `PostRoles` sends `rolesNotPosted`, on the route of `over` |
| `duty-start-bot-asked-once` | `over` | one Duty: `StartBot` sends `askedOnce`, on the route of `over` |
| `duty-start-bot-bot-not-started` | `over` | one Duty: `StartBot` sends `botNotStarted`, on the route of `over` |
| `duty-note-notes-left` | `over` | one Duty: `Note` sends `notesLeft`, on the route of `over` |
| `duty-post-update-not-updated` | `over` | one Duty: `PostUpdate` sends `notUpdated`, on the route of `over` |
| `duty-until-next-update-updates-left` | `over` | one Duty: `UntilNextUpdate` sends `updatesLeft`, on the route of `over` |
| `duty-until-next-update-deadline-passed-late` | `over` | one Duty: `UntilNextUpdate`'s deadline passes, on the route of `over` |
| `duty-mobilise-mobilise-left` | `over` | one Duty: `Mobilise` sends `mobiliseLeft`, on the route of `over` |
| `investigation-analyse-still-investigating` | `over` | one Investigation: `Analyse` sends `stillInvestigating`, on the route of `over` |
| `investigation-analyse-no-report` | `over` | one Investigation: `Analyse` sends `noReport`, on the route of `over` |
| `repair-carry-out-not-done` | `over` | one Repair: `CarryOut` sends `notDone`, on the route of `over` |
| `ensure-wrap-up-sent-back-asked-again` | `over` | `EnsureWrapUp` sends `sentBack` back to `PublicWrapUp` twice, the second round with the same answers; asked again first (a needed answer left blank): `TakeCommand`, `PublicWrapUp`, `EnsureWrapUp` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
ensure-wrap-up-sent-back-asked-again: FAIL       ensure-wrap-up-sent-back-asked-again (forms publicWrapUp#2: nothing containing "The incident is resolved; checkout works again.";forms publicWrapUp#2: nothing containing "Sent back by the Incident Commander: Please change the part named here.")
```

Notes:
- path duty-watch-escalated-twice dropped: not realizable by the generated data (Respond: Duty never sends Watch:escalated (Which:severity > DecidePublic:hold > Watch:escalated > DecidePublic:hold > Watch ends reask))
- path duty-until-next-update-late-update-due-twice dropped: not realizable by the generated data (Respond: Duty never sends UntilNextUpdateLate:updateDue)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `noCommander` | What happens when nobody takes command after the page? | Page again. The response does not stop: keep paging until an Incident Commander takes command. This is practice; the text only says "Never hesitate to page the IC." | fact | Incident/TakeCommand: notTaken and noAnswer (after 5 minutes) lead to PageIc; Incident/PageIc: notPaged leads back to TakeCommand, never to an end. |
| `publicMoments` | When does the Incident Commander decide on a public announcement? | Also when they take command, and again each time the Deputy reports an escalation, because otherwise an incident that never escalates would never get a public-announcement decision. | assume | Duty/Severity starts with DecidePublic as soon as command is taken; Watch.escalated leads to it again. |
| `noAnnouncementDecision` | What happens when the Incident Commander gives no decision on a public announcement? | It is announced, as when in doubt, because a missing decision is closest to being unsure and the text says "If you are unsure, then announce publicly". | assume | Duty/DecidePublic: unanswered leads to PostPublic. |
| `wrapUpWhenSilent` | Is a public wrap-up needed when nothing was announced publicly? | No. The Customer Liaison says that nothing was announced, because wrapping up publicly only makes sense for an incident that was announced publicly. | assume | Incident/PublicWrapUp: nothingAnnounced. |
| `subTeams` | What does splitting off sub-teams change in the response? | The Incident Commander delegates the next investigation to the sub-teams and remains the only commander. In practice each sub-team may have a lead who reports to the IC, which keeps the span of control small without splitting command. | assume | Duty/Decide: split leads to Delegate, where the Incident Commander names the sub-teams; each reports back through Investigation. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Forms go to the role of subject matter expert, not to the one expert of a service; the service stands in the form.: The model addresses roles, not particular people. (source: "delegate actions to relevant service experts")
- Each duty holder says for themselves that they heard the call is over; the run does not end their duty when the Incident Commander announces it.: Children running at the same time cannot stop each other; everybody hears the announcement on the call. (source: "announce that the incident is over and that the call is ending")

## Assumptions and ambiguities

- The Incident Commanders are paged again when nobody took command within 5 minutes.: The owner says to keep paging until someone takes command; neither they nor the text gives the time between pages. (source: "Never hesitate to page the IC")
- People page, post and start the bot themselves, in Slack, PagerDuty and on the status page; the run asks them and records what they did.: The text gives every one of these acts to a person. (source: "Manually page them via Slack")
- Talk on the call and in the chat is not recorded message by message; the rules for it stand in the form for joining.: The text asks for conduct there, with no result anything depends on. (source: "keep the discussion relevant to the problem at hand")
- Instructions of the Incident Commander outside the acts named here are followed on the call; each form reminds of them.: The text names no kind of instruction beyond these acts. (source: "Follow instructions from the Incident Commander")
- Severity levels run from SEV-1, the most severe, to SEV-5.: The text names SEV-1 and SEV-2 only. (source: "SEV-1 Stakeholders")
- An observer who finds no Incident Commander may page one too.: The text says never to hesitate to page. (source: "Never hesitate to page the IC")

## Out of scope

- The steps from After an Incident: They follow the end of this process; incident.md is what they start from. (source: "Once the call is over, you can start to follow the steps from [After an Incident]")
- The links to the call and the chat: The text leaves them out. (source: "see links above")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 3050 lines of JSON; 4 process(es), 33 leaves (0 agent), 42 states with composites;
- library: 51 generated files, 20687 lines; 39 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_participant as participant
  actor role_incident_commander as incident commander
  actor role_deputy as deputy
  participant Duty as Duty
  participant Investigation as Investigation
  actor role_subject_matter_expert as subject matter expert
  participant Shared as Run's shared data
  participant Repair as Repair
  actor role_customer_liaison as customer liaison
  actor role_internal_liaison as internal liaison
  actor role_scribe as scribe
  Incident->>role_participant: Join: asks join
  role_participant-->>Incident: answers join
  Incident->>role_incident_commander: TakeCommand: asks takeCommand (or deputy)
  role_incident_commander-->>Incident: answers takeCommand
  Incident->>role_participant: PageIc: asks pageIc
  role_participant-->>Incident: answers pageIc
  loop each item of vars.duties
    Incident->>+Duty: Respond spawns Duty (duty, incident, severity, commander, deputy, scribe)
      Note over Duty: Command
      Duty->>role_incident_commander: Delegate: asks delegate
      role_incident_commander-->>Duty: answers delegate
      loop each item of vars.experts
        Duty->>+Investigation: Investigate spawns Investigation (service, task, incident, severity)
          Investigation->>role_subject_matter_expert: Analyse: asks analyse
          role_subject_matter_expert-->>Investigation: answers analyse
          Investigation->>Shared: Publish writes findings/*.md
          Note over Investigation: again: Analyse —stillInvestigating→ Publish
          Note over Investigation: again: Analyse —noReport→ Publish
        Investigation-->>-Duty: reported (Investigate joins)
      end
      Duty->>role_incident_commander: Decide: asks decide
      role_incident_commander-->>Duty: answers decide
      Shared-->>Duty: GatherFindings reads findings/*.md
      Duty->>role_incident_commander: Tell: asks tell
      role_incident_commander-->>Duty: answers tell
      loop each item of vars.actions
        Duty->>+Repair: Act spawns Repair (action, incident, severity)
          Repair->>role_subject_matter_expert: CarryOut: asks carryOut
          role_subject_matter_expert-->>Repair: answers carryOut
          Repair->>Shared: Publish writes results/*.md
          Note over Repair: again: CarryOut —notDone→ Publish
        Repair-->>-Duty: answered (Act joins)
      end
      Shared-->>Duty: GatherResults reads results/*.md
      Note over Duty: again: Decide —investigate→ Delegate
      Note over Duty: again: Decide —split→ Delegate
      Note over Duty: again: Decide —undecided→ Delegate
      Note over Duty: again: GatherFindings —findingsGathered→ Decide
      Note over Duty: again: Tell —notTold→ Decide
      Note over Duty: again: GatherResults —resultsGathered→ Decide
      Note over Duty: Severity
      Duty->>role_incident_commander: DecidePublic: asks decidePublic
      role_incident_commander-->>Duty: answers decidePublic
      Duty->>role_customer_liaison: PostPublic: asks postPublic
      role_customer_liaison-->>Duty: answers postPublic
      Duty->>role_deputy: Watch: asks watch
      role_deputy-->>Duty: answers watch
      Note over Duty: again: DecidePublic —unsure→ PostPublic
      Note over Duty: again: DecidePublic —unanswered→ PostPublic
      Note over Duty: again: PostPublic —posted→ Watch
      Note over Duty: again: PostPublic —notPosted→ Watch
      Note over Duty: again: Watch —escalated→ DecidePublic
      Note over Duty: Updates
      Duty->>role_internal_liaison: PostUpdate: asks postUpdate
      role_internal_liaison-->>Duty: answers postUpdate
      Duty->>role_internal_liaison: UntilNextUpdate: asks untilNextUpdate
      role_internal_liaison-->>Duty: answers untilNextUpdate
      Note over Duty: again: PostUpdate —notUpdated→ UntilNextUpdate
      Note over Duty: again: UntilNextUpdate —updateNow→ PostUpdate
      Note over Duty: again: UntilNextUpdateLate —updateDue→ PostUpdate
      Duty->>role_internal_liaison: Mobilise: asks mobilise
      role_internal_liaison-->>Duty: answers mobilise
      Note over Duty: Notes
      Duty->>role_scribe: PostRoles: asks postRoles
      role_scribe-->>Duty: answers postRoles
      Duty->>role_scribe: StartBot: asks startBot
      role_scribe-->>Duty: answers startBot
      Duty->>role_scribe: Note: asks note
      role_scribe-->>Duty: answers note
      Note over Duty: again: PostRoles —already→ StartBot
      Note over Duty: again: PostRoles —rolesNotPosted→ StartBot
      Note over Duty: again: StartBot —askedOnce→ Note
      Note over Duty: again: StartBot —botNotStarted→ Note
      Duty->>Shared: HandBack writes record/*.md
      Note over Duty: again: Severity —callOver→ HandBack
      Note over Duty: again: Severity —watchLeft→ HandBack
      Note over Duty: again: Updates —updatesOver→ HandBack
      Note over Duty: again: Updates —updatesLeft→ HandBack
      Note over Duty: again: Mobilise —mobiliseOver→ HandBack
      Note over Duty: again: Mobilise —mobiliseLeft→ HandBack
      Note over Duty: again: Notes —noteCallOver→ HandBack
      Note over Duty: again: Notes —notesLeft→ HandBack
    Duty-->>-Incident: childFailed | dutyDone (Respond joins)
  end
  Note over Incident: CloseOut
  Shared-->>Incident: Gather reads record/*.md
  Incident->>role_incident_commander: FollowUps: asks followUps
  role_incident_commander-->>Incident: answers followUps
  Incident->>role_customer_liaison: PublicWrapUp: asks publicWrapUp
  role_customer_liaison-->>Incident: answers publicWrapUp
  Incident->>role_incident_commander: EnsureWrapUp: asks ensureWrapUp
  role_incident_commander-->>Incident: answers ensureWrapUp
  Note over Incident: again: FollowUps —notNamed→ PublicWrapUp
  Note over Incident: again: PublicWrapUp —nothingAnnounced→ EnsureWrapUp
  Note over Incident: again: PublicWrapUp —notWrappedUp→ EnsureWrapUp
  Note over Incident: again: EnsureWrapUp —sentBack→ PublicWrapUp
  Note over Incident: again: TakeCommand —notTaken→ PageIc
  Note over Incident: again: PageIc —paged→ TakeCommand
  Note over Incident: again: PageIc —notPaged→ TakeCommand
  Note over Incident: again: TakeCommandLate —noAnswer→ PageIc
  Note over Incident: again: CloseOut —unconfirmed→ Record
```

