# Expectations (for the evaluator only)

Made from `key.json`, which a fresh agent wrote from the source before any model existed.

## Participants

- **responder** (Person who joins to take part): Joins the call and the chat, comments on the problem, pages the IC if none is on the call, follows the IC's instructions.
- **observer** (Observer): Joins the call or the chat only to follow along.
- **proxy** (Dedicated proxy on the call): Is on the call for a participant who cannot join it.
- **ic** (Incident Commander (IC); the primary IC when paged): Leads the response, names deputy and scribe, delegates investigation and repair, decides on repairs and on public announcements, declares the incident over.
- **backup_ic** (Backup IC): Is paged at the same time as the primary IC. Usually becomes the Deputy.
- **deputy** (Deputy): Supports the IC, monitors the status, tells the IC when the severity rises.
- **scribe** (Scribe): Documents roles, significant actions, findings and follow-ups in Slack. Starts the status monitoring bot.
- **sme** (Subject matter experts (SMEs), with a primary SME for a service): Investigate, announce findings and suggestions to the IC, carry out repairs when told to. The primary SME also filters the discussion of non-SMEs of the service.
- **service_owner** (Service owners): Give the IC their knowledge when the IC confers with them.
- **customer_liaison** (Customer Liaison): Stands by, posts public messages as the IC instructs, wraps up the incident publicly.
- **internal_liaison** (Internal Liaison): Pages more people as the IC directs, notifies internal stakeholders, updates the executive team.
- **extra_responder** (Additional internal responders): Are paged by the Internal Liaison when the IC directs it, to help with the incident.
- **stakeholders** (Internal stakeholders ("SEV-1 Stakeholders", "SEV-2 Stakeholders")): Are notified as subscribers to the PagerDuty incident.
- **exec_team** (Executive team): Receives a short status summary in Slack roughly every 30 minutes.
- **public** (Customers and the public): Receive the status page updates and the posts.
- **room** (Everyone on the call and in the Slack chat): Hears the announcements and reads the notes and the status reports.

## Interactions

