# RESULT

**Unverified**: 1 process(es) compiled by the Formalize3 compiler from `model.json` (2310 lines) into 69 files (14183 lines). 47 generated path(s) pass; 1 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: NewsletterList
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (NewsletterList 77 pairs, 34 covering routes; 10 ms)
cases: ok (36 table leaves, 1824 cases, 44 from cases.json; 165 ms)
  paths-needed: 8 crossings, 8 covered, 0 no path checks; keep 2 of 48 paths: mail-missing-pause-mail-missing-again, real-in-line
  branches: 7 decision branches, 7 taken by a path
PASS       as-given (toolNotReached)
PASS       in-line (inLine)
PASS       mail-left-out-left-out-mail-down (ritaNotTold)
PASS       mail-left-out-pause-mail-left-out-again (someLeftOut)
PASS       mail-missing-missing-mail-down (toolNotReached)
PASS       mail-missing-missing-refused (toolNotReached)
PASS       mail-missing-pause-mail-missing-again (toolNotReached)
PASS       not-read (notRead)
PASS       note-read-pause-note-read-again (inLine)
PASS       note-read-read-not-noted (notRead)
PASS       note-read-read-time-refused (notRead)
PASS       note-start-pause-note-start-again (inLine)
PASS       note-start-start-refused (notRead)
PASS       put-on-pause-put-on-again (inLine)
PASS       read-changed-crm-down (notRead)
PASS       read-changed-pause-read-changed-again (inLine)
PASS       read-changed-read-refused (notRead)
PASS       read-in-time-late-some-left-out (someLeftOut)
PASS       read-wider-pause-read-wider-again (inLine)
PASS       read-wider-wider-down (notRead)
PASS       read-wider-wider-refused (notRead)
PASS       rita-not-told (ritaNotTold)
PASS       some-left-out (someLeftOut)
PASS       stopped-mail-left-out-pause (someLeftOut)
PASS       stopped-mail-missing-pause (toolNotReached)
PASS       stopped-note-read-pause (inLine)
PASS       stopped-note-start-pause (inLine)
PASS       stopped-put-on-pause (inLine)
PASS       stopped-read-changed-pause (inLine)
PASS       stopped-read-wider-pause (inLine)
PASS       stopped-take-off-pause (inLine)
PASS       stopped-take-off-shortly-pause (inLine)
PASS       stopped-tell-not-read-pause (notRead)
PASS       take-off-pause-take-off-again (inLine)
PASS       take-off-shortly-pause-take-off-shortly-again (inLine)
PASS       take-off-shortly-rest-not-taken-off (inLine)
PASS       take-off-shortly-rest-taken-off (inLine)
PASS       take-off-some-not-taken-off (inLine)
PASS       tell-not-read-not-read-mail-down (notRead)
PASS       tell-not-read-not-read-refused (notRead)
PASS       tell-not-read-pause-tell-not-read-again (notRead)
PASS       tool-not-reached (toolNotReached)
PASS       tool-reached-night-spent-what-to-tell-some-missing (toolNotReached)
PASS       tool-reached-night-spent-what-to-tell-some-refused (someLeftOut)
PASS       tool-reached-only-refused-what-to-tell-some-missing (toolNotReached)
PASS       tool-reached-only-refused-what-to-tell-some-refused (someLeftOut)
PASS       tool-reached-only-refused (inLine)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   NewsletterList/MailLeftOut: leftOutMailed → the end someLeftOut: sent as someLeftOut
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 2 | 3 | 0 |
| 1 | results | 3 | 2 | 0 |
| 1 | words | 2 | 0 | 0 |
| 2 | bounds | 1 | 3 | 0 |
| 2 | results | 1 | 2 | 0 |
| 2 | words | 1 | 1 | 0 |

Sent to the writer:

