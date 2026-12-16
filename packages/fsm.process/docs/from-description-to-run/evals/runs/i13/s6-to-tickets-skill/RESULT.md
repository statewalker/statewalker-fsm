# RESULT: to-tickets → `ToTickets`

Library: `processes/ToTickets/` (one process, 11 leaves, 4 agent states: Gather, Explore, Draft, PublishIssues). Mapping: `MAPPING.md`.

## check.sh (scripted, `logs/check/summary.txt`)

```
validate: ok; build: ok
PASS       draft-bound (checkFailed)
PASS       issues-subissues (published)
PASS       local-explore (published)
PASS       missing-spec (failed)
PASS       quiz-declined (cancelled)
PASS       revise-merge-check (published)
PASS       revise-repeat (published)
PASS       setup-declined (unconfigured)
PASS       setup-missing (published)
```

9/9 PASS, no AMBIGUOUS.

| path | what it shows |
| --- | --- |
| local-explore | spec reference, codebase explored, prefactor ticket first, local files with the template, Blocked-by text, status label |
| issues-subissues | issue #7 as reference (parentIssue), exploration skipped, expand → 2 migrate → contract, issue bodies, posted |
| setup-missing | tracker missing → user told to run `/setup-matt-pocock-skills` and names it |
| setup-declined | decline of the setup form → `unconfigured` |
| quiz-declined | decline of the quiz → `cancelled`, nothing written |
| revise-repeat | asked-until-given (revise without feedback twice), then the same revise round twice (unchanged resubmission), then approve |
| revise-merge-check | person's revision feedback (merge 3 and 4) → Draft check fails once (stale edge) → fixed → approve |
| draft-bound | Draft check fails 3 times (circular plan) → `checkFailed` |
| missing-spec | unreadable reference → Gather agent fails → `failed` |

## Real agent (step 5b, `logs/check/summary-claude-real-issues.txt`)

```
PASS       real-issues (published)
  agent    agent.Draft.1.json: claude
  agent    agent.Draft.2.json: claude
  agent    agent.Explore.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.PublishIssues.1.json: claude
```

Path `paths/real-issues.json`: tracker `issues`, reference issue `7`, codebase explored, the user revises once ("Add a final ticket titled 'Announce the rename in the changelog', blocked by every other ticket"), then approves. Every agent state ran with the real CLI (about 2.5 minutes in all).

What the files showed, against the outcomes:
- `context.md`: `## Source` / `## Work`, the issue body and both comments' decisions (keep both columns, ~2000 billing call sites).
- `exploration.md`: the three headings; the glossary terms (Report, Customer, Date range, Subscription), ADR 0001/0002, and the inline report query as a prefactoring.
- Draft 1: 9 tickets: 2 prefactor (report query module; a Customer accessor), expand, 1 reports migrate + 4 billing migrate batches, contract blocked by all 5 migrate tickets. The check passed at once: the real agent took **no check loop** (the stand-in paths test it). Draft 2 kept the 9 tickets and added ticket 10, blocked by 1–9, as the user asked.
- Tracker record (`fixtures/tracker/log.jsonl`, 47 calls): `view 7` (twice), 10 `create` with `ready-for-agent`, native `block` links matching `blockedBy` exactly, 10 `sub-issue` of #7; no `close`, `edit` or `comment`, so the parent was not modified. The agent then viewed #16, #17 and #7 to verify.
- Where it differed from the stand-in: `parentIssue` came back as the number `7`, not the string `"7"` (RenderIssues normalises it); more tickets (two prefactors, four billing batches) than the stand-in's four.

## Runs it took

- standalone `validate`: 4 (`logs/01`–`04`): P1 only (expected after step 2); 2× P2 (`failed` undeclared on Gather/Explore); valid; valid.
- `check.sh`: 6 (`logs/05`–`10`): 6/9 (stand-in bug); 9/9; real path scripted twice (expected fake-record failures only; first also a stand-in gap); real agent PASS; final 9/9.

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| conversation context | the `request` parameter |
| spec passed as reference | `fixtures/specs/csv-export.md` (built by `setup.sh` from `scripted/world.json`) |
| issue tracker (issues, comments, labels, native blocking links, sub-issues) | `fixtures/bin/tracker` (+ `tracker.cjs`), state `fixtures/tracker/issues.json`, record `fixtures/tracker/log.jsonl`; `trackerCommand: "tracker"` on the paths |
| codebase (glossary, ADRs, code) | `fixtures/repo/` (`CONTEXT.md`, `docs/adr/0001…`, `0002…`, `src/`) |
| `/setup-matt-pocock-skills` | out of run: the AskSetup form tells the user to run it and asks for its result |
| the user's project (`.scratch/…`) | the instance's files (agent-skill rule) |

## Ambiguities and what I decided

- **Tracker vocabulary**: the source names "local files" vs "a real issue tracker (GitHub, Linear, …)". Modelled as `tracker: local | issues` plus `trackerCommand` (default `gh`); the label vocabulary as `readyLabel` (default `ready-for-agent`). Only the tracker can be missing (the label has the source's default), so only it is asked.
- **"tell the user to run /setup-matt-pocock-skills"**: a form whose message is the notice; its decline ends `unconfigured` (patterns.md "A notice"); the source's text ends nothing there.
- **Quiz decline**: the source has no non-success end, so a new `cancelled` end that does nothing outside (patterns.md "Declines").
- **Explore optional**: `alreadyExplored` boolean (default `false`).
- **Draft check**: from the source's binding rules (dependency numbering, prefactor first, expand/migrate/contract/integrate edges) plus every ticket having title / delivers / criteria (the quiz and template need them). Soft rules (vertical, one context window, no file paths) stay in the prompt only. Bound: 3 attempts → `checkFailed` (source gives no bound; patterns.md's rule for a loop with no person).
- **Native edges**: the fake has them, so issue bodies omit "Blocked by" (source: "Omit this section when blockers were set as native edges"); the text fallback for a tracker without native links is not run.
- **Publish check**: a missing issue for any ticket ends `checkFailed` at once with `posted` saying what the tracker holds. **Untested**: no path makes the tracker refuse a create (the `checkFailed` end is shared with `draft-bound`, testing.md "share one failing path per end").
- **Explore heading check / Gather heading check** fail at once to `failed`: tested only through the `missing-spec` path (Gather agent failure), the heading-check branches are listed untested.
- **`timedOut`** on the four agent states (`"timeout": "20m"`) routed to the root end: untested (testing.md).
- **PublishIssues `failed`** (agent failure): no honest input makes it fail; untested.
- **Explore `failed` with an unreadable repo**: the stand-in throws on an unknown repo; no path (same end as missing-spec).
- **"Work the frontier"**: out of scope (after the process ends); publishing order is blockers-first by the Draft check.
- **Prototype snippets**: kept as a prompt rule; no prototype input exists in the fakes.
- **Agent-skill files**: the `.scratch/<slug>/issues/<NN>-<slug>.md` files are instance files written by the `WriteLocal` handler (computed paths, code.md), not by an agent.
- Branches with the stand-in only: the local tracker publishing (`WriteLocal`), setup asking, revise loops with checks; the real agent ran the issue-tracker chain.
