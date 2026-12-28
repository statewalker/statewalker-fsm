# Larger skills: flat against state machine

**On these three larger skills the state machine did more of the skill's steps but did not do the job better: its result was never closer to the real one than the flat skill's, it was further off on two of six cases, and it cost 3 to 9 times as much where it finished.** No effect of the skill's size is visible, and three skills are too few to rule one out. The one version that helped was in between: one call per stage, with somebody else checking the stage's result, reached the flat skill's result on the case where the state machine failed three times, for $0.84 against $1.13 to $1.33.

One fault in how Formalize3 writes its checks (fault 1 below) explains both runs that broke off, and all 15 times a step was sent back. With one sentence that works around it, the statistics process ran to its end and was right too, at ten times the cost of the flat run.

## Results

Closeness is the share of checks against the real, published result that hold, counted by code. Steps are judged by a blind model against a fixed list. One run each, except where several figures stand.

| skill (lines: SKILL.md / all) | case | | closeness | steps done | cost | time |
| --- | --- | --- | --- | --- | --- | --- |
| systematic-debugging (283 / 693) | d1, networkx cycle | flat | 1.0 | 8 of 10 | $0.48 | 511 s |
| | | machine | 1.0 | 10 of 10 | $1.82 | 646 s |
| | d2, networkx connectivity | flat, 3 runs | **1.0, 1.0, 1.0** | 9, 9, 9 of 10 | $0.35, $0.33, $0.32 | 365, 716, 862 s |
| | | machine, 3 runs | **0.71, 0.71, 0.43** | 10, 10, 10 of 10 | $1.13, $1.26, $1.33 | 546, 525, 560 s |
| | | on demand | 1.0 | 11 of 11 | $0.84 | 2,502 s |
| | d3, pytest finalizers (harder) | flat | 0.91 | 7 of 10 | about $0.72 | stopped at 2,400 s, no report |
| | | machine | 0.91 | 10 of 10 | $2.35 | 992 s |
| fp-check (112 / 697) | v1, real vulnerability | flat | 1.0 | 13 of 13 | $0.64 | 159 s |
| | | machine | 1.0 | 13 of 13 | $3.24 | 805 s |
| | v2, withdrawn finding | flat | 0 | 11 of 13 | $0.28 | 58 s |
| | | machine | 0 | 13 of 13 | $2.51 | 424 s |
| | | on demand | 0 | 12 of 13 | $1.57 | 279 s |
| | v3, withdrawn finding | flat | 0 | 12 of 13 | $0.38 | 154 s |
| statistical-analysis (453 / 2294) | s1, lexical decision | flat | 0.95 | 8 of 12 | $0.55 | 1,490 s |
| | s2, flanker task | flat | 1.0 | 6 of 12 | $0.37 | 100 s |
| | | machine, 2 runs | 0, 0 (broke off) | 3, 5 of 12 | $0.29, $1.25 | 78, 307 s |
| | | machine, diagnostic run with one sentence more in its request | 1.0 | 12 of 12 | $3.91 | 1,040 s |

The judge found no rule of the skill broken in any run that reached its end. s1 and v3 were not run as a machine: s1 because s2 had broken off twice on the same fault, v3 for want of budget.

Modelling is paid once per skill, on top:

| skill | cost | time | processes | model, lines | generated paths passing | questions to the owner | review findings left open |
| --- | --- | --- | --- | --- | --- | --- | --- |
| systematic-debugging | $4.82 | 12.5 min | 1 | 2,854 | 47 of 47 | 1 round | 1 |
| statistical-analysis | $4.93 | 11 min | 1 | 2,080 | 24 of 24 | 1 round | 3 |
| fp-check | $9.50 | 26 min | 4 | 6,280 | 74 of 74 | 2 rounds | 6 |

With three skills this is an impression only: the cost of a model went with the number of processes it was cut into, not with the lines of the skill. Statistical-analysis has the most lines; fp-check has a third of them and cost twice as much. All paths passed with stand-ins for all three, and that said nothing about the two runs that broke off.

## What happened, case by case

