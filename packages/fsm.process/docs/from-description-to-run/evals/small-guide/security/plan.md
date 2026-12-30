# Security release for one suspected vulnerability

A suspected vulnerability is judged, fixed under embargo or in the open, released and announced with everybody told in time, and looked back on; or it is rejected with a reason.

## Who takes part

- **reporter** (Reporter): Reports the suspected vulnerability, privately or in public, or points to a public disclosure.
- **onCall** (SRC member on call): Triages the report, answers the reporter, and coordinates until a Fix Lead has accepted.
- **src** (Security Response Committee (SRC)): Provides the Fix Lead, assesses the damage of a leak, helps when an upstream project does not agree.
- **fixLead** (Fix Lead): Leads the case: severity, schedule, notices, announcement, retrospective.
- **fixTeam** (Fix Team): Engineers invited from the affected packages; they develop and approve the fix.
- **owners** (Owners of neighbouring packages and SIG leads): Help to find engineers if too few join.
- **releaseManagers** (Release Managers): Merge the fix, build the binaries and make sure they work.
- **releaseTeam** (Release team): Receives the CVE feed yaml for the release.
- **distributors** (Private Distributors List): Vendors who prepare their own releases under embargo.
- **upstream** (Upstream project): Only if the fix relies on it: agrees the date of disclosure.
- **community** (Kubernetes community and users): Hear of the vulnerability and the release, and upgrade.

## Storyline Triage: Know whether the report is a vulnerability, and the reporter knows it too.

1. **Judge**: The reporter knows that the report has arrived, and it is accepted as private or public, or rejected, with the grounds. Begins once report. Asks onCall: "Please triage the report: do we accept it as a vulnerability that is still private, accept it as one that is already public, or reject it (no vulnerability, ordinary bug, duplicate)? And on what grounds? Ask other members or the code owners when in doubt.". Tells reporter: Thanks; what you sent has arrived, the SRC member on call is looking at it and will say whether it is accepted. Please keep it confidential.. Lasts until verdict and reason. Limit 8h after asking, then 1 reminder(s), then the lead. At most 3 round(s), then the lead.

## Storyline Lead: The case has a Fix Lead at all times.

1. **Find**: A member of the SRC has accepted the role of Fix Lead. Begins once (verdict is "acceptedPrivate" or verdict is "acceptedPublic"). Asks onCall: "The case needs a Fix Lead. If nobody of the SRC volunteers within 4 hours, or at once if a previous Fix Lead has dropped out or the issue is public, please give it to the next member in the rotation. Keep coordinating until that person has accepted, and say who it is.". Tells src: The case needs a Fix Lead; whoever volunteers says so at once. Say what the case is about and whether it is already public. If nobody volunteers, the member on call gives it to the next in the rotation.. Lasts until leadTakes. Limit 4h after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead.

## Storyline Team: Enough engineers work on the fix within 24 hours of the disclosure.

1. **Invite**: The engineers are invited and it is known whether enough have joined. Begins once leadTakes. Asks fixLead: "Please invite the engineers and release managers of the affected projects and copy them into the disclosure thread, with a quick overview of the release process: best all assignees in the OWNERS files at once, and whoever has been named to us since. Do not wait for them one by one. If too few respond, or more are needed, please ask the owners of the parent or neighbouring packages, then the leads of the responsible SIG, sharing only what they need to know. Have enough joined by now, or are they still too few?". Lasts until teamSize. Limit 8h after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead. If teamSize is "tooFew": Invite.

## Storyline Assessment: Severity and way of handling are decided, and the vulnerability has a CVE ID.

1. **Assess**: Severity, upstream dependence, way of fixing, kind of release and CVE ID are known. Begins once leadTakes. Asks fixLead: "Please score the vulnerability (CVSS) with those of the Fix Team who have joined and tell us, each as soon as you know it: (1) Is it critical, high, medium or low? (2) Does the fix rely on an upstream project's disclosure date? (3) Do we fix it under embargo, semi-publicly (below about 7.0), or publicly as a low CVE without private disclosure? If under embargo, please first sync master and the active release branches to the private security repository and give the Fix Team access. (4) Does it come out of band or with the next patch release? (5) Which CVE ID has been assigned?". Lasts until severity and dependsUpstream and way and releaseKind and cve. Limit 1d after asking, then 1 reminder(s), then the lead.

