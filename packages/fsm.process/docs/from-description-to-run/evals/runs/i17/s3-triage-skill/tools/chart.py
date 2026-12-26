# Writes processes/Triage/process.fsm.json (kept as a generator so the long chart stays readable).
import json, os
def V(*names, opt=()):
    return [{"name": n} for n in names] + [{"name": n, "required": False} for n in opt]
def F(*paths, opt=()):
    return [{"path": p} for p in paths] + [{"path": p, "required": False} for p in opt]
def io(vars=(), vopt=(), files=(), fopt=()):
    d = {}
    if files or fopt: d["files"] = F(*files, opt=fopt)
    if vars or vopt: d["variables"] = V(*vars, opt=vopt)
    return d
def leaf(key, desc, outcome, events, inputs=None, outputs=None, roles=None, **kw):
    s = {"key": key}
    if roles: s["roles"] = roles
    s["description"] = desc; s["outcome"] = outcome
    for k in ("agent", "asks", "timeout", "spawns"):
        if k in kw: s[k] = kw[k]
    if inputs: s["inputs"] = inputs
    s["events"] = events
    if outputs: s["outputs"] = outputs
    return s
M = ["maintainer"]; T = ["triager"]
STATES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"]
CATS = ["bug", "enhancement"]
REV = {"revise": "The check found the {w} breaking its format and sent it back.", "checkFailed": "The check found the {w} breaking its format a third time."}
def rev(w): return {k: v.format(w=w) for k, v in REV.items()}
def agent_tr(key, ok_to, ok="", extra=()):
    return [[key, ok, ok_to], [key, "revise", key], [key, "checkFailed", ""], [key, "failed", ""], *extra]

survey = {
  "key": "Survey", "roles": M + T,
  "description": "Show the maintainer the items needing attention (or ready for agents) and let them pick one.",
  "outcome": "buckets.md lists the asked buckets oldest first with counts and a one-line summary per item; the maintainer picked a listed item (item), or picked none.",
  "transitions": [["", "*", "Query"], *agent_tr("Query", "Any", "listed"),
    ["Any", "some", "Pick"], ["Any", "empty", "Shown"],
    ["Pick", "picked", ""], ["Pick", "unlisted", "Pick"], ["Pick", "decline", "Shown"], ["Shown", "shown", ""]],
  "states": [
    leaf("Query", "Query the tracker and list the buckets the request asks for, oldest first.",
      "buckets.md has a heading per bucket with its count (attention: Unlabeled, needs-triage, needs-info with reporter activity; ready: ready-for-agent), one line per item `- #<n> [issue|PR] <title>: <summary>` (tags when PRs are in scope, external PRs only); candidates lists those numbers in order.",
      {"listed": "The triager's buckets passed the check.", **rev("buckets")}, roles=T,
      agent={"tools": ["read_data", "Bash", "Read", "Write"]},
      inputs=io(["mode", "tracker", "labels", "prsInScope", "collaborators"]),
      outputs={"files": [{"path": "buckets.md", "description": "The buckets, as described in the outcome."}], "variables": [{"name": "candidates", "description": "The listed item numbers, in the order shown."}]}),
    leaf("Any", "Route by the list: pick only when it holds an item.", "candidateList holds at least one number, or none.",
      {"some": "The check found at least one listed item.", "empty": "The check found no listed item."},
      inputs=io(["candidateList"]), outputs=io(vopt=["route"])),
    leaf("Pick", "Ask the maintainer which listed item to triage.", "item is one of candidateList; or the maintainer picked none.",
      {"picked": "The maintainer picked a listed item.", "unlisted": "The maintainer named an item that is not listed.", "decline": "The maintainer declined to pick an item."},
      roles=M, inputs=io(["candidateList"], ["note"], files=["buckets.md"]), outputs=io(vopt=["item", "flow", "note", "status"]),
      asks={"pick": {"kind": "questions", "addressee": {"roles": M}, "message": "Which item do you want to triage?",
        "schema": {"type": "object", "properties": {"item": {"type": "string", "minLength": 1, "description": "The item's number, e.g. 42"}}, "required": ["item"]}}}),
    leaf("Shown", "End the survey: the list was shown.", "The maintainer saw the list and picked no item.", {"shown": "The check found the list shown and no item picked."}),
  ]}

