import json, os, sys
P = sys.argv[1]
def v(name, desc, req=True):
    d = {"name": name, "description": desc}
    if not req: d["required"] = False
    return d
def f(path, desc, req=True):
    d = {"path": path, "description": desc}
    if not req: d["required"] = False
    return d
def io(files=None, variables=None):
    d = {}
    if files: d["files"] = files
    if variables: d["variables"] = variables
    return d
def write(name, manifest, chart):
    os.makedirs(f"{P}/{name}", exist_ok=True)
    json.dump(manifest, open(f"{P}/{name}/process.json", "w"), indent=2)
    json.dump(chart, open(f"{P}/{name}/process.fsm.json", "w"), indent=2)

FIX = v("fixedPoint", "The ref the diff is taken against (commit, branch, tag, HEAD~5…).")
REPO = v("repo", "Path of the git repository under review (outside resource).")
DIFFCMD = v("diffCommand", "The diff command, `git diff <fixed-point>...HEAD`.")
COMMITS = v("commits", "The commits since the fixed point, `git log <fixed-point>..HEAD --oneline`, one per line.")
AGENT = {"tools": ["read_data", "Bash", "Read", "Write"]}

root = {
 "key": "CodeReview",
 "description": "Review the changes since a fixed point along two axes, Standards and Spec, and report them side by side.",
 "outcome": "report.md holds the Standards and Spec reviews of the diff side by side with a one-line summary, or the run ended on why it could not.",
 "transitions": [
  ["", "*", "Pin"],
  ["Pin", "pinned", "Sources"],
  ["Pin", "badRef", ""], ["Pin", "emptyDiff", ""], ["Pin", "cancelled", ""], ["Pin", "failed", ""],
  ["Sources", "ready", "Review"],
  ["Sources", "cancelled", ""], ["Sources", "failed", ""],
  ["Review", "reviewed", "Aggregate"], ["Review", "childFailed", ""],
  ["Aggregate", "reported", ""]],
 "states": [
  {"key": "Pin", "description": "Pin the fixed point and capture the diff against it.",
   "outcome": "The fixed point resolves and its diff against HEAD is non-empty; diffCommand and commits are captured.",
   "transitions": [
     ["", "*", "CheckFixedPoint"],
     ["CheckFixedPoint", "given", "ResolveDiff"], ["CheckFixedPoint", "missing", "AskFixedPoint"],
     ["AskFixedPoint", "answered", "ResolveDiff"], ["AskFixedPoint", "unusable", "AskFixedPoint"], ["AskFixedPoint", "cancelled", ""],
     ["ResolveDiff", "pinned", ""], ["ResolveDiff", "badRef", ""], ["ResolveDiff", "emptyDiff", ""], ["ResolveDiff", "failed", ""]],
   "states": [
    {"key": "CheckFixedPoint", "description": "Take the fixed point the user gave at the start, if any.",
     "outcome": "It is known whether the user specified a fixed point.",
     "inputs": io(variables=[v("fixedPoint", "The fixed point given at the start, if any.", False)]),
     "events": {"given": "The user specified a fixed point.", "missing": "The user did not specify a fixed point."},
     "outputs": io(variables=[v("fixedPointRoute", "given or missing.", False)])},
    {"key": "AskFixedPoint", "description": "Ask the user for the fixed point.",
     "outcome": "The user named a ref, or declined.",
     "events": {"answered": "The user named a ref.", "unusable": "The answer is not a ref (it has spaces or is empty).", "cancelled": "The user declined to name a fixed point."},
     "outputs": io(variables=[v("fixedPoint", "The ref the user named.", False)]),
     "asks": {"fixedPoint": {"kind": "questions", "message": "Review the changes since which fixed point (a commit SHA, branch, tag, main, HEAD~5…)?",
       "schema": {"type": "object", "properties": {"ref": {"type": "string", "title": "Fixed point", "minLength": 1}}, "required": ["ref"]}}}},
    {"key": "ResolveDiff", "description": "Confirm the fixed point resolves and capture the diff command and the commit list against it.",
     "outcome": "diffStatus says ok (diff.patch, diffCommand and commits hold the diff), badRef or empty.",
     "inputs": io(variables=[REPO, FIX]),
     "agent": AGENT,
     "events": {"pinned": "The fixed point resolves and the diff is non-empty.", "badRef": "The fixed point does not resolve.", "emptyDiff": "The diff against the fixed point is empty."},
     "outputs": io(files=[f("diff.patch", "The output of the diff command.", False)],
                   variables=[v("diffStatus", "ok, badRef or empty."), v("diffCommand", "`git diff <fixed-point>...HEAD`.", False), v("commits", "`git log <fixed-point>..HEAD --oneline`.", False)])}]},
  {"key": "Sources", "description": "Identify the spec source and the standards sources.",
   "outcome": "spec.md holds the spec, or the user said there is none; standards lists the standards files.",
   "transitions": [
     ["", "*", "FindSpec"],
     ["FindSpec", "found", "FindStandards"], ["FindSpec", "notFound", "AskSpec"], ["FindSpec", "failed", ""],
     ["AskSpec", "path", "ReadSpec"], ["AskSpec", "unusable", "AskSpec"], ["AskSpec", "none", "FindStandards"], ["AskSpec", "cancelled", ""],
     ["ReadSpec", "read", "FindStandards"], ["ReadSpec", "unreadable", "AskSpec"], ["ReadSpec", "failed", ""],
     ["FindStandards", "ready", ""], ["FindStandards", "failed", ""]],
   "states": [
    {"key": "FindSpec", "description": "Find the originating spec: issue references in the commits, then the path given at the start, then a spec file under docs/, specs/ or .scratch/ matching the branch or feature.",
     "outcome": "specSource names where the spec was found and spec.md holds it, or specSource is none.",
     "inputs": io(variables=[REPO, COMMITS, v("specPath", "A spec path the user passed at the start, if any.", False), v("tracker", "The issue tracker doc (path or text) with the workflow to fetch an issue, if provided.", False)]),
     "agent": AGENT,
     "events": {"found": "The spec was found and copied to spec.md.", "notFound": "No spec was found."},
     "outputs": io(files=[f("spec.md", "The spec's contents.", False)], variables=[v("specSource", "Where the spec came from (issue #n, a path), or none.")])},
    {"key": "AskSpec", "description": "Ask the user where the spec is.",
     "outcome": "The user gave a spec path, or said there is none, or declined.",
     "inputs": io(variables=[v("specPathAsked", "The last path the user gave, if any.", False)]),
     "events": {"path": "The user gave a path to the spec.", "unusable": "The user chose path but gave none.", "none": "The user said there is no spec.", "cancelled": "The user declined."},
     "outputs": io(variables=[v("specPathAsked", "The path the user gave.", False), v("specRound", "How many times the user gave a path.", False), v("specAnswer", "path or none.", False)]),
     "asks": {"spec": {"kind": "questions", "message": "No spec was found for this change. Where is it?",
       "schema": {"type": "object", "properties": {
         "decision": {"type": "string", "title": "Spec", "enum": ["path", "none"]},
         "path": {"type": "string", "title": "Path of the spec in the repository"}}, "required": ["decision"]}}}},
    {"key": "ReadSpec", "description": "Read the spec at the path the user gave.",
     "outcome": "spec.md holds the spec and readRound equals specRound, or specRead is unreadable.",
     "inputs": io(variables=[REPO, v("specPathAsked", "The path the user gave."), v("specRound", "The round to echo as readRound.")]),
     "agent": AGENT,
     "events": {"read": "The spec was read into spec.md.", "unreadable": "The path cannot be read as a spec."},
     "outputs": io(files=[f("spec.md", "The spec's contents.", False)], variables=[v("specRead", "ok or unreadable.", False), v("readRound", "specRound, echoed.", False)])},
    {"key": "FindStandards", "description": "Search the repository for every file that documents how code should be written.",
     "outcome": "standards lists those files, with CODING_STANDARDS.md and CONTRIBUTING.md whenever they exist.",
     "inputs": io(variables=[REPO]),
     "agent": AGENT,
     "events": {"ready": "The standards files are listed."},
     "outputs": io(files=[f("standards.md", "The list with one line per file on what it governs.")], variables=[v("standards", "The standards files, one path per line (may be empty).")])}]},
  {"key": "Review", "description": "Run the Standards and the Spec reviews in parallel, each in its own fresh sub-agent; skip the Spec review when there is no spec.",
   "outcome": "Each spawned review has published its report.",
   "inputs": io(files=[f("spec.md", "The spec, when there is one.", False)], variables=[REPO, DIFFCMD, COMMITS, v("standards", "The standards files.")]),
   "spawns": ["StandardsReview", "SpecReview"],
   "events": {"reviewed": "Every spawned review published its report."},
   "outputs": io(variables=[v("pending", "The spawn keys of the reviews started.")])},
  {"key": "Aggregate", "description": "Present the two reports under ## Standards and ## Spec, unmerged and unranked, and end with a one-line summary.",
   "outcome": "report.md holds both axes and the summary line: total findings per axis and the worst issue within each.",
   "inputs": io(variables=[v("pending", "The reviews that ran."), v("tracker", "The issue tracker doc, if provided.", False)]),
   "events": {"reported": "report.md is written."},
   "outputs": io(files=[f("report.md", "The two-axis report.")], variables=[v("summary", "The one-line summary.")])}]}

