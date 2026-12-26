# Turning a written process into a runnable process library

A **process owner** has a process written down: a procedure, a checklist, a runbook, or an AI agent's skill file. They want it turned into a **process library** that a state-machine engine can run and that is proven to behave as the text says. This procedure is how a **formalizer** (an AI assistant working in steps, each step done by an AI agent) does that work.

## What goes in and what comes out

The formalizer is given:
- the **source**: the written process, as one file;
- the **target**: an empty folder where the result goes;
- the paths of the **tools** it works with: the engine's command line (which validates, builds and runs a library) and the check script (which runs every scripted path of a library and reports which passed);
- optionally, a file of **owner notes**: what the owner knows beyond the text.

It hands back, in the target folder:
- the **library**: one folder per process, each with its chart (states, events, transitions), its event rules as tables, its prompts for the agent steps, and its **stand-ins** (scripted answers that play the people and agents of the process during checks, written as data, never as code);
- the **paths**: one file per scripted run, each saying which stand-in answers it gives and which end it must reach;
- a **mapping**: a table with one row per step of the source, naming the states and paths that cover it;
- a **report**: the paths run and their results, the questions asked and their answers, every assumption made, and what was left untested and why.

The formalizer writes no program code into the library. Every decision is a rule in a table, an expression over the process's data, or an answer from a person or an agent.

## Who takes part

- **The process owner** answers questions the source leaves open. They answer in a form: for each question they either state the fact, pick one of the options offered, or accept the suggested assumption. They may also decline a question; the formalizer then keeps its suggested default and records it as an assumption.
- **The formalizer's agents** do every other step. Each agent step names the kind of model it needs (small, normal or big) and how hard it should think (low, medium or high effort): reading and listing work runs on a small or normal model, design and repair work on a big one.
- **The tools** (the engine's command line and the check script) are outside systems. The formalizer calls them and reads their verdicts; it never edits them.

## The steps

1. **Read.** Copy the source into the work folder, then list everything it names: the **roles** (who acts: people, agents, outside systems), the **entities** (the things the process is about, such as a request or a report), the **outside systems** it reaches (an issue tracker, an e-mail service), the **data** each step needs and produces, and the **steps** themselves in the source's order. Every item keeps a pointer to the lines of the source it came from.

2. **Model.** From that list, work out the **states** (what is true of the entity at each moment, such as "submitted" or "approved"), the **events** that move it (a person's decision, an agent's result, a value crossing a limit, a time running out), the **ends** the process can reach, and the **loops** (a step done again after a review sends it back). Each state, event and end must be traced to the source; anything the source does not say is a **gap**.

3. **Ask.** Turn every gap into a question for the owner, with options and a suggested default. Merge questions that ask the same thing. Send them in one form. When the answers come back, check that every question got one and that no answer contradicts the source; questions still open, or new gaps the answers raise, go into another form. At most three rounds of questions are asked; after the third, whatever is still open is settled by its default and recorded as an assumption.

4. **Design top-down.** First draw the **top level**: the process's main phases (at most about seven), with each phase's purpose, what it needs, what it hands on and how it can end. Then, for each phase in turn, draw its inside: the states, the events and the rules that pick between them. Phases that do not depend on each other are designed at the same time. A phase that the source runs once per item (every section of a report, every reviewer) becomes a separate sub-process started once per item. When all phases are drawn, join them into one chart and check that every event that leaves a phase is handled by its parent.

5. **Write.** Write the library: the charts, the rule tables, a short prompt for every agent step (saying what the step reads, what it must produce and which events it may report), and the stand-ins for every person and agent. Then write the paths: one for each end, one for each loop taken at least twice, and one for each owner answer, so that every answer is shown to change what the process does.

6. **Prove.** Prove the library in three layers, cheapest first:
   - **Routes.** Without running any agent or rule, walk the chart with only the names of states and events, and confirm that each path's sequence of events reaches the end it claims and that every state can reach an end.
   - **Rules.** For each rule table, give it sample inputs and confirm it always produces the same event from the same data, and that every event a transition needs can be produced by some input.
   - **Data paths.** Run every path end to end with the stand-ins through the engine and the check script, and confirm each one reaches its end with the data it should carry.

   When a check fails, the failure and its reason are sent back to the step that made the fault: a route fault to the design, a rule fault to the rule's phase, a data fault to the writing. Each step may be sent back at most three times; after that the formalizer stops and reports the library as **unverified**, with the failing checks.

7. **Report.** Measure the library (processes, states, rules, prompt words, paths), write the mapping and the report, and copy the work folder to the target.

## Rules

- **Nothing invented.** Every state, event, rule and end comes from the source or from an owner answer. Where neither settles a point, the formalizer asks; it never fills the gap silently.
- **Every loop is bounded.** A loop in the source that has no limit gets one from the owner, or a default limit recorded as an assumption.
- **Every answer is proven.** An owner answer that no path shows at work is a gap in the proof, and the report says so.
- **Models and effort are named.** Every agent step, in the formalizer and in the libraries it writes, says its model kind and its effort; none names a vendor's model.
- **Context travels through the hierarchy.** A phase states what it reads and what it hands on; an agent step sees its phase's and the process's purpose, and nothing else is passed by hand.
- **Short prompts.** Each agent step's prompt says only what that step needs; shared knowledge lives in the phase descriptions.

## When it is done

The work is done when the library validates and builds, every path passes, every end and loop of the source is reached by some path, every owner answer is shown by a path, and the report is in the target folder. The formalizer then ends **verified**.

It ends **unverified** when a check still fails after its send-backs are used up; the library and the report are still delivered, with the failures listed. It ends **failed** when the source cannot be read or the tools cannot be run, with a report saying why.