assess = {
  "key": "Assess", "roles": M + T,
  "description": "Triage one issue or PR: gather context, recommend, take the maintainer's direction, verify the claim and grill it when needed.",
  "outcome": "category, target (and wontfixReason for wontfix) are the maintainer's direction; context.md, recommendation.md and verification.md are written; grilling.md when the request needed grilling; or the maintainer declined, or the item is a PR while PRs are no request surface.",
  "transitions": [["", "*", "Gather"], *agent_tr("Gather", "Roles", "gathered", [["Gather", "notTriageWork", ""]]),
    ["Roles", "single", "Recommend"], ["Roles", "conflict", "Conflict"],
    ["Conflict", "resolved", "Recommend"], ["Conflict", "decline", ""],
    *agent_tr("Recommend", "Direction", "recommended"),
    ["Direction", "directed", "UnusualDirection"], ["Direction", "unusable", "Direction"], ["Direction", "decline", ""],
    ["UnusualDirection", "usual", "Verify"], ["UnusualDirection", "unusual", "FlagDirection"],
    ["FlagDirection", "confirmed", "UnusualDirection"], ["FlagDirection", "sendBack", "Direction"], ["FlagDirection", "decline", ""],
    *agent_tr("Verify", "GrillGate", "verified"),
    ["GrillGate", "grill", "Grill"], ["GrillGate", "skip", "Assessed"],
    *agent_tr("Grill", "Assessed", "grilled"),
    ["Assessed", "assessed", ""]],
  "states": [
    leaf("Gather", "Read the item in full, parse prior triage notes, explore the codebase, and run the redundancy and prior-rejection checks.",
      "context.md has the sections Item, Prior triage notes, Codebase, Redundancy check (naming where it looked) and Prior rejections; kind is issue or pr; stateRoles and categoryRoles list the canonical roles the item carries; implementedAt names where the requested behaviour already lives, or is empty; priorRejection names a resembling .out-of-scope/ file, or is empty; priorNotes and reporterReplied say whether triage notes exist and the reporter answered since.",
      {"gathered": "The triager's context passed the check.", "notTriageWork": "The check found the item is a PR while PRs are no request surface.", **rev("context")}, roles=T,
      agent={"tools": ["read_data", "Bash", "Read", "Write"]},
      inputs=io(["item", "tracker", "repo", "labels", "prsInScope"]),
      outputs={"files": [{"path": "context.md"}], "variables": [{"name": n} for n in ["kind", "stateRoles", "categoryRoles", "implementedAt", "priorRejection", "priorNotes", "reporterReplied"]]}),
    leaf("Roles", "Route by the item's state roles: ask the maintainer when they conflict.", "stateList holds more than one state role (conflict), or at most one (currentState is it, or unlabeled).",
      {"single": "The check found at most one state role.", "conflict": "The check found more than one state role."},
      inputs=io(["stateList"]), outputs=io(vopt=["currentState", "route"])),
    leaf("Conflict", "Flag the conflicting state roles and ask the maintainer which one stands.", "currentState is the state role the maintainer chose; or they declined.",
      {"resolved": "The maintainer chose the state role that stands.", "decline": "The maintainer declined the form."},
      roles=M, inputs=io(["item", "stateList"]), outputs=io(vopt=["currentState", "status"]),
      asks={"conflict": {"kind": "questions", "addressee": {"roles": M}, "message": "The item carries conflicting state roles. Which one stands?",
        "schema": {"type": "object", "properties": {"state": {"type": "string", "enum": STATES}}, "required": ["state"]}}}),
    leaf("Recommend", "Recommend a category and a state with reasoning and a brief codebase summary.",
      "recommendation.md has the lines Category: <bug|enhancement>, State: <state role>, Already implemented: <yes|no> (yes exactly when implementedAt is set), and the sections Reasoning and Codebase; recCategory and recState hold the same values; recReason is implemented or rejected for wontfix; needsGrilling says whether the request needs fleshing out.",
      {"recommended": "The triager's recommendation passed the check.", **rev("recommendation")}, roles=T,
      agent={"tools": ["read_data", "Read", "Write"]},
      inputs=io(["item", "itemType", "currentState", "implementedAt", "priorRejection"], files=["context.md"]),
      outputs={"files": [{"path": "recommendation.md"}], "variables": [{"name": "recCategory"}, {"name": "recState"}, {"name": "recReason", "required": False}, {"name": "needsGrilling"}]}),
    leaf("Direction", "Show the maintainer the recommendation and wait for their direction.", "category and target are the maintainer's choice; wontfixReason is implemented or rejected when target is wontfix; or the maintainer declined.",
      {"directed": "The maintainer gave a category and a state.", "unusable": "The maintainer chose wontfix without a usable reason.", "decline": "The maintainer declined the form."},
      roles=M, inputs=io(["item", "recCategory", "recState", "implementedAt"], ["recReason", "category", "target", "wontfixReason", "note"], files=["recommendation.md"]),
      outputs=io(vopt=["category", "target", "wontfixReason", "note", "status"]),
      asks={"direction": {"kind": "questions", "addressee": {"roles": M}, "message": "Category and state for this item? For wontfix, say why.",
        "schema": {"type": "object", "properties": {"category": {"type": "string", "enum": CATS}, "state": {"type": "string", "enum": STATES},
          "wontfixReason": {"type": "string", "enum": ["implemented", "rejected"]}}, "required": ["category", "state"]}}}),
    leaf("UnusualDirection", "Route by the transition: flag one that looks unusual.", "The move from currentState to target is a usual one (or the maintainer confirmed it), or unusualWhy says why it looks unusual.",
      {"usual": "The check found the transition usual or confirmed.", "unusual": "The check found the transition unusual."},
      inputs=io(["target", "currentState"], ["reporterReplied", "unusualOk", "flow"]), outputs=io(vopt=["unusualWhy", "route"])),
    leaf("FlagDirection", "Flag the unusual transition and ask the maintainer before proceeding.", "unusualOk names the confirmed transition; or the maintainer sent it back with a reason, or declined.",
      {"confirmed": "The maintainer confirmed the unusual transition.", "sendBack": "The maintainer did not confirm the transition and asked for another direction.", "decline": "The maintainer declined the form."},
      roles=M, inputs=io(["item", "target", "currentState", "unusualWhy"]), outputs=io(vopt=["unusualOk", "status"]),
      asks={"unusual": {"kind": "approval", "addressee": {"roles": M}, "message": "This transition looks unusual. Proceed?"}}),
    leaf("Verify", "Check that the claim holds up: reproduce a bug, confirm a PR's diff does what it claims.",
      "verification.md has a heading Verification and a line Result: <confirmed|failed|insufficient|notApplicable>; verdict holds the same word (notApplicable only for an enhancement issue); codePath names the code path when confirmed.",
      {"verified": "The triager's verification passed the check.", **rev("verification")}, roles=T,
      agent={"tools": ["read_data", "Bash", "Read", "Write"]},
      inputs=io(["item", "itemType", "category", "target", "tracker", "repo"], files=["context.md"]),
      outputs={"files": [{"path": "verification.md"}], "variables": [{"name": "verdict"}, {"name": "codePath", "required": False}]}),
    leaf("GrillGate", "Route by need: grill the request when it needs fleshing out and will not be closed.", "needsGrilling is true and target is not wontfix (grill), or not.",
      {"grill": "The check found the request needs grilling.", "skip": "The check found no grilling needed."},
      inputs=io(["needsGrilling", "target"]), outputs=io(vopt=["route"])),
    leaf("Grill", "Grill the request into shape with the maintainer, a round of questions at a time, sharpening domain terms.",
      "grilling.md has a section Decisions with one bullet per decision that landed (and ADR notes when an ADR changes); GLOSSARY.md holds the sharpened terms when one changed.",
      {"grilled": "The triager's grilling record passed the check.", **rev("grilling record")}, roles=T,
      agent={"tools": ["read_data", "Read", "Write", "Skill", "ask"]},
      inputs=io(["item", "category", "target", "repo"], files=["context.md", "recommendation.md", "verification.md"]),
      outputs={"files": [{"path": "grilling.md"}, {"path": "GLOSSARY.md", "required": False}]}),
    leaf("Assessed", "End the assessment and go on to apply the outcome.", "The item has the maintainer's direction and its checks.", {"assessed": "The check found the assessment complete."}),
  ]}

