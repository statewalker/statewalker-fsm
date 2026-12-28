# Larger skills: flat against state machine

RESULT_PLACEHOLDER

## Which skills, and how popular

"Popular" is measured with LinklyAI/best-skills, commit 80b05e2, data of 2026-12-28: GitHub stars of the repository and installs counted by skills.sh. Both are weak measures. Stars belong to a repository, not to a skill, and a published report says install counts are inflated by thousands of fake skills. Sizes are lines of `SKILL.md` / lines of all its Markdown.

| skill | repository @ commit | licence | size | stars, installs | chosen? |
| --- | --- | --- | --- | --- | --- |
| systematic-debugging | obra/superpowers `522986d`, `skills/systematic-debugging` | MIT | 283 / 693, 6 files | 344,555; 391,756 | **yes**: phases, a loop, a limit of three, a handover to a person; public bugs with public fixes |
| fp-check | trailofbits/skills `c8b8821`, `plugins/fp-check/skills/fp-check` | CC BY-SA 4.0 | 112 / 697, 9 files | about 4,900; not in the installs list | **yes**: two routes, escalation, five phases, six gates; advisories, confirmed and withdrawn. The least popular of the three |
| statistical-analysis | K-Dense-AI/scientific-agent-skills `cf1d86a`, `skills/statistical-analysis` | MIT | 453 / 2294, 7 files | 61,923 stars | **yes**: a six-step workflow among much reference text; published data with published results |
| security-audit | cloudflare/security-audit-skill `ff8913c` | MIT | 3,901 in all | 90,597; 160,948 | no: a fleet of agents, too dear for this budget |
| subagent-driven-development | obra/superpowers `522986d` | MIT | 344 / 1053 | 344,555; 296,100 | no: needs a plan to carry out, and has no known right result |
| skill-creator | anthropics/skills `719bc4d` | Apache-2.0 | 485 / 1614 | installs 475,577 | no: its result is a skill, with nothing real to compare |
| doc-coauthoring | anthropics/skills `719bc4d` | none stated in its folder | 375 | installs 118,151 | no: a person drives each step |
| docx | anthropics/skills `719bc4d` | Apache-2.0 | 92, 61 files | installs 246,335 | no: knowledge of a tool, not a process |
| nda-review | anthropics/claude-for-legal `4a6c651` | Apache-2.0 | 312 | – | no: needs a house playbook; no public real result |
| dcf-model | anthropics/financial-services `18162e3` | Apache-2.0 | 1263 / 1303 | – | no: needs market data; many right results |
| draft-response | anthropics/knowledge-work-plugins `cda82fc` | Apache-2.0 | 418 | – | no: no public real result |
| triage | mattpocock/skills `558baad` | MIT | 112 / 424 | installs 1,210,510 | no: among the most installed, but small, and modelled already (skill 3 of the other evaluations) |

Left out as reference only: the testing-handbook skills of trailofbits/skills (libfuzzer, 793 lines) and most library skills of K-Dense. **The most installed skills are small**: a big skill with stages is rare among them.

## The cases

| case | start | real result | memory risk |
| --- | --- | --- | --- |
| d1-negative-cycle | networkx just before the fix; the reported graph | fix `801ebfa`, merged 2026-12-28 | low |
| d2-node-connectivity | networkx just before the fix; the reported graph | fix `084e814`, merged 2026-12-14, open since August | medium |
| v1-webdav-symlink | wsgidav before its fix; the scanner's claim | true positive, GHSA-wm65-64rq-rh8r, 2026-12-23 | low to medium |
| v2-cache-max-stale | http-cache-semantics `f01112e` | false positive, GHSA-ch52-4w7c-c8xp withdrawn 2026-10-28 | medium |
| v3-glob-redos | picomatch 4.0.7 | false positive, GHSA-fc5q-39xc-vjpf withdrawn 2026-11-18; contested | low |
| s1-iconicity-lexical-decision | 4,800 raw trials | Godoy, Ananias & Sidhu 2026, the authors' own report | low |
| s2-flanker-soa | 38,400 raw trials | Lee, Ballard & Sewell 2026, their published table | low |

Each `cases/<case>/` has the request the agents got and the key, which they did not. The requests of d1 and d2 are written here from the facts of the issue and of the fix's tests. The data of s1 and s2 carry no licence and are not copied.

## How it was run

[MEASURES.md](MEASURES.md) was committed before the first run. The harness is in `harness/`: `sources.py` joins a skill's process files into one text; `model.mjs` gives it to Formalize3; `run.mjs` does one run of either side; `ondemand.mjs` the third side; `score.py` compares with the key by code; `judge.mjs` asks a blind judge for steps and rules; `queue.sh` holds the runs to two at once.

Known differences between the sides that are not the state machine: Formalize3 sets an effort (medium or high) on each step, the flat session has the default one; the flat session may start sub-agents, as the skills ask, the machine's steps may not; the machine gets the skill's process text through its steps and the reference files in the folder.
