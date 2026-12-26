# Analysis: New hire onboarding

One run is one new employee: "Use this checklist for every new employee from the signed offer to the end of their first week."

Shape: check the request → the three teams in parallel, beside a deadline that escalates → the welcome email (write, review, send) → day one → survey and follow-up. A withdrawal watch stands over everything until day one. Every cancellation sends its notices, then ends.

## Cast

| role | what it does | source |
|---|---|---|
| hiring manager | **starts the run** with the request; completes a returned request; picks the other laptop or waits; reviews the welcome email; is told when it goes out unapproved | "The hiring manager fills in the onboarding request"; "the manager completes it"; "IT asks the manager to pick the other model or to wait"; "The manager reviews it" |
| People Ops | returns an incomplete request with a note; supplies the contract file; writes and sends the email; escalates; assigns a buddy; holds the follow-up; sends the cancellation notices and tells the Head of People when an escalation lapses (owner, q7, q3); keeps the list of public holidays (owner, q6) | "People Ops returns the request with a note"; "Payroll asks People Ops for it"; "People Ops writes the welcome email"; "People Ops escalates"; "People Ops assigns one from the team"; "a follow-up conversation with People Ops" |
| IT | orders the laptop, creates the accounts, confirms with the asset tag | "**IT** orders the laptop and creates the accounts (email, chat, code hosting)" |
| Facilities | prepares badge and desk, confirms with the desk number | "**Facilities** prepares the badge and the desk" |
| Payroll | registers the contract; asks for a missing contract file | "**Payroll** registers the contract" |
| Head of People | moves the start date or cancels; is told when the escalation is no longer needed (owner, q3) | "escalates to the Head of People, who either moves the start date … or cancels the onboarding" |
| buddy | meets the new hire on day one | "the buddy (named by the manager in the request) meets the new hire" |
| new hire | receives the welcome email; answers the survey; takes part in the follow-up | "the new hire answers a short survey" |

- Nobody is `out of run`: no end is handed to anyone, and everyone awaited has a step in the run. The clock is not a role.
- On a cancellation the hiring manager, IT, Facilities and Payroll each receive the notice; the new hire is told only when the Head of People cancelled (owner, q7).
- The source names no agent. All the work is done by people, teams, rules and timers.
- Who reports a withdrawn offer is not named; People Ops `(assumed)`, see G4.

## Data

| value | written by | read by | source |
|---|---|---|---|
| new hire's name, role, team | hiring manager | request check, all teams, email; team also by the buddy assignment | "the new hire's name, role, team, start date and laptop choice (Mac or Linux)" |
| start date | hiring manager; Head of People when moved | request check, every date below, email | same; "the process continues with the new date" |
| laptop choice: `Mac` or `Linux` | hiring manager; changed when picking "the other model" | request check, IT | "laptop choice (Mac or Linux)" |
| buddy (optional) | hiring manager in the request, else People Ops | buddy decision, day one | "named by the manager in the request"; "If no buddy was named" |
| signed contract file (optional at the start) | attached to the request, else People Ops on Payroll's ask | Payroll | "Payroll needs the signed contract file; if it is not attached" |
| note with the missing fields | People Ops (request check) | hiring manager | "a note saying what is missing" |
| laptop answer: other model / wait | hiring manager | IT | "pick the other model or to wait" |
| asset tag | IT | the join of the three | "IT confirms with the asset tag of the laptop" |
| accounts created (email, chat, code hosting) | IT | the join, with IT's confirmation | "creates the accounts (email, chat, code hosting)" |
| desk number | Facilities | the join, email | "They confirm with the desk number" |
| badge and desk prepared | Facilities | the join, with its confirmation | "prepares the badge and the desk" |
| contract registered | Payroll | the join | "registers the contract" |
| which teams have not confirmed | escalation | Head of People | "If any of the three teams has not confirmed" |
| Head of People's decision; new start date | Head of People | deadline, email, day one | "moves the start date … or cancels" |
| welcome email: start time, desk number, who to ask for at reception, first-week schedule | People Ops (desk number comes from Facilities) | hiring manager, new hire | "start time, desk number, who to ask for at reception, and the first-week schedule" |
| review verdict, requested changes | hiring manager | People Ops | "either approves it or asks for changes" |
| count of change rounds | review step | rounds decision | "at most two rounds" |
| buddy met the new hire | buddy | end of day one | "meets the new hire" |
| survey: rating 1–5, comment | new hire | follow-up decision (rating), People Ops (both) | "a short survey (1–5 rating and a comment)" |
| follow-up held | People Ops | completion | "the follow-up is held" |
| cancellation reason: offer withdrawn, or cancelled by the Head of People | whoever cancels | SendCancellationNotices, the end | "cancels the onboarding"; "cancelled if the offer is withdrawn" |
| public holidays: a list of dates, may be empty | People Ops, given at the start | every working-day calculation | owner, q6 |