- **i1** responder → ic, backup_ic: A page with `!ic page` in Slack, only when no IC is on the call. Then: The primary and the backup IC are paged at once, so that an IC comes to the call. Waits: Everybody who needs the IC's instructions, until an IC is on the call. The text sets no limit.
- **i2** responder → proxy: The request to stand in on the call, only when the participant cannot join the call. Then: Is on the call for that participant, who stays in the chat. Waits: The participant who cannot join the call, until they have a proxy there.
- **i3** (allowed, not required) responder → room: Comments they feel are appropriate, relevant to the problem at hand. Then: Takes them into account. Waits: nobody
- **i4** responder → sme: What a non-SME wants to discuss, given to the primary SME for their service. Then: Filters it, so that not too many people discuss at once. Waits: nobody
- **i5** ic → room, deputy, scribe: The announcement, on the call and in Slack, that they are the IC, and who is deputy and who is scribe. Then: Everyone knows who leads. The deputy and the scribe take up their steps. Waits: The deputy and the scribe, until they are designated.
- **i6** scribe → room: A Slack note with who is IC, Deputy and Scribe, if not already done. Then: Reads who holds which role. Waits: nobody
- **i7** scribe → room: The current status, through the status monitoring bot the scribe starts. With `!status stalk` it reports every 30 seconds. Then: Sees the current state without needing to ask. Waits: nobody
- **i8** ic → sme: The task to investigate the cause (recent deployment, spike in traffic, etc.). Then: Analyzes the graphs or logs at their disposal and reports to the IC. Waits: nobody; investigating is the experts' own first step too
- **i9** sme → ic: All findings, and confirmation of the cause if they have it. Then: Uses them to decide how to proceed. Waits: The IC, for a confirmed cause. The IC may proceed without one.
- **i10** sme → ic: When unsure of the cause: that they are investigating, and regular updates. Then: Knows the work goes on, and decides how to proceed while the cause is not known. Waits: nobody; the IC may decide without a known cause
- **i11** ic → service_owner: Questions about the service, to help decide. Then: Gives the IC their knowledge. Waits: nobody
- **i12** service_owner → ic: Their knowledge of the service, as the reply. Then: Uses it to decide how to proceed. Waits: The IC, as long as they choose to. The text sets no limit.
- **i13** sme → ic: All suggestions for resolution. Then: Decides how to proceed: takes the suggestion or does not. Waits: The expert, who takes no action until told to. The text sets no limit.
- **i14** ic → sme: The instruction to carry out an investigation or repair action (roll back, rolling restart, check throttling, gather forensic data, etc.). Then: Carries the action out and follows through on it. Waits: The expert, who may not act before it.
- **i15** deputy → ic: Notice that the incident has escalated in severity level, if and when it does. Then: Decides whether to announce publicly and instructs the Customer Liaison. Waits: nobody
- **i16** ic → customer_liaison: The instruction that follows from the decision whether to announce publicly. Then: Posts publicly, or stays on stand-by. Waits: The Customer Liaison, on stand-by until instructed.
- **i17** customer_liaison → public: Status page updates and posts from the various accounts, when the IC has decided to announce. Then: Reads about the incident. Waits: nobody
- **i18** ic → internal_liaison: The direction to page other people, when more are needed. Then: Pages them. Waits: The Internal Liaison, who pages as directed by the IC.
- **i19** internal_liaison → extra_responder: The page to join the response. Then: Is mobilized to help with the incident. Waits: Whoever needs the additional person, until they come. The text sets no limit.
- **i20** internal_liaison → stakeholders: Notice of the incident as necessary, by adding them as subscribers to the PagerDuty incident. Then: Is informed about the incident. Waits: nobody
- **i21** internal_liaison → exec_team: A short executive summary of the current status, in Slack, with `@here`, roughly every 30 minutes. Then: Reads it. Waits: nobody
- **i22** scribe → room: Slack notes on significant actions taken and findings determined. Then: Can read the key information of the incident. Waits: nobody; the scribe does not wait for the IC either
- **i23** scribe → room: `TODO` notes in Slack for follow-ups slated for later. Then: Knows what is left for later. Waits: nobody
- **i24** (allowed, not required) ic → deputy, scribe, sme, customer_liaison, internal_liaison, responder: Any other instruction or task, at the IC's discretion. Then: Follows it. Waits: nobody
- **i25** (allowed, not required) ic → room: The split into sub-teams, if the response grows or the incident becomes more complex. Then: Works in sub-teams. Waits: nobody
- **i26** ic → room: The announcement that the incident is over and the call is ending, once it has recovered or is actively recovering. Then: Ends the call. The role holders can start the steps from After an Incident. Waits: All role holders: the steps from After an Incident start only once the call is over.
- **i27** ic → room: The move of the remaining, non-time-critical discussion to Slack. Then: Goes on with it in Slack, not on the call. Waits: nobody
- **i28** ic → customer_liaison: The follow-up that the incident must be wrapped up publicly. Then: Wraps up the incident publicly. Waits: nobody
- **i29** customer_liaison → public: The public wrap-up of the incident. Then: Learns that the incident is over. Waits: The IC, who has to ensure it is done. The text sets no limit.

## At the same time

- **p1** The primary and the backup IC are paged at the same time, not one after the other. ("This will page the primary and backup IC's at the same time.")
- **p2** Several experts may investigate at once, each reporting to the IC. ("delegate investigation to relevant experts,")
- **p3** The Deputy watches the status and severity while the others work. ("Monitor the status of the incident, and notify the IC if/when the incident escalates in severity level.")
- **p4** The scribe writes notes all along, whenever something significant is done or found, without waiting for the IC. ("You don't need to wait for the IC to direct this - use your own judgment.")
- **p5** The status bot can report to the room every 30 seconds while the work goes on. ("`!status stalk` - Will continually monitor the status and report it to the room every 30s.")
- **p6** The updates to the executive team go out roughly every 30 minutes beside investigation and repair. ("Provide regular status updates in Slack (roughly every 30mins) to the executive team, giving an executive summary of the current status.")
- **p7** The Customer Liaison stands by and posts publicly during the call, while the work goes on. ("You will typically be required to update the status page and to send posts from our various accounts at certain times during the call.")
- **p8** The call and the Slack chat run side by side. Participants should be in both. Anyone may observe either. ("If you wish to participate however, you should join both.")
- **p9** The IC watches the span of control during the response. Sub-teams may then work side by side. ("Keep track of your [span of control].")
- **p10** The Internal Liaison may page more people and notify stakeholders while the experts work. ("You are there to provide updates to internal stakeholders and to mobilize additional internal responders as necessary.")

