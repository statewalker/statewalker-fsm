# Analysis: New hire onboarding

Source: `source.md` ("New hire onboarding"). Scope: "from the signed offer to the end of their first week". One run = one new employee ("for every new employee"). Items marked *(assumed)* are readings, explained in Gaps. `[qN]` = settled by the owner's answer, see Answers.

## Cast

| Role | What it does | Source |
| --- | --- | --- |
| Hiring manager (**starts the run**) | fills in and completes the request; picks the other laptop or waits; reviews the welcome email; is told when it is sent without approval | "The hiring manager fills in the onboarding request"; "IT asks the manager to pick the other model or to wait"; "The manager reviews it" |
| People Ops | returns an incomplete request with a note; supplies the contract file; writes, revises and sends the welcome email; escalates; assigns a buddy; holds the follow-up; records a withdrawn offer `[q4]`; tells the teams of a cancellation `[q6]` | "Owner: People Operations"; "People Ops returns the request with a note"; "Payroll asks People Ops for it"; "People Ops writes the welcome email"; "People Ops escalates"; "People Ops assigns one" |
| IT | orders the laptop, creates the accounts, confirms with the asset tag, reports out of stock | "**IT** orders the laptop and creates the accounts (email, chat, code hosting)" |
| Facilities | prepares badge and desk, confirms with the desk number | "**Facilities** prepares the badge and the desk" |
| Payroll | registers the contract, asks for the file if absent, confirms | "**Payroll** registers the contract" |
| Head of People | moves the start date or cancels; is told when the escalation is closed because all teams confirmed `[q5]` | "either moves the start date (and the process continues with the new date) or cancels the onboarding" |
| Buddy | meets the new hire on day one | "the buddy (named by the manager in the request) meets the new hire" |
| New hire | receives the welcome email; answers the survey | "the new hire answers a short survey" |

IT, Facilities and Payroll are separate actors: "each owned by a different team". No role is `out of run`: every role acts inside the run, and no end hands work on. The source names no software agent; all roles are people.

## Data

| Value | Written by | Read by | Source |
| --- | --- | --- | --- |
| `newHireName`, `role`, `team`, `startDate`, `laptop` (`Mac` / `Linux`): all five required | Hiring manager. `startDate` also by Head of People (moved date); `laptop` also by the manager when picking the other model | completeness check; the three teams; People Ops; every date computation (`startDate`) | "the new hire's name, role, team, start date and laptop choice (Mac or Linux)" |
| `buddy` (optional) | Hiring manager in the request, else People Ops | day-one meeting | "named by the manager in the request"; "If no buddy was named" |
| `contractFile` (optional in the request) | Hiring manager in the request *(assumed)*, else People Ops when asked | Payroll | "the signed contract file; if it is not attached" |
| `missingNote`: names each missing field | completeness check, for People Ops | Hiring manager completing the request | "a note saying what is missing" |
| `assetTag` | IT | the join | "confirms with the asset tag of the laptop" |
| accounts created: email, chat, code hosting | IT, in the same confirmation | the join | "creates the accounts (email, chat, code hosting)" |
| `stockChoice` (`other` / `wait`) | Hiring manager | IT's work | "pick the other model or to wait" |
| `deskNumber`; badge ready | Facilities | the join; welcome email (`deskNumber`) | "They confirm with the desk number" |
| contract registered | Payroll | the join | "registers the contract" |
| `escalationDecision` (`move` / `cancel`), new `startDate` | Head of People | the date clocks; the `cancelled` end | "either moves the start date … or cancels" |
| welcome email: start time, desk number, reception contact, first-week schedule; plus the recipient address *(assumed)* | People Ops | manager's review; sending | "start time, desk number, who to ask for at reception, and the first-week schedule" |
| `reviewDecision`, `requestedChanges` (required when changes are asked), `changeRounds` | Hiring manager; the round counter by the process | People Ops revising; the two-round rule | "approves it or asks for changes (at most two rounds" |
| `sentUnapproved` | the process | telling the manager | "sends it as it stands and tells the manager" |
| `rating` (integer 1–5), `comment` | New hire | the follow-up decision | "1–5 rating and a comment" |
| follow-up held (with optional notes) | People Ops | the `completed` end | "if needed, the follow-up is held" |
| `cancelReason` (offer withdrawn / Head of People cancelled / request abandoned) | whoever cancels | the `cancelled` end | the three routes into it |

