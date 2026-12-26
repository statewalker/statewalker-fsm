# New hire onboarding: model of the source

Scope: "for every new employee from the signed offer to the end of their first week". One run is one new hire. Owner: "People Operations".

`(assumed)` marks what the source does not say; `(engine)` marks a stage the source only implies. `[q1]`… refers to `## Answers`, where the owner settled the point.

## Cast

| Role | What it does | Source |
|---|---|---|
| Hiring manager | **Starts the run.** Fills in and completes the request; picks the other laptop or waits; reviews the welcome email; is told when it was sent as it stands. "The manager" is the same role. | "The hiring manager fills in the onboarding request"; "the manager completes it"; "IT asks the manager to pick the other model or to wait"; "The manager reviews it" |
| People Ops | Returns an incomplete request; supplies the signed contract when asked; writes, revises and sends the welcome email; escalates; assigns a buddy; holds the follow-up; reports a withdrawn offer `(assumed)` | "People Ops returns the request with a note"; "Payroll asks People Ops for it"; "People Ops writes the welcome email"; "People Ops escalates"; "People Ops assigns one from the team"; "a follow-up conversation with People Ops" |
| IT | Orders the laptop, creates the accounts, confirms or reports out of stock | "**IT** orders the laptop and creates the accounts (email, chat, code hosting)" |
| Facilities | Prepares badge and desk, confirms | "**Facilities** prepares the badge and the desk" |
| Payroll | Registers the contract, asks for the contract file when missing, confirms | "**Payroll** registers the contract" |
| Head of People | Decides an escalation: moves the start date or cancels | "escalates to the Head of People, who either moves the start date (…) or cancels the onboarding" |
| Buddy | Meets the new hire on day one | "the buddy (named by the manager in the request) meets the new hire" |
| New hire | Receives the welcome email; answers the survey | "the new hire answers a short survey" |

No role is an agent: the source gives every act to a person or a team. No role is `out of run`: everyone named acts or receives within the run. The candidate who withdraws is not an actor in the source; People Ops reports the withdrawal.

## Data

| Value | Content | Written by | Read by |
|---|---|---|---|
| `request` | "the new hire's name, role, team, start date and laptop choice (Mac or Linux)": all five required | Hiring manager | CheckRequest, the three teams, welcome email |
| `request.buddy` | "named by the manager in the request"; optional | Hiring manager | BuddyNamed |
| `request.contract` | "the signed contract file"; optional in the request ("if it is not attached") | Hiring manager, or People Ops when asked | Payroll |
| new hire's email address | where the welcome email and survey go; asked in the request, optional `(assumed)`; People Ops gives it with the email if absent | Hiring manager / People Ops | SendWelcomeEmail, AnswerSurvey |
| `missingNote` | "a note saying what is missing": names each missing field | CheckRequest, for People Ops | Hiring manager |
| `startDate` | current start date; first from the request, then the moved one | Hiring manager; Head of People | every date in Waits; welcome email |
| `laptop` | current model, Mac or Linux | Hiring manager (request, or the pick when out of stock) | IT |
| `assetTag` | "IT confirms with the asset tag of the laptop" | IT | join of the three teams |
| `deskNumber` | "They confirm with the desk number" | Facilities | join; welcome email |
| `contractRegistered` | Payroll's confirmation; the source asks no number | Payroll | join |
| `welcomeEmail` | "start time, desk number, who to ask for at reception, and the first-week schedule": all four required | People Ops; start time, reception contact and schedule are People Ops' own input, desk number comes from Facilities | Hiring manager, SendWelcomeEmail |
| `changes` | what the manager wants changed; required when asking for changes | Hiring manager | People Ops |
| `round` | number of times changes were asked, 0 to 2 | ReviewWelcomeEmail | the round bound |
| `escalation` | which teams have not confirmed, and the start date | People Ops (the deadline check) | Head of People |
| `buddy` | the buddy in force | Hiring manager, else People Ops | MeetNewHire |
| `survey` | "1–5 rating and a comment": both required, rating a whole number 1 to 5 | New hire | RateSurvey, People Ops |
| `followUp` | that the conversation was held, with a short note `(assumed)` | People Ops | end `completed` |
| `cancelReason` | "offer withdrawn", "cancelled by the Head of People", or "request not completed" | whoever cancels | end `cancelled` |

## Outside