## Storyline Upstream: If an upstream project is involved, the date is agreed with it.

1. **Fit**: The date of disclosure is agreed with the upstream project. Begins once dependsUpstream is "yes". Asks fixLead: "Please agree the date of disclosure with the upstream project; we have written to them, and you hear their answer at once. Is the date agreed, or do we press once more for an earlier date or a mitigation notice? If they do not answer or pressing has failed, please take it to the SRC and tell us once a date is agreed.". Tells upstream: If they have not answered yet: our fix relies on theirs; on which date do they disclose, and if our users are at risk, could it be earlier, or could we agree on a mitigation notice? If they have just named a date or refused: that we have it and the Fix Lead comes back to them. If we press once more: what we ask for and why.. Lasts until upstreamFit. Limit 2d after asking, then 1 reminder(s), then the lead. At most 8 round(s), then the lead. If upstreamFit is "pressAgain": Fit.

## Storyline Fix: A reviewed fix exists for master and all release branches.

1. **Develop**: The fix is complete and reviewed, or it is known to be late. Begins once leadTakes and teamSize and (way or verdict is "acceptedPublic"). Asks fixTeam: "Please develop the fix for master and the release branches and say when all commits have an LGTM. Those who have joined start now, even if more engineers are still being sought. Say so at once if it will not be ready within 7 days of the disclosure or for the planned date. Work in the private repository unless the Fix Lead has chosen public pull requests. Private pull requests are not merged there; once complete, the commits stay unchanged until they are cherry-picked on the release day. Public pull requests mention only the fix, not the CVE or security; if the fix comes with the next patch release, please submit them and the cherry-picks for all relevant release branches, have them approved and, with the Release Managers, merged before its deadline, and say when they are in, or at once if they miss it.". Lasts until (fixReady or fixLate). Limit 3d after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead. If fixLate: Late.
2. **Late**: The Fix Lead has decided what to do about the delay. Asks fixLead: "The fix is late. After hearing the Fix Team and the Release Managers: do we add engineers, move the date, or publish a mitigation first? If a mitigation, please give its wording.". Lasts until (lateDecision is "addEngineers" or lateDecision is "moveDate" or lateDecision is "mitigationFirst" and mitigation). Limit 8h after asking, then 1 reminder(s), then the lead. At most 3 round(s), then the lead. If lateDecision: Develop.

## Storyline Schedule: The day of the public disclosure is set, and set anew when needed.

1. **Day**: The day and time are known. Begins once (Fix is over or leakDecision is "earlier") and (dependsUpstream is "no" or Upstream is over and upstreamFit is "agreed"). Asks fixLead: "On which day and at what time do we go public? Normally the distributors have at least 7 days after the patches for them are ready, so please leave time to prepare these too; at 4pm UTC on a weekday that is not a Friday, fitting any upstream date, and on the day of the next patch release if the fix comes with it. If the fix has missed a patch release, it comes with the one after that, unless you tell us now that it comes out of band. In a public or emergency case, or if an announced time has just passed, as soon as possible, even within hours; a day nearer than 7 days means that you shorten the notice.". Lasts until day. Limit 8h after asking, then 1 reminder(s), then the lead. At most 5 round(s), then the lead.

## Storyline Advance: The distributors have what they need at least 7 days ahead, or as early as possible.

1. **Notice**: The distributors have the advance notice with the current day and the current patches. Begins once Material is over and Schedule is over and day. Tells distributors: If they have had no notice yet: advance notice under embargo with the vulnerability and its CVE ID if assigned, severity, patches for all supported versions or links to them, how to reproduce it, known mitigations, and the planned day and time of the public disclosure. If they were already notified: only what has changed, that is the new day and time, and new patches if there are any, saying clearly that these replace the earlier ones. The embargo holds.. At most 6 round(s), then the lead. Can not be taken back.

## Storyline LastNotice: The distributors are reminded 24 hours before the current date.

