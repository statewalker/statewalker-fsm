# Lean 4 beside the chart: can it carry a process's logic?

**Answer: it can, but it is not the tool to adopt first.** Lean proved the contracts of two compiled processes, showed where each deliberately broken chart fails, and proved a parent from its child's contract alone. An SMT solver (Z3) reading the same charts reached the same verdicts on every parent and single-process criterion we gave it, with no proof to write, and it prints the run that breaks the rule.

| use | recommendation |
| --- | --- |
| A formal check of acceptance criteria over data, on every route | **Adopt the check, with Z3**, the criteria written in CEL |
| Lean generated from the chart, as a second verification target | Keep for a narrow part: rules Z3 cannot state, and proofs about the method itself (the composition rule below) |
| Lean as the source of decision logic run by the engine | No |

What exists today misses real faults. Four faulty purchase-request models compile, and all 12 of their generated paths pass; Lean and Z3 catch all four.

## The questions

### 1. What does it add?

The validator, the layers and the generated paths check routes, single rules and sample data. None of them asks whether the *data* at an end agrees with the *approvals* given on the way, for every value and any number of rounds.

| candidate | result |
| --- | --- |
| A contract as a proposition, kept on every route | Works. s1: four criteria; s8: four for the parent, one for the child |
| An invariant over data (no large order without finance) | Works, and is the main gain: 5 faults of this kind tried, 5 caught |
| Loops | At most two rounds of email changes: proved. A purchase request need not terminate (the manager may ask for ever); what holds, and is proved in Lean, is that an end can be reached from every state |
| A parent proved from its child's contract only | Works, in Lean and in Z3 |
| Decision logic written in Lean | Little to gain: these rules are comparisons, and CEL says them in one line |

### 2. Which form fits?

- **(a) Generated from the chart, for verification: yes, this is the form.** `gen.ts` writes one constructor per way out of a leaf. Nobody maintains a second copy of the process.
- **(b) The source of the logic: no.** See "Running Lean code".
- **(c) A model writes statements and proofs, Lean checks them: works, as part of (a).** All statements and proofs here were written by a language model, and Lean accepts or refuses each. The statement is the risk: Lean cannot tell whether it says what the source meant, so a person must read it.
- **(d) None:** right for a process whose criteria are only "this person decided".

### 3. What does it cost?

| | Lean 4.32.0 | Z3 5.5.0 (`z3-solver`, npm) |
| --- | --- | --- |
| install | 533 MB download, 2.8 GB unpacked; no Mathlib needed | 39 MB of WebAssembly, installed in 1 s |
| s1, time to check | about 2 s | about 1 s |
| s8, time to check | about 9 s (parent and child) | about 2 s (parent only) |
| written by hand, s1 | 36 lines of statements, 68 of proof | 4 criteria in CEL |
| written by hand, s8 | 47 lines of statements, 203 of proof | 4 criteria in CEL, 2 lines of child contract |
| when the rule is broken | the unproved goal, named after the chart's step | the shortest run that breaks it, with amounts |
| after a chart change | the proof may need repair even when the rule still holds | nothing |

