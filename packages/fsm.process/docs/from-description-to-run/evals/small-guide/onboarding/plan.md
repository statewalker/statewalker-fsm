# New hire onboarding

A new employee is brought from the signed offer to the end of the first week: equipped, welcomed, met by a buddy and heard in a survey; or the onboarding is cancelled and everybody concerned knows.

## Who takes part

- **peopleOps** (People Ops): Owns the process: checks the request, provides the contract file, writes the welcome email, assigns a buddy if none was named, holds the follow-up, records a withdrawn offer.
- **manager** (Hiring manager): Fills in the request, decides about the laptop if it is out of stock, names the buddy, reviews the welcome email.
- **it** (IT): Orders the laptop and creates the accounts.
- **facilities** (Facilities): Prepares the badge and the desk.
- **payroll** (Payroll): Registers the contract.
- **headOfPeople** (Head of People): Moves the start date or cancels when a confirmation is missing or refused.
- **buddy** (Buddy): Meets the new hire on day one.
- **newHire** (New hire): Starts work, gets the welcome email, answers the survey.

## Storyline Request: The onboarding request is complete.

1. **Fill**: Name, role, team, start date and laptop choice are all known. Asks manager: "Please fill in the onboarding request: the new hire's name, role and team, the start date, and the laptop (Mac or Linux). Please also name a buddy, if you have one in mind.". Lasts until hire and startDate and laptop. Limit 1d after asking, then 5 reminder(s), then the lead.

## Storyline IT: The laptop is ordered and the accounts exist.

1. **Order**: IT has confirmed with the asset tag, or said that the laptop is out of stock. Begins once Request is over. Asks it: "Please order the laptop the manager has chosen and create the accounts (email, chat, code hosting). Confirm with the asset tag of the laptop, or tell us if the laptop is out of stock.". Lasts until (assetTag or outOfStock). Limit 9d before startDate, then 1 reminder(s), then the lead. At most 10 round(s), then the lead. If outOfStock: Choose.
2. **Choose**: The manager has picked the other model or decided to wait. Asks manager: "The chosen laptop is out of stock. Do you take the other model, or shall IT wait and try again the next working day?". Lasts until stockAnswer. Limit 1d after asking, then 2 reminder(s), then the lead. At most 10 round(s), then the lead. If stockAnswer is "otherModel": Order. If stockAnswer is "wait": Wait.
3. **Wait**: The next working day has come and IT tries again. Lasts until 1d after stockAnswer. At most 10 round(s), then the lead. If stockAnswer is "wait": Order.

## Storyline Facilities: The badge and the desk are ready.

1. **Prepare**: Facilities has confirmed with the desk number. Begins once Request is over. Asks facilities: "Please prepare the badge and the desk for the new hire and confirm with the desk number.". Lasts until deskNumber. Limit 9d before startDate, then 1 reminder(s), then the lead.

## Storyline Payroll: The contract is registered.

1. **Register**: Payroll has registered the contract, or said that the signed file is missing. Begins once Request is over. Asks payroll: "Please register the new hire's contract and say when it is done. If you do not have the signed contract file, tell us.". Lasts until (contractRegistered or contractMissing). Limit 9d before startDate, then 1 reminder(s), then the lead. At most 3 round(s), then the lead. If contractMissing: File.
2. **File**: Payroll has the signed contract file. Asks peopleOps: "Payroll does not have the signed contract file. Please send it to them and say when it is done.". Lasts until contractSent. Limit 1d after asking, then 2 reminder(s), then the lead. At most 3 round(s), then the lead. If contractSent: Register.

## Storyline Escalation: A missing or refused confirmation is decided by the Head of People.

