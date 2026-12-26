# Result

## Summary

**The library does not pass its final check.** One leftover prompt file, `processes/FollowUp/prompts/Report.md`, fails validation (`VALID P3`). No path was run, so the behaviour is untested. This step may not change the library, so the file is still there and is exported with it.

The library turns the follow-up skill into three processes:

- `FollowUp`: collects and claims the issues, prepares the repositories, runs one lane per repository, releases what merged and hands off.
- `RepositoryLane`: works one repository's issues in sequence, with review, judgement, fixes and merge for each pull request, then hands back the version pull request.
- `PrepareRepository`: gets one repository's checkout and notes its deferred bugs and release mechanics, or says why it cannot.

The mapping to the source is in `MAPPING.md`.

## Verification

`logs/check/summary.txt` holds three check outputs, newest first: the final one at the top, then two earlier ones under `## default check`. Its `static:` and `paths:` lines, verbatim:

```
static: 1 error(s), 0 warning(s)
static: 1 error(s), 0 warning(s)
static: 15 error(s), 69 warning(s) (3 processes, 21/47 states reached, 12 ends witnessed; 39 table leaves, 33544 cases; 65 reads checked)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

The first `static:` line is the final check. `paths: not generated (…)` is the generator's report: no path was generated or run.

The mapping lint (`logs/mapping.txt`) does **not** print `MAPPING.md: ok`. Its one remaining line is about a chart, not about `MAPPING.md`, so it could not be fixed here:

```
processes/FollowUp/process.fsm.json: PrepareEach.allEnded "Every child ended with its repository prepared or refused." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
```

The event means "prepared or refused": one fact (the child settled) worded with "or".

### Final check

- `` ERROR VALID P3            FollowUp/FollowUp/prompts/Report.md: prompt "Report" names no state ``: the file `FollowUp/prompts/Report.md` is left over from the state now named `ReportHandOff` (a decision, no prompt); the library does not validate while it is there.

### Earlier check (superseded)

- `` ERROR VALID P4            FollowUp/HandOff/Report: leaf "Report" has a handler or a prompt but declares no output ``: from an earlier check: the old `HandOff/Report` state declared no output; that state is gone.

### First check (superseded; most of it names states or events since changed)

- `` ERROR VALID A2 (strict)   FollowUp/HandOff/WriteNote: agent state "WriteNote" declares the output "noteLink", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared ``: from an earlier check: the agent could write `noteLink`, which its trigger assigns.
- `` ERROR RULE  AGENT EVENT   FollowUp/CollectIssues/CheckIssues: issuesEligible: its rule accepts only event "checked", which the agent's `event` enum (issuesEligible, nothingToResolve) does not list: no output of the agent produces issuesEligible ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/CollectIssues/CheckIssues: nothingToResolve: its rule accepts only event "checked", which the agent's `event` enum (issuesEligible, nothingToResolve) does not list: no output of the agent produces nothingToResolve ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/CollectIssues/ClaimIssues: issuesClaimed: its rule accepts only event "claimed", which the agent's `event` enum (issuesClaimed, nothingToResolve) does not list: no output of the agent produces issuesClaimed ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/CollectIssues/ClaimIssues: nothingToResolve: its rule accepts only event "claimed", which the agent's `event` enum (issuesClaimed, nothingToResolve) does not list: no output of the agent produces nothingToResolve ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/CollectIssues/OrderLanes: lanesOrdered: its rule accepts only event "ordered", which the agent's `event` enum (lanesOrdered) does not list: no output of the agent produces lanesOrdered ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/ReleaseRepositories/MarkDeferred: releasesSettled: its rule accepts only event "marked", which the agent's `event` enum (releasesSettled) does not list: no output of the agent produces releasesSettled ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/HandOff/WriteNote: ticketToMark: its rule accepts only event "noteWritten", "noNote", which the agent's `event` enum (ticketToMark, ticketSettled) does not list: no output of the agent produces ticketToMark ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/HandOff/WriteNote: ticketSettled: its rule accepts only event "noteWritten", "noNote", which the agent's `event` enum (ticketToMark, ticketSettled) does not list: no output of the agent produces ticketSettled ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/HandOff/MarkTicket: ticketMarked: its rule accepts only event "marked", which the agent's `event` enum (ticketMarked) does not list: no output of the agent produces ticketMarked ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/HandOff/Report: allResolved: its rule accepts only event "reported", which the agent's `event` enum (allResolved, waitingOnHuman) does not list: no output of the agent produces allResolved ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR RULE  AGENT EVENT   FollowUp/HandOff/Report: waitingOnHuman: its rule accepts only event "reported", which the agent's `event` enum (allResolved, waitingOnHuman) does not list: no output of the agent produces waitingOnHuman ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` ERROR REACH END UNREACHED FollowUp end nothingToResolve: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: a `FollowUp` end was unreachable because of the event mismatches above.
- `` ERROR REACH END UNREACHED FollowUp end allResolved: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: a `FollowUp` end was unreachable because of the event mismatches above.
- `` ERROR REACH END UNREACHED FollowUp end waitingOnHuman: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: a `FollowUp` end was unreachable because of the event mismatches above.
- `` warn  RULE  GAP           FollowUp/PrepareRepositories/GatherRepositories: 20 of 22 cases match no rule with every form answered and no re-ask, e.g. blocked=[]; repositories.json; unprepared.json ``: the generated file contents are not JSON (`"x"`), so the rules cannot parse them; likely a checker artifact, since the children write the JSON.
- `` warn  RULE  SET FAILS     FollowUp/PrepareRepositories/GatherRepositories: repositoriesReady: its when holds but its set or reason fails in 20 cases, e.g. blocked=[]; repositories.json; unprepared.json: Unexpected token 'x', "x ``: the generated file contents are not JSON (`"x"`), so the rules cannot parse them; likely a checker artifact, since the children write the JSON.
- `` warn  RULE  SET FAILS     FollowUp/PrepareRepositories/GatherRepositories: someUnprepared: its when holds but its set or reason fails in 10 cases, e.g. blocked=["x"]; repositories.json; unprepared.json: Unexpected token 'x', "x ``: the generated file contents are not JSON (`"x"`), so the rules cannot parse them; likely a checker artifact, since the children write the JSON.
- `` warn  RULE  GAP           FollowUp/PrepareRepositories/TakeOutHeld: 15 of 31 cases match no rule with every form answered and no re-ask, e.g. lanes=["x"]; held=[] ``: some generated inputs match no rule of this decision or table; not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     FollowUp/PrepareRepositories/TakeOutHeld: partlyPrepared: its when holds but its set or reason fails in 15 cases, e.g. lanes=["x"]; held=[]: No such key: repository ``: a rule's `set` reads a key the generated input lacks (or of another type); not confirmed reachable in a run.
- `` warn  RULE  GAP           FollowUp/RunLanes/RunRepositoryLanes: 30 of 52 cases match no rule with every form answered and no re-ask, e.g. children done:failed ``: the join has a rule only for all lanes ending `reported`; a lane ending `failed` matches nothing. A real gap.
- `` warn  RULE  GAP           FollowUp/RunLanes/CollectLaneResults: 12 of 13 cases match no rule with every form answered and no re-ask, e.g. laneResults=[]; lane-results.json ``: some generated inputs match no rule of this decision or table; not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     FollowUp/RunLanes/CollectLaneResults: lanesSettled: its when holds but its set or reason fails in 12 cases, e.g. laneResults=[]; lane-results.json: Unexpected token 'x', "x ``: the generated file contents are not JSON (`"x"`), so the rules cannot parse them; likely a checker artifact, since the lanes write the JSON.
- `` warn  RULE  GAP           RepositoryLane/Start: 12 of 15 cases match no rule with every form answered and no re-ask, e.g. prior=absent; sessionBranch=absent ``: some generated inputs match no rule of this decision or table; not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     RepositoryLane/Start: started: its when holds but its set or reason fails in 12 cases, e.g. prior=absent; sessionBranch=absent: No such key: prior ``: a rule's `set` reads a key the generated input lacks (or of another type); not confirmed reachable in a run.
- `` warn  RULE  GAP           RepositoryLane/NextIssue: 7 of 36 cases match no rule with every form answered and no re-ask, e.g. results=[]; openPullRequest=""; issues=absent ``: some generated inputs match no rule of this decision or table; not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     RepositoryLane/NextIssue: issueDue: its when holds but its set or reason fails in 34 cases, e.g. results=[]; openPullRequest=""; issues=absent: No such key: issues ``: a rule's `set` reads a key the generated input lacks (or of another type); not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     RepositoryLane/WorkIssue: heldForHuman: its when holds but its set or reason fails in 111 cases, e.g. event="heldForHuman"; pullRequest=absent; headSha=""; ci=absent; issuesFiled=[]; filed=""; needsRelease=absent; results=""; current.issue=absent; humanSteps="~": no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/Judge: mergeCleared: its when holds but its set or reason fails in 128 cases, e.g. event="mergeCleared"; verdict="~"; findingsFixed=[]; fixed=""; reviewLog=""; passes=0; review=""; issuesFiled=absent; filed=""; humanSteps=absent: no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/Judge: fixRequired: its when holds but its set or reason fails in 123 cases, e.g. event="fixRequired"; verdict="~"; findingsFixed=[]; fixed=""; reviewLog=""; passes=0; review=""; issuesFiled=absent; filed=""; humanSteps=absent: no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/Judge: passesSpent: its when holds but its set or reason fails in 40 cases, e.g. event="fixRequired"; verdict="~"; findingsFixed=absent; fixed=""; reviewLog=""; passes=3; review=""; issuesFiled=[]; filed=""; humanSteps=absent: no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/Judge: heldForHuman: its when holds but its set or reason fails in 24 cases, e.g. event="heldForHuman"; verdict="~"; findingsFixed=[]; fixed=""; reviewLog=""; passes=0; review=""; issuesFiled=[]; filed=""; humanSteps="~": no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/FixFindings: heldForHuman: its when holds but its set or reason fails in 63 cases, e.g. event="heldForHuman"; headSha=absent; reviewedSha=""; ci=absent; issuesFiled=[]; filed=""; humanSteps="~": no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/FinishPullRequest: heldForHuman: its when holds but its set or reason fails in 120 cases, e.g. kind="version"; event="heldForHuman"; mergeCommit=absent; results=""; current.issue=absent; pullRequest=""; fixed=""; issuesFiled=[]; filed=""; headSha=absent; ci=absent; packages=[]; humanSteps="~"; repository=absent: no such overload: dyn<string> + list<string> ``: a rule adds a dynamic value to a list and failed on generated input (earlier check).
- `` warn  RULE  SET FAILS     RepositoryLane/HoldPullRequest: issueHeld: its when holds but its set or reason fails in 15 cases, e.g. kind="issue"; event="issueHeld"; humanSteps="~"; results=""; current.issue=absent; pullRequest=""; headSha=""; packages=[]; repository=absent: No such key: issue ``: a rule's `set` reads a key the generated input lacks (or of another type); not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     RepositoryLane/HoldPullRequest: versionHeld: its when holds but its set or reason fails in 2 cases, e.g. kind="version"; event="versionHeld"; humanSteps="~"; results=""; current.issue=absent; pullRequest=""; headSha=""; packages=[]; repository=absent: No such key: repository ``: a rule's `set` reads a key the generated input lacks (or of another type); not confirmed reachable in a run.
- `` warn  RULE  SET FAILS     RepositoryLane/StopLane: versionStopped: its when holds but its set or reason fails in 5 cases, e.g. kind="version"; event="versionStopped"; stopped=["x"]; results=[]; leftOpen=absent; openPullRequest=""; humanSteps="~"; versionGate=[]; pullRequest="~"; headSha="~"; packages=[]; issues=absent; repository=absent: No such key: repository ``: a rule's `set` reads a key the generated input lacks (or of another type); not confirmed reachable in a run.
- `` warn  RULE  CASE FAILS    RepositoryLane/Report: case "nothing waits": expected allResolved, got reported (no input) ``: from an earlier check: a case written for the old `Report` state does not match its table.
- `` warn  RULE  CASE FAILS    RepositoryLane/Report: case "the report leads with the waiting list": expected waitingOnHuman, got reported (no input) ``: from an earlier check: a case written for the old `Report` state does not match its table.
- `` warn  RULE  CASE FAILS    RepositoryLane/Report: case "the report buries the waiting list": expected revise, got reported (no input) ``: from an earlier check: a case written for the old `Report` state does not match its table.
- `` warn  RULE  AGENT EVENT   FollowUp/CollectIssues/CheckIssues: its `event` enum lists "issuesEligible", "nothingToResolve", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: checked) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/CollectIssues/CheckIssues: the chart's own `event` enum (checked, blocked) is replaced by the table's events (issuesEligible, nothingToResolve) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/CollectIssues/ClaimIssues: its `event` enum lists "issuesClaimed", "nothingToResolve", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: claimed) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/CollectIssues/ClaimIssues: the chart's own `event` enum (claimed, blocked) is replaced by the table's events (issuesClaimed, nothingToResolve) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/CollectIssues/OrderLanes: its `event` enum lists "lanesOrdered", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: ordered) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/CollectIssues/OrderLanes: the chart's own `event` enum (ordered, blocked) is replaced by the table's events (lanesOrdered) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/ReleaseRepositories/MarkDeferred: its `event` enum lists "releasesSettled", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: marked) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/ReleaseRepositories/MarkDeferred: the chart's own `event` enum (marked) is replaced by the table's events (releasesSettled) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/HandOff/WriteNote: its `event` enum lists "ticketToMark", "ticketSettled", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: noteWritten, noNote) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/HandOff/WriteNote: the chart's own `event` enum (noteWritten, noNote) is replaced by the table's events (ticketToMark, ticketSettled) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/HandOff/MarkTicket: its `event` enum lists "ticketMarked", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: marked) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/HandOff/MarkTicket: the chart's own `event` enum (marked) is replaced by the table's events (ticketMarked) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/HandOff/Report: its `event` enum lists "allResolved", "waitingOnHuman", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: reported) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  RULE  AGENT EVENT   FollowUp/HandOff/Report: the chart's own `event` enum (reported) is replaced by the table's events (allResolved, waitingOnHuman) ``: from an earlier check: the agent's `event` list did not match what the state's rules accept.
- `` warn  REACH UNREACHABLE   FollowUp/CollectIssues/ClaimIssues: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/CollectIssues/OrderLanes: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/PrepareRepositories: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/PrepareRepositories/PrepareEach: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/PrepareRepositories/GatherRepositories: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/RunLanes: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/RunLanes/PlanPass: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/PrepareRepositories/HoldIssues: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/RunLanes/SelectLanes: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/PrepareRepositories/TakeOutHeld: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/RunLanes/RunRepositoryLanes: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/Queue: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/HandOff: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/HandOff/Checkpoint: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/RunLanes/CollectLaneResults: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/Pick: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/HandOff/WriteNote: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/Settle: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/LeaveWaiting: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/CheckRelease: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/HandOff/MarkTicket: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/HandOff/Report: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/MarkDeferred: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/MergeVersion: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  REACH UNREACHABLE   FollowUp/ReleaseRepositories/ConfirmRelease: reached only through an event no input produces (CheckIssues:issuesEligible, CheckIssues:nothingToResolve, ClaimIssues:issuesClaimed, ClaimIssues:nothingToResolve, OrderLanes:lanesOrdered, MarkDeferred:releasesSettled, WriteNote:ticketToMark, WriteNote:ticketSettled, MarkTicket:ticketMarked, Report:allResolved, Report:waitingOnHuman) ``: from an earlier check: the state was reachable only through those mismatched events.
- `` warn  DATA  READ BEFORE WRITE PrepareRepository/Survey checkout: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:checkedOut) ``: the variable is written only on one event of an earlier step and read without a guard; the route named does write it, so this looks harmless (not run).
- `` warn  DATA  READ BEFORE WRITE PrepareRepository/Publish checkout: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:checkedOut Survey:surveyed) ``: the variable is written only on one event of an earlier step and read without a guard; the route named does write it, so this looks harmless (not run).
- `` warn  DATA  READ BEFORE WRITE PrepareRepository/PublishBlocked humanStep: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:blocked) ``: the variable is written only on one event of an earlier step and read without a guard; the route named does write it, so this looks harmless (not run).
- `` warn  DATA  READ BEFORE WRITE PrepareRepository/PublishBlocked problem: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:blocked) ``: the variable is written only on one event of an earlier step and read without a guard; the route named does write it, so this looks harmless (not run).

