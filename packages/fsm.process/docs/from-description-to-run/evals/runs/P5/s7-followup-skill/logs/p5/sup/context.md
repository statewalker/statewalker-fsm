# Context for the parts

One session resolves follow-up issues spread over several repositories. Each repository's issues are worked in
sequence by its lane, all lanes at once, and every pull request passes a merge gate. Then each repository is released
in layer order, and the session hands off: on the root ticket when one was named, and in a report.

## Roles (declared in top.json; add none)
- `human` (person): names the issues and does what waits on human. No part has a form.
- `session` (agent): judges the gate, merges the version pull request, releases, hands off.
- `lane` (agent): claims, tests, fixes, opens and merges the pull requests of one repository.
- `reviewer` (agent): one fresh reviewer per pass, in its own scratch clone.
- `github` (system, `gh`): issues, pull requests, CI. `npm` (system, `npm`): the registry.
- `repositories` (system): the checkouts. `process docs` (system): `processRepo`. `skill folder` (system): `skillDir`.

## Places
- Root `Followup`: Collect, Prepare, WriteLaneBrief, RunLanes (spawns Lane), NextRelease and ReleaseRepository
  (spawns Release, one repository at a time), then the HandOff phase.
- `Lane`: after WriteLaneBrief, one per repository, at the same time. Both ends go on to the releases.
- `Release`: after every lane ended. `released` and `nothingToRelease` go on to the next repository;
  `waitingOnHuman` also holds back every higher layer.
- `Gate`: spawned by Lane for each issue's pull request and by Release for the version pull request, never by the root.
- The root puts lanes/ and releases/ files into the results; a waiting file that is not blank flags the root ticket.

## Spawning Gate (Lane and Release)
- Allowed: Gate has its own contract, and the merge check accepts a spawn of any process that has one.
- One item: `forEach` a list of one pull request, `itemKey` = the key passed: `params.key + "-" + string(<number>)`.
- Bind all of its parameters: key, repository, checkout, pullRequest (integer), headSha, headBranch, ticket, risk, skillDir, processRepo.
- `join` on `cleared`, `missing` on `waitingOnHuman`.
- Then read `shared["gates/" + key + "/head.txt"]` (trim it), `record.md`, `notes.md`, `waiting.md`.
- Cleared: the caller posts the record and merges with that head. Waiting: Gate has already commented (on the ticket, or the pull request when ticket is blank).

## Parameters and shared files
- Lane reads: key, repository, checkout, issues, deferredBugs, branch, laneBrief, skillDir, processRepo.
  Writes `lanes/${params.key}.md`, `lanes/${params.key}-waiting.md`, `lanes/${params.key}-hold.md` (blank unless the merged work is unsafe to release).
- Gate reads: the ten above. Writes `gates/${params.key}/head.txt`, `record.md`, `notes.md`, `waiting.md`.
- Release reads: key, repository, checkout, releaseMechanics, branch, skillDir, processRepo, and the shared
  `lanes/${params.key}-hold.md`; it gives Gate a blank ticket.
  Writes `releases/${params.key}.md`, `releases/${params.key}-waiting.md`.
- Every export is written on every end by a write step with `shared: true`; a waiting file is blank when nothing waits.

## Conventions
- Issues are `owner/repo#n`; pull requests are integers; a SHA is a string.
- Walk a list in sequence by keeping the remaining items in a cell, taking `[0]`, and filtering it out when done.
- A waiting line: `- <owner/repo#n>: <the exact step>`. Steps are PascalCase, events and cells camelCase.
- Examples follow the fakes: repository `acme/mini-store`, issues 12 and 15, pull request 21 (version: 25), root ticket `acme/root#40`.
- Paths in `processRepo`: docs/process/merging.md (the rubric), prevention.md, docs/agents/issue-tracker.md (claims).

## Owner's answers
- Layer order: lanes all at once; releases after them, lowest layer first; a waiting release holds the higher layers.
  An issue that needs a lower layer's unreleased change waits for that release (Lane lists it as waiting).
- Root ticket: may not exist. No part reads it or comments on it.
- Passes: three reviews in all; a critical finding open after the third waits on human (Gate). merging.md defines the rest.
- Open pull request with issues left: the lane stops, does not wait, and lists them as waiting for a branch name (Lane).
- Stopped lane: what was merged is still released, unless its hold file says it is unsafe (Release).
- Publish fails otherwise: waits on human with the job, its error and next steps; a repository defect is filed (Release).
- Stuck issue: waits on human with exact steps; the lane goes on unless its pull request stays open (Lane).