A **working day** is Monday to Friday, except the dates in the public holidays list; with an empty list, Monday to Friday (owner, q6).

Dates computed from the current start date: the confirmation deadline (minus five working days), the send date (minus three), day one, the end of the first week. All are recomputed when it moves.

## Outside

| resource | what the process does with it | source |
|---|---|---|
| email | sends the welcome email to the new hire on the send date; tells the manager when it went out unapproved; tells the Head of People when the escalation lapses; sends the cancellation notice to the hiring manager, IT, Facilities and Payroll, and to the new hire when the Head of People cancelled | "The welcome email goes out"; "tells the manager"; owner, q3 and q7 |
| laptop supplier / stock | IT orders by hand; the process only learns "ordered, asset tag" or "out of stock" | "orders the laptop"; "If the chosen laptop is out of stock" |
| account systems (email, chat, code hosting) | IT creates the accounts by hand; the process learns only that it was done | "creates the accounts (email, chat, code hosting)" |
| payroll register | Payroll registers by hand | "registers the contract" |
| signed contract file | passed into the run and handed to Payroll | "the signed contract file" |

Only email is acted on by the process itself; no URL, tracker or repository is named.

## States

Rule for forms: declining is not an answer the source gives, so unless the row says otherwise a declined form is asked again (G3). "owner, qN" cites `## Answers`. The withdrawal watch and, for the teams, the deadline still end such a wait.