**d2: the state machine knew what was still wrong, and stopped.** The bug has several parts; the user reports one. The flat session kept everything in one context, noticed that self-loops and parallel edges break the same bound, and fixed them too, three times out of three. The machine noticed as well: its comparison step wrote it down. Then one step stated *one* hypothesis, for the reported failure; the next made *one* change for it; the check asked whether the reported failure was gone. All three reports say "resolved" and then list what still fails, under "not fixed" or "not covered". The third even gives 4 wrong results in 3,000 random graphs. The skill's rule, one hypothesis and one change at a time, is meant as a loop. The model has the loop, but only for a fix that *failed*, not for a known remainder. One can defend the machine's narrower fix as keeping to the request; the real fix covers all of it, and so does the function's documentation.

**d1:** both fixes are the same idea and both are right. The flat run skipped the comparison with working code. That could not have changed the result here: it scored everything there is to score. On d2 the comparison is where the machine found the rest of the bug, and it did not use it.

**d3:** both sides reach the same quality and miss the same check (an exit during teardown together with an error). Here the machine did better in a way the score does not show: it finished and wrote its report in 992 s. The flat session ran pytest's whole suite several times and was stopped at 40 minutes with the fix in place and no report.

**v1:** both right; the machine cost five times as much.

**v2: following the skill more strictly does not help when the skill lacks the criterion.** All three sides call the withdrawn finding real, with all six gates passed. The finding was withdrawn because the HTTP standard allows sharing such responses. The flat run and the on-demand run name that argument and weigh it the other way; the machine, which cost nine times as much as flat, does not name it at all. The behaviour the scanner describes does exist. The gates ask whether an attacker can do it, not whether it breaks a promise the project makes. So this case tests the skill more than the way it is run.

**v3 (flat only):** wrong too, but here the skill has a rule that would have given the right verdict. Gate 3 fails an "operational robustness issue". The flat run noticed that the gate, read strictly, rejects every denial of service, noticed too that the skill lists denial of service as a bug class, and passed the gate. A machine might have held to the gate. It was not run, so this is open; it is the first case to add.

**s2:** the flat run is right in 100 s, though it did half of the steps in full (it looked at the data before it fixed its contrasts). The machine broke off in its first step, then in its second, on fault 1. A diagnostic run then had one more sentence in its request, saying that a step's own notes go into the working directory and not beside the data. Nothing was sent back, and it ended with every number right, all twelve steps done, and equivalence tests for the effects that were not significant, which the flat run did not have. It cost ten times as much as the flat run. It is not counted as a result of the machine side, because the sentence was written knowing the fault.

## Why it costs more

Each step is a new session that reads the material again. On d2 (first runs) writing context into the cache is $0.74 of the machine's $1.13, and $0.18 of the flat side's $0.35. The steps' own output costs about $0.29 against $0.12.

## Stages, and opening them on demand

Attempts, cost and time of every state are in `<skill>/runs/<case>/<side>/` and in [stages.md](stages.md). The on-demand side ran each stage as one call, checked by code where possible and by a critic with a fresh context, and would have opened a stage after two failures.

| case | stage | attempts | opened | cost with its critic |
| --- | --- | --- | --- | --- |
| d2 | RootCause | 1 | no | $0.24 |
| d2 | Fix | **2** | no | $0.46 |
| d2 | Report | 1 | no | $0.15 |
| v2 | Claim, Analysis, Proof, Verdict | 1 each | no | $0.27, $0.39, $0.54, $0.38 |

- **No stage had to be opened**, so this evaluation says nothing about whether opening helps. It says that a stage as one call with a check on its result was enough on these two cases.
- **What helped on d2 was the check, not the size of the step.** The critic rejected the first fix because self-loops and parallel edges still gave wrong results, and quoted the note that had left them out on purpose. The second attempt fixed them. The criterion it used, "right results on many small random inputs compared with an independent way of computing them", was written before d2 was scored on either side. It is more than the skill's text says; a machine with that criterion on its VerifyFix step might have done as well.
- **On v2 the critic accepted every stage and the verdict is wrong.** A critic held to the skill's criteria cannot see what the criteria leave out.
- It is not as cheap as flat: 2.4 times the cost on d2, 5.6 times on v2. The critics are 32% and 28% of that.

