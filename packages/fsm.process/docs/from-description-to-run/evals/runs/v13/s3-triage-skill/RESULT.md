# RESULT

**The work is exported unproved.** The Draw stage failed before the design was merged, so there is no `processes/` library. The static check did not run on a library, and `verified` is false. `MAPPING.md` holds the model's stages, Cast and Goals only.

## Static check

`logs/check/summary.txt`, quoted as it stands:

```
MAPPING.md: ok
STAGE FAILED (Draw: Check: the detail of phase-Apply-v1, phase-Decide-v1, phase-Intake-v1 failed its check three times.)
```

The static check did not find the result error-free: it has no counts, findings or smoke line, because there is nothing to check (`logs/coverage.json` has `static: null`, and its zero errors and warnings are not a pass). The `MAPPING.md: ok` line comes from the mapping lint run afterwards. With no library it had no chart keys to check, so it shows only that the file is present and passes the lint, not that it matches any process.

## Stage failures

- **Draw**: Check: the detail of phase-Apply-v1, phase-Decide-v1, phase-Intake-v1 failed its check three times.

The work so far is exported unproved.

## Verification

There is no `static:` line, no `ERROR` or `warn` line and no `paths:` line to quote. Nothing is proved: not that any state or end is reachable, that any trigger is deterministic, that any read is written on the way in, or that any path runs. No path was run or written by an agent.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-is-grilled` | Who answers the grilling questions: the maintainer in the session, or the reporter through the issue tracker? | maintainer. Grilling happens live in the session. The needs-info template keeps the two apart: what was "resolved during grilling" goes under "established so far", and what is still open goes to the reporter under "What we still need from you (@reporter)". | fact | expert |
| `data:override-wontfix-reason` | When the maintainer overrides an item straight to wontfix, where do the reason (already implemented, or rejected) and the category come from, since the closing comment depends on them? | Infer them from the issue and the codebase, and show them in the confirmation. The text says "Confirm what you're about to do (role changes, comment, close), then act", so the maintainer sees the reason and category there and can correct them. Ask only if the reason cannot be inferred; never invent one. | assume | expert |
| `outside:tracker-access` | How does the run reach the issue tracker to read it and to post, label and close? | The command-line tool named in the issue-tracker config. This is practice, not text: for a GitHub repository it is normally `gh`. | fact | expert |
| `outside:tracker-config` | Where does the run find the issue-tracker config and the label mapping? | Files in the repository, with their paths given as a run parameter. The text says only that the mapping "should have been provided to you"; if it is missing, "tell the user to run `/setup-matt-pocock-skills`". | assume | expert |
| `outside:reference-docs` | AGENT-BRIEF.md and OUT-OF-SCOPE.md were not given with the source. Can you supply them, or should the run read them from a path at run time? | Read them at run time from a path given as a parameter. They sit beside the skill file and are maintained there, so reading them keeps one source of truth. I cannot supply their contents here. | assume | expert |
| `outside:grilling-skills` | Are the "grilling" and "domain-modeling" skills available to the agent that runs the grilling step? | Yes, the agent calls them with the Skill tool. The text: "call the Skill tool twice, for "grilling" and "domain-modeling"". | fact | expert |
| `outside:repo-writes` | Are changes to .out-of-scope/, GLOSSARY.md and ADRs only left in the working copy, or also committed and pushed? A comment linking to an unpushed file would not resolve on the tracker. | Leave them in the working copy for the maintainer to commit. The text asks for the files to be written but never for a commit or push, and pushing unasked is a bigger step than the process authorises. Tell the maintainer which files changed, and that the link in a rejection comment resolves only once the .out-of-scope/ file is pushed. | assume | expert |
| `states:unclear:InterpretRequest` | What happens when the request does not say clearly what is wanted? | Show what needs attention and let the maintainer pick. It is read-only, and it gives the maintainer something concrete to choose from. | assume | expert |
| `states:not-found:ResolveItem` | What happens when the tracker has no issue or PR with the number given? | Tell the maintainer and end. Nothing has been changed, and they can invoke again with the right number. | assume | expert |
| `states:needs-triage-first:GatherContext` | Does the run put needs-triage on an unlabeled item, or on a needs-info item the reporter has replied to, when its triage starts? | No: the tracker changes only when the chosen outcome is applied. The text says an unlabeled issue "normally" goes to needs-triage first and that needs-info returns to it once the reporter replies, but the steps say to "Wait for direction" and apply roles only in step 5. Treat the item as being in needs-triage during the session, so moving it on to any of the listed outcomes is not unusual. | assume | expert |
| `states:verify-enhancement:VerifyClaim` | What is verified for an enhancement issue, which has neither steps to reproduce nor a diff? | That what it says about the current behaviour holds in the codebase. Step 3 applies to any claim ("check that the claim holds up"), and for an enhancement this is the only checkable part. Keep it light, reusing the redundancy check from step 1. | assume | expert |
| `states:needs-grilling:DecideGrilling` | Who judges whether the request needs fleshing out? | The triage agent, when it reports the verification. It has just read the item and the code, so it can see the gaps; the maintainer can still override "at any time". | assume | expert |
| `states:final-outcome:ChooseOutcome` | Who settles the state to apply once the claim is verified and any grilling is done? | The maintainer chooses it then, seeing the report. Verification and grilling can change the picture from the first recommendation, and the state decision belongs to the maintainer; the agent should offer its updated recommendation so that this is a quick confirmation. | assume | expert |
| `states:confirm:ConfirmOverride` | On an override, does the run wait for the maintainer's go-ahead, or only say what it is about to do? | Wait for the go-ahead. The text says "Confirm what you're about to do (role changes, comment, close), then act", and comments and closures are visible to others. One short confirmation is enough; do not reopen the decision. | assume | expert |
| `states:brief-writer:ConfirmOverride` | When the maintainer wants a brief on an override, who writes it? | The triage agent. Writing agent-ready briefs is part of this skill's stated job ("write agent-ready briefs"); the maintainer only decides whether one is wanted. | assume | expert |
| `states:override-category:PrepareOverride` | On an override of an item without exactly one category role, where does the category come from? | The triage agent proposes it in the plan the maintainer confirms. That meets "exactly one category role and one state role" without an extra question. | assume | expert |
| `states:unusual:PrepareOverride` | Which transitions count as unusual? | Every transition the skill does not list, for example reopening a wontfix or moving straight from needs-info to ready-for-agent. It is a clear, checkable rule, and a flag costs little because it only adds a note to the confirmation; the maintainer can still go ahead. | assume | expert |
| `states:bound:agentChecks` | How many times may the triage agent try a step whose result fails its check before the work ends? | 3. The text sets no limit; three tries is a sensible one, after which the run should tell the maintainer what failed. | assume | expert |
| `gap:conflict:I4+I37` | Which rule wins: I4 covers PRs only when the repo treats external PRs as a request surface; I37 says an explicitly named PR is always triaged. The more specific I37 wins for a named PR; I4 decides only what the attention list shows.? | Neither overrides the other; the proposed reading is too broad. I4 decides whether PRs are covered at all: "If this repo treats external pull requests as a request surface ... triage covers them too". I37 sits in the paragraph that begins "When PRs are in scope" and lifts only the author filter: "an explicitly named PR is always triaged regardless of author". So where PRs are in scope, a named PR is triaged whoever wrote it, and the attention list shows only external ones. Where PRs are not in scope, tell the maintainer that the config does not cover PRs, and end. | fact | expert |
| `gap:conflict:I45+I48+I49` | Which rule wins: I45 sends an already-implemented request to step 5; I48 and I49 have the recommendation say whether it is already implemented and wait for direction. Step 2 names this case itself, so the wontfix is recommended and the maintainer can have it applied at once, without verification.? | Yes, as you describe. The agent recommends the already-implemented wontfix, saying where it looked and where the implementation lives, and waits for direction. If the maintainer agrees, it is applied at once without verification or grilling; if not, triage continues normally. Nothing is closed before the maintainer's direction. | assume | expert |
| `gap:conflict:I69+I29+I70` | Which rule wins: I69 trusts the maintainer and applies the role directly; I29 flags an unusual transition and asks first; I70 confirms before acting. The flag is shown on I70's confirmation, so there is one ask, and no grilling or verification.? | Yes, as you describe: one confirmation that carries any unusual-transition flag, then act, with no grilling or verification. Trusting the maintainer means not re-arguing the decision, and a single ask satisfies all three rules. | assume | expert |
| `gap:conflict:I60+I19+I72` | Which rule wins: I60 posts a brief for every ready-for-agent, and I19 says a brief is attached; I72 only asks whether one is wanted when an override skipped grilling. The more specific I72 wins for an override.? | The more specific I72 wins for an override: "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief". If the maintainer declines, apply the role without a brief. On the full triage path, a brief is always posted for ready-for-agent. | fact | expert |

No question is left open in the model.

### Assumptions

Each `assume` answer is an assumption of the result. Its reason is the answer's own text.
 
- `data:override-wontfix-reason`: Infer them from the issue and the codebase, and show them in the confirmation. The text says "Confirm what you're about to do (role changes, comment, close), then act", so the maintainer sees the reason and category there and can correct them. Ask only if the reason cannot be inferred; never invent one.
- `outside:tracker-config`: Files in the repository, with their paths given as a run parameter. The text says only that the mapping "should have been provided to you"; if it is missing, "tell the user to run `/setup-matt-pocock-skills`".
- `outside:reference-docs`: Read them at run time from a path given as a parameter. They sit beside the skill file and are maintained there, so reading them keeps one source of truth. I cannot supply their contents here.
- `outside:repo-writes`: Leave them in the working copy for the maintainer to commit. The text asks for the files to be written but never for a commit or push, and pushing unasked is a bigger step than the process authorises. Tell the maintainer which files changed, and that the link in a rejection comment resolves only once the .out-of-scope/ file is pushed.
- `states:unclear:InterpretRequest`: Show what needs attention and let the maintainer pick. It is read-only, and it gives the maintainer something concrete to choose from.
- `states:not-found:ResolveItem`: Tell the maintainer and end. Nothing has been changed, and they can invoke again with the right number.
- `states:needs-triage-first:GatherContext`: No: the tracker changes only when the chosen outcome is applied. The text says an unlabeled issue "normally" goes to needs-triage first and that needs-info returns to it once the reporter replies, but the steps say to "Wait for direction" and apply roles only in step 5. Treat the item as being in needs-triage during the session, so moving it on to any of the listed outcomes is not unusual.
- `states:verify-enhancement:VerifyClaim`: That what it says about the current behaviour holds in the codebase. Step 3 applies to any claim ("check that the claim holds up"), and for an enhancement this is the only checkable part. Keep it light, reusing the redundancy check from step 1.
- `states:needs-grilling:DecideGrilling`: The triage agent, when it reports the verification. It has just read the item and the code, so it can see the gaps; the maintainer can still override "at any time".
- `states:final-outcome:ChooseOutcome`: The maintainer chooses it then, seeing the report. Verification and grilling can change the picture from the first recommendation, and the state decision belongs to the maintainer; the agent should offer its updated recommendation so that this is a quick confirmation.
- `states:confirm:ConfirmOverride`: Wait for the go-ahead. The text says "Confirm what you're about to do (role changes, comment, close), then act", and comments and closures are visible to others. One short confirmation is enough; do not reopen the decision.
- `states:brief-writer:ConfirmOverride`: The triage agent. Writing agent-ready briefs is part of this skill's stated job ("write agent-ready briefs"); the maintainer only decides whether one is wanted.
- `states:override-category:PrepareOverride`: The triage agent proposes it in the plan the maintainer confirms. That meets "exactly one category role and one state role" without an extra question.
- `states:unusual:PrepareOverride`: Every transition the skill does not list, for example reopening a wontfix or moving straight from needs-info to ready-for-agent. It is a clear, checkable rule, and a flag costs little because it only adds a note to the confirmation; the maintainer can still go ahead.
- `states:bound:agentChecks`: 3. The text sets no limit; three tries is a sensible one, after which the run should tell the maintainer what failed.
- `gap:conflict:I45+I48+I49`: Yes, as you describe. The agent recommends the already-implemented wontfix, saying where it looked and where the implementation lives, and waits for direction. If the maintainer agrees, it is applied at once without verification or grilling; if not, triage continues normally. Nothing is closed before the maintainer's direction.
- `gap:conflict:I69+I29+I70`: Yes, as you describe: one confirmation that carries any unusual-transition flag, then act, with no grilling or verification. Trusting the maintainer means not re-arguing the decision, and a single ask satisfies all three rules.

## Outside resources and fakes

The fakes are described in the model; none was built.

| outside resource | fake |
| --- | --- |
| issue tracker | a script standing in for the tracker's CLI, answering in the CLI's output format, with issues, PRs, diffs and labels in a state folder and every call logged |
| issue-tracker config | a folder holding the config files, with variants for PRs in scope, PRs out of scope and no label mapping |
| agent brief reference (AGENT-BRIEF.md) | a folder holding a stand-in file |
| out-of-scope reference (OUT-OF-SCOPE.md) | a folder holding a stand-in file |
| setup skill (/setup-matt-pocock-skills) | none needed: the test reads the message to the user |
| codebase | a plain git repository with source, tests, GLOSSARY.md and ADRs, with a branch for a PR's diff |
| .out-of-scope/ knowledge base | a .out-of-scope/ folder of markdown files inside the fake git repository |
| grilling and domain-modeling skills | two short stand-in skill files in a folder, with scripted maintainer answers |

## Ambiguities and decisions

Each ambiguity is a row of the table under Questions. The conflicts between rules and the order chosen:

| conflict | order chosen |
| --- | --- |
| I4, I37 | Settled by gap:conflict:I4+I37: neither overrides the other. I4 decides whether PRs are covered at all; I37 lifts only the author filter. Where PRs are in scope, a named PR is triaged whoever wrote it and the attention list shows only external ones; where they are not, the maintainer is told the config does not cover PRs and the run ends (prsNotCovered). |
| I45, I48, I49 | Settled by gap:conflict:I45+I48+I49: the already-implemented wontfix is recommended, saying where it was looked for and where the implementation lives, and waits for direction. If the maintainer agrees, it is applied at once without verification or grilling; if not, triage goes on normally. |
| I69, I29, I70 | Settled by gap:conflict:I69+I29+I70: one confirmation that carries any unusual-transition flag, then act, with no grilling or verification. |
| I60, I19, I72 | Settled by gap:conflict:I60+I19+I72: the more specific I72 wins for an override, where the role is applied without a brief if the maintainer declines one; on the full triage path a brief is always posted for ready-for-agent. |

One gap is left in the model: it bounds each agent step at 3 tries but names no end for a third failure.

## Sequence

No process definitions exist, so the diagram has no line.

```mermaid
sequenceDiagram
```

## Library

Tables only: 0 table leaves, 0 rules, no code.

`logs/size.json` lists no process, so there are no per-process counts of leaves, rules, `${}`, `spawn`, `write` or agent states by tier and effort. The zeros mean nothing was built.

## Departures

`logs/residue.json` lists no departure. That is because no table was written, not because the tables express the whole source.

## Next step

Rerun the Draw stage for the phases `Intake`, `Decide` and `Apply`, then the static check. `logs/coverage.json` lists no agent state, so there is no run with real agents to make yet.

## Export check

```
default: exit 1
static --paths: exit 1
mapping: exit 0
```

## Unverified

The library is exported unverified: there is no `processes/` folder to check. The `mapping: exit 0` covers only `MAPPING.md`.

`check.sh <target>` (exit 1), last lines:

```
VALIDATE FAILED (logs/check/validate.txt):
error: ENOENT: no such file or directory, scandir '/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s3-triage-skill/out/processes'
```

`check.sh --static --paths <target>` (exit 1), last lines:

```
    at async file:///tmp/claude-0/s/095379950585/scratchpad/frozen-v13/.claude/skills/fsm-process-from-description/scripts/static.mjs:241:1 {
  errno: -2,
  code: 'ENOENT',
  syscall: 'scandir',
  path: '/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s3-triage-skill/out/processes'
}

Node.js v22.23.5
```

Running these two checks on the export also left `logs/check/validate.txt` and `logs/check/static.txt` in it.