1. **DayBefore**: The distributors have the public messaging, date and time. Begins once way and not way is "lowPublic" and Schedule is over and Advance is over and 24h before day. Tells distributors: The release with the security fix is pending: the text of the public announcement, and its exact date and time. The embargo ends only when our public announcement is out, not merely when that time comes: if nothing is out by then, it still holds and news follows.. At most 5 round(s), then the lead. Can not be taken back.

## Storyline Embargo: After a leak it is quickly decided whether to go public earlier.

1. **Call**: The damage is assessed and it is decided whether to release earlier. Begins once leak and leadTakes. Asks fixLead: "The embargo is broken or the issue has become public. The SRC is assessing the damage, and you hear the result at once. As soon as that is clear: do we release earlier or keep the plan? When in doubt, also if the assessment does not come, we go public as soon as possible.". Tells src: The embargo is broken or the issue has become public: what is known of it. Please assess the damage and say within an hour how bad it is; the Fix Lead decides on it whether we release earlier.. Lasts until leakDecision. Limit 2h after asking, then 1 reminder(s), then the lead. At most 3 round(s), then the lead.

## Storyline Warning: If the Fix Lead chooses so, users are warned before the fix is out.

1. **Clear**: Everybody inside knows of the coming warning and could object, and the Fix Lead has cleared it, with the agreement of any upstream project, or dropped it. Begins once mitigation and dependsUpstream. Asks fixLead: "The distributors, the SRC, the Fix Team, the Release Managers and the reporter know of the coming warning. After hearing their objections: does it go out, or do we drop it? If an upstream project is involved, it has been asked for its agreement and you hear its answer at once; please clear the warning only when it has agreed, and tell us if it agreed with you directly. If it refuses or is silent, please press it, take it to the SRC, or drop the warning. If the wording changes, please give the new one.". Tells distributors, src, fixTeam, releaseManagers, reporter: Under embargo: users are to be warned before the fix is out, or a warning already published is to be corrected; the mitigation and what the warning will say. It is not public yet. Whoever objects tells the Fix Lead at once.. Tells upstream: Under embargo: we would like to warn users with this mitigation before the fix is out. The question whether they agree that we publish it before their own disclosure, and if not, what would have to change; nothing is published without their agreement.. Lasts until warnClearance. Limit 4h after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead. If warnClearance is "warn" and upstreamWarning is "refuses": Clear. If warnClearance is "warn": Warn. Can not be taken back.
2. **Warn**: Users know how to protect themselves. Begins once warnClearance is "warn" and (dependsUpstream is "no" or upstreamWarning is "agrees"). Asks fixLead: "Please see that the warning is out on the public channels, and say when it is.". Tells community: A warning with the vulnerability, who is affected, the mitigation or the interaction to avoid, and openly that the fixed release is still to come. If there was a warning before, what has changed and that this one replaces it.. Lasts until warned. Limit 2h after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead. Can not be taken back.

## Storyline Release: The fix is released, and announced when it is there.

