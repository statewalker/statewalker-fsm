# Why Formalize is slow

Measured on the fz5 runs (s1, s3, s5; engine homes under `scratchpad/fzi/fz5/<scenario>/home`), on trivial `claude -p` calls, and on a rerun of the Chart stage of s1 three ways (2026-12-26). Scripts and raw numbers: `scratchpad/perf/` (`bench.mjs`, `analyze.mjs`, `bd2.py`, `proto/`).

**Verdict.** Starting a new `claude -p` per stage costs about one second per call, under 5% of any run. The time goes to the work: **output tokens generated on the critical path** (about half), **`check.sh` runs inside agent calls**, slowed about five times because the three scenarios ran at once on a 4-CPU machine, **tool round trips that re-derive what is already known** (mostly in the Paths stage), and **rework rounds** (Verify → Chart → Paths → Verify). The engine itself adds under 10 s per run. Persistent sessions or inlined inputs save 10–15% of one stage at best. The large savings come from not generating or running the same work twice.

## 1. Fixed cost of one `claude -p` call

These are trivial calls with the preset's flags (`--output-format stream-json --verbose --no-session-persistence --strict-mcp-config --permission-mode dontAsk`), three per row. Times are in seconds, from spawn.

| model | tools | `system/init` | first assistant message | result | process exit |
|---|---|---|---|---|---|
| haiku-5-5 | none | 0.42 | 0.78 | 0.80 | 1.13 |
| haiku-5-5 | Read (2 turns) | 0.42 | 0.90 | 1.21 | 1.56 |
| sonnet-5-6 | none | 0.41 | 0.93 | 0.95 | 1.29 |
| sonnet-5-6 | Read (2 turns) | 0.42 | 1.20 | 1.74 | 2.03 |
| opus-5-6 | none | 0.41 | 1.11 | 1.12 | 1.46 |
| opus-5-6 | Read (2 turns) | 0.48 | 1.49 | 2.05 | 2.34 |

- **Process overhead:** about 0.4 s to start and 0.35 s to exit, so about **0.8 s per call** whatever the model. The rest is the model's time to first token (0.3–0.7 s), which a long-lived session pays as well.
- **Real runs:** a call's first model output came 1.0–3.1 s after the engine started it (mean 1.6–1.75 s). That includes materialising the files, the MCP server and a 10–40k-token first prompt.
- **Prompt caching** already works across separate processes: identical prefixes are read from the cache (2.7k–8.5k cache-read tokens on the second trivial call).

**Total fixed cost:** about 0.8 s × 14–20 calls, 11–16 s per run, or **0.4–4%** of the wall time.

## 2. Where the run time goes

Method:

- Each agent call is timed from its `agent-progress` show records (stamped as each assistant message and each tool result arrive) up to the call's `agent` record.
- Generation is the call's output tokens divided by the measured rate. Calls without Bash give about 182 tokens/s for Sonnet and 142 for Opus, wall clock including thinking.
- `check.sh` time is the Bash gaps that run or poll it, less the time to generate the command.
- "Other tools" is the rest: other Bash work (scripts the agent wrote, `validate`, `cli run`, exploration with `cat`/`python3`), Read and Write.
- The critical path is the root's timeline. Analyse waits for its slowest child, which is always States; Build waits for Paths.

| seconds | s1 | s3 | s5 |
|---|---|---|---|
| wall | 422 | 3130 | 1176 |
| waiting for the expert | 14 | 45 | 11 |
| engine between steps (code states, checks, spawns) | 1 | 8 | 2 |
| agent calls on the critical path | 407 | 3077 | 1163 |
| ↳ fixed: spawn → first output | 17 | 25 | 23 |
| ↳ model generation (output tokens / rate) | 247 | 1598 | 656 |
| ↳ `check.sh` inside agent calls | 41 | 693 | 201 |
| ↳ other tool round trips and shell work | 103 | 762 | 283 |
| of which: rework rounds (Chart 2, Paths 2, Verify 2) | – | 713 | 260 |
| of which: a States send-back (check `revise`) | 21 | 71 | – |
| of which: Analyse after the answers | 17 | 118 | 52 |
| output tokens, critical path / all calls | 38k / 42k | 244k / 270k | 100k / 106k |

Per call:

