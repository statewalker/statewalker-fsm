# LOG: eval i6, s3-triage-skill

Start: 01:01:19

| time | action | command | result |
| --- | --- | --- | --- |
| 01:01:19 | Read the skill | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 4 reference files |
| 01:01:30 | Install | `pnpm install` | Done in 3.1s (warnings: fsm-process bins not created, dist missing) |
| 01:02:00 | Read the source | `cat evals/scenarios/s3-triage-skill/source.md` | an agent skill: roles, 4 invocation modes, 5 triage steps, override, resume |
| 01:02:30 | Read reference/chart.md, code.md, patterns.md, testing.md, check.sh | `cat reference/*.md scripts/check.sh` | read |
| 01:04:00 | Read examples Summarize, Triage (engine), skill example Talk | `cat examples/processes/...` | patterns for agents, forms |
| 01:05:00 | CLI help | `node scripts/cli.mjs --help` | commands validate/build/run/inspect; `claude` CLI is installed |
| 01:05:49 | Wrote MAPPING.md (stages, ends, loops, people, resources, goals) | Write | 49 rows, 11 ends, 3 loops |
| 01:07:13 | Drew the chart (process.json, process.fsm.json; built from a small script, kept as chart-builder.mjs) | `$FSM validate processes` → logs/01-validate.txt | validate #1: only P1 (27 leaves without trigger) |
| 01:12:42 | Wrote triggers, handlers, 8 prompts, stand-ins (scripted/triage.ts + tracker.json), fixtures/setup.sh; checked setup.sh by hand (repro crashes, test fails) | `$FSM validate processes` → logs/02-validate.txt | validate #2: `valid: Triage`, no warnings |
| 01:12:47 | Wrote 37 path files (from paths-builder.mjs) | `node paths-builder.mjs` | 37 paths |
| 01:13:47 | First full run | `check.sh <work>` → logs/03-check.txt | check #1: 37/37 PASS, 1 AMBIGUOUS (listed vs labels-asked), 12 VACUOUS vars checks (48s) |
| 01:14:45 | Removed vacuous vars checks, made labels-asked map wontfix=wont-fix, pinned listed with !AskLabels, added applied.md check | `check.sh <work>` → logs/04-check.txt | check #2: 37/37 PASS, no AMBIGUOUS/VACUOUS |
| 01:14:54 | Wrote paths/real-triage-agent.json (#12 bug, crash repro in the fake repo; checks: end, route, files by format, the fake tracker item) | Write | — |

FRICTION: chart.md points to `examples/processes/Triage` for the agent `ask` tool; the engine example shares the name of this scenario's process. Did: read it only for the `ask` mechanics and kept an explicit GrillRound ⇄ GrillAnswers loop instead (testable visits).
FRICTION: testing.md asks for "one decline per form", but an approval's reject and its decline take the same route to the same end, so check.sh would call them AMBIGUOUS. The skill does not say how to tell them apart. Did: the triggers assign a variable that records the answer (`unusualConfirmed`/`overrideConfirmed`/`conflictAnswer` = reject | declined | stop), checked with `vars`.
FRICTION: VACUOUS rejects `vars` checks that state a path's real result when every path with the same end shares it (`closed: true` on every wontfix path, `readyCount: 3` on every listed path). The skill says "assert their result with vars" but gives no way to keep a check that documents the end itself. Did: dropped those checks; the close is checked once with `files: { "applied.md": "closed #15" }`.
FRICTION: SKILL.md step 1 treats "Wait for direction" as a person's step, but the source then has verification produce "a strong needs-info signal" after the maintainer already gave a direction. The skill is silent on a signal that arrives after a decision. Did: added `VerifyCheck` → `Reconsider` (a form: keep, or move to needs-info), recorded in RESULT.md.
FRICTION: the disclaimer loop (patterns.md: a loop with no person, bounded at three) can only be taken by a stand-in, keyed by item number (`FORGETS_DISCLAIMER`). That is not an input the real agent reads, so it goes against code.md ("decides its behaviour only from the inputs the real agent also gets"). testing.md's "A rule no honest input breaks" allows it. Did: used the table and noted it in RESULT.md.
FRICTION: for the real-agent path, the answers file is fixed in advance, but the real agent's recommendation can differ from the stand-in's. Did: answered Direction with `change` to an explicit category and state, and added a spare `grill: enough` answer in case the real agent asks for grilling.
| 01:16:45 | Real agent on real-triage-agent | `check.sh <work> claude real-triage-agent` → logs/05-check-claude.txt (log copy logs/05-real-triage-agent-run1.txt) | check #3: PASS (readyForAgent), but Compose ran twice: the real agent wrote the disclaimer without its leading "> " (the prompt showed it as a blockquote); CheckComment sent it back, the 2nd attempt was right |
| 01:17:30 | Read the real agent's job files and outputs | `fsm-process inspect <run> --history` → logs/06-inspect-real.txt; jobs/agent.Compose.1.json | 1st comment.md started "*This was generated…*"; verification.md shows the real TypeError at src/tags/path.mjs:3; items/12.json → [bug, agent-ready], 1 comment |
| 01:17:14 | Fixed the Compose prompt: the disclaimer line in a code block, "keep the >" | Edit prompts/Compose.md | — |
FRICTION: the disclaimer looks like Markdown, so a prompt that quotes it as a blockquote loses the `> `, and the real agent wrote "*This was generated…*". code.md says to give "the exact shape of any text a later step copies verbatim" but says nothing about Markdown in a prompt being rendered or read as formatting. The bounded check loop (patterns.md) caught it. Did: put the line in a code block in Compose.md and reran.
| 01:18:07 | Full scripted rerun after the prompt fix | `check.sh <work>` → logs/07-check.txt | check #4: 37/37 PASS, clean |
| 01:19:59 | Real agent again after the prompt fix | `check.sh <work> claude real-triage-agent` → logs/08-check-claude.txt | check #5: PASS (readyForAgent), Compose once; brief, verification, tracker item checked by hand |
| 01:19:50 | Wrote RESULT.md (summaries, real-agent findings, resources and fakes, ambiguities, untested routes) | Write | done |

## Totals

- validate attempts: 7 (2 standalone: logs/01, logs/02; 5 inside check.sh). The first standalone run had only the expected P1 errors; the chart and code were valid from the second run on.
- check.sh attempts: 5 (3 scripted: logs/03, 04, 07; 2 with the real agent: logs/05, 08). Scripted: 37/37 PASS on every run; the first run also had 1 AMBIGUOUS and 12 VACUOUS. Real agent: PASS on both runs.
- Wall time: 01:01:19 → 01:20:11 (first commit), about 19 minutes (the container clock; the agent's thinking between tool calls is included).