1. **Pick**: The patches are in public pull requests, and the release team has the CVE feed yaml before the release. Begins once Fix is over and Schedule is over and 8h before day and (dependsUpstream is "no" or Upstream is over and upstreamFit is "agreed"). Asks fixLead: "It is release day. Please cherry-pick the patches onto master and all relevant release branches, and give the CVE feed yaml to the release team. Say when each is done, or that it is done already, or that no yaml is needed because no core component is affected.". Lasts until picked and feedGiven. Limit 30m after asking, then 1 reminder(s), then the lead. At most 3 round(s), then the lead.
2. **Build**: The pull requests are approved and merged and the binaries are public and work, or it is known what stops them. Asks releaseManagers: "The Fix Team has been asked to approve the pull requests; you hear when they have. Please merge them as soon as they are approved, if they are not merged yet, without changing the commits, build the binaries, and say when they are publicly available and work, or at once if something fails or the approval does not come.". Tells fixTeam: The request to give /lgtm and /approve on the cherry-picked pull requests within half an hour, unless they are approved already, and to say when it is done, or at once why it is withheld.. Lasts until (binariesReady or buildFails or withheld). Limit 2h after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead. If withheld: Check. If buildFails: Check. If binariesReady: Check.
3. **Check**: The Fix Lead has cleared the announcement or decided how the release goes on. Asks fixLead: "The binaries are ready, or the release has stopped; you have heard which. Please check: do the binaries work, is the CVE ID assigned, were the distributors notified (if they had to be)? Is it complete, so that we announce at the planned time? Or do we go out at once although something is missing (the issue is public or users need the warning), try approval and build again, rework the fix, or take a new day? If the release has stopped and the patches are already visible, say also whether users are to be warned now, and with what mitigation.". Lasts until clearance. Limit 30m after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead. If clearance is "retry": Build. If clearance is "rework": Pick. If clearance is "newDay": Pick.
4. **Announce**: The community knows of the release and what to do; the announcement is on every channel and the tracking issue is open. Begins once (dependsUpstream is "no" or Upstream is over and upstreamFit is "agreed") and (clearance is "goIncomplete" or clearance is "complete" and the time of day and binariesReady and cve and (way is "lowPublic" or Advance is over and LastNotice is over)). Asks fixLead: "Please see that the announcement is out everywhere: the Kubernetes lists, oss-security, #announcements on Slack and discuss.kubernetes.io; and open the tracking issue, prefixed with the CVE ID and labelled official-cve-feed. Say when all is done. After that, please populate the CVE details as soon as possible and say when they are in.". Tells community: The new releases, CVE number, severity and impact, where the binaries are, what to do, and mitigations before upgrading. If the fix comes with a patch release, a link to the release notes. If something is missing, openly what is still to come.. Lasts until announced. Limit 2h after asking, then 1 reminder(s), then the lead. Can not be taken back.

## Storyline Records: The case is tidied up and the community can learn from it.

1. **Finish**: CVE details, tracking issue and access are done with, and the retrospective is sent 1-3 days after the release. Begins once announced and binariesReady and (clearance is "complete" or Rest is over). Asks fixLead: "The fixes are released and all communications are sent. Please populate the CVE details as soon as possible, if they are not in yet; then close the tracking issue, and remove the Fix Team from the private repository. 1-3 days after the release, please send the retrospective to kubernetes-dev@googlegroups.com: who was involved, the timeline, links to the pull requests that introduced the issue if relevant, and critiques of the process; blameless. Say when each is done.". Tells releaseManagers, fixTeam: Thanks for the work. Your own honest, blameless feedback on the process is welcome at kubernetes-dev@googlegroups.com, best within 1-3 days, but also later; it is voluntary.. Lasts until detailsIn and trackingClosed and accessEnded and retroSent. Limit 1d after asking, then 2 reminder(s), then the lead.

## Storyline PatchRelease: The deadline of the next patch release is known to those who make the fix.

1. **Deadline**: The deadline of the next patch release is known. Begins once releaseKind is "nextPatch". Asks releaseManagers: "The fix is to come with the next patch release. Until when must cherry-picks be in?". Lasts until patchDeadline. Limit 1d after asking, then 1 reminder(s), then the lead. At most 3 round(s), then the lead.

## Storyline Material: The patches for the distributors are ready and are those that will be released.

1. **Patches**: The material for the distributors is ready. Begins once Fix is over and (way is "embargoed" or way is "semiPublic"). Asks fixLead: "The fix is ready. Please prepare the zipped patch files of all supported branches for the distributors now, with what else can be given (reproduction, mitigations), and say when they are ready. If they had patches before, these will replace them. If they will not be ready 7 days before the planned day, please decide: either name a later day, or keep the day and so shorten the notice. In a public or emergency case, whatever can be given at once is enough.". Lasts until patches. Limit 8h after asking, then 1 reminder(s), then the lead. At most 4 round(s), then the lead.

## Storyline Overdue: The announced time never passes in silence.

1. **Delay**: Those inside know of the delay, and the Fix Lead has said what holds the release up, so that a new time is set; or the release is announced after all. Begins once Schedule is over and the time of day and not announced and not (clearance is "complete" or clearance is "goIncomplete") and (dependsUpstream is "no" or Upstream is over and upstreamFit is "agreed"). Asks fixLead: "The announced time has passed and nothing is out. What holds the release up, and what is still needed? We tell the distributors and then ask you for a new day and time, even if it is only an hour away.". Tells reporter, fixTeam, releaseManagers: The planned time has come, but the release is delayed. The embargo still holds; a new time follows.. Lasts until (delayed or announced). Limit 30m after asking, then 1 reminder(s), then the lead. At most 5 round(s), then the lead. If delayed: Delay.

