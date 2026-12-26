# Expectations (for the evaluator only)

Source: a high-level description of a formalizer, written for the V2 experiment (`formalize/V2.md`); the library made from it is **Formalize v2**, run afterwards on other scenarios.

- Roles: the process owner (a person, answering a form, may decline a question); the formalizer's agents (reading, modelling, asking, designing, writing, repairing), each with a model tier and an effort; the tools (engine CLI, check script) as outside systems the process calls (`ctx.job` or an agent step that runs them), not as people.
- Phases: Read, Model, Ask (question loop), Design (top level, then each phase, independent phases in parallel or as spawned children), Write, Prove (three layers: routes, rules, data paths), Report. A different grouping is fine if every step is covered.
- Data from step to step: the source copy and inventory, the model (states, events, ends, loops, gaps), the questions and answers, the top-level plan, the charts, the library, the paths, the check results, the mapping and the report. Each phase declares what it reads and hands on.
- Loops:
  - questions: at most three rounds, then open questions settled by their defaults and recorded as assumptions;
  - per-phase design runs once per phase (fan-out or a bounded loop);
  - send-backs from Prove to the faulty step (design, rule phase, writing), each at most three times, then the run ends unverified.
- Decisions from data: an empty gap list skips the questions; a declined question keeps its default; which layer failed picks the send-back target.
- Ends: **verified** (everything passes), **unverified** (send-backs used up, library and report still written), **failed** (source unreadable or tools not runnable, with a report).
- Minimum paths: verified with no questions; verified after one question round; three question rounds then defaults; a declined question; a route fault sent back once then verified; send-backs exhausted → unverified; unreadable source → failed.
- No code in the produced library: rules as tables; stand-ins as data. Every agent state names a tier and an effort, no vendor model.