- **Big calls on the critical path (s3):** Chart 455 s (60k output tokens, 9 turns), Paths 913 s (64k output tokens, 18 turns, 30 Bash calls), Verify 394 s and 413 s, States 135 + 71 + 118 s.
- **Small calls:** Intake, Inventory and the Cast/Data/Outside children take 5–30 s, nearly all of it generation. Their slow-looking "Write" step is the time spent generating the file's content.
- **Turns:** 3–5 per call, except Chart (5–9), Paths (5–18) and Verify (5–14). A turn costs about 2–5 s of time to first token plus the generation.
- **Reads:** the Analyse children Read all 3–4 inputs the prompt lists, in parallel in one turn, which is about one turn per call. No file is read twice. Chart and Paths read through Bash (`cat`, `head -c 29000`/`tail -c` paging through truncated tool results, `python3` dumps of `model.json`). Paths also reads engine sources, `check.sh`, `trace.mjs` and `standins.ts`: in s3, 17 of its 30 Bash calls were such exploration. This is the cost of splitting: each stage learns the engine and the model again.
- **Code generation inside calls:** Chart and Paths write generator scripts in heredocs (`chart.py` 161 s, `gen.py` and edit scripts 74–178 s each), run them and patch them with further scripts. These are the 100+ s Bash gaps; most of the time is spent generating the script.
- **`check.sh` runs twice per round:** the Paths agent runs it on its own paths, then Verify runs it on all of them. Verify polls it with `sleep 10` loops, which adds up to 10 s of overshoot per run.

### `check.sh` and the machine

The three fz5 runs started at the same second on a 4-CPU machine. Each `check.sh` runs `nproc − 1 = 3` paths at once, beside six or more `claude` processes. The same final work folders, checked alone (`CHECK_LIMIT=60`):

| scenario | paths (generated `sendback-`/`bound-`) | `check.sh` alone | Verify's check in the run |
|---|---|---|---|
| s1 | 14 (2) | 10 s | 40 s |
| s5 | 36 (10) | 22 s | ≈100 s, twice |
| s3 | 85 (42) | 58 s | 310 s and 382 s |

The skill session for s3 (i17, `evals/runs/i17/s3-triage-skill/LOG.md`) took 22.5 min:

- **Checks:** 22 paths, `check.sh` run four times at a few seconds each, and no rework round.
- **Shape of the session:** it read every reference once (about 5 min), then designed the process, wrote it, validated it and checked it in one context.
- **Compared with Formalize on s3:** Formalize wrote 85 paths, 3.9 times as many, half of them generated by the engine, and checked each of them about four times.

## 3. Prototype: the Chart stage of s1, three ways

The inputs were the real run's `source.md`, `model/model.json` and `model/events.json`, with `out/` empty, and the recorded Chart prompt. Opus 5.6, three runs each, run in parallel. Every output validated (`valid: PurchaseRequest`).

| variant | wall (s), 3 runs | mean | turns | output tokens | cost |
|---|---|---|---|---|---|
| **A** as today: fresh `-p`, Read/Write/Bash | 67.1, 65.3, 59.6 | **64.0** | 7–8 | 7.0–7.8k | $0.38–0.43 |
| **B** inputs, `tables.md` and the example inlined; no Read | 70.9, 66.8, 72.4 | **70.0** | 4 | 7.7–8.2k | $0.25–0.44 |
| **C** `--resume` of a session that already read the inputs (priming 3.5–4.2 s, not counted) | 55.1, 52.0, 55.0 | **54.0** | 4 | 6.0–6.6k | $0.47–0.50 |
| D as A, Sonnet 5.6 | 63.9 | – | 9 | 8.0k | $0.22 |
| E as A, `--effort low` | 68.4 | – | 9 | 7.7k | $0.42 |

What the variants show:

- **Inlining (B)** halves the turns, but wall time rises: the first message comes after 34–40 s instead of 2 s, because the model plans before acting with everything in view. B is cheaper only once its long prefix is cached (B2 and B3).
- **Resume (C)** saves 10 s (16%) on this stage. It is the only variant that is faster, partly because it writes fewer tokens. It costs more, since the session's context is carried along.
- **Sonnet and low effort** are not faster here: they take more turns for the same output.
- **Generation dominates** the stage in every variant: 6–8k output tokens at about 140 tokens/s is about 50 s.
- **The real run's Chart took 91 s** (10.5k output tokens), so about a third of it was variance and machine load.

## 4. The options, with what they would save here

