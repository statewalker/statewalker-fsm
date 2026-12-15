# LOG: eval i5 s6-to-tickets-skill

Start: 00:37:03

- 00:37:03 pnpm install at repo root. `pnpm install` → Done in 3.4s (warnings: missing dist bin for two apps, harmless).
- 00:37:10 Read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh, example/Talk, examples/processes/Summarize. `cat …` → read.
- 00:37:20 Read source.md (to-tickets skill). `cat …/s6-to-tickets-skill/source.md` → 5 steps: gather, explore (optional), draft slices, quiz user, publish (local files or tracker).
- 00:38:28 Created work folder, .gitignore (.home/), logs/. `mkdir -p …` → ok.
- 00:39:00 Wrote MAPPING.md (stages, required contents, ends, loops, outside resources, Goals). → done.
- 00:39:14 Wrote processes/ToTickets/process.json (parameters context, reference, repo, explored, tracker). → done.
- 00:39:40 Wrote process.fsm.json (11 leaves, flat). → done.
- 00:39:50 Validate #1. `node …/cli.mjs validate processes` → only P1 errors (11, no triggers yet), as step 2 expects. logs/01-validate.txt
- 00:40:30 Wrote triggers, handlers (AskSetup, Order, Quiz, WriteLocal). → done.
- 00:40:55 Wrote scripted/fakes.json (repo + file tracker), fixtures/setup.sh builds both from it (git init for repo). → done.
- 00:41:13 Wrote prompts Gather, Explore, Draft, PublishTracker. → done.
- 00:41:30 Wrote scripted stand-ins. → done.
- 00:41:43 Validate #2. `node …/cli.mjs validate processes` → `valid: ToTickets`, no warnings. logs/02-validate.txt
- FRICTION: SKILL step 1 says "tell the user" is "an output or a notice", but the source's "If not, tell the user to run /setup-matt-pocock-skills" also implies the work cannot go on without a tracker; the skill is silent on whether such a notice stops the process. I made it a form (`AskSetup`) carrying the notice, asked until usable, declined = end `notConfigured`.
- FRICTION: the skill has no pattern for a check that the source implies but never names as a step ("numbered in dependency order (blockers first)" needs an acyclic graph). I added a code state `Order` marked (engine), with a bounded send-back loop to `Draft` per patterns.md "a loop with no person in it".
- FRICTION: "Work the frontier" is ambiguous (publish order, or how tickets are worked after publication). Treated as the publish order + out of scope (MAPPING.md).
- 00:42:32 Wrote 13 path files (paths/*.json). → done.
- 00:42:20 check.sh #1 (only local-explore). `check.sh .` → PASS local-explore. logs/03-check.txt
- 00:42:54 check.sh #2 (all). `check.sh .` → 11 PASS, 2 FAIL (cycle-recovered, revise-unchanged): stand-in Draft read the rejection reason as "everything after the header", which includes the whole prompt (its words "split", "cycle"). logs/04-check.txt
- FRICTION: code.md/patterns.md say the reason appears in the prompt under "Your previous attempt was rejected" but not where it ends; the engine puts the state's own prompt after it ("Fix exactly this.\n\n## Instructions …"), so a stand-in matching words after the header matches its own prompt. Found the shape in .home/…/jobs/agent.Draft.2.json and src/agents/prompt.ts; the stand-in now cuts the reason between the header and "Fix exactly this.".
- 00:43:26 check.sh #3. → 12 PASS, 1 FAIL (cycle-recovered: the split asked in round 2 was lost in round 4, whose reason is only the cycle). logs/05-check.txt. Stand-in now keeps an earlier split from the previous tickets.json in its folder, as the prompt's "keep the rest" asks the real agent.
- 00:44:05 Wrote paths/real-tracker-revise.json (real agent: issue 7 from the fake tracker, one revise, publish to the file tracker).
- 00:43:53 check.sh #4 (all, scripted). `check.sh .` → 13/13 PASS, no AMBIGUOUS. logs/06-check.txt
- 00:44:10 check.sh #5, real agent. `check.sh . claude real-tracker-revise` → PASS real-tracker-revise (published), ~4 min. logs/07-check-claude.txt, logs/check/summary-claude.txt
- 00:46:01 Read the real agents' files: context.md (body + comments of issue 7), breakdown.md (5 tickets after split), fake tracker issues 8–12 (parent 7, ready-for-agent, native blockedBy, dependency order), issue 7 unchanged. → meets the outcomes.
- FRICTION: testing.md says to put a real-agent path's checks on `fixtures/<path>`, but does not say a real agent may write outputs with other JSON types than the stand-in (parentIssue came back as the number 7, the stand-in returns "7"); no check depends on it, recorded in RESULT.md.
- FRICTION (minor): the skill asks for a `Goals` section per composite's outcome; with a flat process (no composites) only the root's outcome applies. Wrote Goals for the root.
- FRICTION (minor): check.sh's waiting loop and the skill both say "run one CLI command at a time", so the real-agent run (~4 min) blocks everything else; ran it in the background and wrote RESULT.md meanwhile.
- 00:46:26 Wrote RESULT.md (summary, real-agent run, counts, fakes, ambiguities). → done.

## Totals

- validate attempts: 2 direct (`logs/01-validate.txt` P1 only, `logs/02-validate.txt` valid) + 1 inside each check.sh run (5, all ok).
- check.sh attempts: 5 (4 scripted: 1/1, 11/13, 12/13, 13/13; 1 real agent: 1/1 PASS).
- Wall time: 00:37:03 → 00:46:26 (about 10 minutes).
