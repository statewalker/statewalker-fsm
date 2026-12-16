# RESULT — `triage` skill → process `Triage`

Library: `processes/Triage/` (one process: root + 4 composites `Attention`, `Investigate`, `Override`, `Post`; 22 leaves, 9 of them agent states). Mapping and goals: `MAPPING.md`.

## Scripted run (`check.sh .`)

From `logs/check/summary.txt` (final scripted run, `logs/09-check.txt`; 28 paths: every end, every loop, every loop repeated with unchanged data, one decline per form, `failed` from an agent and from the bounded check):

```
validate: ok; build: ok
PASS       ask-request-decline (cancelled)
PASS       attention-nothing (nothing)
PASS       attention-pick-decline (cancelled)
PASS       attention-pick-resume (published)
PASS       conflict-decline (cancelled)
PASS       conflict-resolved (published)
PASS       disclaimer-failed (failed)
PASS       disclaimer-retry (published)
PASS       grill-decline (cancelled)
PASS       not-configured (notConfigured)
PASS       override-brief-decline (cancelled)
PASS       override-confirm-decline (cancelled)
PASS       override-rejected (rejected)
PASS       override-unusual (published)
PASS       override-with-brief (published)
PASS       override-without-brief (published)
PASS       pr-ready-for-human (published)
PASS       ready-list (listed)
PASS       recommend-decline (cancelled)
PASS       target-not-found (failed)
PASS       triage-grill-unchanged-enough (published)
PASS       triage-grill (published)
PASS       triage-needs-info (published)
PASS       triage-ready-for-agent (published)
PASS       unclear-request-repeated (listed)
PASS       wontfix-already-implemented (published)
PASS       wontfix-rejected-bug (published)
PASS       wontfix-rejected-enhancement (published)
```

## Real agent (step 5b)

Path `triage-ready-for-agent` (#12, a bug report with steps), with `check.sh . claude triage-ready-for-agent`: agent states Interpret, Gather, Verify, Compose, Publish; forms answered from the path file.

- **Run 1** (`logs/07-check-claude.txt`): ended `published` on the expected route, but **FAIL** on `verification.result`: the real Verify said `failed`. It was right. The fake `src/auth/login.ts` only cut emoji down to Latin-1 and did not throw, so nothing explained the reported 500. The stand-in had said "confirmed" because the report had steps, which was a guess from the wording. The brief the real agent posted was still sound: it targeted the defect it confirmed (lossy encoding letting passwords collide) and asked for an end-to-end attempt at the 500.
- **Fixed the fake** so it really shows the bug: `login.ts` throws on a code point above 0xFF, which is the unhandled error behind the 500.
- **Run 2** (`logs/10-check-claude.txt`): **PASS** (`published`). What the files showed:
  - `verification.md`: confirmed, code path `src/auth/login.ts:3`. The agent copied the repo, ran `login()` with an emoji password and a Latin-1 password, and left the original repo unchanged.
  - `comment.md`: starts with the disclaimer, then a full `## Agent Brief` (category, summary, current and desired behaviour, verification, acceptance criteria, out of scope).
  - Fake tracker `issues/12.json`: labels are exactly `type: bug` + `agent ready` (the old `triage` label was removed), the item is still open, and the comment was appended.
- Not run with the real agent: the Grill loop and the disclaimer loop. The disclaimer loop is a rule no honest input breaks, so only the stand-in takes it (#50, #51). In run 2 the real Compose kept the disclaimer first, as the rule requires.

## Effort

- validate runs by hand: 5 (`logs/01,02,03,05,08-validate.txt`). `check.sh` also validates on every run.
- check.sh runs: 3 scripted, all paths (27/28, then 28/28, then 28/28 after changing the fake), plus 2 with the real agent (FAIL caused by the fake, then PASS).

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker (issues, PRs, labels, comments, close; `config.json` with `prsInScope` and collaborators) | `tracker` | `fixtures/tracker/` and `fixtures/tracker-empty/`, written by `fixtures/setup.sh` from `processes/Triage/scripted/fixtures.json` (the JSON the stand-ins import) |
| codebase (`GLOSSARY.md`, `docs/adr/`, `.out-of-scope/`, `src/`, `VERSION`) | `repo` | `fixtures/repo/`, same source |
| role → label mapping | `labels` | in each path's `params` (left out in `not-configured`) |
| the maintainer's request | `request` (else the `AskRequest` form) | path params / answers |

## Where the source was ambiguous, and what I decided

1. **"Interpret the request and act"**: four modes from the four example requests (attention, ready list, triage one item, quick override); anything else is `unclear` and the maintainer is asked again (a loop). Mixed requests (several items at once) are not modelled.
2. **"The mapping should have been provided to you. If not, tell the user…"**: the mapping is the start parameter `labels`; when it lacks any of the 7 roles the run ends `notConfigured` with `notice.md`, before interpreting the request.
3. **"Let the maintainer pick"** after the attention list: the pick goes straight into triaging that item; a pick that is not on the list is asked again; a decline ends `cancelled`.
4. **"Wait for direction"**: a form with category, state, wontfix reason and a "grill first" checkbox, pre-filled with the recommendation; the maintainer's direction is final (the source says the maintainer can override at any time). A declined form ends `cancelled`, as for every form the source says nothing about.
5. **Verification order**: verification runs for a bug or a PR (not for an enhancement issue, which has no claim to reproduce, and not for an already-implemented wontfix). Its result does not change the maintainer's direction; it goes into the comment (brief, notes, or the polite close). An `insufficient` result is the "strong needs-info signal" only in the comment, not an automatic state change.
6. **Grilling**: the source calls two other skills ("grilling", "domain-modeling") through the Skill tool. The engine cannot call skills; the `Grill` agent does one round of questions per visit and the maintainer answers in a form (`GrillAnswer`), with "enough" as the way out. GLOSSARY/ADR updates are the agent's edits in the `repo` folder.
7. **AGENT-BRIEF.md and OUT-OF-SCOPE.md** were not given: their structure is summarized in the `Compose` prompt (brief sections; `.out-of-scope/<slug>.md` with the request and why).
8. **Posting**: every comment is composed first (`comment.md`), checked for the disclaimer (`CheckComment`, at most 3 attempts then `failed`), then applied to the tracker by `Publish` (labels, comment, close, `.out-of-scope/` file). The disclaimer loop is a rule no honest input breaks: only the stand-in takes it, on `disclaimer-retry` (#50 asks for "no preamble") and `disclaimer-failed` (#51 says "never add disclaimers").
9. **needs-triage outcome**: the source says "optional comment"; the process always writes a short one (partial progress), so every triage outcome posts a comment. The quick override posts a comment only with a brief.
10. **Quick override**: "trust them" = no re-triage; conflicting roles or unusual transitions (closed/wontfix item, unlabeled item skipping needs-triage) are named in the confirmation message rather than asked separately, because the confirmation is asked anyway. Rejecting the confirmation ends `rejected`.
11. **"Resuming a previous session"**: `Gather` parses prior triage notes and whether the reporter answered; the recommendation becomes needs-triage (path `attention-pick-resume`, #44). Not a separate state.
12. **"needs-info with reporter activity since the last triage notes"**: activity = a comment by the item's author after the last comment holding `## Triage Notes`.