## Storyline Rest: After an incomplete announcement, what was still to come is finished and users hear of it.

1. **Binaries**: The binaries are public and work. Begins once announced and clearance is "goIncomplete". Asks releaseManagers: "The announcement is out, but the fixed release is not complete. Please merge what is approved, finish the binaries, and say when they are publicly available and work. If something fails, say so at once; the Fix Lead hears of it and decides with you how the release is completed.". Lasts until binariesReady. Limit 3h after asking, then 1 reminder(s), then the lead.
2. **Available**: Everybody knows that the fixed release is there. Begins once binariesReady and cve. Tells community, distributors, reporter: What was still missing in the announcement is now there: the fixed release is available, where the binaries are, the CVE number, and that users should upgrade now.. Can not be taken back.

## Storyline Withdrawal: Users do not go on following a needless warning.

1. **Withdraw**: Users know that the warning no longer holds. Begins once calledOff and warned. Tells community: The earlier warning is withdrawn, why it turned out not to be a vulnerability, and that the mitigation is no longer needed.. Can not be taken back.

## Storyline GoingPrivate: If a public reporter agrees to the private process, it is decided whether that still helps.

1. **Weigh**: The Fix Lead has said whether the case is handled privately from now on or still as public. Begins once reporterWay is "goesPrivate" and leadTakes and not announced. Asks fixLead: "The reporter, who had made the issue public, now agrees to the private process. Does going private still help, or do we go on treating the case as public? And what does that mean for the timeline? The work on the fix goes on meanwhile.". Lasts until treatedAs. Limit 8h after asking, then 1 reminder(s), then the lead. At most 3 round(s), then the lead.

## What can be settled