override = {
  "key": "Override", "roles": M + T,
  "description": "Apply the maintainer's state override: read the item, flag an unusual move, offer a brief for ready-for-agent, and confirm the plan.",
  "outcome": "The maintainer confirmed the plan (target, category, whether an agent brief is written); or declined it, or did not confirm an unusual move.",
  "transitions": [["", "*", "ReadItem"], *agent_tr("ReadItem", "UnusualOverride", "read"),
    ["UnusualOverride", "usual", "BriefGate"], ["UnusualOverride", "unusual", "FlagOverride"],
    ["FlagOverride", "confirmed", "UnusualOverride"], ["FlagOverride", "decline", ""],
    ["BriefGate", "toAgent", "AskBrief"], ["BriefGate", "other", "Confirm"],
    ["AskBrief", "wanted", "Confirm"], ["AskBrief", "notWanted", "Confirm"],
    ["Confirm", "confirmed", ""], ["Confirm", "decline", ""]],
  "states": [
    leaf("ReadItem", "Read the item's kind, title and current roles from the tracker.",
      "itemKind is issue or pr; itemStateRoles and itemCategoryRoles list the canonical roles it carries; itemTitle is its title.",
      {"read": "The triager's reading passed the check.", **rev("reading")}, roles=T,
      agent={"tools": ["read_data", "Bash"]}, inputs=io(["item", "tracker", "labels"]),
      outputs={"variables": [{"name": n} for n in ["itemKind", "itemStateRoles", "itemCategoryRoles", "itemTitle"]]}),
    leaf("UnusualOverride", "Route by the override: flag a move that looks unusual.", "The move from currentState to target is a usual one (or the maintainer confirmed it), or unusualWhy says why it looks unusual.",
      {"usual": "The check found the override usual or confirmed.", "unusual": "The check found the override unusual."},
      inputs=io(["target", "currentState"], ["unusualOk", "flow"]), outputs=io(vopt=["unusualWhy", "route"])),
    leaf("FlagOverride", "Flag the unusual override and ask the maintainer before proceeding.", "unusualOk names the confirmed move; or the maintainer did not confirm it.",
      {"confirmed": "The maintainer confirmed the unusual override.", "decline": "The maintainer did not confirm the override."},
      roles=M, inputs=io(["item", "target", "currentState", "unusualWhy"]), outputs=io(vopt=["unusualOk", "status"]),
      asks={"unusualOverride": {"kind": "approval", "addressee": {"roles": M}, "message": "This override looks unusual. Proceed?"}}),
    leaf("BriefGate", "Route by target: offer an agent brief when moving to ready-for-agent.", "target is ready-for-agent (toAgent), or another state (briefWanted false).",
      {"toAgent": "The check found the target ready-for-agent.", "other": "The check found another target."},
      inputs=io(["target"]), outputs=io(vopt=["briefWanted", "route"])),
    leaf("AskBrief", "Ask the maintainer whether they want an agent brief written.", "briefWanted says whether the maintainer wants a brief.",
      {"wanted": "The maintainer asked for an agent brief.", "notWanted": "The maintainer did not ask for an agent brief."},
      roles=M, inputs=io(["item"]), outputs=io(vopt=["briefWanted", "briefDeclined"]),
      asks={"brief": {"kind": "questions", "addressee": {"roles": M}, "message": "Moving to ready-for-agent without a grilling session. Write an agent brief?",
        "schema": {"type": "object", "properties": {"writeBrief": {"type": "boolean"}}, "required": ["writeBrief"]}}}),
    leaf("Confirm", "Confirm with the maintainer what is about to happen: role changes, comment, close.", "category is the maintainer's; the maintainer confirmed the plan; or declined it.",
      {"confirmed": "The maintainer confirmed the plan.", "decline": "The maintainer did not confirm the plan."},
      roles=M, inputs=io(["item", "target", "currentState"], ["currentCategory", "briefWanted", "itemTitle"]), outputs=io(vopt=["category", "wontfixReason", "status"]),
      asks={"confirm": {"kind": "questions", "addressee": {"roles": M}, "message": "Apply this plan?",
        "schema": {"type": "object", "properties": {"category": {"type": "string", "enum": CATS}, "apply": {"type": "boolean"}}, "required": ["category", "apply"]}}}),
  ]}

