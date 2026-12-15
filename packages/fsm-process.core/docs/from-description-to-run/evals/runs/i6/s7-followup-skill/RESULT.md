# RESULT: eval i6, s7-followup-skill

Source: the `followup` agent skill → processes `Followup` (root) and `Lane` (child, one per repository). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       all-merged (completed)
PASS       branch-declined (waitingOnHuman)
PASS       branch-retry (waitingOnHuman)
PASS       collect-failed (failed)
PASS       first-publish (waitingOnHuman)
PASS       fix-failed (waitingOnHuman)
PASS       name-declined (cancelled)
PASS       not-prepared (waitingOnHuman)
PASS       nothing-open (completed)
PASS       trust-404 (waitingOnHuman)
```
No AMBIGUOUS and no VACUOUS lines.

| Path | What it shows |
|---|---|
| all-merged | root ticket acme/meta#100 → two lanes in layer order (core, web); core issues ordered bug first, then #15 before #11 (dependency); web#7 goes through re-verify (L1) once; web#9's "below the gate" fail-open finding is upgraded to high and rides along; both repositories released; the reviewer's out-of-scope issue (web#31) is in the lane's `filed` |
| branch-retry | auth#3: the same critical finding on three passes (L1 repeated with unchanged data, up to its bound) → Waiting on human; branch form answered with the blocked branch (L3, unusable) then a new one; auth#4 merges; release; Wayfinder ticket gets no label |
| branch-declined | same, but the branch form is declined → lane `stopped`, auth#4 set aside, handoff note written |
| first-publish | list of refs (no root ticket); brand-new package → version PR left open, `first publish of @acme/newkit`; root labelled `ready-for-human` |
| trust-404 | existing package without trusted publisher → `npm trust github …` steps |
| not-prepared | repository missing → Prepare `failed` → lane `notPrepared`, handoff note |
| fix-failed | Work `failed` (cannot reproduce without production credentials) → Park, no PR open, nothing to release |
| nothing-open | every issue closed / claimed / duplicate → set aside, no lane |
| name-declined | the human declines to name issues → `cancelled` |
| collect-failed | the named root ticket does not exist → Collect `failed` → root `failed` |

## Real agent (step 5b) — `logs/check/summary-claude.txt`

`check.sh . claude real-web7` → `PASS real-web7 (completed)`, about 6 minutes (log: `logs/06-check-real.txt`, history: `logs/07-inspect-real.txt`).

- Route of the lane: Prepare → Work → Review → **Judge:reverify** → FixFindings → Review → Judge:merge → Land → Work (release) → Review → Judge:merge → Publish:released. The real agent took the re-verify loop on its own: "Pass 1 left critical findings open: R0, F1, F2." (the seeded bug: `refresh()` still accepted a revoked token).
- Files checked against the outcomes: `repos/web/src/session.js` now refuses revoked tokens in `validate()` and `refresh()`; commits `Refuse revoked tokens everywhere (acme/web#7)` and `Version Packages`; issue acme/web#7 `closed` with a closing comment; registry serves `@acme/web@0.9.4` (publish fake run, then checked); `report.md` leads with "Nothing is blocked on you.", lists the fixed gate findings (F1–F4) and three filed issues; no handoff note (correct: everything sits on issues).
- Where it differed from the stand-in: with no root ticket (a list was named) it posted the Progress comment on the issue itself; it filed three issues (CI glob, missing entry point, Node pin). It folded the CI-glob fix (acme/web#10) into the same commit as the issue fix — the source says out-of-scope problems "never ride along in an unrelated pull request"; here CI was red on every head without it (a flaw in my fake: `node --test test/` finds no tests on Node 22), so it was arguably needed to get CI green.

## Runs it took

- validate: 3 (`logs/01`, `02`, `04`) + 3 inside check.sh.
- check.sh: 3 (1 stopped: hang on rule 1; 1 all PASS; 1 real agent PASS).

## Outside resources and fakes

| Resource | Parameter | Fake |
|---|---|---|
| issue tracker (issues, tickets, PRs, comments, labels, claims) | `tracker` | `fixtures/tracker/` JSON files, written by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json` |
| repositories | `reposDir` | `fixtures/repos/<name>` git repos (PUBLISHING.md, ci.sh, web has the seeded revocation bug), from `processes/Lane/scripted/repos.json` |
| npm registry + publish job + `npm view` | `registry` | `fixtures/npm/registry.json`, `fixtures/ci/publish.mjs`, `fixtures/ci/npm-view.mjs` |
| process docs, `docs/projects.md`, LANE-BRIEF.md, REVIEWER-BRIEF.md (linked, not available) | `docsDir` | short sandbox fakes in `fixtures/docs/` |
| `add_repo` / register, background until-loops, ports, batches of seven | — | out of scope (the source's own runtime) |

## Ambiguities and decisions

1. **Gate owner.** The source has the session run the gate because lanes cannot launch agents. Every agent state here is fresh, so Review/Judge live in the Lane child.
2. **Layer order vs "all at once".** Lanes are spawned together in layer order; release order across repositories is not enforced.
3. **Release as the lane's last item.** The version PR goes through the same Work → Review → Judge loop as an issue, then Publish instead of Land.
4. **Name declined** → new end `cancelled` (the source names none).
5. **After a parked item** the human is asked for a branch only if a PR stays open and issues remain; a declined branch form stops the lane (its remaining issues go to the Waiting on human list).
6. **Failures** (Work, Review, Judge, FixFindings, Land, Publish failed or timedOut) go to Park (Waiting on human with steps); Prepare failed → lane `notPrepared`.
7. **Hand-off note** written only when a lane stopped or could not be prepared ("issues can't hold what is left").
8. **Batches of seven** dropped as runtime-only.

## Untested

- `timedOut` routes of every agent state (same targets as `failed`).
- `Lanes:childFailed` (a lane routes all its failures internally; only a code error could fail it).
- Judge deciding `waitingOnHuman` on its own (tested only through the three-pass bound); Handoff `failed`; Publish `failed` → Park on the release item.