- high `NewsletterList/ReadCustomers`: Every try calls crm.changed with a fixed 24 hours counted back from the moment of that try, and tries can come up to about 6 hours after two o'clock (longer after stops). If the customer list first answers at 05:00, customers changed between 02:00 and 05:00 the day before fall in neither night's window. They are never put on or taken off, and nobody is told. (it says: "We take all customers that were changed in the last 24 hours.") Suggested: Fix the window at the run's start: ask on each try for changedHours plus the hours elapsed since the start, rounded up (or read from a fixed 'since' time).
- low `NewsletterList/Report`: The proof of 'no mail when nobody was left out' points to `WhatToTell.nobodyLeftOut`, and WhatToTell's outcome names that event too, but the state only has the event `inLine`. The promise is therefore tied to an event that no run can take. (it says: "If nobody was left out, she gets no mail.") Suggested: Point the acceptance and the outcome text at `WhatToTell.inLine`.
- high `NewsletterList/Report/MailMissing`: `missingRefused` and `missingMailDown` lead to the same `EndToolNotReached` as `missingMailed`, and neither writes `problem` because the call has no `tell`. When the mail is refused or the mail system stays down, the run ends exactly as if Rita had been told, and nothing records that Rita never heard who is missing or left out. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Add `tell` with `problem` for both failure events, declare `problem` as their output, and make the end or its results show that the mail did not go out.
- high `NewsletterList/TellNotRead`: `notReadRefused` and `notReadMailDown` lead to `EndNotRead` just as `notReadMailed` does, with no `tell`, so `problem` still holds only the customer list's error. A run whose mail to Rita failed cannot be told apart from one where Rita was told. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Record in `problem` (keeping the read error) that the mail did not go out and why, and make the end or its results say that Rita was not told.
- low `NewsletterList/Report/MailLeftOut`: The mail says the refused customers "were left out", but `leftOut` also holds people whose removal was refused and who are therefore still on the list. Only the individual line says "was not taken off"; the same heading is used in MailMissing. (it says: "Those who did not agree are taken off it.") Suggested: Word the heading neutrally, e.g. "The newsletter tool refused these customers; each line says what was not done", in both mails.
- medium `NewsletterList/Report/MailMissing`: On `missingRefused` or `missingMailDown` the reason is dropped: the call has no `tell` and the state no `problem` output, unlike MailLeftOut. The run ends `toolNotReached` with `problem` unset, exactly as when Rita was mailed, so nothing shows that she never heard who is missing or left out, although `problem` is promised to say why the mail to her did not go out. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Add `tell` for `missingRefused` and `missingMailDown` into `problem`, declare `problem` as an output of MailMissing, and require it in those two events, as MailLeftOut does.
- medium `NewsletterList/TellNotRead`: On `notReadRefused` or `notReadMailDown` the mail's refusal reason is kept nowhere: `problem` still holds only why the customers could not be read, and the run ends `notRead` just as when the mail went out. Whoever reads the result cannot tell that Rita was never told, although `problem` is promised to say why the mail to her did not go out. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: On these two events, add the mail's failure reason to `problem` while keeping the read reason, so the result says that Rita was not mailed and why.
- medium `NewsletterList/ReadInTime`: A first read that answers up to lateMinutes (5) after the start counts as in time, although its 24 hours are counted back from the answer. With last night's read at 02:00:00 and tonight's at 02:04, customers changed between 02:00 and 02:04 yesterday are in neither window and nobody is told, despite the promise 'however late the customer list answered'. The earlier window finding is therefore only partly put right. (it says: "We take all customers that were changed in the last 24 hours") Suggested: Make ReadChanged ask for changedHours + 1, or set the lateMinutes default to 0 so that any delay leads to the wider read.
- low `NewsletterList/ReadInTime`: An answer up to lateMinutes (5) after the start counts as in time, but the 24 hours are counted back from the answer, not from the start. A change made just after the previous night's read can then fall in neither night's list, and nobody is told, although ReadCustomers claims that everybody is held however late the answer was. (it says: "We take all customers that were changed in the last 24 hours.") Suggested: Ask for one hour more than changedHours in ReadChanged; putting or removing someone twice does no harm.
- medium `NewsletterList/TellNotRead`: The mail says who is missing is everybody changed "in the last 24 hours", but on `crmDown` it goes out after about six hours of retries (12 tries, 30 minutes apart). Rita reads that as a window counted from the mail, so those changed in the first hours of the real window, the 24 hours before the run started, fall outside it. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Have the mail say "changed in the 24 hours before the run started" and give that time (`startedAt`, or the nightly two o'clock).

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `NewsletterList (the `failed` routes of ReadCustomers, PutOn, TakeOff, TakeOffShortly, TellNotRead, MailLeftOut, MailMissing)`: Every `failed` goes to a pause and back to the same state with no count or deadline. A call that keeps stopping (for example, a customer record that fails the result schema) loops forever: Rita gets no mail, and a stuck PutOn means nobody is ever taken off. If it later recovers, it acts on a `customers` list that is days old and can put back someone who has withdrawn since. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Bound the stops by a count or the night's deadline, then go on to the route that records who is missing (or the problem) and mails Rita.
- medium `NewsletterList/Report/MailMissing and NewsletterList/TellNotRead`: When the mail is refused or the mail system stays down, MailMissing still ends as `toolNotReached` and TellNotRead as `notRead`, the same as when the mail went out. Neither sets `problem` to the mail's reason (TellNotRead leaves only the customer list's). Whoever started the run cannot tell that Rita was never told. (it says: "Rita gets a mail that says so, and who is missing.") Suggested: Keep the mail's failure reason in `problem` without losing the read problem, and end these routes as a distinct 'Rita not told' result, as MailLeftOut does.
- low `NewsletterList (ReadCustomers, PutOn, TakeOff and the mail states)`: Each state gets its own 12 tries at 30-minute pauses, so 'all night' is counted afresh each time. A customer list that answers only near the end of its tries, followed by an unreachable newsletter tool, means Rita is told about 12 hours after two o'clock; further late recoveries can carry a run towards the next night's run. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Set one end-of-night time at the start and have every retry of the read and the list updates give up at it.
- medium `NewsletterList/StoppedReadCustomersPause`: `failed` in ReadCustomers goes to a pause and back to ReadCustomers with no limit, and `problem` is set to "". If the call keeps stopping (for example on an answer that does not fit its schema), the run never reaches TellNotRead and Rita is never told that the customers could not be read; PutOn and TakeOff loop the same way, so the list stays unchanged with no mail. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Count the stops and, after a bounded number or once the night is spent, go on to the mail to Rita with the reason.
- medium `NewsletterList/ReadCustomers`: The window is the last `changedHours` hours counted from the moment of the successful call, and the call may succeed hours after two o'clock because of `readCustomersLater` retries. Customers changed between the previous night's read and the start of the shifted window are then never put on or taken off, are named nowhere, and the run can end `inLine`. (it says: "Every night at two o'clock we bring the newsletter list in line with our customer list.") Suggested: Fix the window's start at the run's beginning (24 hours before two o'clock), for example by passing a `since` time or widening the hours by the time already waited.
- medium `NewsletterList/ReadCustomers`: The first read succeeds late (say at 02:30), then ReadWider is refused or fails its 5 tries, and widerRefused or widerDown goes to TellNotRead. The customers already read are neither put on nor taken off, so those who withdrew stay on the list, and Rita is told that the customers could not be read and their names are not known. (it says: "We take all customers that were changed in the last 24 hours. Those who agreed to get the newsletter are put on the list, with their name and address. Those who did not agree are taken off it.") Suggested: When only the wider read fails, go on to UpdateList with the customers already read, and tell Rita that the earliest hours of the window could not be read.
- low `NewsletterList/ReadCustomers`: The new clock steps end the run as notRead when code.now is refused or gives no answer. From NoteStart the customer list is never tried, and from NoteRead customers that were read successfully are thrown away; in both cases the list is not changed and Rita is told the customers could not be read. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: Do not let a clock failure count as an unread customer list: after a failed NoteStart or NoteRead, still read the customers with a safely wider number of hours and go on to UpdateList.
- low `NewsletterList/ReadWider`: The hours asked for are computed from readAt, the time of the first answer, while crm.changed counts them back from the moment of each later try. The margin can be as little as one hour, so if retries plus stops (StoppedReadWiderPause, ReadWiderPause) push a successful try further past readAt than that, the oldest changes of the window are dropped silently. (it says: "We take all customers that were changed in the last 24 hours") Suggested: Note the time afresh before each try of ReadWider and compute the hours from it and startedAt.
- medium `NewsletterList/ReadCustomers`: When ReadChanged succeeds more than lateMinutes after the start and ReadWider then ends in widerRefused or widerDown, the customers already read are dropped and the run goes to TellNotRead. Rita is told the customers could not be read and their names are not known, although `customers` holds them, and nobody is put on or taken off the list. (it says: "If the customers cannot be read, or the tool cannot be reached all night, Rita gets a mail that says so, and who is missing.") Suggested: On widerRefused and widerDown, go on to UpdateList with the customers already read, and have Rita mailed that changes from the earliest hours of the window could not be read, and why.
- medium `NewsletterList/ReadCustomers`: A clock failure is reported as an unreadable customer list. On startNotNoted or startRefused the list is never asked, and on readNotNoted or readTimeRefused the customers were read successfully and are thrown away. In all four cases Rita is mailed "The customers could not be read ... their names are not known", the run ends notRead, and the list is left unchanged. (it says: "We take all customers that were changed in the last 24 hours.") Suggested: Do not let a failed clock stop the run: read anyway when the start time is missing, and when the answer time is missing, go on with the customers read (or read again with a wider window).
- medium `NewsletterList/ReadCustomers`: On `readNotNoted`, `readTimeRefused`, `widerRefused` and `widerDown`, the first read had already saved `customers`, yet the run goes to TellNotRead, changes nothing and tells Rita the customers could not be read and their names are not known. On `startNotNoted` and `startRefused` the customer list is never asked at all, and Rita gets the same mail, with the clock's reason kept in `problem` as why the customers could not be read. (it says: "We take all customers that were changed in the last 24 hours. Those who agreed to get the newsletter are put on the list, with their name and address. Those who did not agree are taken off it.") Suggested: A clock failure should not stop the reading (for example, read a generously wider window instead). When only the wider read fails, update the list from the customers already read and tell Rita which part of the window could not be read.

## Findings

- owner `agent-failure:NewsletterList.steps[NoteStart,ReadChanged,NoteRead,ReadWider,PutOn,TakeOff,TakeOffShortly,MailLeftOut,MailMissing,TellNotRead].next.failed`: when an agent step of NewsletterList fails or cannot give a valid answer, the whole run ends failed: who is told what stopped it and what was done so far, and is that right for each, or does one keep what was done (a report, a hand-off)? NoteStart; ReadChanged; NoteRead; ReadWider; PutOn; TakeOff; …
- owner `end-merges:NewsletterList.ends.toolNotReached`: 3 different results all end NewsletterList as toolNotReached ("Some customers are not in line because the newsletter tool could not be reached; mailProblem is empty when Rita was mailed, else it says why she was not."): missingMailed (MailMissing), missingRefused (MailMissing), missingMailDown (MailMissing). Does whoever started it do something else after some of them, so that they need ends of their own?
- owner `end-merges:NewsletterList.ends.notRead`: 3 different results all end NewsletterList as notRead ("The customers could not be read, and the list was not changed; mailProblem is empty when Rita was mailed, else it says why she was not."): notReadMailed (TellNotRead), notReadRefused (TellNotRead), notReadMailDown (TellNotRead). Does whoever started it do something else after some of them, so that they need ends of their own?
- owner `cycle-unbounded:NewsletterList.loops`: NoteStart → NoteStartPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: ReadChanged → ReadChangedPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: NoteRead → NoteReadPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: ReadWider → ReadWiderPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: PutOn → PutOnPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: TakeOff → TakeOffPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: TakeOffShortly → TakeOffShortlyPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: MailLeftOut → MailLeftOutPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: MailMissing → MailMissingPause can repeat with no person in it and no bound: how many times, and what then?
- owner `cycle-unbounded:NewsletterList.loops`: TellNotRead → TellNotReadPause can repeat with no person in it and no bound: how many times, and what then?
- writer `acceptance-skipped:NewsletterList.acceptance[1]`: a route reaches the end inLine without TakeOff, which is to prove "Everybody who did not agree was taken off the list, or stands in leftOut or missing.": route it through, or say in `when` the case it holds for

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `in-line` | `inLine` | the shortest route to the end `inLine` |
| `some-left-out` | `someLeftOut` | the shortest route to the end `someLeftOut` |
| `rita-not-told` | `ritaNotTold` | the shortest route to the end `ritaNotTold` |
| `tool-not-reached` | `toolNotReached` | the shortest route to the end `toolNotReached` |
| `not-read` | `notRead` | the shortest route to the end `notRead` |
| `note-read-read-not-noted` | `notRead` | `NoteRead` sends `readNotNoted` back to `TellNotRead` once |
| `note-read-read-time-refused` | `notRead` | `NoteRead` sends `readTimeRefused` back to `TellNotRead` once |
| `read-wider-wider-refused` | `notRead` | `ReadWider` sends `widerRefused` back to `TellNotRead` once |
| `read-wider-wider-down` | `notRead` | `ReadWider` sends `widerDown` back to `TellNotRead` once |
| `tool-reached-only-refused` | `inLine` | `ToolReached` sends `onlyRefused` back to `TakeOff` once |
| `take-off-shortly-rest-taken-off` | `inLine` | `TakeOffShortly` sends `restTakenOff` back to `WhatToTell` once |
| `take-off-shortly-rest-not-taken-off` | `inLine` | `TakeOffShortly` sends `restNotTakenOff` back to `WhatToTell` once |
| `note-start-pause-note-start-again` | `inLine` | `NoteStartPause` sends `noteStartAgain` back to `NoteStart` twice, the second round with the same answers |
| `read-changed-pause-read-changed-again` | `inLine` | `ReadChangedPause` sends `readChangedAgain` back to `ReadChanged` twice, the second round with the same answers |
| `note-read-pause-note-read-again` | `inLine` | `NoteReadPause` sends `noteReadAgain` back to `NoteRead` twice, the second round with the same answers |
| `read-wider-pause-read-wider-again` | `inLine` | `ReadWiderPause` sends `readWiderAgain` back to `ReadWider` twice, the second round with the same answers |
| `put-on-pause-put-on-again` | `inLine` | `PutOnPause` sends `putOnAgain` back to `PutOn` twice, the second round with the same answers |
| `take-off-pause-take-off-again` | `inLine` | `TakeOffPause` sends `takeOffAgain` back to `TakeOff` twice, the second round with the same answers |
| `take-off-shortly-pause-take-off-shortly-again` | `inLine` | `TakeOffShortlyPause` sends `takeOffShortlyAgain` back to `TakeOffShortly` twice, the second round with the same answers |
| `mail-left-out-pause-mail-left-out-again` | `someLeftOut` | `MailLeftOutPause` sends `mailLeftOutAgain` back to `MailLeftOut` twice, the second round with the same answers |
| `mail-missing-pause-mail-missing-again` | `toolNotReached` | `MailMissingPause` sends `mailMissingAgain` back to `MailMissing` twice, the second round with the same answers |
| `tell-not-read-pause-tell-not-read-again` | `notRead` | `TellNotReadPause` sends `tellNotReadAgain` back to `TellNotRead` twice, the second round with the same answers |
| `stopped-note-start-pause` | `inLine` | `StoppedNoteStartPause` sends `stoppedNoteStartPause` back to `NoteStartPause` once |
| `stopped-read-changed-pause` | `inLine` | `StoppedReadChangedPause` sends `stoppedReadChangedPause` back to `ReadChangedPause` once |
| `stopped-note-read-pause` | `inLine` | `StoppedNoteReadPause` sends `stoppedNoteReadPause` back to `NoteReadPause` once |
| `stopped-read-wider-pause` | `inLine` | `StoppedReadWiderPause` sends `stoppedReadWiderPause` back to `ReadWiderPause` once |
| `stopped-put-on-pause` | `inLine` | `StoppedPutOnPause` sends `stoppedPutOnPause` back to `PutOnPause` once |
| `stopped-take-off-pause` | `inLine` | `StoppedTakeOffPause` sends `stoppedTakeOffPause` back to `TakeOffPause` once |
| `stopped-take-off-shortly-pause` | `inLine` | `StoppedTakeOffShortlyPause` sends `stoppedTakeOffShortlyPause` back to `TakeOffShortlyPause` once |
| `stopped-mail-left-out-pause` | `someLeftOut` | `StoppedMailLeftOutPause` sends `stoppedMailLeftOutPause` back to `MailLeftOutPause` once |
| `stopped-mail-missing-pause` | `toolNotReached` | `StoppedMailMissingPause` sends `stoppedMailMissingPause` back to `MailMissingPause` once |
| `stopped-tell-not-read-pause` | `notRead` | `StoppedTellNotReadPause` sends `stoppedTellNotReadPause` back to `TellNotReadPause` once |
| `note-start-start-refused` | `notRead` | `NoteStart` sends `startRefused` |
| `read-changed-read-refused` | `notRead` | `ReadChanged` sends `readRefused` |
| `read-changed-crm-down` | `notRead` | `ReadChanged` sends `crmDown` |
| `take-off-some-not-taken-off` | `inLine` | `TakeOff` sends `someNotTakenOff` |
| `mail-left-out-left-out-mail-down` | `ritaNotTold` | `MailLeftOut` sends `leftOutMailDown` |
| `mail-missing-missing-refused` | `toolNotReached` | `MailMissing` sends `missingRefused` |
| `mail-missing-missing-mail-down` | `toolNotReached` | `MailMissing` sends `missingMailDown` |
| `tell-not-read-not-read-refused` | `notRead` | `TellNotRead` sends `notReadRefused` |
| `tell-not-read-not-read-mail-down` | `notRead` | `TellNotRead` sends `notReadMailDown` |
| `tool-reached-night-spent-what-to-tell-some-missing` | `toolNotReached` | `ToolReached` sends `nightSpent`, then `WhatToTell` sends `someMissing` |
| `tool-reached-night-spent-what-to-tell-some-refused` | `someLeftOut` | `ToolReached` sends `nightSpent`, then `WhatToTell` sends `someRefused` |
| `tool-reached-only-refused-what-to-tell-some-missing` | `toolNotReached` | `ToolReached` sends `onlyRefused`, then `WhatToTell` sends `someMissing` |
| `tool-reached-only-refused-what-to-tell-some-refused` | `someLeftOut` | `ToolReached` sends `onlyRefused`, then `WhatToTell` sends `someRefused` |
| `read-in-time-late-some-left-out` | `someLeftOut` | `ReadInTime` sends `late`, then the end `someLeftOut` |
| `as-given` | `toolNotReached` | the start parameters' examples lead the way, every person and agent giving their first answer |

## Questions and answers

No question was asked: the source settles every route the model takes.

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- When the customers cannot be read, the mail to Rita names nobody: it says that everybody changed in the 24 hours before the run started is missing.: Without the customer list nobody can tell who was changed. (source: "and who is missing")

## Assumptions and ambiguities

- "All night" is six hours, from two to eight: a system that does not answer is tried again every half hour for that long. When the night was spent on putting people on, taking people off is tried only briefly.: The source gives no hour at which the night ends. (source: "cannot be reached all night")
- Somebody the tool refuses to take off the list is reported to Rita with those left out.: The source speaks of refused addresses only, but nothing that goes wrong may be silent. (source: "everybody who was left out, and why")
- A night with people both missing and left out sends Rita one mail with both.: She gets one mail at the end. (source: "Rita gets one mail")
- Those missing after a failed night are not tried again the next night, unless they are changed again; Rita acts on the mail.: The source takes only the last 24 hours. (source: "changed in the last 24 hours")
- Two o'clock is in the time zone of the machine that runs the schedule.: The source names no time zone. (source: "Every night at two o'clock")
- The customers are read for 24 hours and one more, so that a start or an answer some minutes late loses nobody. When the answer comes more than five minutes after the start, they are read once more for 24 hours plus the hours passed, rounded up, plus one for the second read's own tries.: The customer list counts its hours back from the moment it is asked, so a late read would lose customers changed just after two o'clock the night before. Somebody read on two nights is put on or taken off twice, which does no harm; one the tool refuses may be named to Rita twice. (source: "changed in the last 24 hours")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `NewsletterList/NoteStart` | code | undefined | undefined | `startNoted`, `startNotNoted`, `startRefused`, `noteStartLater` |
| `NewsletterList/ReadChanged` | code | undefined | undefined | `customersRead`, `readRefused`, `crmDown`, `readChangedLater` |
| `NewsletterList/NoteRead` | code | undefined | undefined | `readNoted`, `readNotNoted`, `readTimeRefused`, `noteReadLater` |
| `NewsletterList/ReadWider` | code | undefined | undefined | `widerRead`, `widerRefused`, `widerDown`, `readWiderLater` |
| `NewsletterList/PutOn` | code | undefined | undefined | `allPutOn`, `someNotPutOn`, `putOnLater` |
| `NewsletterList/TakeOff` | code | undefined | undefined | `allTakenOff`, `someNotTakenOff`, `takeOffLater` |
| `NewsletterList/TakeOffShortly` | code | undefined | undefined | `restTakenOff`, `restNotTakenOff`, `takeOffShortlyLater` |
| `NewsletterList/MailLeftOut` | code | undefined | undefined | `leftOutMailed`, `leftOutRefused`, `leftOutMailDown`, `mailLeftOutLater` |
| `NewsletterList/MailMissing` | code | undefined | undefined | `missingMailed`, `missingRefused`, `missingMailDown`, `mailMissingLater` |
| `NewsletterList/TellNotRead` | code | undefined | undefined | `notReadMailed`, `notReadRefused`, `notReadMailDown`, `tellNotReadLater` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2310 lines of JSON; 1 process(es), 36 leaves (10 agent), 40 states with composites;
- library: 69 generated files, 14183 lines; 47 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% NewsletterList
sequenceDiagram
  participant NewsletterList as NewsletterList
  participant NewsletterList_agent as NewsletterList agent
  Note over NewsletterList: ReadCustomers
  NewsletterList->>NewsletterList_agent: NoteStart
  NewsletterList_agent-->>NewsletterList: problem, startedAt
  NewsletterList->>NewsletterList_agent: ReadChanged (changedHours)
  NewsletterList_agent-->>NewsletterList: customers, problem
  NewsletterList->>NewsletterList_agent: NoteRead
  NewsletterList_agent-->>NewsletterList: problem, readAt
  NewsletterList->>NewsletterList_agent: ReadWider (changedHours, readAt, startedAt)
  NewsletterList_agent-->>NewsletterList: customers, problem
  Note over NewsletterList: again: NoteStartPause —noteStartAgain→ NoteStart
  Note over NewsletterList: again: StoppedNoteStartPause —stoppedNoteStartPause→ NoteStartPause
  Note over NewsletterList: again: ReadChangedPause —readChangedAgain→ ReadChanged
  Note over NewsletterList: again: StoppedReadChangedPause —stoppedReadChangedPause→ ReadChangedPause
  Note over NewsletterList: again: NoteReadPause —noteReadAgain→ NoteRead
  Note over NewsletterList: again: StoppedNoteReadPause —stoppedNoteReadPause→ NoteReadPause
  Note over NewsletterList: again: ReadWiderPause —readWiderAgain→ ReadWider
  Note over NewsletterList: again: StoppedReadWiderPause —stoppedReadWiderPause→ ReadWiderPause
  NewsletterList->>NewsletterList_agent: TellNotRead (changedHours, problem, ritaMail)
  NewsletterList_agent-->>NewsletterList: mailProblem
  Note over NewsletterList: UpdateList
  NewsletterList->>NewsletterList_agent: PutOn (customers)
  NewsletterList_agent-->>NewsletterList: acceptedLeftOut, acceptedMissing, leftOut, missing
  NewsletterList->>NewsletterList_agent: TakeOff (customers, leftOut, missing)
  NewsletterList_agent-->>NewsletterList: acceptedLeftOut, acceptedMissing, leftOut, missing
  NewsletterList->>NewsletterList_agent: TakeOffShortly (customers, leftOut, missing)
  NewsletterList_agent-->>NewsletterList: acceptedLeftOut, acceptedMissing, leftOut, missing
  Note over NewsletterList: again: ToolReached —onlyRefused→ TakeOff
  Note over NewsletterList: again: PutOnPause —putOnAgain→ PutOn
  Note over NewsletterList: again: StoppedPutOnPause —stoppedPutOnPause→ PutOnPause
  Note over NewsletterList: again: TakeOffPause —takeOffAgain→ TakeOff
  Note over NewsletterList: again: StoppedTakeOffPause —stoppedTakeOffPause→ TakeOffPause
  Note over NewsletterList: again: TakeOffShortlyPause —takeOffShortlyAgain→ TakeOffShortly
  Note over NewsletterList: again: StoppedTakeOffShortlyPause —stoppedTakeOffShortlyPause→ TakeOffShortlyPause
  Note over NewsletterList: Report
  NewsletterList->>NewsletterList_agent: MailMissing (leftOut, missing, ritaMail)
  NewsletterList_agent-->>NewsletterList: mailProblem
  NewsletterList->>NewsletterList_agent: MailLeftOut (leftOut, ritaMail)
  NewsletterList_agent-->>NewsletterList: mailProblem
  Note over NewsletterList: again: MailMissing —missingRefused→ EndToolNotReached
  Note over NewsletterList: again: MailMissing —missingMailDown→ EndToolNotReached
  Note over NewsletterList: again: MailLeftOut —leftOutMailDown→ EndRitaNotTold
  Note over NewsletterList: again: MailMissingPause —mailMissingAgain→ MailMissing
  Note over NewsletterList: again: StoppedMailMissingPause —stoppedMailMissingPause→ MailMissingPause
  Note over NewsletterList: again: MailLeftOutPause —mailLeftOutAgain→ MailLeftOut
  Note over NewsletterList: again: StoppedMailLeftOutPause —stoppedMailLeftOutPause→ MailLeftOutPause
  Note over NewsletterList: again: ReadCustomers —startRefused→ TellNotRead
  Note over NewsletterList: again: ReadCustomers —readRefused→ TellNotRead
  Note over NewsletterList: again: ReadCustomers —crmDown→ TellNotRead
  Note over NewsletterList: again: ReadCustomers —readNotNoted→ TellNotRead
  Note over NewsletterList: again: ReadCustomers —readTimeRefused→ TellNotRead
  Note over NewsletterList: again: ReadCustomers —widerRead→ UpdateList
  Note over NewsletterList: again: ReadCustomers —widerRefused→ TellNotRead
  Note over NewsletterList: again: ReadCustomers —widerDown→ TellNotRead
  Note over NewsletterList: again: TellNotRead —notReadRefused→ EndNotRead
  Note over NewsletterList: again: TellNotRead —notReadMailDown→ EndNotRead
  Note over NewsletterList: again: UpdateList —someNotTakenOff→ Report
  Note over NewsletterList: again: UpdateList —restTakenOff→ Report
  Note over NewsletterList: again: UpdateList —restNotTakenOff→ Report
  Note over NewsletterList: again: TellNotReadPause —tellNotReadAgain→ TellNotRead
  Note over NewsletterList: again: StoppedTellNotReadPause —stoppedTellNotReadPause→ TellNotReadPause
```