## Outside

| System | What the process does with it |
| --- | --- |
| Email | sends the welcome email to the new hire on its due day ("The welcome email goes out three working days before the start date"); tells the manager when it went out unapproved ("tells the manager"); tells the Head of People that an escalation is closed `[q5]`; tells the teams of a cancellation `[q6]`. Needs a fake in tests. |
| Contract file | a file reference handed to Payroll ("the signed contract file"); the process only checks that it is given. |
| Laptop supplier, account systems (email, chat, code hosting), badge and desk, payroll system | worked by the teams themselves outside the run; the process only receives their confirmation ("IT confirms", "They confirm"). No integration. |
| Calendar / clock | working-day arithmetic on `startDate` (see Waits). |

## States

Every state before day one also has `offerWithdrawn` (row `WatchOffer`). Every cancel after the request was complete goes through `TellTeamsCancelled` to the end `cancelled`; before that no team was asked, so it goes straight to the end.

| State | Kind | Role | Source's words | Events → where |
| --- | --- | --- | --- | --- |
| `FillRequest` | person's step | Hiring manager | "fills in the onboarding request: the new hire's name, role, team, start date and laptop choice"; on a return "the manager completes it" (earlier values and the note shown) | `submitted` → `CheckRequest`; `declined` → end `cancelled` *(assumed)* |
| `CheckRequest` | decision (rule on the five fields, writes the note) | People Ops | "If any of these is missing, People Ops returns the request with a note saying what is missing" | `complete` → `PrepareStart`; `returned` → `FillRequest` |
| `PrepareStart` | parallel group: the three teams plus the escalation watch | — | "Three things then happen in parallel" | `allConfirmed` → `WriteWelcomeEmail`; `cancelled` (Head of People) → `TellTeamsCancelled` |
| ↳ `EquipNewHire` | person's step | IT | "orders the laptop and creates the accounts"; "confirms with the asset tag" | `confirmed` (needs asset tag and the three accounts) → IT done; `outOfStock` → `ChooseLaptop`; `declined` → asked again |
| ↳ `ChooseLaptop` | person's step | Hiring manager | "IT asks the manager to pick the other model or to wait" | `otherPicked` → `EquipNewHire` with the other model; `waitChosen` → `WaitForStock`; `declined` → `WaitForStock` *(assumed)* |
| ↳ `WaitForStock` | timer | IT | "IT tries again the next working day" | `nextWorkingDay` → `EquipNewHire` |
| ↳ `PrepareBadgeAndDesk` | person's step | Facilities | "prepares the badge and the desk" | `confirmed` (needs desk number) → Facilities done; `declined` → asked again |
| ↳ `CheckContract` | decision (engine) | Payroll | "if it is not attached" | `attached` → `RegisterContract`; `missing` → `ProvideContract` |
| ↳ `ProvideContract` | person's step | People Ops | "Payroll asks People Ops for it" | `provided` → `RegisterContract`; `declined` or no file → asked again |
| ↳ `RegisterContract` | person's step | Payroll | "registers the contract" | `confirmed` → Payroll done; `declined` → asked again |
| ↳ `WaitForConfirmationDeadline` | timer, beside the teams | People Ops | "If any of the three teams has not confirmed five working days before the start date" | `deadlineReached` with a team unconfirmed → `DecideEscalation`; all three confirmed first → group ends `allConfirmed` |
| ↳ `DecideEscalation` | person's step; the teams' work goes on beside it | Head of People (told by People Ops which teams have not confirmed) | "People Ops escalates to the Head of People, who either moves the start date … or cancels the onboarding" | `dateMoved` (needs a new future date) → `WaitForConfirmationDeadline` with the new date; `cancelled` → `TellTeamsCancelled`; `allConfirmed` while still undecided → `CloseEscalation` `[q5]`; `declined` or unusable date → asked again |
| ↳ `CloseEscalation` | code / outside action | People Ops | owner `[q5]`: "close it, tell the Head of People, and continue to the welcome email with the original start date" | `closed` → group ends `allConfirmed`, `startDate` unchanged |
| `WriteWelcomeEmail` | person's step; also the revision, with the requested changes shown | People Ops | "writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `written` → `ReviewWelcomeEmail`; or, when it is the revision of the second round `[q1]`, → `WaitForSendDate`, unapproved; or, when the send date has come `[q2]`, → `SendWelcomeEmail`, unapproved; `declined` or a content item missing → asked again |
| `ReviewWelcomeEmail` | person's step | Hiring manager | "either approves it or asks for changes" | `approved` → `WaitForSendDate`; `changesRequested` → `WriteWelcomeEmail` (counts one round); `sendDateReached` → `SendWelcomeEmail`, unapproved `[q2]`; `declined` → asked again |
| `WaitForSendDate` | timer | People Ops | "goes out three working days before the start date" | `sendDateReached` → `SendWelcomeEmail` (at once if already past) |
| `SendWelcomeEmail` | code / outside action | People Ops | "The welcome email goes out"; "sends it as it stands and tells the manager" (the notice to the manager is part of this state, only when unapproved) | `sent` → `CheckBuddy` |
| `CheckBuddy` | decision (engine) | — | "If no buddy was named" | `named` → `WaitForDayOne`; `notNamed` → `AssignBuddy` |
| `AssignBuddy` | person's step | People Ops | "People Ops assigns one from the team" (the team is shown) | `assigned` → `WaitForDayOne` before day one, or straight → `MeetNewHire` once it has come; `declined` → asked again |
| `WaitForDayOne` | timer | — | "On day one" | `dayOne` → `MeetNewHire` |
| `MeetNewHire` | person's step | Buddy | "the buddy … meets the new hire" | `met` → `WaitForWeekEnd`; `declined` → `AssignBuddy` *(assumed)* |
| `WaitForWeekEnd` | timer | — | "At the end of the week" | `weekEnded` → `AnswerSurvey` |
| `AnswerSurvey` | person's step | New hire | "answers a short survey (1–5 rating and a comment)" | `answered` → `CheckRating`; `declined` or unusable → asked again `[q3]` |
| `CheckRating` | decision | — | "A rating of 2 or below opens a follow-up conversation" | `lowRating` (`rating` ≤ 2) → `HoldFollowUp`; `fine` (`rating` ≥ 3) → end `completed` |
| `HoldFollowUp` | person's step | People Ops (with the new hire) | "a follow-up conversation with People Ops" | `held` → end `completed`; `declined` → asked again |
| `WatchOffer` | cancel at any point, beside everything from `FillRequest` to `WaitForDayOne` | People Ops `[q4]` | "cancelled if the offer is withdrawn at any point before day one" | `offerWithdrawn` → `TellTeamsCancelled` (→ end `cancelled` directly while the request is not yet complete), closing all open requests; closed at `dayOne` |
| `TellTeamsCancelled` | code / outside action | People Ops | owner `[q6]`: "the teams should be told of the cancellation so they stop work" | `told` → end `cancelled` |

