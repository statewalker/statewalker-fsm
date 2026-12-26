# RESULT: Writing a technical report

The source is now a library of two processes, `TechnicalReport` and its child `SectionWriting` (one per
section), written as events tables with no trigger or handler code. The static check is clean, and
every path run with the scripted stand-ins ended as expected. No real agent has run yet: that is the
shell's trial.

## Ends

| end | when |
| --- | --- |
| `approved` | the requester approved the report; `report.md` is the report |
| `abandoned` | the requester declined a form; `status` says which (`withdrawnAtBrief`, `withdrawnAtOutline`, `withdrawnAtApproval`) |
| `checkFailed`, `failed`, `childFailed` | engine ends: an agent gave no usable result in three tries, or could not work |

## Checks

```
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 8 ends witnessed; 11 table leaves, 2958 cases; 32 reads checked)
  time: validate 38 ms, reach 3 ms, triggers 529 ms, dataflow 23 ms; total 632 ms (engine load 39 ms)
MAPPING.md: ok
```

Run with stand-ins, in a copy of the work folder:

| path (`.scratch/paths/`) | shows | result |
| --- | --- | --- |
| `outline-and-change` | the outline sent back once; one round of fixes; a change to section 2 rewrites only that section | PASS (`approved`) |
| `notes-in-appendix` | two rounds of fixes, the section accepted as it is, its note in the appendix; the appendix gone after an accepted change | PASS (`approved`) |
| `unusable-answers` | nine questions twice, comments missing, a section that does not exist: each asked again; then cancelled | PASS (`abandoned`) |
| `section-unwritten`, `verdict-unusable` | a writer, a reviewer without a usable result in three tries | PASS (`checkFailed`) |
| `writer-lost` | a writer that cannot work | PASS (`childFailed`) |
| `forgotten-outputs` | each agent state leaves an output out once and is sent back, not failed; a verdict without notes does not count as a round of fixes | PASS (`approved`) |
| `real-report` | dry run of the real agent's path | PASS (`approved`) |

Generated paths, also in copies: with the hand paths present, 9 generated and 9 passed, before and
after the review's fixes. With no hand path present (first turn only), 8 were generated and passed, and 2 were not generated: the loop and the branch
of `FinalApproval` `changesAsked` ("no answer its form schema allows takes changesAsked"). That is a
limit of the generator, which has no sample of a line such as `2: Name the target reply time.`;
`outline-and-change` takes both.

`--paths-needed` still prints four `NEEDED` lines (`audience`, `questions`, `outlineComments`,
`changes`). Their effects are checked through what is made from them: the audience in `report.md`, the
comment in the second outline form, the change in the second approval form.

Not shown by any run: the `failed` ends of `ProposeOutline` and `WriteFrame` and the `checkFailed`
ends of `ProposeOutline` and `WriteFrame`. The static check proves their routes, and stand-in rows
exist for them. Each has the same three-try rule as the two states the paths take to `checkFailed`.

Counts: 1 validate by hand, 7 static checks of the work folder, 7 check runs in copies (4 of hand paths, 3
generating paths).

## Real agent (5b)

`.scratch/paths/real-report.json`, for the shell's trial. The requester sends the outline back once,
approves it, asks for a change to section 1, then approves, so the assistant's outline loop and a
second round of children run whatever the agents write. The reviewer's fix loop is not forced: no
honest input makes a real reviewer refuse a text.

## Decisions where the source is open

| point | decision |
| --- | --- |
| "after two rounds of fixes" | up to three reviews: draft, review, fix, review, fix, review. What the third still lists are the remaining notes. |
| a section sent back at the final approval | starts step 3 anew, with two new rounds of fixes; the writer gets the earlier text and the requested change |
| notes left from before such a change | replaced by the new review's, so the appendix describes the text in the report |
| how changes name a section | by its number, one line per section (`2: what to change`); the form lists the numbers with the headings |
| introduction and conclusion after a change | written again from the changed sections; the requester cannot name them, as the source speaks of sections |
| how the requester cancels | by declining the form; each form says so |
| the requester declines the brief | `abandoned`, the source's only end without a report |
| outline sent back without comments | asked again, since the source says "with comments" |
| loops through the requester | without a bound, since the source gives none and the requester can cancel |
| one section fails for good | the whole report ends on an engine end; the source gives no way to go on without a section |
| no remaining notes | no appendix |
| order of the sections | the assistant's, not necessarily that of the questions; each question has exactly one section |
| sources and research | the agents get no web tool, as the source mentions none; writers are told not to invent sources or figures |