### Further output

- `` warning A2 FollowUp FollowUp/HandOff/WriteNote: agent state "WriteNote" declares the output "noteLink", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared ``: the validator's own line from the first check, the same finding as the `VALID A2` error.

### Diagnostic run without the leftover file (not the final check)

I ran `check.sh --static` on a temporary copy with `Report.md` removed. The library was not changed. The P3 error hides these results in the final check:

```
static: ok, 29 warning(s) (3 processes, 49/49 states reached, 12 ends witnessed; 41 table leaves, 28454 cases; 130 reads checked)
  time: validate 128 ms, reach 12 ms, triggers 1931 ms, dataflow 96 ms; total 2292 ms (engine load 124 ms)
  warnings: 6 RULE GAP, 19 RULE SET FAILS, 4 DATA READ BEFORE WRITE
warn  RULE  GAP           FollowUp/PrepareRepositories/GatherRepositories: 20 of 22 cases match no rule with every form answered and no re-ask, e.g. blocked=[]; repositories.json; unprepared.json
warn  RULE  SET FAILS     FollowUp/PrepareRepositories/GatherRepositories: repositoriesReady: its when holds but its set or reason fails in 20 cases, e.g. blocked=[]; repositories.json; unprepared.json: Unexpected token 'x', "x
warn  RULE  SET FAILS     FollowUp/PrepareRepositories/GatherRepositories: someUnprepared: its when holds but its set or reason fails in 10 cases, e.g. blocked=["x"]; repositories.json; unprepared.json: Unexpected token 'x', "x
warn  RULE  GAP           FollowUp/PrepareRepositories/TakeOutHeld: 15 of 31 cases match no rule with every form answered and no re-ask, e.g. lanes=["x"]; held=[]
warn  RULE  SET FAILS     FollowUp/PrepareRepositories/TakeOutHeld: partlyPrepared: its when holds but its set or reason fails in 15 cases, e.g. lanes=["x"]; held=[]: No such key: repository
warn  RULE  GAP           FollowUp/RunLanes/RunRepositoryLanes: 30 of 52 cases match no rule with every form answered and no re-ask, e.g. children done:failed
warn  RULE  GAP           FollowUp/RunLanes/CollectLaneResults: 12 of 13 cases match no rule with every form answered and no re-ask, e.g. laneResults=[]; lane-results.json
warn  RULE  SET FAILS     FollowUp/RunLanes/CollectLaneResults: lanesSettled: its when holds but its set or reason fails in 12 cases, e.g. laneResults=[]; lane-results.json: Unexpected token 'x', "x ``: the generated file contents are not JSON (`"x"`), so the rules cannot parse them; likely a checker artifact, since the lanes write the JSON.
warn  RULE  GAP           RepositoryLane/Start: 12 of 15 cases match no rule with every form answered and no re-ask, e.g. prior=absent; sessionBranch=absent
warn  RULE  SET FAILS     RepositoryLane/Start: started: its when holds but its set or reason fails in 12 cases, e.g. prior=absent; sessionBranch=absent: No such key: prior
warn  RULE  GAP           RepositoryLane/NextIssue: 7 of 36 cases match no rule with every form answered and no re-ask, e.g. results=[]; openPullRequest=""; issues=absent
warn  RULE  SET FAILS     RepositoryLane/NextIssue: issueDue: its when holds but its set or reason fails in 34 cases, e.g. results=[]; openPullRequest=""; issues=absent: No such key: issues
                ^
warn  RULE  SET FAILS     RepositoryLane/WorkIssue: heldForHuman: its when holds but its set or reason fails in 112 cases, e.g. event="heldForHuman"; pullRequest=absent; headSha=""; ci=absent; issuesFiled=[]; filed=""; needsRelease=absent; results=""; current.issue=absent; humanSteps="~": no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/WorkIssue: handedBack: its when holds but its set or reason fails in 1 cases, e.g. event="handedBack"; pullRequest="https://example.test/pr/1"; headSha="0123456789012345678901234567890123456789"; ci="green"; issuesFiled=absent; filed=absent; needsRelease=absent; results=absent; current.issue=absent; humanSteps=absent: No such key: filed
warn  RULE  SET FAILS     RepositoryLane/WorkIssue: deferred: its when holds but its set or reason fails in 1 cases, e.g. event="deferred"; pullRequest=absent; headSha=absent; ci=absent; issuesFiled=absent; filed=absent; needsRelease="@acme/core@1.2.0"; results=absent; current.issue=absent; humanSteps=absent: No such key: results
warn  RULE  SET FAILS     RepositoryLane/Review: reviewed: its when holds but its set or reason fails in 1 cases, e.g. event="reviewed"; review="No findings."; passes=absent; headSha=absent: No such key: passes
                  ^
warn  RULE  SET FAILS     RepositoryLane/Judge: mergeCleared: its when holds but its set or reason fails in 129 cases, e.g. event="mergeCleared"; verdict="~"; findingsFixed=[]; fixed=""; reviewLog=""; passes=0; review=""; issuesFiled=absent; filed=""; humanSteps=absent: no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/Judge: fixRequired: its when holds but its set or reason fails in 123 cases, e.g. event="fixRequired"; verdict="~"; findingsFixed=[]; fixed=""; reviewLog=""; passes=0; review=""; issuesFiled=absent; filed=""; humanSteps=absent: no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/Judge: passesSpent: its when holds but its set or reason fails in 40 cases, e.g. event="fixRequired"; verdict="~"; findingsFixed=absent; fixed=""; reviewLog=""; passes=3; review=""; issuesFiled=[]; filed=""; humanSteps=absent: no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/Judge: heldForHuman: its when holds but its set or reason fails in 25 cases, e.g. event="heldForHuman"; verdict="~"; findingsFixed=[]; fixed=""; reviewLog=""; passes=0; review=""; issuesFiled=[]; filed=""; humanSteps="~": no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/FixFindings: heldForHuman: its when holds but its set or reason fails in 64 cases, e.g. event="heldForHuman"; headSha=absent; reviewedSha=""; ci=absent; issuesFiled=[]; filed=""; humanSteps="~": no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/FinishPullRequest: heldForHuman: its when holds but its set or reason fails in 121 cases, e.g. kind="version"; event="heldForHuman"; mergeCommit=absent; results=""; current.issue=absent; pullRequest=""; fixed=""; issuesFiled=[]; filed=""; headSha=absent; ci=absent; packages=[]; humanSteps="~"; repository=absent: no such overload: dyn<string> + list<string>
warn  RULE  SET FAILS     RepositoryLane/HoldPullRequest: issueHeld: its when holds but its set or reason fails in 15 cases, e.g. kind="issue"; event="issueHeld"; humanSteps="~"; results=""; current.issue=absent; pullRequest=""; headSha=""; packages=[]; repository=absent: No such key: issue
warn  RULE  SET FAILS     RepositoryLane/HoldPullRequest: versionHeld: its when holds but its set or reason fails in 2 cases, e.g. kind="version"; event="versionHeld"; humanSteps="~"; results=""; current.issue=absent; pullRequest=""; headSha=""; packages=[]; repository=absent: No such key: repository
warn  RULE  SET FAILS     RepositoryLane/StopLane: versionStopped: its when holds but its set or reason fails in 5 cases, e.g. kind="version"; event="versionStopped"; stopped=["x"]; results=[]; leftOpen=absent; openPullRequest=""; humanSteps="~"; versionGate=[]; pullRequest="~"; headSha="~"; packages=[]; issues=absent; repository=absent: No such key: repository
warn  DATA  READ BEFORE WRITE PrepareRepository/Survey checkout: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:checkedOut)
warn  DATA  READ BEFORE WRITE PrepareRepository/Publish checkout: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:checkedOut Survey:surveyed)
warn  DATA  READ BEFORE WRITE PrepareRepository/PublishBlocked humanStep: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:blocked)
warn  DATA  READ BEFORE WRITE PrepareRepository/PublishBlocked problem: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckOut:blocked)
```