1. **Watch**: All three teams have confirmed, or five working days before the start date have come. Begins once Request is over. Lasts until (1w before startDate or IT is over and Facilities is over and Payroll is over). At most 4 round(s), then the lead. If IT is over and Facilities is over and Payroll is over: Done. If 1w before startDate: Decide.
2. **Decide**: The Head of People has moved the start date or cancelled, or the missing confirmations have come after all. Asks headOfPeople: "Not all of IT, Facilities and Payroll have confirmed for this new hire; we tell you which are open and any reason given. Do you move the start date (if so, to which day?) or cancel the onboarding?". Lasts until (dateMoved or cancels or IT is over and Facilities is over and Payroll is over). Limit 1d after asking, then 2 reminder(s), then the lead. At most 4 round(s), then the lead. If dateMoved: Watch. If IT is over and Facilities is over and Payroll is over: Settled.
3. **Settled**: The Head of People knows that no decision is needed any more. Tells headOfPeople: IT, Facilities and Payroll have now all confirmed for this new hire. The question whether to move the start date or cancel is settled; no decision is needed any more, and the start date stays as it is (name it)..
4. **Done**: All three teams have confirmed; nothing is left to escalate. Lasts until IT is over and Facilities is over and Payroll is over.

## Storyline Welcome: The new hire has the welcome email three working days before the start.

1. **Write**: The welcome email is written. Begins once IT is over and Facilities is over and Payroll is over. Asks peopleOps: "All three teams have confirmed. Please write the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule. Send us the text.". Tells manager: All three teams have confirmed and the welcome email is being written. Name the day on which it goes out (three working days before the start date, or as soon as it is written if that day has already come). Wishes for the email or the first-week schedule should reach us before then.. Lasts until draft. Limit 1d after asking, then 5 reminder(s), then the lead.
2. **Review**: The manager has approved the email or asked for changes, or it is time to send it. Asks manager: "Here is the welcome email for your new hire. Do you approve it, or what should be changed? Without an answer it goes out as it stands three working days before the start.". Lasts until (approved or changes or 5d before startDate). Limit 6d before startDate, then 1 reminder(s), then the lead. If approved: Send. If changes: Revise. If 5d before startDate: Send.
3. **Revise**: The changes of the first review are in the email. Asks peopleOps: "The manager asks for changes to the welcome email. Please make them and send us the new text.". Lasts until (revised or approved or 5d before startDate). Limit 1d after asking, then 2 reminder(s), then the lead. If approved: Send. If revised: ReviewAgain. If 5d before startDate: Send.
4. **ReviewAgain**: The manager has approved the changed email or asked for changes a second time, or it is time to send it. Asks manager: "Here is the changed welcome email. Do you approve it, or what should still be changed? This is the last round; after it the email goes out as it stands.". Lasts until (approved or changesAgain or 5d before startDate). Limit 6d before startDate, then 1 reminder(s), then the lead. If approved: Send. If changesAgain: ReviseAgain. If 5d before startDate: Send.
5. **ReviseAgain**: The changes of the second review are in the email. Asks peopleOps: "The manager asks for changes a second and last time. Please make them and send us the final text; there is no further review.". Lasts until (revisedAgain or approved or 5d before startDate). Limit 1d after asking, then 2 reminder(s), then the lead. If approved: Send. If revisedAgain: Send. If 5d before startDate: Send.
6. **Send**: The welcome email is sent and the manager knows. Begins once 5d before startDate. Tells newHire: The welcome email in its latest text, with the latest start date and the latest desk number: start date and time, desk number, who to ask for at reception, and the first-week schedule.. Tells manager: The welcome email has gone out to the new hire. If the manager did not approve it, say plainly that it went out as it stood, and give the reason that is true: the confirmations came too late for a review; or there was no answer in time; or the changes asked for could not be made in time, and then list the ones that are not in the email; or the two rounds of changes were used up.. Can not be taken back.

## Storyline Buddy: The new hire is met by a buddy on day one.

1. **Assign**: There is a buddy. Begins once Request is over. Asks peopleOps: "The new hire has no buddy yet. Please assign one from the team and tell us who it is.". Lasts until buddyName. Limit 1d after asking, then 5 reminder(s), then the lead. At most 3 round(s), then the lead.
2. **Meet**: The buddy has met the new hire. Begins once the time of startDate and IT is over and Facilities is over and Payroll is over. Asks buddy: "Your new colleague (give the name, role and team) starts today. Please meet them and tell us when you have.". Lasts until met. Limit 1d after asking, then 5 reminder(s), then the lead. At most 3 round(s), then the lead.