No assumed roles: the source names the requester, the assistant, the writers and the reviewers. No
question was asked of the owner.

## Departures

- `WriteSection`'s rule tells headings from code by the text between ``` fences, and looks at the first
  20 such stretches only: a table has no Markdown parser.
- That a bullet point says "what it will say", and that a section covers its bullet points, is judged by
  the requester and the reviewer; no rule can check it.

## Review, round 1

| finding | answer |
| --- | --- |
| C6 `SectionWriting`: checked outputs are required, so a forgotten one ends the run | fixed: `section.md`, `verdict` and `notes` are optional and every read is guarded; `drafted` clears `notes` |
| C6 `TechnicalReport`: the same for `title`, `outline`, `introduction.md`, `conclusion.md` | fixed the same way |

Three details differ from the fixes proposed:

- `WriteSection` and `WriteFrame` now also return `event`. Their only outputs were files, and the
  engine fails a call that changes no output when all are optional; without `event`, a forgotten or
  unchanged `section.md` would still have ended the run.
- `verdict` is not cleared. With `notes` empty, an old `fix` meets no rule and is sent back, and an old
  `accept` cannot exist, since it leaves the loop.
- The stale verdict the finding describes could not happen before: the engine asks for required
  variables on every call, not only the first. It could have happened once they were optional, hence
  the clearing of `notes`.

An agent that returns nothing at all still ends on `failed` (`childFailed` for a section): that is the
engine's rule, whatever the outputs declare.

## Outside resources

