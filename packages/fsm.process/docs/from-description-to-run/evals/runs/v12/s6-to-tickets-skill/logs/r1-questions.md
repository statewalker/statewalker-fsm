┌─ root/OwnerForm/1/answers
▌ 13 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-works-frontier
  about: I53
  source: "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom."
  question: Who works the published tickets: an implementing agent after this run has ended, or this run's agent as a further stage after publishing?
  options: an implementing agent, outside this run / this run's agent, as a further stage of the run
  if unanswered: assume an implementing agent, outside this run
- id: data:feature-slug
  about: I46
  source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order (blockers first)"
  question: Nothing provides the feature slug used in the local ticket path. Where does it come from?
  options: the agent derives it from the plan or spec title / the user gives it at the start / the agent proposes it and the user confirms it with the breakdown
  if unanswered: assume the agent derives it from the plan or spec title
- id: outside:setup-config-location
  about: I9
  source: "`/setup-matt-pocock-skills`"
  question: Where does the run find the tracker and label configuration that the setup skill provides?
  options: in files in the repository, at a location a run parameter names / handed to the run as parameters (tracker kind, tracker doc, label names)
  if unanswered: assume in files in the repository, at a location a run parameter names
- id: outside:tracker-access
  about: I5
  source: "published to the configured tracker"
  question: How does the run reach a real issue tracker to read and publish issues?
  options: an agent uses the command-line tool the tracker doc names / the run writes the issues as files for a person or a later system to publish
  if unanswered: assume an agent uses the command-line tool the tracker doc names
- id: outside:codebase-access
  about: I17
  source: "the codebase"
  question: Which codebase does the run explore, and where do local ticket files go?
  options: a repository directory named by a run parameter, used for both / separate parameters for the code to explore and the folder for ticket files
  if unanswered: assume a repository directory named by a run parameter, used for both
- id: states:condition:ExploreCodebase
  about: ExploreCodebase
  source: "If you have not already explored the codebase" … "do so to understand the current state of the code" … "Look for opportunities to prefactor the code to make the implementation easier."
  question: What decides that the codebase has already been explored, so that the exploration is not done again?
  options: the agent judges it from the conversation context it was given / the user says so when starting the run / nothing: every run explores the codebase
  if unanswered: assume the agent judges it from the conversation context it was given
- id: states:bound:DraftTickets
  about: DraftTickets
  source: "Break a plan, spec, or the current conversation into a set of tracer-bullet tickets" … "Break the work into tracer bullet tickets." … "Give each ticket its blocking edges: the other tickets that must complete before it can start." … "Wide refactors are the exception to vertical slicing." … "sequence it as expand–contract" … "First expand: add the new form beside the old so nothing breaks." … "Then migrate the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand" … "Finally contract: delete the old form once no caller remains, in a ticket blocked by every migrate batch." … "When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there."
  question: How many times may the agent draft the breakdown before the work ends, when a migrate batch still has no ticket of its own or a ticket misses its title, what it delivers or its blocking edges?
  options: 3 / 5
  if unanswered: assume 3
- id: states:decline:ReviewBreakdown
  about: ReviewBreakdown
  source: "Present the proposed breakdown as a numbered list." … "Ask the user:" … "Does the granularity feel right? (too coarse / too fine)" … "Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?" … "Should any tickets be merged or split further?" … "Iterate until the user approves the breakdown."
  question: What happens when the user does not want to go on with the breakdown at all?
  options: the run ends as notApproved and nothing is published / there is no such way out: the user can only ask for changes or approve
  if unanswered: assume the run ends as notApproved and nothing is published
- id: states:frontier:I53
  about: I53
  source: "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom."
  question: Does this run also implement the published tickets, frontier first, or does it end once they are published?
  options: it ends once they are published; the frontier rule is for whoever picks the tickets up / it goes on to work the tickets, each once its blockers are all done
  if unanswered: assume it ends once they are published; the frontier rule is for whoever picks the tickets up
- id: gap:conflict:I22+I28
  about: I22, I28
  source: (the source says nothing of it)
  question: Which rule wins: Every slice is vertical, but a wide refactor is not forced into one: the exception (I28) wins for a wide refactor, which is sequenced as expand, migrate, contract.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I33+I35
  about: I33, I35
  source: (the source says nothing of it)
  question: Which rule wins: CI stays green batch to batch, but when the batches can't stay green alone green is promised only at the final integrate-and-verify ticket: the more specific I35 wins there.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I54+I51
  about: I54, I51
  source: (the source says nothing of it)
  question: Which rule wins: No parent issue is modified, yet each ticket is made a sub-issue of the source issue, which links it to that parent: the more specific I51 wins for the sub-issue link only; the parent is otherwise neither closed nor modified.?
  if unanswered: assume the more specific rule wins
- id: gap:conflict:I65+I66
  about: I65, I66
  source: (the source says nothing of it)
  question: Which rule wins: Tickets avoid code snippets, except a prototype's snippet that encodes a decision more precisely than prose can: the exception (I66) wins for it, trimmed to its decision-rich parts.?
  if unanswered: assume the more specific rule wins
answers*: []