| option | saving, measured or estimated | notes |
|---|---|---|
| One process per run (`--input-format stream-json`, Agent SDK `query()` in-process) instead of a spawn per call | ≈0.8 s × calls = **11–16 s per run** (<4%) | not the bottleneck |
| `--resume`/fork of one session across stages (Events → Chart → Paths) | ≈15% of the resumed stages, ≈**150–250 s on s3** (Chart, Paths, Verify), less elsewhere | the context grows and costs more; each call runs in a fresh temporary folder, so the session must be found by id, not by cwd; resuming ties stages to one model |
| Inputs inlined in the prompt, no Read | ≈1 turn (2–5 s) per small call; **no gain** on Chart (B) | worth it only for the Analyse children (4 calls × ≈3 s) |
| One structured-output call with no tools (`--tools ""`, `--json-schema`) for Inventory, Cast, Data, Outside, Events, States | 1–2 turns and the separate Write per call, ≈5–10 s each, **≈30–60 s per run**; the outputs are the JSON files, so no file is generated twice | the engine writes the outputs as files itself |
| Merging stages (Events into Chart) | one call's fixed cost and re-reading (≈5–10 s); Events' 20k output tokens are still written | small |
| `check.sh` alone on the machine, or `CHECK_JOBS` sized to the free CPUs | s3 **≈570 s**, s5 ≈150 s, s1 ≈30 s, measured alone vs in the run | most of it is the evals running three scenarios at once |
| `check.sh` run by the engine (a code state) instead of an agent's polled Bash; once per round | Verify's agent waits (≈350–390 s each in s3) leave the model; the duplicate run in Paths and the `sleep 10` overshoot go; ≈**60–120 s** even alone on s3 | the agent then reads only the summary and the failing traces |
| Fewer generated paths (`sendback-`/`bound-` once per state shape, not per agent state) | s3's 42 generated paths are half its check time | design change |
| Fewer rework rounds: a stricter check before Build, Build skipped when only the chart changes, Paths re-running only paths touching changed states | s3 **713 s**, s5 **260 s** | the s3 send-back was a chart fault: required outputs an agent could leave unchanged, which a chart rule could catch |
| Give Paths the engine facts it went looking for: the path format, the `trace.mjs` checks, the stand-in rows, as a short reference in its prompt | s3 Paths: 17 of 30 Bash calls were exploration, ≈60–100 s plus their tokens | inherent in splitting, cheap to fix |
| Smaller or faster models per stage | Sonnet ≈30% faster per token, but more turns: **≈0** on Chart (D) | only for listing stages |
| Speculative or parallel execution: start Events and Chart on the first-round model while the expert answers; run Paths' scenario groups as parallel children | up to one Analyse round (17–118 s) and half of Paths (≈150–450 s on s3) | risky: a changed model wastes the work |

## 5. Ranked changes

1. **Run `check.sh` in the engine, once per round, sized to the machine** (Formalize: Verify becomes a code state that runs the check and an agent that reads the summary; Paths stops running the whole check itself; the evals run scenarios one at a time or set `CHECK_JOBS`). Saves **≈600 s on s3, ≈150 s on s5, ≈30 s on s1**, mostly by removing contention. With an idle machine, ≈60–120 s on s3 still remains, from the polling and the duplicate run.
2. **Cut the rework rounds** (Formalize): catch Verify's chart faults with a check before Build (a required output that a route through an earlier writer leaves unchanged); when Verify sends back to Chart, rerun only the paths through the changed states, and skip Paths when it changes no path. Saves **713 s on s3, 260 s on s5**.
3. **Generate fewer engine paths** (Formalize, the Paths stage's code): one `sendback-`/`bound-` pair per distinct agent-state shape. This roughly halves s3's check time (**≈30 s idle, ≈150 s under load** per check run).
4. **Give Chart and Paths their facts up front** (Formalize prompts): the path file format, what `trace.mjs` checks, the stand-in rows, and `model.json` in a compact form instead of paged `cat`. This stops the exploration and the generator-script cycles: ≈**100–200 s on s3**, ≈30–60 s on s5.
5. **Resume one session across Events → Chart → Paths → Verify** (the claude adapter: keep the session id per instance; `--resume <id> --fork-session`, or the Agent SDK's `query({ resume, forkSession })`): ≈15% of those stages, ≈**150–250 s on s3**, ≈60 s on s5, at higher cost per call.
6. **Single-shot structured output for the listing stages** (Inventory, Cast, Data, Outside, Events): `--tools ""` with `--json-schema`, the inputs inlined, and the engine writing the result to the declared file. ≈**30–60 s per run**, and fewer output tokens because nothing is written twice.
7. **One long-lived CLI process, or the in-process Agent SDK**, instead of a spawn per call (the claude adapter): **11–16 s per run**. Last on the list, because process start-up is not the cause.