None, so there are no fakes: `fixtures/` holds only `smoke-params.json`.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor role_requester as requester
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant SectionWriting as SectionWriting
  participant SectionWriting_agent as SectionWriting agent
  TechnicalReport->>role_requester: Brief: asks brief
  role_requester-->>TechnicalReport: answers brief
  Note over TechnicalReport: Outlining
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, outlineComments, questions, sections, subject)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline, sections, title
  TechnicalReport->>role_requester: ApproveOutline: asks outline
  role_requester-->>TechnicalReport: answers outline
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+SectionWriting: Sections spawns SectionWriting (subject, audience, id, heading, question, points, change, previous)
      SectionWriting->>SectionWriting_agent: WriteSection (section.md, audience, change, heading, lastDraft, notes, points, previous, question, subject)
      SectionWriting_agent-->>SectionWriting: section.md, WriteSection_rounds, lastDraft, notes
      SectionWriting->>SectionWriting_agent: ReviewSection (section.md, audience, change, fixRounds, heading, points, question, subject)
      SectionWriting_agent-->>SectionWriting: ReviewSection_rounds, fixRounds, notes, verdict
      SectionWriting->>Shared: Publish writes sections/*.md
      SectionWriting->>Shared: Publish writes notes/*.md
      Note over SectionWriting: again: ReviewSection —fix→ WriteSection
      Note over SectionWriting: again: ReviewSection —acceptedAsIs→ Publish
    SectionWriting-->>-TechnicalReport: checkFailed | failed | published (Sections joins)
  end
  Note over TechnicalReport: Assembling
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteFrame (body.md, conclusion.md, introduction.md, audience, subject, title)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteFrame_rounds
  Shared-->>TechnicalReport: Compose reads notes/*.md
  TechnicalReport->>role_requester: FinalApproval: asks approval
  role_requester-->>TechnicalReport: answers approval
  Note over TechnicalReport: again: FinalApproval —changesAsked→ Sections
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 8 ends witnessed; 11 table leaves, 2958 cases; 32 reads checked)
  time: validate 39 ms, reach 4 ms, triggers 230 ms, dataflow 7 ms; total 309 ms (engine load 29 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-report

## the design session's trial paths (.scratch/paths)
kept 7 of 7
PASS       forgotten-outputs (approved)
PASS       notes-in-appendix (approved)
PASS       outline-and-change (approved)
PASS       section-unwritten (checkFailed)
PASS       unusable-answers (abandoned)
PASS       verdict-unusable (checkFailed)
PASS       writer-lost (childFailed)

## generated paths (check.sh --static --paths)
time: validate 37 ms, reach 4 ms, triggers 239 ms, dataflow 7 ms, paths 10675 ms; total 10993 ms (engine load 31 ms)
paths: 9 generated for TechnicalReport (9 pass, 0 fail), 0 not generated; ends 2/2, decision branches 9/9; rows written to 2 stand-in file(s)
  PASS paths/gen-abandoned-1.json  end abandoned (abandoned, 8 steps, 3 answers)
  PASS paths/gen-approved-1.json  end approved (approved, 8 steps, 3 answers)
  PASS paths/gen-approved-2.json  loop FinalApproval:changesAsked Sections:written JoinSections:joined WriteFrame:framed Compose:assembled (approved, 13 steps, 4 answers)
  PASS paths/gen-approved-3.json  loop ApproveOutline:sentBack ProposeOutline:proposed (approved, 10 steps, 4 answers)
  PASS paths/gen-approved-4.json  loop Brief:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-5.json  loop ApproveOutline:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-6.json  loop FinalApproval:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-abandoned-2.json  branch Brief:abandoned (abandoned, 1 steps, 1 answers)
  PASS paths/gen-abandoned-3.json  branch ApproveOutline:abandoned (abandoned, 3 steps, 2 answers)

## full check (check.sh <work>, every path, scripted)
16 PASS
```

### Review

Verdict: pass.

### Contested

- C6 SectionWriting, one detail only (a silent reviewer passes with the previous verdict and notes; clear verdict too): the engine's agents.ts requires each required output variable in every call's own result, so a stale verdict could not pass before the change. Now that the outputs are optional, clearing notes alone is enough: an old fix with empty notes meets no rule and is sent back, and an old accept has already left the loop. The rest of the finding is fixed.

### Trial (one path with the real agent)

```
Trial: real-report with the real agent (check.sh <copy> claude real-report)
PASS       real-report (approved)

│ - Alert on missing or incomplete backups. Check each morning that last night's object exists, arrived on time and has a plausible size. Run this check from a different machine, so that it still raises an alert if the database server is down. Also alert when the upload job exits with an error.
│ - Set budget alerts. Charges can cover stored data, requests, retrieval and data transfer out, and some storage classes bill a minimum storage period. Unexpected growth may come from old versions, unfinished multipart uploads or misuse of a leaked key. A budget alert warns you but does not necessarily stop the spending.
│ - Consider keeping a local copy. Keeping the most recent backups on local disk as well lets you restore while the network or provider is unavailable, and often faster. It needs its own disk space and access controls, and it does not replace the off-site copy.
│ 
│ ▌ Conclusion
│ 
│ What the move changes for restoring data. A restore no longer starts with a file already on local disk. The backup first has to be downloaded from a bucket, which takes a storage tool, network access, authenticated credentials, enough free disk space and, if the backups are encrypted before upload, the decryption key. Because the database server itself may be lost, the credentials, key and instructions must be available from somewhere else.
│ 
│ Restore time is now roughly the sum of any wait for an archived object to become readable, the download, and decrypting, decompressing, loading and checking the data. A restore may also incur charges. You should therefore rewrite the restore procedure as a runbook and test it on a separate machine every month and after any change to the backup process, going as far as using the restored database and comparing the total time with how long the company can afford to be without it.
│ 
│ The main risks and how to limit them.
│ 
│ - Exposure and deletion, through leaked or over-privileged credentials, misconfigured bucket permissions or over-aggressive lifecycle rules: grant least privilege, block public access, protect existing copies with versioning or object lock, and have the second administrator check every lifecycle rule change.
│ - Loss of the encryption key, which would make every backup encrypted with it unreadable: store the key securely and separately from the backups, keep a recovery copy in a second place and use that copy in test restores.
│ - Failed or late uploads and outages: check integrity, alert from a different machine on missing or incomplete backups and on failed upload jobs, and consider keeping the most recent backups on local disk as well.
│ - Unexpected costs: set budget alerts, remembering that an alert does not necessarily stop the spending.
│ 
│ <ChoicePicker input_decision>
│ Changes: []
│ Reason (when declining): []
│ [▶ Submit]   [ Decline ]
│ open 
└─
answers[4] answers root/FinalApproval/approval
── run bfdf67fa-c325-4a3e-b05d-7a796d5a5ac9 ──
Run control: not live  [pause | continue | step]

run bfdf67fa-c325-4a3e-b05d-7a796d5a5ac9: ended (approved)
route: TechnicalReport > Brief -briefed-> Outlining > ProposeOutline -proposed-> ApproveOutline -sentBack-> ProposeOutline -proposed-> ApproveOutline -outlineApproved-> Sections -written-> Assembling > JoinSections -joined-> WriteFrame -framed-> Compose -assembled-> FinalApproval -changesAsked-> Sections -written-> Assembling > JoinSections -joined-> WriteFrame -framed-> Compose -assembled-> FinalApproval -approved-> (end)
visits: {"TechnicalReport":1,"Brief":1,"Outlining":1,"ProposeOutline":2,"ApproveOutline":2,"Sections":2,"Assembling":2,"JoinSections":2,"WriteFrame":2,"Compose":2,"FinalApproval":2} children: {"SectionWriting":3}
vars: {"subject":"Moving a small company's nightly database backups from a local disk to cloud object storage","audience":"The company's two system administrators, who know Linux and have not used object storage","questions":["What does the move change for restoring data?","What are the main risks of the move?"],"title":"Moving Nightly Database Backups from Local Disk to Cloud Object Storage","outline":[{"question":"What does the move change for restoring data?","heading":"How restoring changes","points":["A restore will start by fetching the backup from a bucket over the network, using object storage tools and credentials, instead of reading a file from a local disk.","Restore time will depend on backup size, download bandwidth and, if an archive storage class is used, the delay before an object can be read, and retrieval and data transfer may be charged.","The administrators should rewrite the restore procedure and run test restores that measure the time taken and confirm that the database is usable."]},{"question":"What are the main risks of the move?","heading":"Main risks and how to limit them","points":["Leaked or over-privileged credentials, misconfigured bucket permissions and over-aggressive retention rules could expose or destroy backups, which calls for least-privilege access, blocked public access, versioning or object lock, and reviewed lifecycle rules.","Losing the encryption key would make every backup encrypted with it unreadable, so the key should be stored securely and separately from the backups, with a recovery copy that is checked during test restores.","Failed or late nightly uploads, network or provider outages and unexpected costs should be addressed with integrity checks, alerts for missing or incomplete backups, budget alerts and possibly a retained local copy."]}],"sections":[{"id":"1","heading":"How restoring changes","question":"What does the move change for restoring data?","points":["A restore will start by fetching the backup from a bucket over the network, using object storage tools and credentials, instead of reading a file from a local disk.","Restore time will depend on backup size, download bandwidth and, if an archive storage class is used, the delay before an object can be read, and retrieval and data transfer may be charged.","The administrators should rewrite the restore procedure and run test restores that measure the time taken and confirm that the database is usable."]},{"id":"2","heading":"Main risks and how to limit them","question":"What are the main risks of the move?","points":["Leaked or over-privileged credentials, misconfigured bucket permissions and over-aggressive retention rules could expose or destroy backups, which calls for least-privilege access, blocked public access, versioning or object lock, and reviewed lifecycle rules.","Losing the encryption key would make every backup encrypted with it unreadable, so the key should be stored securely and separately from the backups, with a recovery copy that is checked during test restores.","Failed or late nightly uploads, network or provider outages and unexpected costs should be addressed with integrity checks, alerts for missing or incomplete backups, budget alerts and possibly a retained local copy."]}],"outlineComments":"In the section on risks, make one bullet point about losing the encryption key.","event":"framed","changes":[{"id":"1","change":"Add a numbered checklist for a monthly test restore."}],"status":"approved"}
form brief#1: What should the technical report cover? Declining this form cancels the report.
form outline#1: Approve this outline of the report on Moving a small company's nightly database backups from a local disk to cloud object storage? Moving Nightly Database Backu
form outline#2: Approve this outline of the report on Moving a small company's nightly database backups from a local disk to cloud object storage? Moving Nightly Database Backu
form approval#1: Approve this report, or ask for changes to some of its sections? Declining this form cancels the report. # Moving Nightly Database Backups from Local Disk to Cl
form approval#2: Approve this report, or ask for changes to some of its sections? Declining this form cancels the report. # Moving Nightly Database Backups from Local Disk to Cl
root.1: SectionWriting > WriteSection -drafted-> ReviewSection -accepted-> Publish -published-> (end)
root.2: SectionWriting > WriteSection -drafted-> ReviewSection -accepted-> Publish -published-> (end)
root.3: SectionWriting > WriteSection -drafted-> ReviewSection -accepted-> Publish -published-> (end)
```

Verified: yes