**Signals before the run.** With one stage failing once, this is an observation, not a rule. The length of a stage's text did not tell: RootCause has 3,600 characters and passed at once, Fix has 1,600 and failed. What marked Fix was a loop in its text ("if the fix doesn't work, return"), a check by code, and a criterion that can be computed. **Only visible in the failure:** that the bug had several parts; that notes went into the wrong folder; that the skill lacks the criterion that decides v2.

## Faults found in Formalize3

F was used at commit `d7b2c004`, unchanged.

1. **A step's own notes and the material's folder are mixed up, and the check does not say so.** A state has its own working folder for documents such as `frame.md`; the process also has a parameter `folder` with the material. The prompt says "work in the folder by its absolute path" and then "record it in `reproduction.md`". In 10 of the 79 calls of the regular machine runs the agent wrote its note into the material's folder. The check then finds no file, and answers with the state's fixed message, which names other possible reasons and never "the file is missing". This was behind all 15 rejections of the regular runs, two of which ended the run after three rounds.
   - Reproduce: `run.mjs machine statistical-analysis s2-flanker-soa 1`, state `Frame`. `frame.md` has all eight headings, in `folder`. The check says three times: "Return event framedWhole with frame.md with ## Hypothesis, … Sent back, the step must change frame.md where the reason asks." The agent looks at its file, finds it right, and hands it in unchanged. In the second run the same in state `InspectData`: the message speaks of issues and plots, which were in order.
   - It should say which clause failed, starting with the file: "`frame.md` is not in your working folder. Write it there, not in `folder`." And the prompt should give notes and material different names.
   - Part of it may come from this evaluation: the text put before each skill (`harness/sources.py`) says that every agent works on `folder` by its absolute path.
2. **A third refusal ends the run without a person being asked and without a report.** In statistical-analysis `checkFailed` in the first state is the end of the process; the requester gets nothing, not even the notes that exist. In systematic-debugging the same event goes to a person.
3. **A check on the reported case only.** In systematic-debugging `VerifyFix` proves "the test passes, no other test broken, the issue no longer occurs". The comparison step's differences, and the remainder a report lists as not fixed, are read by no decision. The review did not find this. Reproduce: `run.mjs machine systematic-debugging d2-node-connectivity 1`, then read "Not fixed" in its report.
4. **Generated paths say nothing about where files are written.** Stand-ins put each document where the check looks, so all 24 paths of statistical-analysis pass and its first real step fails. One trial with a real agent would have shown it (`--no-trial` was used here to save money).
5. **An interrupted run cannot be taken up again.** A writer stopped after 45 s left the output folder in a state where the next start ends with `failed` in 2 s, without a reason on the screen. A new output folder was needed.

Findings F's own review left open are in each `model/RESULT.md`.

## What the sample cannot show

- **Six cases with both sides, one run each except d2.** Only d2 has a spread, and there the ranges do not touch: 1.0 on the flat side, 0.43 to 0.71 on the machine side. For d1, d3, v1 and v2 "the same" means the same once.
- **One model on both sides**, a mid-size one. A weaker model may need the steps more.
- **One way of modelling.** The result is about F's models as they come out, not about state machines in general. Fault 1 and fault 3 can be put right.
- **Every case fits into one session.** A state machine's strengths (days of work, several people, a restart in the middle) were not asked for by any case. No run needed a person.
- **Size:** three skills from three fields, and one of them ran to its end only with a workaround. Nothing here shows that a larger skill gains more from a state machine; nothing excludes it.
- **Memory:** the model may know d2's discussion (open since August) and v2's advisory. Both sides have the same model, so the comparison suffers less than the figures.
- **The judge** is a model and may recognise a side by its shape. Closeness does not depend on it.
- d3 was added after flat had scored 1.0 on d1 and d2; it was chosen by public history, without trying it.

Small things that happened: in flat d1 a symbolic link of the checkout was absolute (put right after); flat d3's cost is an estimate from its tokens, as a stopped session reports none; two checks of s2 and one of fp-check were at fault in the key and taken out. All are in [MEASURES.md](MEASURES.md).

Spent: $47.65 of $50 (`costs.jsonl`; two entries are estimates, as stopped sessions report no cost).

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