The explanations for these warning kinds are the ones above. The `RunRepositoryLanes` gap is the one to fix first.

## Hierarchy

Rounds: 4; verify rounds: 2. Depth reached: 1 (no part was split into sub-parts).

| part | depth | sub-parts |
| --- | --- | --- |
| CollectIssues | 1 | none |
| PrepareRepositories | 1 | none |
| RunLanes | 1 | none |
| ReleaseRepositories | 1 | none |
| HandOff | 1 | none |

`PrepareRepository` and `RepositoryLane` are child processes written inside the `PrepareRepositories` and `RunLanes` parts.

Flattened composites (hid no data): none. Unrefined: none. Missing: none.

## Restarts

- Level 0, asked by `PrepareRepositories`, round 1: asked for exits `partlyPrepared` and `noLaneLeft` and outputs `laneResults` and `lanes`, because only the issues of an unprepared repository should wait while the other lanes run. Outcome: to Revise.
- Level 0, asked by the root (revision), round 2: accepted the request, with two adjustments (`laneResults` written on every exit; `releaseResults` written empty on `noLaneLeft`). Contracts of `PrepareRepositories` and `RunLanes` changed, and both were refined again.

## Ambiguities

- **q1. If a lane is blocked by an open pull request and the human does not give another branch name in this session, how do its remaining issues end?**
  Answer used: Mark each remaining issue Waiting on human (exact step: give another branch name for that repository), release its claim, and hand off while the other lanes finish. The text settles that the lane "stops for that repository and hands back", that you "never restart the branch over an open pull request", and that each issue ends "merged and closed" or "waiting on human with the exact steps the human must take". Releasing the claim is practice, not text. If the name arrives while the session is still running, start the rest of the lane.