- **Proof effort:** the s1 inductive step passed at the first attempt; the base case and the "can end" theorem took a fix each. In the s8 parent, 59 of 64 steps closed without help and 5 needed an argument. The child took four builds, mostly over string concatenation. The prototype took under an hour of one session; its token cost was not measured.
- **How well a model writes it:** well on these two. They are small and their invariants short. Published results vary with method: the first [Verina](https://arxiv.org/html/2505.23135v2) report gives 3.6% of proofs, a [later draft](https://cs.stanford.edu/people/brando9/professional_documents/papers/NeurIPS_2026_VeriBench.pdf) reports far better results on another benchmark once the compiler's errors are fed back.
- **Who can read it:** `s1/Contract.lean` can be followed with its comments. A proof cannot, and need not be. A failed proof can be read by someone who knows the chart: `case Amount_small`, then a goal that says finance approved. It does not say whether the rule is false or the proof too weak. The run Z3 prints needs no explanation.

### 4. Cheaper alternatives

| tool | for this job |
| --- | --- |
| **Z3 over the CEL rules** (tried) | **Fits best.** Any amount, any number of rounds, no invariant to write, runs from Node |
| Exhaustive checking of the chart with sample values (not tried) | Cheapest, no dependency, and could use the engine's own `evaluateTable`, so nothing is translated. Covers only the values chosen: thresholds need values on both sides |
| TLA+, Quint, Alloy (not tried) | Good at interleavings (children at work, cancels, timers). A second language, and bounded data in their usual checkers. Consider them for the engine's protocol, not for each process |
| Dafny (not tried) | Verified code with a solver behind it and a JavaScript back end: a better candidate than Lean if decision logic ever outgrows CEL |
| Lean (tried) | The strongest statements and the smallest trusted core; the most work |

The [Cedar](https://arxiv.org/pdf/2407.01688) policy language is a precedent for this split: users' policies go to an SMT solver, and Lean proves things about the language and its tools.

## Evidence

### The purchase request (s1)

Material: `evals/runs/c1/s1-purchase-request`. The r3 model named in the task has no `goal` or `acceptance`; c1 is the same process with them.

| criterion | proved |
| --- | --- |
| The manager approved the request as ordered, last edit included | yes |
| Above the threshold, finance approved the request as ordered | yes, for every amount and threshold |
| The order has an item, a purpose, an amount and a non-blank number | yes |
| A stopped request says who stopped it | yes |
| An end can be reached from every state | yes (Lean only) |

"As ordered" compares the data at the end with the data at the moment of approval.

| break | formalizer's own checks | Lean stops at | run printed by Z3 |
| --- | --- | --- | --- |
| `large-to-order`: a large amount goes to the order | refused: nothing reaches Finance | `Amount_large` | 1001 → approved → ordered |
| `wrong-bound`: finance asked only 500 above the threshold | no new finding, 12 paths pass | `Amount_small` | 1001 → approved → ordered |
| `edit-goes-on`: an edited request skips the manager | **`check: ok`**, 12 paths pass | `Edit_edited` | sent back → edited → ordered |
| `price-at-order`: the buyer enters the final price | no new finding, 12 paths pass | `Order_ordered` | approved at 1000 → ordered at 1001 |
| `first-amount`: the rule reads the amount as first filled in | no new finding, 12 paths pass | `Amount_small` | 0.01 → edited to 1001 → ordered |

- "No new finding": the unbroken c1 model already has one finding (`cover:PurchaseRequest/Edit`), and these have the same one.
- The run for `wrong-bound` was replayed on the real engine: 1001 euros ends `ordered` with no finance step.
- The formalizer's contract review, done by a language model, was **not** run on the broken models. It might catch some of them.

### Onboarding and its child (s8)

`s8/Contract.lean` holds TeamPart's promise: `confirmed` leaves a non-blank confirmation file, `notConfirmed` leaves that file as it was, and no other team's files are touched. `Parent.lean` proves the parent from that promise and does not import TeamPart's chart in its argument; `Child.lean` proves TeamPart keeps it; `Whole.lean` joins them.

Proved of the parent: the email is written and sent only after all three teams confirmed; it has a desk number; a cancellation tells the teams when any had confirmed; at most two rounds of changes.

| break | parent | child |
| --- | --- | --- |
| parent goes on whichever way the teams ended | fails | holds |
| parent allows a third round | fails | holds |
| a late team is taken for a confirmed one | **still holds** | fails, at `PrepareDeskLate_timeUp` |

The last row is the point of contracts: the fault is found in the child, and the parent needs no second look.

### Running Lean code (`Decide.lean`)

| target | state |
| --- | --- |
| Native, through C | Lean's own route; needs its runtime. Usable from Node as an addon or a process (not tried) |
| WebAssembly, numbers only | **Tried:** two functions, compiled with clang against stub headers, give a 268-byte module with no imports; it runs in Node. With no imports or threads it should load in a browser or a Cloudflare worker (not tried) |
| WebAssembly, with strings | **Tried:** one `trim` already needs 7 functions of Lean's runtime, so the runtime must be ported |
| Official WebAssembly build | Present in the v4.15.0 release, absent from v4.20.0 and v4.32.0 |
| Community tools | [lasm](https://ecosistemastartup.com/lasm-compila-lean-4-a-webassembly-para-node-y-edge/) and [LeanExe](https://awesome.ecosyste.ms/projects/github.com/jsmorph/leanexe) claim Node and edge targets; known from third-party pages only |

The checker itself belongs in the build, not where a process runs. `z3-solver` needs threads (`SharedArrayBuffer`), so a browser page needs special headers, and a Cloudflare worker is not a place for it.

## What the proofs rest on

A proof is about the translation, not about the engine. These are the gaps:

- **The translation.** `ir.ts` flattens the chart and reads CEL with the engine's parser; `gen.ts` and `smt.ts` each write it out. The Z3 side was compared with the engine's `evaluateTable` on 1680 random cases: 1272 events sent were all allowed, 2097 others refused, 0 disagreements. The Lean side was not compared this way; it shares `ir.ts` and gives the same verdicts on all breaks. The comparison leaves out hierarchy and spawning leaves.
- **Answers obey their form's schema.** The engine checks this (`src/core/forms.ts`).
- **Dates and regular expressions are left open:** they may give anything. A proof still holds, but a true rule that depends on them cannot be proved and Z3 may raise a false alarm.
- **Amounts are exact numbers,** not floating point. For comparisons this makes no difference.
- **Children:** the parent's proof assumes that the engine starts a child for each team without a confirmation, and that the table sees all of them. `Whole.lean` covers children that all ended, their writes in any order; for one still at work or withdrawn, the parent assumes its confirmation file is either untouched or valid.
- **`trim`:** the child's proof assumes three facts about it, stated in `Child.lean`.
- **Not modelled:** time, an engine failure or a cancel from outside, files private to a process, `reask` (it changes no cell).

Nothing is left unproved (`sorry`); the theorems use Lean's standard axioms only.

**A trap in `z3-solver`:** its `eval_smtlib2_string` sometimes parsed a corrupted text and gave wrong results in our comparison. `smt.ts` parses with a synchronous call and stops on any answer but `sat` or `unsat`; the disagreements then went away in five runs out of five.

## Next step

Take `ir.ts` and `smt.ts` as the start of a layer 3 in the formalizer: let a criterion carry an optional `holds` (and `when`) in CEL beside its sentence, prove it with Z3, and hand a failing run to the writer as a finding, or as a generated path. Measure first, on the eight r3 processes, how many criteria can be stated this way and how often it raises a false alarm. Lean is not needed for that.

## Reproduce

```sh
W=<an empty folder>
# the installer's hosts were refused here; the GitHub release is the same toolchain (tar needs zstd)
curl -L https://github.com/leanprover/lean4/releases/download/v4.32.0/lean-4.32.0-linux.tar.zst | tar --zstd -x -C "$W"
mkdir "$W/z3" && (cd "$W/z3" && npm init -y && npm i z3-solver@5.5.0 --ignore-scripts)
pnpm install                       # the engine's CEL parser
cd packages/fsm.process/docs/from-description-to-run/lean
LEAN=$W/lean-4.32.0-linux/bin/lean Z3_FROM=$W/z3/package.json ./run.sh "$W/out"            # under a minute
LEAN=… Z3_FROM=… CHECKS=1 ./run.sh "$W/out"          # also the formalizer's own checks on the broken models
```

Node 22 or later. The generated Lean is in `$W/out/<name>/lean/`. For `Decide.lean`: `lean -c Decide.c Decide.lean`, then `clang --target=wasm32 -O2 -nostdlib -DNDEBUG -I<stub headers> -I<toolchain>/include -Wl,--no-entry -Wl,--export=needs_finance -Wl,--export=route -Wl,--gc-sections -Wl,--allow-undefined Decide.c -o decide.wasm` (the stubs declare `malloc`, `memcpy` and the like).

| file | what it is |
| --- | --- |
| `ir.ts` | a compiled chart as flat steps |
| `gen.ts`, `Fsm.lean` | the chart as Lean, and what every generated chart uses |
| `smt.ts` | the chart as Horn clauses for Z3; `--agree` compares the translation with the engine |
| `s1/`, `s8/` | contracts, proofs, the same criteria in CEL (`criteria.json`), the broken models |
| `break-chart.ts`, `run.sh` | breaks made in a compiled chart; everything above in one run |
