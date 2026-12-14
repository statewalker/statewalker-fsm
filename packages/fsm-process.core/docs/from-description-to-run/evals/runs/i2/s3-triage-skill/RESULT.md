# RESULT — s3-triage-skill (iteration 2)

Process library: `processes/Triage` (one process; composites `Item`, `Assess`, `Grill`, `Apply`, `Override`; 31 leaves, 14 of them agent states with prompts and scripted stand-ins).

## check.sh output (last run, `logs/04-check.txt`)

```
validate: ok; build: ok
PASS       attention-pick-agent (readyForAgent)
PASS       attention-shown (shown)
PASS       conflict-keep-override-wontfix (overridden)
PASS       conflict-stop (stopped)
PASS       direction-stop (stopped)
PASS       failed-verify-keep (readyForAgent)
PASS       fetch-failed (failed)
PASS       insufficient-needs-info-resume (needsInfo)
PASS       interpret-failed (failed)
PASS       needs-info-unmarked-loop (needsInfo)
PASS       needs-triage (needsTriage)
PASS       override-brief (overridden)
PASS       override-cancel (overrideCancelled)
PASS       pr-human (readyForHuman)
PASS       ready-list (listed)
PASS       setup-missing (setupMissing)
PASS       triage-agent (readyForAgent)
PASS       triage-human-grill-loop (readyForHuman)
PASS       wontfix-implemented (wontfix)
PASS       wontfix-rejected-bug (wontfix)
PASS       wontfix-rejected-enhancement (wontfix)
```

Loops checked with `inspect --history` (`logs/05-*`, `logs/06-*`): the grill loop ran 3 rounds (`questionsAsked` ×3, `more` ×2 with identical answers, `grilled` ×1); the disclaimer loop sent `PostNotes` back once (`unmarked`) and the second attempt passed.

## Attempts

- `validate`: 2 (1 chart-only, P1 errors only as step 2 expects; 1 with code: `valid: Triage`, no warnings). check.sh also validates on each of its runs.
- `check.sh`: 2 (first: 19/21 PASS; `pr-human` and `wontfix-implemented` failed because the Recommend stand-in read `fixture`, which Recommend did not declare as an input; second: 21/21 PASS).

## Where the source was ambiguous, and what I decided

1. **The entry is a natural-language command router** ("Interpret the request and act"). Modelled as a form (`Ask`), an agent (`Interpret`: `intent`, `item`, `targetState`) and a data decision (`RouteIntent`). An unrecognised request fails the agent and the run (`failed`), instead of guessing.
2. **"What's ready for agents to pick up?"** is only listed as an example; no section says what to do. Modelled as `ListReady` (query the `ready-for-agent` role, list it) → end `listed`.
3. **Missing label mapping** ("If not, tell the user to run `/setup-matt-pocock-skills`"): checked first, as a parameter (`labels`); missing ends the run as `setupMissing`.
4. **Conflicting state roles: "flag it and ask the maintainer before doing anything else."** Roles are only known after reading the item, so a read-only `Fetch` comes first; the conflict check runs before anything is changed or recommended, for both triage and override. The maintainer keeps one state role or stops.
5. **Order of "Recommend → wait for direction → verify → grill → apply".** The maintainer gives direction (category, state, wontfix reason, grill yes/no) before verification. When verification is `failed` or `insufficient`, the maintainer is asked again (`Reconsider`), since the source calls insufficient detail "a strong needs-info signal" but not a rule. `notApplicable` (an enhancement that is not a PR: nothing to reproduce) counts as holding.
6. **"Grill (if needed)"**: who decides? The maintainer, as a checkbox in Direction/Reconsider. Grilling has no bound in the source; rounds go on while the maintainer answers `more`.
7. **"Flag transitions that look unusual and ask before proceeding"**: the usual transitions are taken from the source (unlabeled→needs-triage; needs-triage→any; needs-info→needs-triage); anything else is flagged in the Direction / ConfirmOverride form message, which is where the maintainer is asked anyway.
8. **Disclaimer rule**: every posting state's trigger checks that `comment.md` starts with the disclaimer, and sends the work back with the reason (`unmarked`) when it does not.
9. **Tracker actions** (labels, comments, close) and repository writes (`.out-of-scope/`, `GLOSSARY.md`, ADRs) are agent work with `Bash` on parameters `tracker` and `repo`; each posted text is also kept as `comment.md` in the run.
10. **AGENT-BRIEF.md, OUT-OF-SCOPE.md** are referenced but not part of the source: a parameter `skillDir`, named by the prompts.
11. **Quick override to wontfix**: the source says "role changes, comment, close"; the override closes a wontfix item; it posts a comment only when the maintainer asks for a brief (ready-for-agent). No out-of-scope entry is written on an override.
12. **`needs-info` returns to `needs-triage` once the reporter replies** and **resuming a previous session** span several invocations: not a loop inside one run. A later run sees them as bucket 3 of `ShowAttention`, and as `priorNotes` in `Fetch` → `Gather` → `Recommend` (the updated picture; path `insufficient-needs-info-resume`).
13. **"Show what needs attention … Let the maintainer pick"**: picking an item continues into a full triage of it in the same run (path `attention-pick-agent`); `done` ends as `shown`.
14. **Real agents were not run** (`check.sh <work> claude`): only the scripted stand-ins. Whether the runtime gives an agent the `Skill` tool (the source's "call the Skill tool twice") is not checked.