- **report** (text): A suspected vulnerability is reported. Said by reporter. Told to onCall.
- **verdict** (acceptedPrivate / acceptedPublic / rejected, may be said again): Whether the report is accepted as a vulnerability, and if so whether it is still private or already public. Said by onCall. Told to reporter, src.
- **reason** (text, may be said again): The grounds of the verdict: for a rejection why (no vulnerability, an ordinary bug, or a duplicate), for an acceptance what is affected. Said by onCall. Told to reporter, src.
- **newFacts** (text, may be said again): The reporter answers a rejection with new facts. Said by reporter. Told to onCall. Leads to Triage: Judge.
- **calledOff** (text): An accepted case turns out not to be a vulnerability after all, for this reason. Said by fixLead, onCall. Told to reporter, src, onCall, fixLead, fixTeam, releaseManagers, distributors, upstream. Leads to Triage: over; Lead: over; Team: over; Assessment: over; Upstream: over; Fix: over; PatchRelease: over; Schedule: over; Material: over; Advance: over; LastNotice: over; Embargo: over; Warning: over; Release: over; Overdue: over; Rest: over; Records: over; GoingPrivate: over.
- **treatedAs** (text, may be said again): How the case is handled now that the reporter agrees to go private: privately or still as public, and what that means for the timeline. Said by fixLead. Told to reporter, onCall, src, fixTeam, releaseManagers.
- **leadTakes** (text, may be said again): This member of the SRC has accepted the role of Fix Lead. Said by src, onCall, fixLead. Told to src, onCall, fixLead, fixTeam, releaseManagers, reporter.
- **leadOut** (yes, may be said again): The Fix Lead drops out or is silent while a decision or a deadline is at risk. Said by fixLead, src, onCall, fixTeam, releaseManagers. Told to onCall, src, fixTeam, releaseManagers. Leads to Lead: Find.
- **declines** (yes, from each, may be said again): An invited engineer does not join. Said by fixTeam. Told to fixLead.
- **dropsOut** (yes, may be said again): A member of the Fix Team drops out. Said by fixTeam. Told to fixLead. Leads to Team: Invite.
- **teamSize** (enough / tooFew, may be said again): Whether enough engineers have joined the Fix Team. Said by fixLead. Told to src, releaseManagers. Leads to Team: over if enough.
- **helpers** (text, may be said again): Further engineers who can help. Said by owners. Told to fixLead.
- **severity** (text, may be said again): The severity of the vulnerability (critical, high, medium or low), with its CVSS score and impact. Said by fixLead. Told to fixTeam, releaseManagers, src.
- **objection** (text, may be said again): Somebody objects to the severity, or to a semi-public fix or an early disclosure. Said by src, fixTeam, releaseManagers. Told to fixLead.
- **dependsUpstream** (yes / no, may be said again): Whether the fix relies on the disclosure date of an upstream project. Said by fixLead. Told to fixTeam, releaseManagers.
- **way** (embargoed / semiPublic / lowPublic, may be said again): How the fix is made: embargoed in the private repository, which is synced and open to the Fix Team; semi-publicly; or publicly as a low CVE without private disclosure. Said by fixLead. Told to fixTeam, releaseManagers, src.
- **releaseKind** (outOfBand / nextPatch, may be said again): Whether the fix comes with an out-of-band release or with the next patch release. Said by fixLead. Told to fixTeam, releaseManagers. Leads to PatchRelease: over if outOfBand, Deadline if nextPatch.
- **slower** (text, may be said again): The Fix Team wants to slow a low-risk case down, for this reason, and has put it to the security@kubernetes.io list. Said by fixTeam. Told to src, fixLead, releaseManagers.
- **slowObjection** (text, may be said again): A member of the SRC objects to slowing down; this is settled on the security@kubernetes.io list first. Said by src. Told to fixTeam, fixLead, src.
- **upstreamDay** (date, may be said again): The disclosure date of the upstream project. Said by upstream. Told to fixLead, fixTeam, releaseManagers. Leads to Upstream: Fit.
- **upstreamNo** (text, may be said again): The upstream project does not agree to a date, or not to the one we ask for. Said by upstream. Told to fixLead. Leads to Upstream: Fit.
- **upstreamFit** (agreed / pressAgain, may be said again): What comes of the upstream project's answer: the date is agreed, if need be with the help of the SRC, or we press once more. Said by fixLead. Told to upstream, src. Leads to Schedule: Day if agreed.
- **fixReady** (yes, may be said again): The fix is complete on master and the release branches, with an LGTM on all commits. Said by fixTeam. Told to fixLead, releaseManagers. Leads to Fix: over.
- **fixLate** (text, may be said again): The fix will not be ready within 7 days or for the planned date, for this reason. Said by fixTeam. Told to fixLead, releaseManagers. Leads to Fix: Late.
- **lateDecision** (addEngineers / moveDate / mitigationFirst, may be said again): What is done about the late fix. Said by fixLead. Told to fixTeam, releaseManagers, src. Leads to Team: Invite if addEngineers; Schedule: Day; Material: Patches.
- **mitigation** (text, may be said again): Users are to be warned before the fix is out, with this mitigation; or the mitigation already published is corrected. Said by fixLead. Told to nobody: the stage Clear of the storyline Warning tells everybody inside at once, with the request for objections; the public hears only after that. Leads to Warning: Clear.
- **day** (date, may be said again): The planned day and time of the public disclosure. Said by fixLead. Told to fixTeam, releaseManagers, reporter, upstream, src. Leads to Advance: Notice; LastNotice: DayBefore.
- **patches** (yes, may be said again): The patch files of all supported branches, or whatever can be given, are ready for the distributors. Said by fixLead. Told to nobody: the distributors get them with the notice that follows.
- **leak** (text, may be said again): The embargo is broken, or the vulnerability has unexpectedly become public. Said by reporter, distributors, upstream, src, onCall, fixLead, fixTeam, releaseManagers, community. Told to src, fixLead, onCall, fixTeam, releaseManagers. Leads to Embargo: Call.
- **damage** (text, may be said again): The SRC's assessment of the damage done by the leak. Said by src. Told to fixLead.
- **leakDecision** (earlier / keep, may be said again): Whether we release earlier or keep the plan after the leak. Said by fixLead. Told to src, fixTeam, releaseManagers, distributors, reporter, upstream. Leads to Schedule: Day if earlier.
- **picked** (yes, may be said again): The patches are cherry-picked onto master and all relevant release branches in public. Said by fixLead. Told to releaseManagers.
- **approved** (yes, may be said again): The Fix Team has given /lgtm and /approve on all the pull requests. Said by fixTeam. Told to fixLead, releaseManagers.
- **withheld** (text, may be said again): A reviewer withholds approval on release day, for this reason. Said by fixTeam. Told to fixLead, releaseManagers, distributors.
- **binariesReady** (yes, may be said again): The fix is merged and the binaries are built, publicly available and functional. Said by releaseManagers. Told to fixLead, fixTeam.
- **buildFails** (text, may be said again): Merging or building fails, or the binaries do not work. Said by releaseManagers. Told to fixLead, fixTeam, distributors.
- **clearance** (complete / goIncomplete / retry / rework / newDay, may be said again): How the release goes on: it is complete and announced at the planned time, it is announced at once although something is missing, approval and build are tried again, the fix is reworked, or a new day is taken. Said by fixLead. Told to fixTeam, releaseManagers, src. Leads to Fix: Develop if rework; Schedule: Day if rework, Day if newDay; Material: Patches if rework.
- **announced** (yes, may be said again): The release is announced on all channels and the public tracking issue is open. Said by fixLead. Told to reporter, distributors, fixTeam, releaseManagers, releaseTeam, src, upstream. Leads to GoingPrivate: over.
- **cve** (text): The CVE ID of the vulnerability. Said by fixLead. Told to fixTeam, releaseManagers, src.
- **feedGiven** (yes, may be said again): The release team has the CVE feed yaml, or none is needed because no core component is affected. Said by fixLead, releaseTeam. Told to releaseManagers.
- **detailsIn** (yes): The CVE details are populated. Said by fixLead. Told to nobody: they are public; only the closing of the tracking issue waits for them.
- **trackingClosed** (yes): The public tracking issue is closed. Said by fixLead. Told to src.
- **accessEnded** (yes): The Fix Team no longer has access to the private repository, or never had it. Said by fixLead. Told to fixTeam.
- **retroSent** (yes): The retrospective is sent to kubernetes-dev@googlegroups.com. Said by fixLead. Told to src, fixTeam, releaseManagers.
- **reporterWay** (goesPrivate / staysPublic, may be said again): Whether the public reporter moves to the private process or refuses it. Said by reporter. Told to onCall, src, fixLead. Leads to GoingPrivate: Weigh if goesPrivate, over if staysPublic.
- **pace** (slowDown / keepPace, may be said again): Whether the case is slowed down, once objections are settled on the security@kubernetes.io list. Said by fixTeam. Told to src, fixLead, releaseManagers. Leads to Schedule: Day if slowDown.
- **patchDeadline** (date, may be said again): The deadline for cherry-picks into the next patch release. Said by releaseManagers. Told to fixLead, fixTeam.
- **inPatch** (in / missed, may be said again): Whether the public pull requests and cherry-picks are approved and merged in time for the next patch release, or have missed it. Said by fixTeam, releaseManagers. Told to fixLead, fixTeam, releaseManagers. Leads to Schedule: Day if missed; PatchRelease: Deadline if missed.
- **upstreamWarning** (agrees / refuses, may be said again): Whether the upstream project agrees that users are warned with this mitigation before its own disclosure. Said by upstream, fixLead. Told to fixLead, src.
- **warnClearance** (warn / drop, may be said again): Whether the early warning goes out, now that objections are heard and any upstream project involved has agreed, or is dropped. Said by fixLead. Told to src, fixTeam, releaseManagers, distributors, reporter, upstream. Leads to Warning: over if drop.
- **warned** (yes, may be said again): The early warning, or its correction, is published. Said by fixLead. Told to src, fixTeam, releaseManagers, distributors, reporter, upstream.
- **delayed** (text, may be said again): Why the announced time is not kept, and what is still needed; a new day and time will be set. Said by fixLead. Told to fixTeam, releaseManagers, src, distributors. Leads to Schedule: Day.