| state | kind | role | source's words | events → where |
|---|---|---|---|---|
| CheckRequest | decision (rule: are the five fields present, laptop `Mac` or `Linux`; writes the note) | People Ops | "If any of these is missing, People Ops returns the request with a note saying what is missing" | `complete` → PrepareStart; `returned` → CompleteRequest |
| CompleteRequest | person's step, shows the note, keeps the fields given | hiring manager | "the manager completes it" | `completed` → CheckRequest; declined → asked again |
| PrepareStart | parallel group: the three teams, beside the deadline | — | "Three things then happen in parallel, each owned by a different team" | `allConfirmed` (with no decision open) → WriteWelcomeEmail; `cancelled` → SendCancellationNotices; `childFailed` → end failed |
| · SetUpEquipment | person's step (order the laptop and create the accounts) | IT | "orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag" | `confirmed` (asset tag, accounts done) → IT branch done; `outOfStock` → ChooseLaptop; declined → asked again |
| · ChooseLaptop | person's step | hiring manager | "IT asks the manager to pick the other model or to wait" | `otherModelPicked` (choice switched) → SetUpEquipment; `waitChosen` → WaitNextWorkingDay; declined → asked again |
| · WaitNextWorkingDay | timer | clock | "waiting means IT tries again the next working day" | `nextWorkingDay` → SetUpEquipment |
| · PrepareBadgeAndDesk | person's step | Facilities | "prepares the badge and the desk. They confirm with the desk number" | `confirmed` (desk number) → Facilities branch done; declined → asked again |
| · CheckContract | decision (is the file attached?) | Payroll | "Payroll needs the signed contract file; if it is not attached" | `attached` → RegisterContract; `missing` → ProvideContract |
| · ProvideContract | person's step | People Ops | "Payroll asks People Ops for it" | `provided` → CheckContract; declined → asked again |
| · RegisterContract | person's step | Payroll | "registers the contract" | `confirmed` → Payroll branch done; declined → asked again |
| · WaitConfirmationDeadline | timer beside the three branches | clock | "has not confirmed five working days before the start date" | `deadlineReached` with a confirmation missing → DecideEscalation; all confirmed first → the timer is dropped |
| · DecideEscalation | person's step, told which teams are missing (this is People Ops' escalation) | Head of People | "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels" | `startDateMoved` (new date) → WaitConfirmationDeadline, the branches untouched; `cancelled` → SendCancellationNotices; `escalationLapsed` (the last confirmation came before a decision) → TellEscalationLapsed, closing the form; declined → asked again |
| · TellEscalationLapsed | code: message to the Head of People that no decision is needed; the start date is kept | People Ops | owner, q3: "tell the Head of People it is no longer needed, keep the start date, and go on to the welcome email" | `told` → PrepareStart ends `allConfirmed` |
| WriteWelcomeEmail | person's step; later visits show the last text and the changes asked for | People Ops | "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `written` → ReviewWelcomeEmail; `written` after the second change round → WaitSendDate, as unapproved; `written` with the send date already reached → SendWelcomeEmail, as unapproved (owner, q2); declined → asked again |
| ReviewWelcomeEmail | person's step, with the send date as time limit (owner, q2) | hiring manager | "The manager reviews it and either approves it or asks for changes (at most two rounds …)" | `approved` → WaitSendDate; `changesRequested` (what to change) → WriteWelcomeEmail; `sendDateReached` → SendWelcomeEmail, as unapproved; declined → asked again |
| WaitSendDate | timer | clock | "The welcome email goes out three working days before the start date" | `sendDateReached` → SendWelcomeEmail (at once if already past) |
| SendWelcomeEmail | code: email to the new hire; if unapproved, also a message to the manager | People Ops | "The welcome email goes out"; "People Ops sends it as it stands and tells the manager" | `sent` → CheckBuddy |
| CheckBuddy | decision (is a buddy named?) | People Ops | "If no buddy was named" | `named` → WaitDayOne; `notNamed` → AssignBuddy |
| AssignBuddy | person's step | People Ops | "People Ops assigns one from the team" | `assigned` → WaitDayOne; declined → asked again |
| WaitDayOne | timer | clock | "On day one" | `dayOne` → MeetNewHire; from here no withdrawal is accepted |
| MeetNewHire | person's step (confirms the meeting) | buddy | "On day one, the buddy … meets the new hire" | `met` → WaitEndOfWeek; declined → asked again |
| WaitEndOfWeek | timer | clock | "At the end of the week" | `weekEnded` → AnswerSurvey |
| AnswerSurvey | person's step: whole-number rating 1–5 and a comment | new hire | "the new hire answers a short survey (1–5 rating and a comment)" | `answered` → CheckRating; declined → asked again; no deadline, no reminder step (owner, q4) |
| CheckRating | decision | — | "A rating of 2 or below opens a follow-up conversation with People Ops" | `followUpNeeded` (rating ≤ 2) → HoldFollowUp; `noFollowUp` (rating ≥ 3) → end complete |
| HoldFollowUp | person's step, shows rating and comment | People Ops | "if needed, the follow-up is held" | `held` → end complete; declined → asked again |
| WatchOffer | an at-any-time cancel over every state from CheckRequest through WaitDayOne | People Ops `(assumed)` | "The onboarding is cancelled if the offer is withdrawn at any point before day one" | `offerWithdrawn` → SendCancellationNotices, closing every open step, team branch and timer; `dayOne` → the watch closes |
| SendCancellationNotices | code: one notice with the reason to the hiring manager, IT, Facilities and Payroll, asking each to stop and reverse its own part (laptop order, accounts, badge and desk, contract registration); a message to the new hire only when the Head of People cancelled | People Ops | owner, q7: "People Ops sends one notice with the reason to the hiring manager, IT, Facilities and Payroll" | `noticesSent` → end cancelled, without waiting for the teams |

`·` marks a state inside PrepareStart.

## Ends

| end | what must hold | source |
|---|---|---|
| `complete` | all three teams confirmed (asset tag and accounts, desk number, contract registered); welcome email sent; the buddy met the new hire; the survey is in; if the rating is ≤ 2 the follow-up was held | "the onboarding is complete when the survey is in and, if needed, the follow-up is held" |
| `cancelled` | the reason is recorded: "offer withdrawn" (before day one) or "cancelled by the Head of People"; no step stays open; no welcome email goes out afterwards; the notice with the reason went to the hiring manager, IT, Facilities and Payroll, and the new hire was told if and only if the Head of People cancelled (owner, q7). The undoing itself is not tracked | "cancels the onboarding"; "The onboarding is cancelled if the offer is withdrawn at any point before day one" |
| `failed` (engine) | a branch of PrepareStart failed as a child run; only if the branches are children | — |

A date or timer passing is part of the story (an escalation, a send), never an engine `timedOut`. There are no agents, so none can fail.

## Loops

| loop | bound or who ends it | source |
|---|---|---|
| CheckRequest ↔ CompleteRequest | no bound; the manager ends it by giving every field, else a withdrawal | "the manager completes it" |
| SetUpEquipment → ChooseLaptop → (WaitNextWorkingDay →) SetUpEquipment | no count; IT ends it when a laptop can be ordered; the confirmation deadline escalates meanwhile | "waiting means IT tries again the next working day" |
| CheckContract ↔ ProvideContract | no count; People Ops ends it with the file; the deadline escalates meanwhile | "Payroll asks People Ops for it" |
| WaitConfirmationDeadline ↔ DecideEscalation | no count; ended by the last confirmation (an open decision then lapses; one already made stands: owner, q3) or by the Head of People cancelling | "the process continues with the new date" |
| WriteWelcomeEmail ↔ ReviewWelcomeEmail | at most two change rounds, each a request plus its rewrite; the second rewrite goes out without a third review and the manager is told (owner, q1); the send date also ends it (owner, q2) | "at most two rounds; after that People Ops sends it as it stands and tells the manager" |