- **q2. When an issue in a higher layer needs a lower layer's change that is not yet released, what does its lane do?**
  Answer used: Defer that issue until the lower layer's release is confirmed with `npm view`, and continue with the lane's independent issues; if that release is waiting on human, mark the issue Waiting on human, naming the release it needs. The text gives the order ("lower layers merge and release first") and starts lanes "all at once", so only the dependent issue waits, not the lane. Deferring is practice, not text.
- **q3. How many times may failed CI or publish jobs be re-run before the session stops and leaves the work Waiting on human?**
  Answer used: assume: at most twice per failed job, then leave the work Waiting on human with the failing run linked. The text sets no number; a small limit is practice. File the flake at the first re-run, not after the limit ("Re-run only the failed jobs, and file the flake in the project's tracker"). Re-runs are for flakes only: a failure the change causes is fixed in the lane, and a publish 404 goes straight to Waiting on human, since re-running cannot help until the human has acted.
- **q4. If the publish job fails for another reason, or succeeds but npm does not serve the new versions before the wait runs out, how does the release end?**
  Answer used: Comment Waiting on human with the evidence (the failed job's link and error, or the `npm view` output) and the exact next step, hold the releases that depend on it, and hand off; the other lanes continue. A failure that looks like a flake first gets the q3 re-runs. The text settles that a green job alone does not complete the release ("A green job is not proof that npm serves the versions"); the ending is practice, following "waiting on human with the exact steps".

Assumptions recorded by the parts:

- `waitLimit` defaults to `PT1H`: "The source says only a long timeout; the default is practice."
- The owner's answer on an unprepared repository (restart above): only its issues, and those that need its unreleased change, wait; the other lanes run.

## Departures

- `FollowUp/OrderLanes`: The last ordering key, issue number, is not checked by code: the number sits inside the owner/repo#n text and interacts with the basis-first order, which no expression checks across a lane. The rule checks coverage, one lane per repository, rising layers, bugs before features and a basis issue before the one built on it among issues of one kind; the number order rests on OrderLanes' prompt.
- `FollowUp/PlanPass`: The claim on each issue taken and the npm view answer rest on the agent's claim; the rule checks only that each confirmed release is one a deferred entry names. The agent picks the issues to claim by the same criteria SelectLanes computes.
- `FollowUp/RepositoryLane/WorkIssue`: The source's lane is one subagent for a whole repository. Here each step of the lane is its own agent call, and what the lane knows is carried in variables.
- `FollowUp/RepositoryLane/FinishPullRequest`: A table cannot read the outside system: the posted gate record, the closed issue, the merge with expectedHeadSha and the head holding only the asked fixes rest on the agent's claim; the rules check only the shape of the SHAs and the claimed check state.
- `FollowUp/RepositoryLane/HoldPullRequest`: The Waiting on human comment and the released claim rest on the agent's claim; the rule checks only that the exact steps are returned.

Also seen while writing this report (not in the residue):

- The answer to q3 is not carried into the library: the `WorkIssue` and `ConfirmRelease` prompts say to re-run failed jobs but **state no limit**, and no rule counts re-runs.
- The source's batching of a lane over about seven issues is not modelled.
- "report the same to the human" is a decision that composes the `handoff` output; no state sends it.
- A `nothingToResolve`, `failed`, `checkFailed` or `timedOut` end makes no hand-off.

## Sequence

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant PrepareRepository as PrepareRepository
  participant PrepareRepository_agent as PrepareRepository agent
  participant Shared as Run's shared data
  participant RepositoryLane as RepositoryLane
  participant RepositoryLane_agent as RepositoryLane agent
  actor role_human as human
  Note over FollowUp: CollectIssues
  FollowUp->>FollowUp_agent: CheckIssues (issueRefs, rootTicket)
  FollowUp_agent-->>FollowUp: CheckIssues_rounds, checkBlockedBy, checkedIssues, eligibleIssues, setAside
  FollowUp->>FollowUp_agent: ClaimIssues (eligibleIssues, setAside)
  FollowUp_agent-->>FollowUp: ClaimIssues_rounds, claimBlockedBy, claimedIssues, eligibleIssues, refusedClaims, setAside
  FollowUp->>FollowUp_agent: OrderLanes (eligibleIssues)
  FollowUp_agent-->>FollowUp: OrderLanes_rounds, lanes, orderBlockedBy
  Note over FollowUp: PrepareRepositories
  loop each item of vars.lanes
    FollowUp->>+PrepareRepository: PrepareEach spawns PrepareRepository (repository, inCloud)
      PrepareRepository->>PrepareRepository_agent: CheckOut (inCloud, repository)
      PrepareRepository_agent-->>PrepareRepository: CheckOut_rounds, checkout, humanStep, problem
      PrepareRepository->>PrepareRepository_agent: Survey (checkout, repository)
      PrepareRepository_agent-->>PrepareRepository: Survey_rounds, deferredBugs, releaseMechanics
      PrepareRepository->>Shared: PublishBlocked writes unprepared/*.json
      PrepareRepository->>Shared: Publish writes repositories/*.json
    PrepareRepository-->>-FollowUp: checkFailed | failed | prepared | blocked (PrepareEach joins)
  end
  Shared-->>FollowUp: GatherRepositories reads repositories/*.json
  Shared-->>FollowUp: GatherRepositories reads unprepared/*.json
  FollowUp->>FollowUp_agent: HoldIssues (lanes, unprepared)
  FollowUp_agent-->>FollowUp: HoldIssues_rounds, held
  Note over FollowUp: RunLanes
  FollowUp->>FollowUp_agent: PlanPass (laneResults, lanes, repositories, sessionBranch, waitLimit)
  FollowUp_agent-->>FollowUp: PlanPass_rounds, confirmed, laneBrief
  loop each item of vars.runLanes
    FollowUp->>+RepositoryLane: RunRepositoryLanes spawns RepositoryLane (lane, repository, checkout, releaseMechanics, issues, brief, sessionBranch, prior, waitLimit)
      RepositoryLane->>RepositoryLane_agent: WorkIssue (branch, brief, checkout, current, filed, repository, results, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: WorkIssue_rounds, ci, filed, headSha, humanSteps, issuesFiled, needsRelease, pullRequest, results
      RepositoryLane->>role_human: AskBranch: asks askBranch
      role_human-->>RepositoryLane: answers askBranch
      RepositoryLane->>RepositoryLane_agent: HandBackVersion (brief, checkout, releaseMechanics, repository, results, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: HandBackVersion_rounds, ci, headSha, humanSteps, packages, pullRequest
      RepositoryLane->>RepositoryLane_agent: Review (checkout, current, headSha, kind, passes, pullRequest, repository, reviewLog, reviewedSha)
      RepositoryLane_agent-->>RepositoryLane: Review_rounds, passes, review, reviewedSha
      RepositoryLane->>RepositoryLane_agent: HoldPullRequest (brief, current, headSha, humanSteps, kind, packages, pullRequest, repository, results, verdict)
      RepositoryLane_agent-->>RepositoryLane: HoldPullRequest_rounds, humanSteps, openPullRequest, results, versionGate
      RepositoryLane->>RepositoryLane_agent: StopLane (branch, brief, headSha, issues, kind, openPullRequest, packages, pullRequest, repository, results, versionGate)
      RepositoryLane_agent-->>RepositoryLane: StopLane_rounds, humanSteps, leftOpen, openPullRequest, results, stopped, versionGate
      RepositoryLane->>Shared: Report writes lane-results/*.json
      RepositoryLane->>Shared: Report writes lane-versions/*.json
      RepositoryLane->>RepositoryLane_agent: Judge (checkout, current, filed, fixed, headSha, kind, passes, pullRequest, repository, review, reviewLog)
      RepositoryLane_agent-->>RepositoryLane: Judge_rounds, filed, findingsFixed, fixed, humanSteps, issuesFiled, reviewLog, verdict
      RepositoryLane->>RepositoryLane_agent: FinishPullRequest (brief, checkout, current, filed, fixed, kind, packages, pullRequest, repository, results, reviewedSha, verdict, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: FinishPullRequest_rounds, ci, filed, headSha, humanSteps, issuesFiled, mergeCommit, openPullRequest, results, versionGate
      RepositoryLane->>RepositoryLane_agent: FixFindings (brief, checkout, filed, pullRequest, repository, reviewedSha, verdict, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: FixFindings_rounds, ci, filed, headSha, humanSteps, issuesFiled
      Note over RepositoryLane: again: WorkIssue —deferred→ NextIssue
      Note over RepositoryLane: again: WorkIssue —timedOut→ StopLane
      Note over RepositoryLane: again: WorkIssue —checkFailed→ StopLane
      Note over RepositoryLane: again: AskBranch —branchGiven→ NextIssue
      Note over RepositoryLane: again: AskBranch —branchRefused→ StopLane
      Note over RepositoryLane: again: HandBackVersion —versionHandedBack→ Review
      Note over RepositoryLane: again: HandBackVersion —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: HandBackVersion —failed→ StopLane
      Note over RepositoryLane: again: HandBackVersion —timedOut→ StopLane
      Note over RepositoryLane: again: HandBackVersion —checkFailed→ StopLane
      Note over RepositoryLane: again: Review —failed→ StopLane
      Note over RepositoryLane: again: Review —timedOut→ StopLane
      Note over RepositoryLane: again: Review —checkFailed→ StopLane
      Note over RepositoryLane: again: HoldPullRequest —issueHeld→ NextIssue
      Note over RepositoryLane: again: HoldPullRequest —versionHeld→ Report
      Note over RepositoryLane: again: HoldPullRequest —failed→ StopLane
      Note over RepositoryLane: again: HoldPullRequest —timedOut→ StopLane
      Note over RepositoryLane: again: HoldPullRequest —checkFailed→ StopLane
      Note over RepositoryLane: again: StopLane —restStopped→ NextIssue
      Note over RepositoryLane: again: StopLane —versionStopped→ Report
      Note over RepositoryLane: again: Judge —passesSpent→ HoldPullRequest
      Note over RepositoryLane: again: Judge —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: Judge —failed→ StopLane
      Note over RepositoryLane: again: Judge —timedOut→ StopLane
      Note over RepositoryLane: again: Judge —checkFailed→ StopLane
      Note over RepositoryLane: again: FinishPullRequest —merged→ NextIssue
      Note over RepositoryLane: again: FinishPullRequest —versionCleared→ Report
      Note over RepositoryLane: again: FinishPullRequest —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: FinishPullRequest —failed→ StopLane
      Note over RepositoryLane: again: FinishPullRequest —timedOut→ StopLane
      Note over RepositoryLane: again: FinishPullRequest —checkFailed→ StopLane
      Note over RepositoryLane: again: FixFindings —fixPushed→ Review
      Note over RepositoryLane: again: FixFindings —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: FixFindings —failed→ StopLane
      Note over RepositoryLane: again: FixFindings —timedOut→ StopLane
      Note over RepositoryLane: again: FixFindings —checkFailed→ StopLane
    RepositoryLane-->>-FollowUp: failed | reported (RunRepositoryLanes joins)
  end
  Shared-->>FollowUp: CollectLaneResults reads lane-results/*.json
  Shared-->>FollowUp: CollectLaneResults reads lane-versions/*.json
  Note over FollowUp: HandOff
  FollowUp->>FollowUp_agent: Checkpoint (progress, rootTicket)
  FollowUp_agent-->>FollowUp: Checkpoint_rounds, checkpointLink
  FollowUp->>FollowUp_agent: WriteNote (handoff-note.md, progress)
  FollowUp_agent-->>FollowUp: handoff-note.md, WriteNote_rounds, noteLink, noteUrl
  FollowUp->>FollowUp_agent: MarkTicket (noteLink, progress, rootTicket)
  FollowUp_agent-->>FollowUp: MarkTicket_rounds, noteComment, waitingMark
  Note over FollowUp: again: WriteNote —noNote→ RouteTicket
  Note over FollowUp: again: MarkTicket —ticketMarked→ ReportHandOff
  Note over FollowUp: ReleaseRepositories
  FollowUp->>FollowUp_agent: LeaveWaiting (current, holdKind, holdWhy, position, releaseFiled, releaseResults, repositories)
  FollowUp_agent-->>FollowUp: LeaveWaiting_rounds, comment, commentUrl, nextStep, position, releaseResults
  FollowUp->>FollowUp_agent: CheckRelease (current, releaseResults, repositories)
  FollowUp_agent-->>FollowUp: CheckRelease_rounds, blockedBy, checkEvidence, holdKind, holdWhy, newPackages
  FollowUp->>FollowUp_agent: MarkDeferred (laneResults, releaseResults)
  FollowUp_agent-->>FollowUp: MarkDeferred_rounds, markedResults, releaseResults
  FollowUp->>FollowUp_agent: MergeVersion (current)
  FollowUp_agent-->>FollowUp: MergeVersion_rounds, commit, holdKind, holdWhy, mergeAnswer, mergeCommit
  FollowUp->>FollowUp_agent: ConfirmRelease (confirmedNow, current, mergeCommit, position, releaseResults, repositories, waitLimit)
  FollowUp_agent-->>FollowUp: ConfirmRelease_rounds, confirmedNow, filed, holdKind, holdWhy, position, releaseEvidence, releaseFiled, releaseResults, served, untrusted
  Note over FollowUp: again: LeaveWaiting —commented→ Pick
  Note over FollowUp: again: CheckRelease —firstPublishNeeded→ LeaveWaiting
  Note over FollowUp: again: CheckRelease —heldBehind→ LeaveWaiting
  Note over FollowUp: again: MergeVersion —mergeRefused→ LeaveWaiting
  Note over FollowUp: again: ConfirmRelease —confirmed→ Pick
  Note over FollowUp: again: ConfirmRelease —publisherMissing→ LeaveWaiting
  Note over FollowUp: again: ConfirmRelease —unconfirmed→ LeaveWaiting
  Note over FollowUp: again: PrepareRepositories —partlyPrepared→ RunLanes
  Note over FollowUp: again: ReleaseRepositories —dependentsUnblocked→ RunLanes
  Note over FollowUp: again: ReleaseRepositories —releasesSettled→ HandOff
```
