# What was said in this play

```mermaid
sequenceDiagram
  participant P as Process
  participant Engineer_on_the_web_team as Engineer on the web team
  participant Primary_Incident_Commander as Primary Incident Commander
  participant Colleague_ready_to_be_scribe as Colleague ready to be scribe
  participant Payments_expert as Payments expert
  participant Database_expert as Database expert
  participant Backup_Incident_Commander as Backup Incident Commander
  participant Internal_Liaison as Internal Liaison
  participant Customer_Liaison as Customer Liaison
  Note over P: 2027-03-09 14:02
  P->>Engineer_on_the_web_team: Major incident "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments d
  Note over P: 2027-03-09 14:03
  Engineer_on_the_web_team->>P: No IC is on the call, and the IC must be paged. {"mode":"callAndChat","icOnCall":false}
  P->>Engineer_on_the_web_team: There is no IC for "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 paymen
  Note over P: 2027-03-09 14:04
  Engineer_on_the_web_team->>P: OK, I'm paging the primary and backup ICs with `!ic page` in Slack now. {}
  P->>Primary_Incident_Commander: You are paged as IC for "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 p
  Note over P: 2027-03-09 14:08
  Primary_Incident_Commander->>P: I am the IC, the backup IC is deputy, and the colleague who is ready is scribe, payments expert and database e
  P->>Primary_Incident_Commander: Announce on the call and in Slack that you are the IC for "SEV-2: about 40 % of checkouts failing since 13:50 
  Note over P: 2027-03-09 14:09
  Primary_Incident_Commander->>P: I am the IC, the backup IC is deputy, and the colleague who is ready is scribe. {"ic":"Primary Incident Comman
  P->>Colleague_ready_to_be_scribe: Post in Slack, if not already done: "IC: Primary Incident Commander, Deputy: Backup Incident Commander, Scribe
  Note over P: 2027-03-09 14:11
  Colleague_ready_to_be_scribe->>P: I've posted "IC: Primary Incident Commander, Deputy: Backup Incident Commander, Scribe: Colleague ready to be 
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:12
  Primary_Incident_Commander->>P: Post nothing new for now. {"choice":"notNow"}
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:13
  Primary_Incident_Commander->>P: Payments expert and database expert, please investigate, both at once. {"choice":"delegate","comment":"Payment
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:14
  Primary_Incident_Commander->>P: Payments expert and database expert, please investigate, both at once. {"kind":"investigate","cause":"unknown"
  P->>Payments_expert: The IC gives you for "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 paym
  P->>Database_expert: The IC gives you for "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 paym
  Note over P: 2027-03-09 14:17
  Payments_expert->>P: The errors begin with the 13:45 deployment, I suggest rolling it back. {"status":"done","report":"The errors b
  Note over P: 2027-03-09 14:20
  Backup_Incident_Commander->>P: (unasked) To the IC: the incident has escalated from SEV-2 to SEV-1. (no open form can take this: it is lost)
  Note over P: 2027-03-09 14:28
  Database_expert->>P: I disagree with the payments expert: the deployment is fine, the traffic spike has filled the database connect
  P->>Backup_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:29
  Backup_Incident_Commander->>P: The severity has risen from SEV-2 to SEV-1, checkouts are still failing and the two experts disagree on the ca
  P->>Internal_Liaison: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:31
  Internal_Liaison->>P: I've posted the two-sentence executive summary in Slack with `@here`. {"summary":"@here SEV-1: about 40 % of c
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-03-09 14:32
  Colleague_ready_to_be_scribe->>P: I've added a short note on the findings to Slack. {"notes":"Severity now SEV-1, checkouts still failing. Payme
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:33
  Primary_Incident_Commander->>P: I am not sure how many customers are hit. Unsure means we announce it, so post it publicly. {"choice":"unsure"
  P->>Customer_Liaison: Post a public message about "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:
  Note over P: 2027-03-09 14:36
  Customer_Liaison->>P: I've updated the status page and posted from our accounts. {"text":"Since 13:50 UTC, some customers have been 
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:38
  Primary_Incident_Commander->>P: The cause is not certain, roll back the 13:45 deployment, no rate limiting. {"choice":"delegate","comment":"Th
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:39
  Primary_Incident_Commander->>P: The cause is not certain, payments expert, roll back the 13:45 deployment, and no rate limiting. {"kind":"repa
  P->>Payments_expert: The IC gives you for "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 paym
  Note over P: 2027-03-09 14:54
  Payments_expert->>P: (too late) Rolled back, checkout errors are back to normal. {"status":"done","report":"Rolled back the 13:45 deployment, 
  P->>Payments_expert: The IC asks again for an update. The IC gives you for "SEV-2: about 40 % of checkouts failing since 13:50 UTC 
  Note over P: 2027-03-09 14:55
  Payments_expert->>P: Rolled back, checkout errors are back to normal. {"status":"done","report":"Rolled back the 13:45 deployment, 
  P->>Backup_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:56
  Backup_Incident_Commander->>P: The severity has not risen, the 13:45 deployment has been rolled back and checkout errors are back to normal. 
  P->>Internal_Liaison: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 14:58
  Internal_Liaison->>P: I've posted a two-sentence executive update in Slack with `@here`. {"summary":"@here SEV-1: the 13:45 payments
  P->>Colleague_ready_to_be_scribe: Add to Slack the significant actions and findings, on your own judgment, and a `TODO` note for each follow-up 
  Note over P: 2027-03-09 14:59
  Colleague_ready_to_be_scribe->>P: I've added a short note on the decision and the rollback to Slack. {"notes":"IC decision: cause not certain, r
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 15:04
  Primary_Incident_Commander->>P: Recovered: the incident is over, the call is ending, and the rest goes to Slack. {"choice":"recovered","commen
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 15:05
  Primary_Incident_Commander->>P: The incident is over and the call is ending, the rest goes to Slack, Customer Liaison, please wrap up publicly
  P->>Customer_Liaison: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 15:10
  Customer_Liaison->>P: I've posted the public wrap-up on the status page and from our accounts. {"text":"The checkout problem that be
  P->>Primary_Incident_Commander: "SEV-2: about 40 % of checkouts failing since 13:50 UTC on 2027-03-09, after a 13:45 payments deploy and highe
  Note over P: 2027-03-09 15:11
  Primary_Incident_Commander->>P: Yes, end the call. {"choice":"end"}
  Note over P: ends incidentOver
```