| Resource | What the process does with it |
|---|---|
| Email | Sends the welcome email to the new hire ("The welcome email goes out"); tells the manager it was sent as it stands ("tells the manager"); tells the teams of a cancellation [q4] |
| Laptop supplier / stock | IT orders from it and learns "the chosen laptop is out of stock". Reached by IT, not by the process: IT reports the result |
| Accounts ("email, chat, code hosting") | IT creates them; the process sees only IT's confirmation |
| Badge and desk | Facilities prepares them; the process sees only the confirmation with the desk number |
| Payroll register | Payroll registers the contract there; the process sees only the confirmation |
| Signed contract file | A file attached to the request or supplied by People Ops, passed to Payroll |
| Calendar | Working days are counted from it (see Waits) |

## States

### Before the start date

This whole part can be left at any moment by `offerWithdrawn` (see the last row).

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| RequestOnboarding | person's step | Hiring manager | "fills in the onboarding request"; "the manager completes it" (later visits show `missingNote` and the earlier values) | `submitted` → CheckRequest; `declined` (an explicit refusal only; an incomplete or late request stays open) → end `cancelled`, reason "request not completed", no team to tell [q8] |
| CheckRequest | decision (code, on People Ops' behalf) | People Ops | "If any of these is missing, People Ops returns the request with a note saying what is missing" | `complete` → PrepareArrival; `returned` (note written) → RequestOnboarding |
| PrepareArrival | parallel group of the three team works below, with ConfirmationDeadline beside them | (engine) | "Three things then happen in parallel, each owned by a different team"; "When all three have confirmed" | `allConfirmed` → WriteWelcomeEmail; `cancelled` (from DecideEscalation) → TellTeams; `childFailed` → end `childFailed` |
| WriteWelcomeEmail | person's step | People Ops | "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" (later visits show `changes`) | `written` with `round` < 2 and send day not reached → ReviewWelcomeEmail; `written` with `round` = 2, or send day reached → WaitForSendDay [q1, q2]; `sendDayReached` while a revision is open → WaitForSendDay, the last written version goes out as it stands [q2]; with no version written yet, the form stays open and the email goes out once written; `declined` → asked again |
| ReviewWelcomeEmail | person's step | Hiring manager | "The manager reviews it and either approves it or asks for changes (at most two rounds…)" | `approved` → WaitForSendDay; `changesRequested` (round + 1) → WriteWelcomeEmail; `sendDayReached` → WaitForSendDay, unapproved [q2]; `declined` → asked again |
| WaitForSendDay | timer | (clock) | "The welcome email goes out three working days before the start date" | `sendDayReached` → SendWelcomeEmail (at once if the day has passed) |
| SendWelcomeEmail | code, outside action | People Ops | "The welcome email goes out"; "People Ops sends it as it stands and tells the manager" | `sent` → WaitForDayOne. When it goes out unapproved, the manager is also told; when approved, not |
| WaitForDayOne | timer | (clock) | "On day one"; "at any point before day one" | `dayOneReached` → BuddyNamed; from here the withdrawal route is closed |
| WatchOffer | cancel at any point, alongside all the states above | People Ops `(assumed)` | "The onboarding is cancelled if the offer is withdrawn at any point before day one" | `offerWithdrawn` → all open work and waits stop; → TellTeams when the teams' work had started, else end `cancelled` |
| TellTeams | code, outside action | People Ops `(assumed)` | "cancels the onboarding"; "The onboarding is cancelled"; the telling is the owner's answer [q4] | `told` (IT, Facilities and Payroll each told to stop and undo their own work; no reply awaited) → end `cancelled` |

### Inside PrepareArrival

**IT work**

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| OrderLaptopAndAccounts | person's step | IT | "orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag" | `confirmed` (`assetTag` given, accounts created) → IT done; `outOfStock` → ChooseLaptop; `declined` → asked again |
| ChooseLaptop | person's step | Hiring manager | "IT asks the manager to pick the other model or to wait" | `otherModelPicked` (`laptop` switched) → OrderLaptopAndAccounts; `waitChosen` → WaitForStock; `declined` → WaitForStock (no pick means the choice stands) |
| WaitForStock | timer | (clock) | "waiting means IT tries again the next working day" | `nextWorkingDay` → OrderLaptopAndAccounts |

**Facilities work**

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| PrepareBadgeAndDesk | person's step | Facilities | "prepares the badge and the desk. They confirm with the desk number" | `confirmed` (`deskNumber` given) → Facilities done; `declined` → asked again |

**Payroll work**

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| ContractAttached | decision (code) | Payroll | "Payroll needs the signed contract file; if it is not attached…" | `attached` → RegisterContract; `missing` → ProvideContract |
| ProvideContract | person's step | People Ops | "Payroll asks People Ops for it" | `provided` → RegisterContract; `declined` → asked again |
| RegisterContract | person's step | Payroll | "registers the contract" | `confirmed` → Payroll done; `declined` → asked again |

**Deadline and escalation, beside the three teams**

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| ConfirmationDeadline | timer | (clock) | "If any of the three teams has not confirmed five working days before the start date" | `deadlinePassed` with a team open → DecideEscalation; all three confirmed first → the group ends `allConfirmed` |
| DecideEscalation | person's step; the teams' open work goes on meanwhile | Head of People, on People Ops' escalation | "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `dateMoved` (new `startDate`, later than the current one) → ConfirmationDeadline, recomputed [q3]; `cancelled` → teams' work stops, the group ends `cancelled` → TellTeams; `declined` → asked again |

The group ends `allConfirmed` only when the three teams have confirmed and no escalation is open.

### First week

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| BuddyNamed | decision (code) | (decision) | "If no buddy was named" | `named` → MeetNewHire; `notNamed` → AssignBuddy |
| AssignBuddy | person's step | People Ops | "People Ops assigns one from the team" | `assigned` → MeetNewHire; `declined` → asked again |
| MeetNewHire | person's step | Buddy | "On day one, the buddy (…) meets the new hire" | `met` → WaitForWeekEnd; `declined` (this buddy cannot) → AssignBuddy |
| WaitForWeekEnd | timer | (clock) | "At the end of the week" | `weekEnded` → AnswerSurvey |
| AnswerSurvey | person's step | New hire | "the new hire answers a short survey (1–5 rating and a comment)" | `answered` → RateSurvey; `declined` → asked again [q5] |
| RateSurvey | decision (code) | (decision) | "A rating of 2 or below opens a follow-up conversation" | `lowRating` (rating ≤ 2) → HoldFollowUp; `goodRating` (rating ≥ 3) → end `completed` |
| HoldFollowUp | person's step | People Ops | "a follow-up conversation with People Ops"; "if needed, the follow-up is held" | `held` → end `completed`; `declined` → asked again |

## Ends

| End | What must hold | Source |
|---|---|---|
| `completed` | All three teams confirmed; the welcome email was sent; the buddy met the new hire; the survey is in (rating and comment); when the rating is 2 or below, the follow-up was held | "the onboarding is complete when the survey is in and, if needed, the follow-up is held" |
| `cancelled` | `cancelReason` is set; no team work, form or timer is left open; the teams were told, when their work had started [q4]. Reached from WatchOffer (any point before day one) and DecideEscalation, through TellTeams when the teams had started, or from a declined request | "cancels the onboarding"; "The onboarding is cancelled if the offer is withdrawn" |
| `childFailed` | Engine failure of one of the parallel team works; only if they are built as children | (engine) |

There is no `failed` (no agents). There is no `timedOut` end: every deadline in the source has its own domain route.

## Loops

| Loop | Bound, or who ends it |
|---|---|
| Request returned and completed: RequestOnboarding ↔ CheckRequest | None in the source. The hiring manager ends it, by completing or declining [q8]; a withdrawn offer also ends it |
| Out of stock: OrderLaptopAndAccounts → ChooseLaptop → (WaitForStock) → OrderLaptopAndAccounts | None on tries. IT ends it by confirming; the five-working-day deadline brings in the Head of People, who can cancel. The manager is asked at each out-of-stock report |
| Contract file asked until provided | People Ops ends it; same deadline behind it |
| Welcome email changes: WriteWelcomeEmail ↔ ReviewWelcomeEmail | "at most two rounds": changes can be asked twice; the second revision is sent without a third review [q1]. The send day also ends it [q2] |
| Escalation: ConfirmationDeadline ↔ DecideEscalation | None in the source. The Head of People ends it by cancelling, the teams by confirming [q3] |
| Buddy declines: MeetNewHire → AssignBuddy | People Ops ends it by assigning someone who can |
| Any other declined form asked again | The person asked ends it; before day one, a withdrawn offer also does |

## Waits

| Wait | Duration | Source |
|---|---|---|
| Laptop retry | until the next working day | "IT tries again the next working day" |
| Confirmation deadline | until `startDate` − 5 working days; at once if already past [q6] | "five working days before the start date" |
| Send day | until `startDate` − 3 working days; at once if already past | "three working days before the start date" |
| Day one | until `startDate` | "On day one" |
| End of the week | until the fifth working day, counting the start date as the first [q7] | "At the end of the week"; "the end of their first week" |
| Replies from people | no limit in the source, other than the two deadlines above | — |

All dates are read from the current `startDate`, so a moved date moves every wait not yet over. Working days are Monday to Friday [q7]. The durations should be parameters or computed from dates, so that paths can be run without real waiting.

## Gaps

### Settled here, not asked

- **The buddy is not a required field.** Step 1's list omits it and step 5 says "named by the manager in the request" and "If no buddy was named". Reading: an optional field; its absence never returns the request. The more specific sentence is step 5's.
- **The contract is not a required field** either: "if it is not attached, Payroll asks People Ops for it".
- **When a missing buddy is assigned.** The source puts it with day one, under "First week". Reading: on day one, before the meeting.
- **Who returns the request.** The test is purely whether a field is missing, so the process makes it and writes the note in People Ops' name. A laptop other than Mac or Linux, or a start date that is not a date, counts as missing.
- **The teams confirm while an escalation is open.** The source gives the escalation two outcomes only. Reading: their confirmations are kept, but the Head of People still decides; if the date is moved and all have confirmed, the process goes straight on to the welcome email.
- **Who reports a withdrawn offer.** Not named. Reading: People Ops, the owner of the process.
- **Withdrawal on or after day one.** "before day one" closes the route when the start date is reached; the source has no later cancellation.
- **Two reasons, one end.** The Head of People "cancels the onboarding" and it "is cancelled if the offer is withdrawn": one end `cancelled`, told apart by `cancelReason`.
- **Step 4's order.** The escalation sentence stands after the email's, but its date (five working days before) is earlier and it concerns the three teams. It is modelled beside the teams, before the email.
- **The other laptop is out of stock too.** IT reports it again and the manager is asked again.
- **Declined forms.** The source gives none a route, except as above. Reading: the form is asked again, since each step is required for the process to go on.

### Out of scope

- "Owner: People Operations": who maintains the checklist, not a step (used only for the assumed reporter above).
- "Use this checklist for every new employee": when to start a run, not a step in it.
- No sentence exists only for the source's own runtime.

## Answers

The owner answered all eight questions; each answer agrees with the recommended one. "By the text" or "by assumption" is the owner's own basis.

- **q1** (owner, by the text): a round is a request for changes plus its revision. People Ops makes the second set of changes, then sends the email without a third review and tells the manager. Decides WriteWelcomeEmail, ReviewWelcomeEmail and the bound of two rounds.
- **q2** (owner, by assumption): an unapproved email goes out on the send day as it stands, and the manager is told. If it is not written yet, it goes out as soon as it is written, without review. It is still written only once all three teams have confirmed, because it needs the desk number. Decides `sendDayReached` in ReviewWelcomeEmail and WriteWelcomeEmail, and SendWelcomeEmail.
- **q3** (owner, by the text): after a moved date, confirmations stay valid, unfinished work goes on, and the five-day and three-day dates are recomputed. A new missed deadline escalates again, with no limit; the Head of People can end it by cancelling. Decides DecideEscalation → ConfirmationDeadline.
- **q4** (owner, by assumption): IT, Facilities and Payroll are told of the cancellation, so that they stop and undo their own work (laptop order, accounts, badge, desk, contract registration) outside this process; the process does not wait for them. Decides TellTeams and the end `cancelled`.
- **q5** (owner, by the text): the onboarding stays open until the survey is in, with no deadline; a new hire who declines is asked again. No reminder step: chasing a late survey is People Ops' practice, outside the process. Decides AnswerSurvey.
- **q6** (owner, by the text): when the five-day date has already passed as the request is completed, it escalates to the Head of People at once, while the three teams start their work. If the three-day date has passed too, the email goes out as soon as it is ready. Decides ConfirmationDeadline and WaitForSendDay.
- **q7** (owner, by assumption): the end of the week is the fifth working day, counting the start date as the first (the Friday for a Monday start). Working days are Monday to Friday; public holidays are not excluded. Decides WaitForWeekEnd and every working-day count.
- **q8** (owner, by assumption): the manager's explicit refusal ends the onboarding `cancelled`, with the reason "request not completed". An incomplete or late request goes back to the manager and stays open. Decides `declined` in RequestOnboarding.