## Storyline Week: The survey of the first week is in.

1. **Survey**: The new hire has given a rating and a comment. Begins once 4d after startDate and IT is over and Facilities is over and Payroll is over. Asks newHire: "Your first week is coming to an end. How was it, from 1 (poor) to 5 (very good)? Please add a short comment.". Lasts until rating and comment. Limit 2d after asking, then 5 reminder(s), then the lead.

## Storyline FollowUp: After a rating of 2 or below, the follow-up conversation is held; after a better one, none is needed.

1. **Hold**: The follow-up conversation is held. Begins once (rating is "1" or rating is "2"). Asks peopleOps: "The new hire rated the first week 2 or below. Please hold a follow-up conversation with them and say when it has taken place.". Lasts until followUpHeld. Limit 2d after asking, then 5 reminder(s), then the lead.

## What can be settled

- **hire** (text, may be said again): The new hire's name, role and team are all three given. Said by manager. Told to peopleOps, it, facilities, payroll.
- **startDate** (date, may be said again): The day on which the new hire starts. Said by manager, headOfPeople. Told to peopleOps, manager, it, facilities, payroll, buddy, newHire.
- **laptop** (text, may be said again): Which laptop the new hire gets, Mac or Linux. Said by manager. Told to it, peopleOps.
- **missing** (text, may be said again): People Ops returns the request; this is missing in it. Said by peopleOps. Told to manager.
- **buddyName** (text, may be said again): Who the buddy of the new hire is. Said by manager, peopleOps. Told to buddy, peopleOps, manager.
- **assetTag** (text, may be said again): The laptop is ordered and the accounts are created; this is the asset tag of the laptop. Said by it. Told to peopleOps. Leads to IT: over.
- **outOfStock** (yes, may be said again): The chosen laptop is out of stock. Said by it. Told to nobody: the manager hears it when asked to pick the other model or to wait.
- **stockAnswer** (otherModel / wait, may be said again): Whether to take the other laptop model or to wait for the chosen one. Said by manager. Told to it.
- **deskNumber** (text, may be said again): The badge and the desk are ready; this is the desk number. Said by facilities. Told to peopleOps.
- **contractRegistered** (yes, may be said again): The contract is registered. Said by payroll. Told to peopleOps. Leads to Payroll: over.
- **contractMissing** (yes, may be said again): Payroll does not have the signed contract file. Said by payroll. Told to nobody: People Ops hears it when asked for the file.
- **contractSent** (yes, may be said again): People Ops has provided the signed contract file. Said by peopleOps. Told to payroll.
- **refuses** (text, may be said again): A team will not do its part before the start, or the manager will not decide about the laptop, or People Ops will not provide the contract; with the reason. Said by it, facilities, payroll, manager, peopleOps. Told to peopleOps. Leads to Escalation: Decide.
- **dateMoved** (yes, may be said again): The Head of People moves the start date and has named the new day. Said by headOfPeople. Told to nobody: the new start date itself is told to everybody.
- **cancels** (yes, may be said again): The Head of People cancels the onboarding. Said by headOfPeople. Told to peopleOps, manager, it, facilities, payroll, buddy, newHire. Leads to Request: over; IT: over; Facilities: over; Payroll: over; Escalation: over; Welcome: over; Buddy: over; Week: over; FollowUp: over.
- **withdrawn** (yes): The offer is withdrawn before day one. Said by peopleOps. Told to manager, it, facilities, payroll, headOfPeople, buddy, newHire. Leads to Request: over; IT: over; Facilities: over; Payroll: over; Escalation: over; Welcome: over; Buddy: over; Week: over; FollowUp: over.
- **draft** (text): The welcome email is written; this is its text. Said by peopleOps. Told to nobody: the manager gets it when asked to review it.
- **approved** (yes): The manager approves the welcome email. Said by manager. Told to peopleOps.
- **changes** (text): The changes the manager asks for in the first review of the email. Said by manager. Told to peopleOps.
- **revised** (text): The email is changed after the first review; this is its new text. Said by peopleOps. Told to nobody: the manager gets it when asked to review it again.
- **changesAgain** (text): The changes the manager asks for in the second review of the email. Said by manager. Told to peopleOps.
- **revisedAgain** (text): The email is changed after the second review; this is its final text. Said by peopleOps. Told to nobody: there is no further review; the manager is told when the email goes out.
- **buddyOut** (yes, may be said again): The buddy can not do it; somebody else is needed. Said by buddy, manager. Told to peopleOps, manager. Leads to Buddy: Assign.
- **met** (yes): The buddy has met the new hire. Said by buddy. Told to nobody: both were there and nobody waits for it.
- **rating** (1 / 2 / 3 / 4 / 5): The rating the new hire gives in the survey, from 1 to 5. Said by newHire. Told to peopleOps. Leads to FollowUp: over if 3, over if 4, over if 5.
- **comment** (text): The comment the new hire gives in the survey. Said by newHire. Told to peopleOps.
- **followUpHeld** (yes): The follow-up conversation with the new hire was held. Said by peopleOps. Told to nobody: both were there.
- **deskChanged** (text, may be said again): The desk has changed after the welcome email went out; this is the new desk number. Said by facilities. Told to newHire, manager, peopleOps.