write("CodeReview",
 {"name": "CodeReview", "version": 1, "description": "Two-axis review (Standards, Spec) of the diff between HEAD and a fixed point.",
  "parameters": {"type": "object", "properties": {
    "repo": {"type": "string", "description": "Path of the git repository to review."},
    "fixedPoint": {"type": "string", "description": "The fixed point (commit, branch, tag…); asked for when missing."},
    "specPath": {"type": "string", "description": "A spec path passed as an argument."},
    "tracker": {"type": "string", "description": "The issue tracker doc (path or text)."}}, "required": ["repo"]}},
 root)

def child(name, axis, extra_param, extra_input, desc, outcome, check_desc, check_outcome):
    check = f"Check{axis}"; pub = f"Publish{axis}"
    props = {"repo": {"type": "string"}, "diffCommand": {"type": "string"}, "commits": {"type": "string"}}
    props.update(extra_param)
    write(name, {"name": name, "version": 1, "description": desc,
                 "parameters": {"type": "object", "properties": props, "required": list(props.keys())}},
     {"key": name, "description": desc, "outcome": outcome,
      "transitions": [["", "*", check], [check, "checked", pub], [check, "failed", ""], [pub, "published", ""]],
      "states": [
        {"key": check, "description": check_desc, "outcome": check_outcome,
         "inputs": io(variables=[REPO, DIFFCMD, COMMITS, extra_input]),
         "agent": AGENT,
         "events": {"checked": "findings.md, findingCount and worst are written."},
         "outputs": io(files=[f("findings.md", "The report, under 400 words.")],
                       variables=[v("findingCount", "The number of findings."), v("worst", "The worst issue in one line, or none.")])},
        {"key": pub, "description": "Give the report back to the parent through the shared data.",
         "outcome": f"The shared reviews/{axis.lower()}.md and reviews/{axis.lower()}.json hold the report and its count and worst issue.",
         "inputs": io(files=[f("findings.md", "The report.")], variables=[v("findingCount", "The count."), v("worst", "The worst issue.")]),
         "events": {"published": "The report is in the shared data."},
         "outputs": io(variables=[v("published", "The shared path written.")])}]})

child("StandardsReview", "Standards", {"standards": {"type": "string"}}, v("standards", "The standards files of the repository, one per line."),
      "Review the diff against the repository's documented coding standards and the smell baseline.",
      "The Standards review is in the shared reviews/standards.md with its finding count and worst issue.",
      "Report every place the diff violates a documented standard and every baseline smell it shows.",
      "findings.md cites each violation's standard (file + rule) and names each smell with its hunk, hard violations apart from judgement calls.")
child("SpecReview", "Spec", {"spec": {"type": "string"}}, v("spec", "The spec's contents."),
      "Review the diff against the originating spec.",
      "The Spec review is in the shared reviews/spec.md with its finding count and worst issue.",
      "Report missing or partial requirements, scope creep and wrong implementations, quoting the spec line for each.",
      "findings.md lists (a) missing or partial, (b) not asked for, (c) implemented wrongly, each with its spec line.")