apply_ = {
  "key": "Apply", "roles": T,
  "description": "Apply the outcome on the tracker: draft the comment the state needs, record a rejection, set the roles, post, close.",
  "outcome": "The tracker shows the item with exactly the mapped category and target labels, the drafted comment posted (it starts with the disclaimer), and closed when target is wontfix; a rejected enhancement has its .out-of-scope/ entry.",
  "transitions": [["", "*", "CommentGate"], ["CommentGate", "comment", "Draft"], ["CommentGate", "noComment", "Post"],
    *agent_tr("Draft", "Record", "drafted"), ["Record", "recorded", "Post"],
    ["Post", "posted", ""], ["Post", "recheck", "Post"], ["Post", "checkFailed", ""], ["Post", "failed", ""]],
  "states": [
    leaf("CommentGate", "Route by flow: a triage always drafts; an override only when the maintainer wants a brief.", "flow is triage or briefWanted is true (comment), or not.",
      {"comment": "The check found a comment to draft.", "noComment": "The check found no comment to draft."},
      inputs=io(["flow"], ["briefWanted"]), outputs=io(vopt=["route"])),
    leaf("Draft", "Draft the comment the target state needs (agent brief, human brief, triage notes, wontfix explanation, optional progress note).",
      "comment.md starts with the disclaimer line and holds the target's structure (brief sections; Why a human; the Triage Notes template; for already implemented the path implementedAt; for a rejected enhancement a link to .out-of-scope/<slug>.md); commented says whether comment.md was written (only needs-triage may go without); outOfScopeEntry holds { slug, body } only for a rejected enhancement.",
      {"drafted": "The triager's comment passed the check.", **rev("comment")}, roles=T,
      agent={"tools": ["read_data", "Read", "Write"]},
      inputs=io(["item", "itemType", "category", "target", "flow", "tracker", "briefGuide", "outOfScopeGuide", "repo"], ["wontfixReason", "implementedAt", "priorRejection", "verdict", "codePath"],
        fopt=["context.md", "recommendation.md", "verification.md", "grilling.md"]),
      outputs={"files": [{"path": "comment.md", "required": False}], "variables": [{"name": "commented"}, {"name": "outOfScopeEntry", "required": False}]}),
    leaf("Record", "Write the rejected request's entry into the .out-of-scope/ knowledge base.", "outOfScopeFile names the .out-of-scope/<slug>.md written, or is empty when there is no entry.",
      {"recorded": "The handler wrote the entry, or found none to write."},
      inputs=io(vopt=["outOfScopeEntry"]), outputs={"files": [{"path": ".out-of-scope/*.md", "required": False}], "variables": [{"name": "outOfScopeFile"}]}),
    leaf("Post", "Set the item's roles on the tracker, post the comment, and close it for wontfix.",
      "record holds the item's labels as the tracker shows them after the change (exactly the mapped category and target labels among the role labels), the posted comment's id or empty when there was none, and closed true exactly for wontfix.",
      {"posted": "The triager's record passed the check.", "recheck": "The check found the record not matching the plan and sent it back to re-read the tracker.", "checkFailed": "The check found the record not matching the plan after a re-read."},
      roles=T, agent={"tools": ["read_data", "Bash", "Read", "Write"]},
      inputs=io(["item", "itemType", "tracker", "labels", "category", "target"], fopt=["comment.md"]),
      outputs={"files": [{"path": "posted.md", "required": False, "description": "The commands run and what each printed."}], "variables": [{"name": "record", "description": "{ labels: [label strings], comment: id or \"\", closed: boolean }"}]}),
  ]}