## Rules for every message

- The welcome email holds the start time, the desk number, who to ask for at reception and the first-week schedule, and always uses the latest start date and the latest desk number, even if its text was written before they changed.
- The message that tells a buddy that they are the buddy always holds the new hire's name, role and team and the current start date, also when the buddy is assigned late or replaces another.
- When the onboarding is cancelled, teams that have confirmed are asked to release what they prepared: IT disables the accounts and takes back the laptop, Facilities releases badge and desk, Payroll undoes the contract registration. Teams that have not confirmed are told to stop. Nobody has to report back.
- When the start date moves, the message says that it has moved, that what is already confirmed stays valid, and that only the teams still open go on, with the new date.
- The new hire does not hear of internal matters: stock problems, refusals, escalations, or changes asked for in the email.
- The survey rating and comment go to People Ops only, not to the manager or the buddy.
- If something is still missing in the request, the message to the manager names exactly what is missing.

## Ends

- **complete**: The new hire is welcomed and met, the survey is in and, if needed, the follow-up is held. When Welcome is over and Buddy is over and Week is over and FollowUp is over and not (cancels or withdrawn).
- **cancelledByHead**: The Head of People has cancelled the onboarding, and everybody concerned is told. When cancels.
- **offerWithdrawn**: The offer was withdrawn before day one, and everybody concerned is told. When withdrawn.

## What the text left open

- Who tells the process that the offer is withdrawn? People Ops, whoever decided it.
- Must anyone be told or anything undone when the onboarding is cancelled? People Ops tells the teams that confirmed, then it ends cancelled. A notice is enough; no tracked undo steps.
- Must teams that have confirmed confirm again when the start date moves? No, only the teams still open go on; the new date applies to the deadlines and the welcome email.
- What happens when a team, or someone it asks, refuses before the deadline? It is escalated to the Head of People at once, like a missing confirmation.
- What happens when someone does not do a step the text gives no other way for? They are asked again until it is done. After the reminders in the plan, the lead goes on chasing.
- What happens when the manager does not review the welcome email? It goes out as it stands and the manager is told.
- How are working days counted, when lengths are calendar days? Assumed: five working days are one week; three working days are counted as five calendar days, so that a weekend never makes the email late. If that falls on a weekend, the lead sends it on the next working day.
- Who else hears of a cancellation? Assumed: also the teams still at work, so that they stop, and the manager, the buddy and the new hire.