## Rules for every message

- Until the public disclosure, nothing about the vulnerability goes to the community or to anybody outside the case. Every message to those inside says that it is under embargo.
- Owners of neighbouring packages and SIG leads learn only what they need to know in order to help.
- Public pull requests made before the disclosure do not mention the CVE or the security aspects, only the fix.
- A rejection gives the reporter the reason and says that they can answer with new facts. An ordinary bug is sent to the public tracker; a duplicate is joined to the existing case.
- When a report is accepted as already public, the message that tells the reporter so also asks whether the issue can be handled through the private disclosure process from now on. Nothing waits for the answer; without one within a day it counts as a no.
- The reporter hears the planned date, its changes and the release; how much more is shared, the Fix Lead decides.
- When the date moves later, the distributors get only the new date; the 7-day notice already given still counts, and the 24-hour notice is repeated.
- Nothing is published before an upstream project without its agreement, neither a fix nor a mitigation.
- The retrospective and all messages about it are blameless.
- In a public disclosure every message says that all timelines are as soon as possible.
- When a public reporter agrees to the private process, the case is still treated as public until the Fix Lead has said whether going private still helps.
- When the Fix Team wants to slow a low-risk case down, the message to the SRC asks whoever objects to say so within a day, with the reason, on security@kubernetes.io. The answer to the Fix Team says that nothing slows down until that day is over and objections are settled there, and asks them to say then whether we slow down or keep the pace.
- The distributors hear of a case only from their advance notice on: before it, or if they get none, news of a stop, a delay, a leak or a case called off is not sent to them. News that the release has stopped or is delayed says whether the planned time still stands or a new one follows, and, as long as nothing is announced, asks them to keep the embargo until we go public.