ends = ["readyForAgent", "readyForHuman", "needsInfo", "needsTriage", "alreadyImplemented", "rejected"]
outcome_leaf = leaf("Outcome", "Route by the state the item was left in, and for wontfix by why.", "target (and wontfixReason) name the end.",
  {"readyForAgent": "The check found the item left ready-for-agent.", "readyForHuman": "The check found the item left ready-for-human.",
   "needsInfo": "The check found the item left needs-info.", "needsTriage": "The check found the item left needs-triage.",
   "alreadyImplemented": "The check found the item closed as already implemented.", "rejected": "The check found the item closed as rejected."},
  inputs=io(["target"], ["wontfixReason"]), outputs=io(vopt=["route"]))

root = {
  "key": "Triage", "roles": M + T,
  "description": "Interpret the maintainer's /triage request and act: show what needs attention, triage one issue or PR, or apply a state override.",
  "outcome": "The item carries exactly one category and one state label on the tracker, with the comment its state needs (closed for wontfix), the end naming its state; or the list was shown and nothing picked; or the label mapping is missing (todo says to run /setup-matt-pocock-skills), the request matched no mode, the PR is no triage work, the maintainer declined (status), a check failed a third time, or an agent failed.",
  "transitions": [["", "*", "Configured"], ["Configured", "configured", "Interpret"], ["Configured", "unconfigured", ""],
    ["Interpret", "attention", "Survey"], ["Interpret", "ready", "Survey"], ["Interpret", "triage", "Assess"], ["Interpret", "override", "Override"],
    ["Interpret", "unmatched", ""], ["Interpret", "revise", "Interpret"], ["Interpret", "checkFailed", ""], ["Interpret", "failed", ""],
    ["Survey", "picked", "Assess"], ["Survey", "shown", ""], ["Survey", "checkFailed", ""], ["Survey", "failed", ""],
    ["Assess", "assessed", "Apply"], ["Assess", "notTriageWork", ""], ["Assess", "decline", ""], ["Assess", "checkFailed", ""], ["Assess", "failed", ""],
    ["Override", "confirmed", "Apply"], ["Override", "decline", ""], ["Override", "checkFailed", ""], ["Override", "failed", ""],
    ["Apply", "posted", "Outcome"], ["Apply", "checkFailed", ""], ["Apply", "failed", ""],
    *[["Outcome", e, ""] for e in ends]],
  "states": [
    leaf("Configured", "Check the tracker config maps every canonical role to a label; else tell the maintainer to run /setup-matt-pocock-skills.",
      "labels maps all seven canonical roles to non-empty label strings (configured), or todo says to run /setup-matt-pocock-skills.",
      {"configured": "The check found every role mapped to a label.", "unconfigured": "The check found the label mapping missing or incomplete."},
      inputs=io(vopt=["labels"]), outputs=io(vopt=["todo", "status", "route"])),
    leaf("Interpret", "Interpret the maintainer's request: which mode, which item, which target state.",
      "mode is attention, ready, triage, override or unmatched; itemRef is the one item number for triage and override; targetState is the canonical state role for override.",
      {"attention": "The triager read a request for what needs attention.", "ready": "The triager read a request for what is ready for agents.",
       "triage": "The triager read a request to triage one item.", "override": "The triager read a request to move an item to a state.",
       "unmatched": "The triager read a request matching no mode.", **rev("interpretation")}, roles=T,
      agent={"tools": ["read_data"]}, inputs=io(["request"]),
      outputs={"variables": [{"name": "mode"}, {"name": "itemRef", "required": False}, {"name": "targetState", "required": False}]}),
    survey, assess, override, apply_, outcome_leaf,
  ]}
here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, "..", "processes", "Triage", "process.fsm.json"), "w") as f:
    json.dump(root, f, indent=2); f.write("\n")
print("written")