## Deadlines

- **d1** The executive team gets a status update roughly every 30 minutes. The text does not say when the first period starts, nor what happens if an update is missed. ("Provide regular status updates in Slack (roughly every 30mins) to the executive team")
- **d2** Once `!status stalk` is started, the bot reports the status to the room every 30 seconds. Nothing is said about a missed report. ("`!status stalk` - Will continually monitor the status and report it to the room every 30s.")
- **d3** An expert who is unsure of the cause gives the IC regular updates while investigating. No interval and no consequence are given. ("Simply state that you are investigating and provide regular updates to the IC.")
- **d4** Experts should confirm the cause quickly, once asked to help. No figure is given. If the cause is not positively known, the IC decides how to proceed. ("They should be able to quickly provide confirmation of the cause, but not always. It's the call of the IC on how to proceed in cases where the cause is not positively known.")
- **d5** The whole incident has no fixed limit. It is to be resolved as quickly and as safely as possible. ("Resolve the incident as quickly and as safely as possible")

## Disagreement and silence

- **g1** The IC does not take an expert's suggestion. The IC's decision stands, and the expert does not carry out the action. ("it is their decision on how to proceed, do not follow any actions unless told to do so!")
- **g2** Two experts contradict each other on the cause, so it is not positively known. The IC decides how to proceed and may use the service owners' knowledge. ("It's the call of the IC on how to proceed in cases where the cause is not positively known.")
- **g3** An expert cannot name the cause. That is fine: they say they are investigating and give regular updates. ("If you are unsure of the cause, that is fine.")
- **g4** The IC is unsure whether to announce publicly. Then the incident is announced publicly. ("If you are unsure, then announce publicly ("If in doubt, post it out").")
- **g5** Somebody else wants, or does not want, a public announcement. The IC decides, and the Customer Liaison follows. ("Announcing publicly is at your discretion as IC.")
- **g6** Somebody objects to an instruction of the IC. The text only says to follow it. It gives no way to refuse (see o5). ("Follow instructions from the Incident Commander.")
- **g7** Nobody answers the page for an IC. The text encourages paging but gives no next step (see o1). ("Never hesitate to page the IC.")
- **g8** An expert falls silent. They owe regular updates, but the text does not say what the IC does without them (see o4). ("provide regular updates to the IC.")
- **g9** Too many people discuss at once. Non-SMEs go through the primary SME for their service, to keep the call hierarchical. ("Too many people discussing at once can become overwhelming, so we should try to maintain a hierarchical structure to the call if possible.")

## Exceptions

- **x1** No IC is on the call: page them with `!ic page` in Slack. ("**Is there no IC on the call?**")
- **x2** A participant cannot join the call: they have a dedicated proxy there. ("If you can't join the call for some reason, you should have a dedicated proxy for the call.")
- **x3** Somebody only wants to observe: joining the call or the chat is enough, and anyone may. ("Anyone is free to join the call or chat to observe and follow along with the incident.")
- **x4** A participant is not an SME: they try to go through the primary SME for their service. ("If you are not an SME, try to filter any discussion through the primary SME for your service.")
- **x5** The cause is not positively known: the IC decides how to proceed all the same. ("It's the call of the IC on how to proceed in cases where the cause is not positively known.")
- **x6** Bad deployment: typically, roll it back. ("**Bad Deployment:** Roll it back.")
- **x7** Web application stuck or crashed: typically, do a rolling restart. ("**Web Application Stuck/Crashed:** Do a rolling restart.")
- **x8** Event flood: check that automatic throttling is sufficient. Adjust by hand only if it is not. ("**Event Flood:** Validate automatic throttling is sufficient, adjust manually if not.")
- **x9** Data center outage: check that automation has removed the bad data center. Force it only if it has not. ("**Data Center Outage:** Validate automation has removed bad data center. Force it to do so if not.")
- **x10** Degraded service without load: gather forensic data and consider a rolling restart. ("**Degraded Service Behavior without load:** Gather forensic data (heap dumps, etc), and consider doing a rolling restart.")
- **x11** The severity rises: the Deputy tells the IC, who decides on a public announcement and instructs the Customer Liaison. ("Listen for prompts from your Deputy regarding severity escalations, decide whether we need to announce publicly, and instruct Customer Liaison accordingly.")
- **x12** The IC is unsure about going public: announce. ("If you are unsure, then announce publicly ("If in doubt, post it out").")
- **x13** The response grows or the incident becomes more complex: the IC considers sub-teams. ("If the response starts to become larger, or the incident increases in complexity, consider [splitting off sub-teams] in order to get a more effective response.")
- **x14** More people are needed: the IC directs the Internal Liaison to page them. ("Be prepared to page other people as directed by the Incident Commander.")
- **x15** The roles are already posted in Slack: the scribe need not post them again. ("(if not already done)")