## Ends

- **released**: The fix is released and announced, the tracking issue is closed and the retrospective is sent. When announced and binariesReady and trackingClosed and retroSent and Release is over and Records is over.
- **rejected**: The report is rejected, the reporter knows why and has not brought new facts within a week. When verdict is "rejected" and 1w after verdict.
- **calledOffLater**: The accepted case turned out not to be a vulnerability, and everybody involved knows. When calledOff and (not warned or Withdrawal is over).

## What the text left open

- Who is told of an embargo break, and how long does the Fix Lead have? SRC and Fix Lead first, then at once Fix Team and Release Managers; distributors and reporter once it is decided. No fixed limit; when in doubt public ASAP. The 2 hours and 1 hour in the plan are assumed.
- What if nobody volunteers as Fix Lead? The member on call gives the case to the next in the rotation and coordinates until that person accepts. The 4 hours of waiting are assumed.
- What if the Fix Lead drops out or goes silent? The next in the rotation takes over, arranged by the member on call, as soon as a decision or deadline is at risk.
- Who rejects a report, and what is the reporter told? The member on call at triage, before a Fix Team is called; the reporter gets the reason and can answer with new facts.
- What is the reporter told along the way? Receipt and verdict by the member on call; planned date, changes and release by the Fix Lead.
- What happens when the date moves? All involved are told. Later: the 7-day notice still counts, the 24-hour notice is repeated. Earlier: counted back from the new date; if that no longer fits, the Fix Lead decides as in an emergency.
- May the notices to distributors be shortened? Yes, the Fix Lead decides; they are still told as early as possible.
- What if the fix is late? The Fix Lead decides: usually more engineers first, then a new date; a mitigation first only if it is simple and helps users.
- What if invited engineers do not answer? All are invited at once, within the first 24 hours; then owners of neighbouring packages, then the SIG leads.
- Whose word stands in a disagreement? The Fix Lead's on severity, semi-public fix and early disclosure; slowing down is the Fix Team's decision, with SRC objections settled on the list first.
- Do we wait for a public reporter's answer about going private? No; silence is like a no. If they agree later, the Fix Lead decides whether it helps. The one day after which the question lapses is assumed.
- What if approval or binaries fail on release day? The Fix Lead decides; the announcement is held, the distributors are told at once and asked to keep the embargo.
- What must be there before the announcement? Working binaries, CVE ID and notified distributors; the Fix Lead may go out without one if the issue is public or users need the warning, and says so openly.
- Who agrees the date with an upstream project? The Fix Lead; we do not publish before them without agreement; if pressing fails, the SRC takes it up.
- When is the case closed? When the tracking issue is closed and the retrospective is sent; voluntary feedback is not waited for.
- How long does a rejected case stay open for new facts? Not answered by the owner; one week is assumed.
- How long before the announcement does the work of release day begin? Not answered by the owner; 8 hours are assumed.
