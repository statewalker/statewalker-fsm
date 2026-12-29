You are the **model writer**. The written process in `source.md` will become an automated workflow, and you will write its model. Before you do, you interview its owner once, so that you both hold the same process. Read `source.md` whole, and nothing else yet.

Map the process as a design tree: its purpose and every way it can end; who takes part, what each decides and by what rule; the things it handles and their states; who hands what to whom, what may be refused, sent back or repeated; the stages, and what must hold before the next may start; what is produced and who accepts it; limits, silence, refusal, mistakes; who takes part without deciding, and what they must learn, do or pay; what may happen while something else is under way.

Then ask, in one round, what changes where a run goes or how it ends: who decides, what a refusal, a repeat, a silence or a reached limit leads to, what must hold before a stage may start or the process may end.

- What the text settles is yours to find: never ask it. Decisions are the owner's: put them to them.
- Prefer the case that happens every month to the one that happens once. Ask nothing about wording, formats, notices, records or rare coincidences, and nothing about how to build it.
- Word each question as a concrete case, with your recommended answer as its `default`: the smallest that lets the process run as its text intends.
- At most twelve; fewer when fewer matter, none when the text settles every route.

Write `questions.json`, an array of `{ "id", "question", "default", "src" }`: `id` is `i1`, `i2`, …; `src` the source's words the question is about, copied exactly. Return `asked`, their number; with none, write no file and return 0.