## Ends

- **e1** The incident has recovered. The IC announces that it is over and the call ends. ("Once the incident has recovered or is actively recovering, you can announce that the incident is over and that the call is ending.")
- **e2** The incident is still recovering, but no more productive work can be done right now. The IC announces that it is over, the call ends, and the remaining discussion that is not time-critical moves to Slack. ("This usually indicates there's no more productive work to be done for the incident right now.")

## Open in the source: a question is right

- **o1** What happens if neither the primary nor the backup IC answers the page? After how long is it repeated, and who leads until an IC comes? (Repairs need the IC's instruction. Without an IC the response stands still.)
- **o2** Who is IC if only the backup IC comes, or comes first? Who is deputy then, and does the lead change when the primary arrives? (All reports and decisions go to one IC. The run must know who that is.)
- **o3** What tells the IC that the incident has recovered or is actively recovering? Must the expert report the result of a repair, and who confirms it? (The announcement that ends the call hangs on it.)
- **o4** How often are an expert's "regular updates" due, and what does the IC do when an expert stays silent? (It decides when to remind, ask somebody else or go on without the finding.)
- **o5** What happens if an expert objects to or refuses an instruction of the IC, for example because it is unsafe? (The text only says to follow instructions. The repair stops if the expert does not.)
- **o6** Who names the Customer Liaison and the Internal Liaison, and what if one of them, the scribe or the deputy is missing or declines? (The IC announces only deputy and scribe. Public posts, pages and executive updates need somebody to do them.)
- **o7** If the severity never rises, when must the IC decide about a public announcement? (The text ties the decision to the Deputy's prompts. An incident that starts severe might never be announced.)
- **o8** Must the IC approve the wording of a public message before it is posted? (It decides whether the Customer Liaison posts at once or waits for an approval.)
- **o9** Is a public wrap-up needed if nothing was announced publicly? (It decides whether the last public step takes place.)
- **o10** From when do the 30 minutes for the executive team count: the start of the incident, the call, or the IC's announcement? (It sets when the first update is due, and whether a short incident needs one.)
- **o11** Does the Internal Liaison notify stakeholders on their own judgment or on the IC's word, and at which severity which group? ("As necessary" does not say who decides or when the notice goes out.)
- **o12** Who takes over if the IC has to leave during the incident? (The Deputy supports the IC, but the text does not say that the Deputy takes over.)

## Minimum paths

1. An IC is on the call, announces the roles, an expert confirms a bad deployment, the IC has it rolled back, the service recovers and the IC announces that the incident is over.
2. No IC is on the call: a participant pages with `!ic page`, the primary and backup IC are paged at once, the IC joins, names deputy and scribe, and leads the incident to its end.
3. The experts are unsure or contradict each other: they keep the IC updated, the IC confers with service owners, decides without a known cause, and the chosen repair leads to recovery and the end of the call.
4. An expert suggests a repair and the IC says no: the expert does not act, the IC delegates another action, the service recovers and the call ends.
5. The severity rises: the Deputy tells the IC, the IC is unsure and so has it announced, the Customer Liaison posts, and wraps up publicly once the IC has declared the incident over.
6. The incident lasts over an hour and needs more people: the Internal Liaison pages them as the IC directs and updates the executive team roughly every 30 minutes until the IC ends the call.
7. An event flood or data center outage: the expert checks whether the automation has done its work, acts by hand only if it has not, and the IC ends the call after recovery.
8. A participant can use only the chat: they have a dedicated proxy on the call, take part through the chat, and the incident runs to its end.
9. The response grows and becomes complex: the IC splits off sub-teams, their work leads to recovery, and the IC announces the end.
10. The service is still recovering but no productive work is left: the IC announces that the incident is over, moves the remaining discussion to Slack, sees to the public wrap-up, and the scribe's `TODO` notes show the follow-ups.
