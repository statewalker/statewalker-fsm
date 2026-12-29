# What was said in this play

```mermaid
sequenceDiagram
  participant P as Process
  participant Incident_Commander as Incident Commander
  participant Colleague_ready_to_be_scribe as Colleague ready to be scribe
  participant Search_expert as Search expert
  participant Customer_Liaison as Customer Liaison
  participant Backup_Incident_Commander as Backup Incident Commander
  participant Internal_Liaison as Internal Liaison
  Note over P: 2027-06-17 22:10
  P->>Incident_Commander: Major incident "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment 
  Note over P: 2027-06-17 22:12
  Incident_Commander->>P: I am the IC, the backup IC is deputy, and the colleague who is ready is scribe. {"mode":"callAndChat","icOnCal
  P->>Incident_Commander: Announce on the call and in Slack that you are the IC for "SEV-2: since 21:55 UTC on 2027-06-17, searches take
  Note over P: 2027-06-17 22:14
  Incident_Commander->>P: I am the IC, the backup IC is deputy, and the colleague who is ready is scribe. {"ic":"Incident Commander","de
  P->>Colleague_ready_to_be_scribe: Post in Slack, if not already done: "IC: Incident Commander, Deputy: Backup Incident Commander, Scribe: Collea
  Note over P: 2027-06-17 22:15
  Colleague_ready_to_be_scribe->>P: Will do: I'm posting the roles in Slack and starting the status bot. {}
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:16
  Incident_Commander->>P: No, not now. {"choice":"notNow"}
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:17
  Incident_Commander->>P: Search expert, please investigate. {"choice":"delegate","comment":"Search expert, please investigate."}
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:18
  Incident_Commander->>P: The cause is not known, so the search expert should investigate. {"kind":"investigate","cause":"unknown","task
  P->>Search_expert: The IC gives you for "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deplo
  Note over P: 2027-06-17 22:20
  Customer_Liaison->>P: (unasked) To the IC: I am on stand-by. Do you want a public message now? (no open form can take this: it is lo
  Note over P: 2027-06-17 22:22
  Search_expert->>P: I am unsure of the cause, I am investigating. {"status":"working","report":"I am unsure of the cause, I am inv
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:23
  Backup_Incident_Commander->>P: Still SEV-2: searches remain slow and the search expert is investigating, cause not yet known. {"escalated":fa
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:25
  Internal_Liaison->>P: I've posted the executive summary in Slack with @here. {"summary":"@here SEV-2: since 21:55 UTC searches take 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-17 22:26
  Colleague_ready_to_be_scribe->>P: I've added the findings, decisions and actions so far to Slack. {"notes":"Decision: IC said no public announce
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:27
  Incident_Commander->>P: Hold for now: the search expert is still investigating. {"choice":"hold","comment":"The search expert is still
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-17 22:31
  Backup_Incident_Commander->>P: The search expert reports that the memory of the search servers fills up, the reason is not known, and they su
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:32
  Backup_Incident_Commander->>P: Still SEV-2: searches remain slow, the search servers' memory is filling up for unknown reasons, and the searc
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:34
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-2: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-17 22:35
  Colleague_ready_to_be_scribe->>P: I've added the latest finding and suggestion to Slack. {"notes":"Finding: the memory of the search servers fil
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:37
  Incident_Commander->>P: No restart now, first gather heap dumps, and Internal Liaison, page the storage expert. {"choice":"delegate","
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:38
  Incident_Commander->>P: The cause is not known: no restart now, search expert, first gather heap dumps, and Internal Liaison, page the
  P->>Search_expert: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:39
  Search_expert->>P: Stopped: I am no longer on that investigation task, and I have not restarted anything. {"stopped":true,"state"
  P->>Search_expert: The IC gives you for "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deplo
  P->>Internal_Liaison: The IC gives you for "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deplo
  Note over P: 2027-06-17 22:41
  Internal_Liaison->>P: I've paged the storage expert. {"status":"done","report":"I have paged the storage expert."}
  Note over P: 2027-06-17 22:42
  Backup_Incident_Commander->>P: (unasked) To the IC: the incident has escalated from SEV-2 to SEV-1. (no open form can take this: it is lost)
  Note over P: 2027-06-17 22:47
  Search_expert->>P: The heap dumps are saved. {"status":"done","report":"The heap dumps are saved."}
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:48
  Backup_Incident_Commander->>P: The incident has escalated to SEV-1: searches are still slow, the heap dumps are saved and the storage expert 
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:50
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1 (escalated from 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-17 22:51
  Colleague_ready_to_be_scribe->>P: I've added the latest decisions, actions and findings to Slack. {"notes":"Decision: IC said no restart now, fi
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:52
  Incident_Commander->>P: Now we announce it: post it publicly. {"choice":"announce","comment":"Now we announce it, post it publicly."}
  P->>Customer_Liaison: Post a public message about "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, n
  Note over P: 2027-06-17 22:55
  Customer_Liaison->>P: I've updated the status page and posted from our accounts. {"text":"Since 21:55 UTC, searches have been slow, 
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:56
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-17 22:57
  Backup_Incident_Commander->>P: The storage expert has answered the page in the chat: they can write there but cannot join the call, so their 
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:58
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches remain slow, and the storage expert's colleague is on the call fo
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 22:59
  Internal_Liaison->>P: No new summary for now: the one I posted at 22:50 is recent and still holds. {"summary":"No new post: the exec
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-17 23:00
  Colleague_ready_to_be_scribe->>P: I've added the latest finding to Slack. {"notes":"Finding: the storage expert answered the page in the chat, t
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 23:01
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-17 23:31
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 23:32
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 23:34
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-17 23:35
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change in the last half hour, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-17 23:36
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 00:06
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 00:07
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 00:09
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 00:10
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 00:11
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 00:41
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 00:42
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 00:44
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 00:45
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 00:46
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 01:16
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 01:17
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 01:19
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 01:20
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 01:21
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 01:51
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 01:52
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 01:54
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 01:55
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 01:56
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 02:26
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 02:27
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 02:29
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 02:30
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 02:31
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 03:01
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 03:02
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 03:04
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 03:05
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  P->>Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 03:06
  Incident_Commander->>P: Hold for now: we keep the call open and watch. {"choice":"hold","comment":"Hold for now: we keep the call open
  P->>Backup_Incident_Commander: The call on "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment tod
  Note over P: 2027-06-18 03:36
  P->>Backup_Incident_Commander: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 03:37
  Backup_Incident_Commander->>P: Still SEV-1, no further escalation: searches are still slow and nothing has changed. {"escalated":false,"sever
  P->>Internal_Liaison: "SEV-2: since 21:55 UTC on 2027-06-17, searches take about 9 s instead of 0.3 s, no deployment today, traffic 
  Note over P: 2027-06-18 03:39
  Internal_Liaison->>P: I've posted a new two-sentence executive summary in Slack with @here. {"summary":"@here SEV-1: searches still 
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-06-18 03:40
  Colleague_ready_to_be_scribe->>P: I've added the latest status and action to Slack. {"notes":"Finding: no change since the last update, searches
  Note over P: ends stopped: cut off, too many messages
```