## Ends

- **`completed`**: "the onboarding is complete when the survey is in and, if needed, the follow-up is held". Holds: rating and comment recorded; for a rating ≤ 2, the follow-up held. By the route in, also: three confirmations, welcome email sent, buddy met the new hire.
- **`cancelled`**: "cancels the onboarding" (Head of People) and "The onboarding is cancelled if the offer is withdrawn". Holds: the reason recorded, open requests with the teams closed, IT, Facilities and Payroll told when the request had reached them, no welcome email sent afterwards; nothing is undone `[q6]`. The manager abandoning the request form also lands here *(assumed)*.
- **Engine ends**: no agents, so no `timedOut`. `childFailed` only if the Designer runs the teams as child processes; `failed` only if sending the email is done by an agent or handler that can fail. Deadlines here are story events, not engine timeouts.

## Loops

| Loop | Bound |
| --- | --- |
| Incomplete request: `CheckRequest` → `FillRequest` | no number in the source; ended by the manager completing or abandoning it |
| Out of stock: `EquipNewHire` → `ChooseLaptop` (→ `WaitForStock`) → `EquipNewHire` | no number; ended by IT confirming, or by the escalation or a cancel. Each retry may be out of stock again, for either model |
| Contract file: `ProvideContract` until given | ended by People Ops giving it; the escalation runs beside it |
| Welcome email review | "at most two rounds" of changes, then sent "as it stands". A round is a request plus the changes made for it: the second revision is made and sent without a third review `[q1]`. The send date also ends the loop `[q2]` |
| Escalation: `DecideEscalation` → new deadline → again if a team is still unconfirmed | at most once per start date; ended by the Head of People (cancel) or by the confirmations, which close an undecided escalation `[q5]` |
| Buddy cannot meet: `MeetNewHire` → `AssignBuddy` | ended by People Ops / the buddy who meets *(assumed)* |
| Declined or unusable form, asked again | ended by the person answering |

