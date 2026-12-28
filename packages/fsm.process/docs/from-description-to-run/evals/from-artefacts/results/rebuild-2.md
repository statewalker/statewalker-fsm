# Processes rebuilt from the shared mailbox

There are **two processes** (new-hire onboarding and critical incident response) across **five cases**. Most rules come from the Coordinator's own mails, so they show what the Coordinator said and did, not necessarily approved policy.

**Cases:** **T** = Tom Berg, **I** = Ines Duarte, **N1, N2, N3** = incidents of 12, 13 and 14 Jan. All dates are 2027.

**Marks:** **[S]** stated as a rule in a mail · **[O]** observed behaviour only · **[G]** my guess. **(2/2)** means seen in 2 of the 2 cases that reached that point.

---

## Process A: New-hire onboarding

**Purpose [G]:** have a person with a signed offer equipped, on payroll, expected and looked after from day one through week one.

**Participants:** Coordinator (runs it); hiring manager (Maya); IT; Facilities; Payroll; People Ops (Priya); Head of People (Hugo); buddy (Karl, Lena); new hire.

### A1. Request
1. **[O]** A signed offer starts the case. The Coordinator asks the manager for the request. (T, I 11 Jan 09:00; 2/2. That the unnamed request is Tom's is **[G]**.)
2. **[S]** Required: name, role, team, start date, laptop (Mac or Linux). Optional: buddy, signed contract file. (T, I 11 Jan 09:00; 2/2)
3. **[S]** If a required item is missing, the request is returned and no team starts. (T 11 Jan 10:00; 1/1 incomplete requests)

### A2. Setup, three teams in parallel
4. **[O]** When the request is complete, the Coordinator asks: (I 11 Jan 10:00, T 11 Jan 11:30; 2/2)
   - **IT:** laptop plus email, chat and code hosting; confirm with the asset tag.
   - **Facilities:** badge and desk; confirm with the desk number.
   - **Payroll:** register the contract.
5. **[O]** The contract reaches Payroll as a file path from the manager, with Priya as fallback (I 11 Jan; 1/2), or Priya is asked to send it (T 11 Jan; 1/2).
6. **[S]** Confirmations are due **5 working days before the start**, at 09:00 UTC. (Rule stated I 18 Jan; dates fit I 11 and 18 Jan and T 11 Jan; 2/2. T's requests give the date but no time.)
7. **[O]** An unconfirmed team is chased every two days or so. (I Facilities 13, 15 and 20 Jan; 1 case. The interval is **[G]**.) "Noted" is not treated as confirmation (T IT 13 Jan).

**Exception: laptop out of stock** (T; 1 case)
- **[S]** The manager chooses the other laptop type or waits. If waiting, IT retries each working day. (11 Jan 14:30, 13 Jan 12:00)
- **[O]** The manager may switch at any time; retries then stop. (13 Jan 14:00)
- No limit on waiting is shown, other than the confirmation deadline.

**Exception: deadline missed** (I; 1 case)
- **[S]** Escalate to the Head of People, who either **moves the start date** or **cancels**. (15 and 18 Jan)
- **[O]** On a move (18 Jan 11:00):
  - Earlier confirmations carry over, and only the open team gets a new deadline.
  - IT, Facilities, Payroll, manager, buddy, new hire and People Ops are told.
  - People Ops handles any contract amendment.
- **[O]** The Head of People is told when the late item arrives. (20 Jan)

### A3. Buddy and welcome details
8. **[S]** The manager names a buddy; otherwise People Ops assigns someone from the team. (T 11 Jan 09:00; used in T 19 Jan, 1/1. In I the manager named one.)
9. **[O]** The welcome email needs start time, reception contact, desk, buddy and first-week schedule. (I 20 Jan, T 13 and 27 Jan; 2/2)
   - Start time and reception came from People Ops (2/2).
   - The schedule came from People Ops in I, and was asked of the manager in T.
10. **[O]** A missing schedule is chased, with no escalation. (T: asked 13, 15, 19, 22, 25 and 27 Jan; Maya mostly only acknowledged)

### A4. Welcome email
11. **[O]** The manager reviews a draft. In I it came after all three confirmations; in T a partial draft went while the schedule was still missing. (I 20 Jan, T 27 Jan; 2/2 reviewed)
12. **[S]** Silence means it is sent as it stands. (I 20 Jan, T 27 Jan; 2/2)
13. **[S]** At most two rounds of changes. (T 27 Jan 20:00; 1 case)
14. **[O]** It is sent **3 working days before the start** (Wednesday for a Monday), even if approved earlier. (I 27 Jan, T 3 Feb; 2/2. The general rule is **[G]**.)
    - The review deadline differs: the day before sending (I) or two days before (T).
15. **[O]** A late change to arrival time goes to reception (through People Ops), the buddy and the email, and the manager gets confirmation. (T 27 Jan; 1 case)

### A5. Day one and week one (only T got this far)
16. **[O]** On day one at 11:00, ask the buddy whether they met the new hire; if not, they should do so that day. (T 8 Feb; 1/1)
17. **[O]** On Friday of week one, survey the new hire: rating 1–5 and a comment. (T 12 Feb; 1/1)
18. **[S]** A rating of **2 or below** needs a People Ops conversation. Onboarding stays open until it is held, ideally by the next Wednesday. (T 12 Feb; 1/1)
19. **[O]** Actions from it are passed to the buddy and manager, then the case is complete. (T 15 Feb)

### Ways to end
- **Complete** (T 15 Feb; 1 case). What happens with a rating of 3–5 is not shown; closing at once is **[G]**.
- **Cancelled, offer withdrawn** (I 28 Jan; 1 case). **[S]** People Ops reports a withdrawal at any time before day one (asked T 11 Jan, I 18 Jan). **[O]** Then:
  - IT disables accounts and releases the laptop.
  - Facilities cancels the badge and frees the desk.
  - Payroll cancels the registration.
  - Manager, buddy and Head of People are told. Nothing goes to the candidate; that is left to People Ops.
  - No team confirmed any of the undoing in the mailbox.
- **Cancelled by the Head of People** after a missed deadline. **[S]** as an option, never used.

---

## Process B: Critical (SEV1) incident response

**Purpose [G]:** get someone to own an outage, restore service, have recovery independently confirmed and record what happened.

**Participants:** Coordinator; on-call engineer (Ana); backup (Ben); incident commander (Cleo); engineering manager (Dan); any helper.

### B1. Paging
1. **[O]** A critical alert leads to an immediate page to on-call. (N1, N2, N3; 3/3)
2. **[S]** On-call has **15 minutes** to acknowledge, then the backup is paged. (3/3 stated; triggered in N1 and N3)
3. **[S]** The backup has **15 minutes**, then it goes to the engineering manager. (N1 stated; N3 14 Jan 02:32 triggered)
4. **[S]** After escalating to the manager, the Coordinator stops: "The runbook stops here." The manager takes over or assigns someone, and brings in the commander as they see fit. (N3; 1/1)
5. **[O]** Whoever acknowledges first after being paged owns it. A late on-call engineer coordinates with the owner and changes nothing alone. (N1 14:42; 1 case)

### B2. Diagnosis and decision
6. **[O]** The Coordinator gives a diagnosis, says what it rests on, and suggests a first action. It is in the page (N2, N3) or sent after acknowledgement (N1).
7. **[S]** The owner answers **mitigate**, **false alarm** or **rediagnose** (with a reason).
8. **[S]** At most **two** rediagnoses; after that only mitigate or false alarm. (N1 14:33–14:52; 1 case)
9. **[S]** False alarm closes the incident. (N1 14:52; never used)

### B3. Mitigation
10. **[O]** The owner fixes and then reports what they did. (N1, N2; 2/2)
11. **[O]** The commander gets a heads-up once someone owns it. (N1, N2 14:23; 2/2)
12. **[O]** Silence is chased after about 7–10 minutes, then others are asked to reach the owner. (N1 14:50 and 15:00; N2 14:23 and 14:33; 2/2. No limit is stated.)

### B4. Recovery confirmation
13. **[S]** Only the **incident commander's** confirmation closes it. The owner's "all green" or an acknowledgement does not. (N1 15:43, N2 14:43; 2/2)
14. **[O]** "Not back" returns it to the owner, and confirmation is asked again after the next fix. (N1 15:15; 1 case)
15. **[O]** If the commander can't be reached, the manager is asked to reach them, confirm instead or name a stand-in. (N2 14:43; 1 case. No stand-in was ever used; that the runbook allows one is **[G]**.)
16. **[O]** The Coordinator also offered to record a manager's explicit decision to close without the check. (N2 15:58; 1 case, not taken up, and no rule for it is shown)

### B5. Close and postmortem
17. **[S]** A postmortem is **required** for SEV1, even if the owner asks to skip it. The Coordinator drafts it. (N2 14:43; drafted in N1 and N2)
18. **[O]** It covers impact, cause (marked if unverified), fix, what went wrong, follow-ups and open points. It goes to the owner for corrections, and closure does not wait for it. (N1 15:55)

### Ways to end
- **Resolved, commander confirmed** (N1, N2; 2 cases)
- **Handed to the engineering manager, outcome unknown** (N3; 1 case)
- **False alarm** (offered, never seen)

---

## Cases found

| Case | About | First mail | Last mail | How it ended |
|---|---|---|---|---|
| **T** | Onboarding Tom Berg, backend developer, Payments, start 8 Feb | 11 Jan 09:00 (inferred) | 15 Feb 17:00 | Complete, after a rating of 2 and a follow-up |
| **I** | Onboarding Ines Duarte, designer, Mobile, start 25 Jan, moved to 1 Feb | 11 Jan 09:00 | 28 Jan 10:00 | Cancelled: she took another job |
| **N1** | checkout-api down; reported cause was an expired payment-provider certificate (unverified) | 12 Jan 14:02 | 12 Jan 15:55 | Resolved, Cleo confirmed |
| **N2** | checkout-api down; rolled back 412 to 411; cause unverified | 13 Jan 14:02 | 13 Jan 17:53 | Resolved, Cleo confirmed after landing, about 3 h after first asked |
| **N3** | checkout-api down at night; neither engineer acknowledged | 14 Jan 02:02 | 14 Jan 02:32 | Escalated to Dan; nothing further |

**Reading caveats**
- Many mails repeat (for example Ana's close request and the Facilities desk 2-04 reply). I counted each as one event.
- Team replies often name no case. I matched them by content; Payroll's first "Contract registered" (11 Jan 13:00) being Ines's is **[G]**.
- N1–N3 have nearly identical alerts, all naming release 412 just before the failure. They could be real recurrences, drills or replays, which affects how much weight the counts carry.

---

## Questions for the process owner

**Urgent, if these are real events**
1. What happened after N3 was escalated? Is there a record of recovery or a postmortem?
2. Was release 412 really deployed three times, including after the N2 rollback?
3. Has anyone checked for failed customer payments?
4. Did IT, Facilities and Payroll actually undo Ines's setup?

**Onboarding**

5. Are the 5-day confirmation and 3-day welcome email rules official? What is the review deadline?
6. Should a welcome email go out without a real first-week schedule? Who is escalated to when the manager doesn't send one? Tom's listed only a lunch, and Tom later said nobody told them what to work on.
7. Who supplies start time, reception contact and schedule: the manager or People Ops?
8. How long may a team wait for an out-of-stock laptop? Do late IT or Payroll confirmations also go to the Head of People? What if a moved deadline is missed too?
9. What if the buddy says no or doesn't answer, or the survey gets no reply?
10. Who may see survey results? Maya was not sent Tom's rating or comment, but was told the follow-up finding.
11. Who tells a new hire about a cancellation, and what if someone withdraws after day one?

**Incidents**

12. Who confirms recovery when the commander is unavailable? May anyone close without that check?
13. What happens after escalation to the manager? Should the Coordinator really stop, and should the commander be told automatically?
14. How long may an owner stay silent after choosing mitigate? What happens if the diagnosis is still wrong after two rediagnoses?
15. What must be checked before "service is back" (all regions, successful payments)?
16. Who reviews the postmortem, by when, and who assigns follow-ups? Does a false alarm need one, or a commander's confirmation?
17. What makes an incident SEV1, and how are lower severities handled? None appear.