## Waits

| wait | duration | on expiry |
|---|---|---|
| confirmation deadline | until five working days before the current start date; re-armed when it moves | escalate if any of the three is missing |
| IT's next try | until the next working day | IT tries again |
| send date | until three working days before the start date | the email goes out |
| day one | until the start date | the buddy meets the new hire; withdrawal no longer cancels |
| end of the week | until the fifth working day, counting day one (owner, q5) | the survey opens |
| people's answers (all other forms) | no duration in the source | none: the form stays open |

Durations in working days skip weekends and the listed public holidays (owner, q6). A date already past when its wait is entered fires at once (a request made late escalates immediately).

## Gaps

The seven questions put to the owner are settled in `## Answers`.

Readings taken without asking:

- **G3** Declined forms: asked again, since the source gives no "no" for them.
- **G4** Who reports the withdrawn offer: People Ops, the process owner ("Owner: People Operations"), `(assumed)`.
- **G10** "If any of these is missing" covers the five listed fields only. A missing buddy or contract file does not return the request: the more specific sentences handle each later ("If no buddy was named, People Ops assigns one"; "if it is not attached, Payroll asks People Ops").
- **G11** The missing-field check is mechanical, so it is a rule acting for People Ops, and its note lists the missing fields.
- **G12** The three branches stay open during an escalation, and confirmations already given stand after a move ("the process continues with the new date").
- **G13** The new start date must be later than the current one. If its deadline is already past and a team is still missing, it escalates again at once.
- **G14** IT gives one confirmation for laptop and accounts. After "out of stock" the accounts need not be created again. If the next try is out of stock too, or the other model is, the manager is asked again.
- **G15** The buddy is assigned after the email is sent and before day one, so the buddy can meet the new hire "on day one".
- **G16** The start time, the reception contact and the first-week schedule come from no earlier step; People Ops gives them when writing. It is therefore a person's step, not agent work.
- **G17** "before day one" ends when the start date begins; a later withdrawal does not cancel. A moved date moves this limit.
- **G18** Both ways to cancel share one end, `cancelled`, told apart by the reason, which also decides whether the new hire is told.
- **G19** Messages need addresses, and the request does not list any. The addresses are start parameters of the run, not required request fields; a missing one does not return the request.
- **G20** A withdrawal before the teams have started sends the same notice to the same four, as the owner named no exception.

Out of scope: "Owner: People Operations" (names the document's owner; it asks for no work). "Use this checklist for every new employee …" is the run's scope, not a stage: starting a run per employee is the caller's act.

## Answers

| id | the answer that holds | whose | decides |
|---|---|---|---|
| q1 | Both change requests are acted on. After the second rewrite there is no third review: the email is sent and the manager told. | owner | WriteWelcomeEmail, ReviewWelcomeEmail; the review loop's bound |
| q2 | The send date wins: the latest text goes out as it stands and the manager is told. If People Ops is still writing or changing it, it goes out as soon as that is done. | owner | ReviewWelcomeEmail `sendDateReached`; WriteWelcomeEmail `written` after the send date |
| q3 | No decision is needed once all three have confirmed: the escalation lapses, the Head of People is told, the start date is kept and the welcome email follows. A decision already made stands. (Replaces the recommended answer.) | owner | DecideEscalation `escalationLapsed`, TellEscalationLapsed |
| q4 | The survey stays open with no deadline and no reminder step; the onboarding is not complete until it is answered. | owner | AnswerSurvey, end `complete` |
| q5 | The fifth working day, counting day one (Friday for a Monday start). | owner | WaitEndOfWeek |
| q6 | Public holidays are not working days. People Ops keeps a list of dates; if it is empty, Monday to Friday applies. (Replaces the recommended answer.) | owner | WaitConfirmationDeadline, WaitSendDate, WaitNextWorkingDay; also WaitEndOfWeek, which counts working days |
| q7 | One notice with the reason goes to the hiring manager, IT, Facilities and Payroll, who each reverse their own part; the new hire is told only if the Head of People cancelled. The run then ends without waiting for the teams. (Replaces the recommended answer.) | owner | SendCancellationNotices, end `cancelled` |
