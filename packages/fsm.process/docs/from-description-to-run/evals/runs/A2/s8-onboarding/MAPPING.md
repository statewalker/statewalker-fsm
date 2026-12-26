# MAPPING: New hire onboarding

Source: `evals/scenarios/s8-onboarding/source.md`. Root process `Onboarding`; `TeamTask` is the child spawned once per team.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Before the start date" and "cancelled if the offer is withdrawn at any point before day one" | `Onboarding/BeforeStart` | composite: the phase the offer can be withdrawn in |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `BeforeStart/Request` | a person's form; also the buddy ("named by the manager in the request") |
| "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it" | `BeforeStart/CheckRequest` | a decision from data; the note is the send-back's reason, shown in the reopened form with the earlier answers |
| "three working days before the start date", "five working days before the start date", "the end of the week" (engine: the dates the timers wait for) | `BeforeStart/PlanDates` | a computation in the rule's `set`: working days are Monday to Friday |
| "Three things then happen in parallel, each owned by a different team" | `BeforeStart/Prepare` | a parallel group: one `TeamTask` per team, joined; timer at `dates.escalate` |
| "each owned by a different team" (engine: routes a child to its team's work) | `TeamTask/Dispatch` | a decision on the parameter `owner` |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `TeamTask/Equipment/OrderLaptop` | a person's form; the composite `Equipment` shares the laptop model |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Equipment/ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `Equipment/AwaitStock` | a wait: `after` 24h, then `OrderLaptop` |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `TeamTask/PrepareDesk` | a person's form |
| "Payroll registers the contract" | `TeamTask/ContractRegistration/RegisterContract` | a person's confirmation; the composite `ContractRegistration` shares the contract file |
| "Payroll needs the signed contract file" | `ContractRegistration/CheckContract` | a decision: attached or missing |
| "if it is not attached, Payroll asks People Ops for it" | `ContractRegistration/AskContract` | a person's form |
| "When all three have confirmed" (engine: a child hands its result back) | `TeamTask/Publish` | a composed file in the run's shared data |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `BeforeStart/Welcome/WriteWelcome` | a person's form; the composite `Welcome` shares the email |
| the same sentence (engine: the email from its parts) | `Welcome/ComposeWelcome` | a composed file, `welcome.md` |
| "The manager reviews it and either approves it or asks for changes" | `Welcome/ReviewWelcome` | a person's review, loop back to `WriteWelcome` |
| "The welcome email goes out three working days before the start date" | `Welcome/AwaitSendDay` | a wait: timer at `dates.send` |
| "goes out"; "People Ops sends it as it stands and tells the manager" | `Welcome/SendWelcome` | a person's act, reported back; `manager-notice.md` is a composed notice |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `BeforeStart/DecideStart` | a person's decision; the escalation is the form |
| "On day one" (the offer can be withdrawn until then) | `BeforeStart/AwaitDayOne` | a wait: timer at `dates.start` |
| "The onboarding is cancelled" | `Onboarding/Cancel` | (engine) one leaf where every cancellation meets |
| "First week" | `Onboarding/FirstWeek` | composite |
| "If no buddy was named, People Ops assigns one from the team" | `FirstWeek/CheckBuddy`, `FirstWeek/AssignBuddy` | a decision, then a person's form |
| "On day one, the buddy (named by the manager in the request) meets the new hire" | `FirstWeek/MeetHire` | a person's act, reported back |
| "At the end of the week" | `FirstWeek/AwaitWeekEnd` | a wait: timer at `dates.weekEnd`, the Friday of the first week |
| "the new hire answers a short survey (1–5 rating and a comment)" | `FirstWeek/Survey` | a person's form |
| "A rating of 2 or below" | `FirstWeek/CheckRating` | a decision: `rating` against `lowRating` |
| "opens a follow-up conversation with People Ops" | `FirstWeek/FollowUp` | a person's act, reported back |

## Sentences moved or left out

| source | where | why |
| --- | --- | --- |
| "Owner: People Operations" | the `Cast` | names the role responsible, not work |
| "Use this checklist for every new employee from the signed offer" | one run per employee; the start parameter `contract` | the signed offer precedes the run |
| "The welcome email goes out three working days before", written after the escalation rule's date | `AwaitSendDay` after `ReviewWelcome` | the email goes out only once it is reviewed; a date already past sends at once |
| "tells the manager" | `manager-notice.md`, written by `SendWelcome`, and that form's message | People Ops sends it: no table can send email |
| the owner's answer "teams that had confirmed should be told the new date" | `new-date.md`, written by `PlanDates` when `moved` | the same |

## Required contents

| list | carried to its writer by |
| --- | --- |
| request: name, role, team, start date, laptop choice | fields of the form of `Request`; checked by `CheckRequest` |
| accounts: email, chat, code hosting | the form of `OrderLaptop` (`accounts`), required by its rule |
| badge and desk | the form of `PrepareDesk` (`badge`, `deskNumber`), required by its rule |
| email: start time, reception contact, first-week schedule | fields of the form of `WriteWelcome`, each required |
| email: desk number | `confirmations/facilities.txt`, put in by `ComposeWelcome` |
| survey: 1 to 5 rating, comment | fields of the form of `Survey`; the comment may be left blank |

## Done when

| done when | rule |
| --- | --- |
| request complete | `CheckRequest` `requestComplete`: none of the five blank, the date usable |
| IT confirmed | `OrderLaptop` `equipped`: asset tag given, accounts created |
| Facilities confirmed | `PrepareDesk` `deskReady`: desk number given, badge ready |
| Payroll confirmed | `RegisterContract` `registered` |
| "all three have confirmed" | `Prepare` `allConfirmed`: every child ended on `confirmed` |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `CheckRating` `complete`, `FollowUp` `complete` |

## Otherwise

| row | route |
| --- | --- |
| something is missing in the request | `requestIncomplete` back to `Request`, with the note |
| laptop out of stock | `outOfStock` to `ChooseLaptop`: `otherModel` or `waitForStock` |
| contract not attached | `missing` to `AskContract` |
| not all confirmed in time | `late` to `DecideStart` |
| a team cannot confirm (a form of its part is declined) | `unconfirmed`, then `teamUnconfirmed` to `DecideStart` at once (owner's answer) |
| the Head of People moves the date | `dateMoved` to `PlanDates`, then `Prepare` for the teams still to confirm (owner's answer) |
| the manager declines to review | `notReviewed`: the email goes out as it stands |
| no buddy named | `noBuddy` to `AssignBuddy`; declined: `unassigned`, on without a meeting |
| the buddy declines | `notMet`: on, since completion does not depend on the meeting |
| the survey or the follow-up is declined | the `incomplete` end (new) |
| any other form before day one is declined | `dropped`, then the `cancelled` end |

## Ends

| end | what the source requires of it |
| --- | --- |
| `complete` | the survey is in and, for a rating of 2 or below, the follow-up is held: `CheckRating` and `FollowUp` are the only ways in |
| `cancelled` | the offer is withdrawn before day one, or the Head of People cancels; `status` names the cause |
| `incomplete` | (assumed) the survey or the follow-up was declined after day one, when the source no longer allows a cancellation |

## Loops

| loop | bound |
| --- | --- |
| `Request` → `CheckRequest` → `Request` | none in the source; the manager may decline |
| `OrderLaptop` → `ChooseLaptop` → `AwaitStock` → `OrderLaptop` | none in the source; ended by the escalation date |
| `WriteWelcome` → `ComposeWelcome` → `ReviewWelcome` → `WriteWelcome` | "at most two rounds": `reviewRounds` against `maxReviewRounds`, then `acceptedAsIs` |
| `Prepare` → `DecideStart` → `PlanDates` → `Prepare` | none in the source; the Head of People may cancel |
| forms asked again until usable (`OrderLaptop`, `PrepareDesk`, `AskContract`, `AssignBuddy` by the engine; `DecideStart` by `dateUnusable` and `WriteWelcome` by `partBlank`, since their withdrawal form stays open) | none; each may be declined |

## Two sentences deciding one case

| case | sentences | order |
| --- | --- | --- |
| the offer is withdrawn while another form is answered | "cancelled if the offer is withdrawn at any point before day one" against each step's own route | the withdrawal wins: its rule comes first in every table (`cases.json`, `ReviewWelcome`) |
| the manager asks for changes a third time | "asks for changes" against "after that People Ops sends it as it stands" | the bound wins, being more specific (`cases.json`, `ReviewWelcome`) |
| IT waits for stock when the escalation date comes | "waiting means IT tries again the next working day" against "has not confirmed five working days before" | the escalation wins: the timer is the parent's, and leaving `Prepare` stops the wait |

## Outside resources

| resource | how |
| --- | --- |
| the signed contract file | start parameter `contract` (a link or a path), shown to Payroll; nothing opens it |
| laptop shop, account systems, badge system, payroll system, email | people act in them and report back in forms; no agent, no fake |

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run: `Onboarding`) | `Request`, `ChooseLaptop`, `ReviewWelcome` | `submitted`, `dropped` (`Request`), `otherModel`, `waitForStock`, `unconfirmed` (`ChooseLaptop`), `approved`, `changesAsked`, `notReviewed` |
| IT | `OrderLaptop` | `equipped`, `outOfStock`, `unconfirmed` (`OrderLaptop`) |
| Facilities | `PrepareDesk` | `deskReady`, `unconfirmed` (`PrepareDesk`) |
| Payroll | `RegisterContract` | `registered`, `unconfirmed` (`RegisterContract`) |
| People Ops | `AskContract`, `WriteWelcome`, `SendWelcome`, `AssignBuddy`, `FollowUp` | `attached` (`AskContract`), `unconfirmed` (`AskContract`), `written`, `sent`, `dropped` (`WriteWelcome`), `dropped` (`SendWelcome`), `buddyAssigned`, `unassigned`, `complete` (`FollowUp`), `incomplete` (`FollowUp`), `withdrawn` |
| Head of People | `DecideStart` | `dateMoved`, `calledOff`, `dropped` (`DecideStart`) |
| buddy | `MeetHire` | `met`, `notMet` |
| new hire | `Survey` | `surveyed`, `incomplete` (`Survey`) |
| (check) | `CheckRequest`, `CheckContract`, `ReviewWelcome`, `CheckBuddy` | `requestComplete`, `requestIncomplete`, `attached` (`CheckContract`), `missing`, `acceptedAsIs`, `buddyNamed`, `noBuddy`, `dateUnusable` (`DecideStart`), `partBlank` (`WriteWelcome`) |
| (decision) | `Dispatch`, `CheckRating` | `it`, `facilities`, `payroll`, `lowRating`, `complete` (`CheckRating`) |
| (handler) | `PlanDates`, `ComposeWelcome`, `Publish`, `Cancel` | `planned`, `composed`, `confirmed`, `cancelled` |
| (join) | `Prepare` | `allConfirmed`, `teamUnconfirmed` |
| (clock) | `AwaitStock`, `Prepare`, `AwaitSendDay`, `AwaitDayOne`, `AwaitWeekEnd` | `retry`, `late`, `sendDay`, `dayOne`, `weekEnded` |

## Goals

- `Onboarding`, "complete, with the survey in" (`complete`): `FirstWeek` (`Survey`, `CheckRating`).
- `Onboarding`, "when its rating was low, the follow-up held" (`complete`): `FirstWeek` (`FollowUp`).
- `Onboarding`, "cancelled before day one, with the cause" (`cancelled`): `BeforeStart` sets `status`, `Cancel` closes.
- `Onboarding`, "incomplete, naming what was not done" (`incomplete`): `FirstWeek` (`Survey`, `FollowUp`).
- `BeforeStart`, "the request is complete": `Request`, `CheckRequest`.
- `BeforeStart`, "the three teams have confirmed": `PlanDates`, `Prepare`, and `DecideStart` when one has not.
- `BeforeStart`, "the welcome email is sent": `Welcome`; "on day one": `AwaitDayOne`.
- `Welcome`, "welcome.md holds the welcome email as it was sent": `WriteWelcome`, `ComposeWelcome`, `ReviewWelcome`, `AwaitSendDay`, `SendWelcome`; "manager-notice.md tells the manager": `SendWelcome`.
- `FirstWeek`, "complete when the survey is in and the follow-up is held": `AwaitWeekEnd`, `Survey`, `CheckRating`, `FollowUp`; the meeting: `CheckBuddy`, `AssignBuddy`, `MeetHire`.
- `TeamTask`, "what it confirmed with": `Dispatch`, then `Equipment` (asset tag), `PrepareDesk` (desk number) or `ContractRegistration` (registered contract), then `Publish`.
- `Equipment`: `OrderLaptop`, `ChooseLaptop`, `AwaitStock`; `ContractRegistration`: `CheckContract`, `AskContract`, `RegisterContract`.
- Actions: "orders the laptop and creates the accounts": `OrderLaptop`, IT. "prepares the badge and the desk": `PrepareDesk`, Facilities. "registers the contract": `RegisterContract`, Payroll. "escalates to the Head of People": `Prepare` to `DecideStart`, People Ops (the engine does it on time). "sends it … and tells the manager": `SendWelcome`, People Ops. "meets the new hire": `MeetHire`, the buddy.