## Waits

All dates derive from the **current** `startDate` and are recomputed when it moves. Working days are Monday to Friday *(assumed)*.

| Wait | Until |
| --- | --- |
| Confirmation deadline | `startDate` − 5 working days: "five working days before the start date" |
| Laptop retry | the next working day |
| Welcome email send date | `startDate` − 3 working days: "three working days before the start date" |
| Day one | `startDate` |
| End of the week | the fifth working day, counting `startDate` as the first `[q7]` |
| Withdrawal of the offer | possible until day one |
| Replies from people (teams, manager, Head of People, new hire) | no deadline, except the two dates above; the survey has none and no reminder `[q3]` |

A date already past fires at once (a request entered fewer than five working days ahead escalates immediately).

## Answers

- **q1** (owner): the second set of changes is made, then the email is sent without a third review and the manager is told. Decides `WriteWelcomeEmail` → `WaitForSendDate` and the review bound.
- **q2** (owner): on the send date an unfinished review ends: the latest written version is sent as it stands and the manager is told; if People Ops is still writing or revising, it is sent as soon as they finish, without further review. Decides `sendDateReached` in `ReviewWelcomeEmail` and `written` in `WriteWelcomeEmail`.
- **q3** (owner): the onboarding stays open until the survey is answered; no deadline, no reminder step. Decides `AnswerSurvey`.
- **q4** (owner): People Ops records the withdrawal, at any point before day one. Decides the role of `WatchOffer`.
- **q5** (owner; replaces the recommendation): no decision is needed once all three teams have confirmed: the escalation is closed, the Head of People told, and the run goes on to the welcome email with the original start date. A decision made before the last confirmation stands. Decides `DecideEscalation` and `CloseEscalation`.
- **q6** (owner; adds to the recommendation): no undo steps; the reason is recorded, open requests are closed and the teams are told. Decides `TellTeamsCancelled` and the end `cancelled`.
- **q7** (owner): the fifth working day, counting the start date as the first. Decides `WaitForWeekEnd`.

## Gaps

### Settled here

- **Telling the teams of a cancel.** The owner puts it as practice ("should be told"); taken as a step of the process, since teams that already confirmed have no open request whose closing would tell them.
- **Buddy and contract file are not "missing" fields.** Step 1's "any of these" covers only its five fields; steps 5 and 2 give a missing buddy and a missing contract their own routes.
- **Who checks completeness.** People Ops returns the request, but the rule is mechanical: a decision made in its name, whose note lists the missing fields. A laptop other than Mac or Linux counts as missing.
- **Escalation is automatic.** "People Ops escalates" has no judgement in it: the clock triggers it, in People Ops' name.
- **The teams keep working** during an escalation and after a move: "the process continues with the new date"; nothing says they stop or restart.
- **New date too near.** The new date must be in the future; one under five working days away escalates again at once if a team is still unconfirmed.
- **Welcome email is written by a person.** "People Ops writes": start time, reception contact and schedule appear nowhere earlier, so only People Ops can supply them; the desk number comes from Facilities.
- **Recipient address** is not in the request. People Ops gives it with the email; it is not a sixth required request field.
- **When to assign a buddy.** Listed under day one, but the buddy must exist by then: assigned after the email is sent, before day one.
- **Declined forms.** The source gives none a route. The first request abandoned → `cancelled`; a stock choice declined → wait; a buddy unable to meet → another is assigned; all others are asked again, as the source requires their result.
- **Working days** exclude weekends only; the source names no holiday calendar.
- **Start date reached while preparation is unfinished.** Day one is not entered before the three confirmations and the email; the withdrawal stays possible until `dayOne`.

### Out of scope

- "Use this checklist for every new employee": says when to start a run; one run per employee, no state.
- "Owner: People Operations": ownership of the document; used only for `[q4]`.
- An informal nudge to answer the survey (owner, `[q3]`): practice, "the process does not need a reminder step".
- Returns and account closure after a cancel (owner, `[q6]`): the teams' "own procedures, outside this process".
- No sentence exists only for a runtime of the source's own.
