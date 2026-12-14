# RESULT — to-tickets → `ToTickets`

## check.sh (scripted stand-ins), last run (`logs/05-check.txt`)

```
validate: ok; build: ok
PASS       ask-plan-loop (published)
PASS       ask-plan-unchanged-declined (cancelled)
PASS       edges-broken (edgesBroken)
PASS       edges-fixed (published)
PASS       explore-failed (published)
PASS       github-from-issue (published)
PASS       local-published (published)
PASS       not-configured (notConfigured)
PASS       quiz-declined (cancelled)
PASS       quiz-revise-unchanged (published)
PASS       quiz-revise (published)
PASS       reference-unreadable (failed)
PASS       tracker-refused (failed)
PASS       wide-refactor-local (published)
```

**14/14 PASS.** Ends covered: `published` (local and tracker), `notConfigured`, `cancelled` (AskPlan and Quiz),
`edgesBroken`, `failed` (Gather and FileIssues). Loops covered: AskPlan unusable (once, and twice with the
same answer), CheckEdges → Draft (fixed once; broken three times → `edgesBroken`), Quiz revise (once, and twice
with the same feedback). `explore-failed` shows the optional Explore failing and the run going on.

## Real agent (`check.sh agent claude`, `logs/06-check-claude.txt`)

`agent/paths/local-published.json` (the same path) with the `claude` CLI playing Gather and Draft:
**PASS (published)** in 31 s. The agent wrote `context.md` and a 3-ticket breakdown (create → block → frontier,
each a vertical slice through schema, API, UI and tests, blockers earlier), which CheckEdges accepted.
Explore and FileIssues were not run with a real agent (no codebase / tracker fake in this run).

## Runs it took

- `validate`: 3 standalone runs (P1 only → P3/P8 on exported helpers → valid), plus one inside each check.sh.
- `check.sh`: 3 runs (12/14 with 2 route-only failures → 14/14 → real-agent 1/1).

## Outside resources

| Resource | How a run gets it |
| --- | --- |
| tracker configuration (`/setup-matt-pocock-skills`) | parameters `tracker`, `label` (fallback `ready-for-agent` in code); missing `tracker` ends `notConfigured` with `setupMessage` |
| the plan from the conversation | parameter `plan`, else the `AskPlan` form |
| a reference (spec path, issue number/URL) | parameter `reference`, fetched by the `Gather` agent (Read, `gh issue view --comments`) |
| the codebase | parameter `repo` (a local path), read by the `Explore` agent |
| the issue tracker | parameters `tracker` + `trackerProject`, used by the `FileIssues` agent (`gh`) |
| `.scratch/<feature-slug>/issues/` | written as the instance's files at the same relative path (`WriteFiles`); copying them into the project is left to the caller |

## Where the source was ambiguous, and what I decided

1. **"The user"**: the source is an agent skill talking to one user. "Quiz the user" became a form (`Quiz`, approve/revise + feedback); "tell the user to run /setup…" became the end `notConfigured` with `setupMessage`.
2. **Declining**: the source never says the user can stop. Declining `AskPlan` or `Quiz` ends `cancelled`.
3. **No context at all**: "work from whatever is in the conversation" says nothing when there is none; I ask for it (`AskPlan`), asked until the answer is at least 20 characters.
4. **Blocking edges**: the source asks for them but not for a check. `CheckEdges` (code) enforces what "numbered in dependency order (blockers first)" implies: every blocker exists and comes earlier (so no cycles); a broken draft is sent back, at most 3 drafts (a loop with no person is bounded), then `edgesBroken`.
5. **Explore is optional**: run only when `repo` is given; if the agent fails, the run goes on without notes.
6. **Local publishing** is deterministic templating, so it is code (`WriteFiles`), not an agent; it writes into the run's files, not the project.
7. **Real trackers**: one `FileIssues` agent publishes sequentially (blockers first need earlier identifiers) — not a fan-out. Sub-issues, native blocking links, the label and "do not modify the parent issue" are in its prompt. Missing `trackerProject` or a refusal ends `failed`.
8. **"Work the frontier"** is about implementing the tickets after publication: out of this process's scope.
9. **"Iterate until the user approves"**: unbounded (a person drives it); each revision bumps `round`, which the Draft agent echoes as `draftedRound`.
