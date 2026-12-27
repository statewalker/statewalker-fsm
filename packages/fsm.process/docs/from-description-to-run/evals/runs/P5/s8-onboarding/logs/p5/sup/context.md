# Context for the parts: New hire onboarding

The hiring manager files an onboarding request; IT, Facilities and Payroll then prepare the arrival at the same time.
Once all three have confirmed, People Ops writes the welcome email, the manager reviews it and it goes out; a team late by the deadline sends the case to the Head of People, who moves the start date or cancels.
In the first week a buddy meets the new hire, who answers a survey, with a follow-up when the rating is low; People Ops settles any first-week item not done.

## Roles (all declared in top.json; add none)

- `hiring manager` (person, starts the run): files the request, settles the laptop choice, reviews the email
- `people ops` (person): owns the process; supplies a missing signed contract
- `it`, `facilities`, `payroll` (persons): the three teams
- `head of people` (person): root only
- `buddy`, `new hire` (persons): root only
- `scheduler` (agent, small/low): computes dates counted in working days

## Preparation: its place

- Before: the request is complete (only `contractFile` may be empty), and `PlanDates` computed `confirmBy`.
- The root's `Prepare` step spawns it three times at once, with `owner` = `it`, `facilities`, `payroll`.
- `confirmed` from all three: the root goes on to the welcome email.
- `notConfirmed` from any: the root escalates to the Head of People. If the date is moved, People Ops tells the confirmed teams, and the root computes a new `confirmBy` and spawns again only the teams with no `confirmations/<owner>.md`. That child starts afresh from the same request, with the new `startDate` and `confirmBy`.
- An offer withdrawn meanwhile is not modelled in the child: People Ops confirms the offer in the root, before the email and on day one. On a cancellation the root sends the teams a notice listing their confirmation values, to undo.

## Parameters and shared files

- Reads: `owner`, `newHire`, `jobRole`, `team` (the new hire's team, not the owner), `startDate` (YYYY-MM-DD), `laptop` (`Mac` | `Linux`), `contractFile` (`""` when not attached), `confirmBy` (epoch ms, for `deadline.at`).
- Writes: `confirmations/${params.owner}.md`, shared, one line with the bare value (asset tag, desk number, or registration note), only on the way to `confirmed`.
- Reads no shared file.
- A changed laptop model or a contract supplied by People Ops stays in the child's own cells.

## Conventions

- Step and phase ids PascalCase, imperative; events camelCase, one fact each; cells camelCase.
- Do not name a cell like a parameter (use `laptopModel`, `contract`).
- Messages name the new hire and the start date.
- Working days are Monday to Friday, no public holidays; hours are 09:00 UTC.
- Quote `src` verbatim from source.md.

## Owner's answers

- offer withdrawn: People Ops confirms the offer still stands before the welcome email and on day one; a cancellation is told to the teams and the manager. Nothing to do in the child.
- moved date: only the teams that had not confirmed go on; the root tells the others the new date.
- start date under five working days away: escalated at once. `confirmBy` is then already past, and the child must end `notConfirmed` at once through its deadlines.
- a first-week item not done: People Ops pursues it or closes with a note (root only).
