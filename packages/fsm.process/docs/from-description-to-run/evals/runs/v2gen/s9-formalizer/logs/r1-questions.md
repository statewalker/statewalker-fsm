┌─ root/OwnerForm/1/answers
▌ 15 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: data:work-folder
  about: I20
  source: "Copy the source into the work folder"
  question: Where does the work folder come from? It is not among what the formalizer is given.
  options: the formalizer creates a fresh work folder for each run / its path is given at the start / the target folder is used as the work folder
  if unanswered: assume the formalizer creates a fresh work folder for each run
- id: data:default-loop-limit
  about: I50
  source: "A loop in the source that has no limit gets one from the owner, or a default limit recorded as an assumption."
  question: What default limit does a loop get when neither the source nor the owner gives one?
  options: 3 / 2 / 5
  if unanswered: assume 3
- id: outside:engine-validate-build-step
  about: I6
  source: "the engine's command line (which validates, builds and runs a library)"
  question: The work is done only when the library validates and builds, but none of the numbered steps says when the formalizer does this. At which step does it validate and build the library?
  options: At the start of Prove, before the three layers / At the end of Write, before Prove / With the data paths, the last layer of Prove
  if unanswered: assume At the start of Prove, before the three layers
- id: states:decline-form:AnswerQuestions
  about: AnswerQuestions
  source: "They answer in a form: for each question they either state the fact, pick one of the options offered, or accept the suggested assumption." … "Send them in one form." … "When the answers come back"
  question: What happens when the process owner declines the whole form rather than single questions?
  options: Every question of the form counts as declined: its default is kept as an assumption and the work goes on / The work stops, with a report saying the owner declined
  if unanswered: assume Every question of the form counts as declined: its default is kept as an assumption and the work goes on
- id: states:contradiction:CheckAnswers
  about: CheckAnswers
  source: "They may also decline a question; the formalizer then keeps its suggested default and records it as an assumption." … "check that every question got one and that no answer contradicts the source"
  question: What happens to an answer that contradicts the source?
  options: The question counts as still open and goes into the next form; after the third round its default is kept / The owner's answer wins over the source, and the report notes the contradiction / The source wins, and the report notes the answer that was set aside
  if unanswered: assume The question counts as still open and goes into the next form; after the third round its default is kept
- id: states:condition:DrawTopLevel
  about: DrawTopLevel
  source: "First draw the top level: the process's main phases (at most about seven), with each phase's purpose, what it needs, what it hands on and how it can end."
  question: Is "at most about seven" phases a guide or a limit that is checked?
  options: A guide: a top level with more phases is accepted / A limit: a top level with more than seven phases is drawn again
  if unanswered: assume A guide: a top level with more phases is accepted
- id: states:fault:JoinPhases
  about: JoinPhases
  source: "join them into one chart and check that every event that leaves a phase is handled by its parent"
  question: Where does the work go when the join finds an event that leaves a phase and is not handled by its parent?
  options: The join is done again, mending the parent / Back to the phase the event leaves / Back to the top level
  if unanswered: assume The join is done again, mending the parent
- id: states:bound:JoinPhases
  about: JoinPhases
  source: "join them into one chart and check that every event that leaves a phase is handled by its parent"
  question: How many times in all may the phases be joined and checked before the work stops and the library is reported as unverified?
  options: 4 / 3 / 2
  if unanswered: assume 4
- id: states:validate:ProveDataPaths
  about: ProveDataPaths
  source: "Prove the library in three layers, cheapest first" … "Run every path end to end with the stand-ins through the engine and the check script, and confirm each one reaches its end with the data it should carry."
  question: When is it checked that the library validates and builds, and where does a failure go back to?
  options: With the data paths, when the engine is run; a failure goes back to the writing / Before the routes, as the first check of the proof; a failure goes back to the writing
  if unanswered: assume With the data paths, when the engine is run; a failure goes back to the writing
- id: states:tools:ProveDataPaths
  about: ProveDataPaths
  source: "Prove the library in three layers, cheapest first" … "Run every path end to end with the stand-ins through the engine and the check script, and confirm each one reaches its end with the data it should carry."
  question: When is it found out that the tools cannot be run?
  options: When the proof first calls them / At the start, together with reading the source
  if unanswered: assume When the proof first calls them
- id: states:route-fault:SendBackFault
  about: SendBackFault
  source: "When a check fails, the failure and its reason are sent back to the step that made the fault" … "a route fault to the design, a rule fault to the rule's phase, a data fault to the writing" … "Each step may be sent back at most three times; after that the formalizer stops and reports the library as unverified, with the failing checks."
  question: At which point of the design does the work start again after a route fault?
  options: At the top level, so the whole design step is gone through again / At the inside of the phase where the route breaks / At the join of the phases
  if unanswered: assume At the top level, so the whole design step is gone through again
- id: states:count:SendBackFault
  about: SendBackFault
  source: "When a check fails, the failure and its reason are sent back to the step that made the fault" … "a route fault to the design, a rule fault to the rule's phase, a data fault to the writing" … "Each step may be sent back at most three times; after that the formalizer stops and reports the library as unverified, with the failing checks."
  question: What has its own count of three send-backs?
  options: The design, each phase and the writing, each its own count / Each numbered step: the design (route and rule faults together) and the writing
  if unanswered: assume The design, each phase and the writing, each its own count
- id: states:unproven:ChooseEnd
  about: ChooseEnd
  source: "An owner answer that no path shows at work is a gap in the proof, and the report says so." … "The work is done when the library validates and builds, every path passes, every end and loop of the source is reached by some path, every owner answer is shown by a path, and the report is in the target folder."
  question: How does the work end when every check passes but an end, a loop or an owner answer is shown by no path?
  options: Unverified, and the report names what no path shows / Verified, and the report names what no path shows / It goes back to the writing for the missing path, as a data fault does
  if unanswered: assume Unverified, and the report names what no path shows
- id: gap:conflict:I33+I34
  about: I33, I34
  source: (the source says nothing of it)
  question: Which rule wins: "for each phase in turn" against "designed at the same time": the more specific I34 wins for phases that do not depend on each other; the others are drawn in turn.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I51+I55
  about: I51, I55
  source: (the source says nothing of it)
  question: Which rule wins: An owner answer no path shows is only reported (I51), yet the work is done only when every owner answer is shown by a path (I55): I55 is the more specific on the end, so such a run does not end verified; asked in states:unproven:ChooseEnd.?
  if unanswered: assume the more specific rule wins
answers*: []
