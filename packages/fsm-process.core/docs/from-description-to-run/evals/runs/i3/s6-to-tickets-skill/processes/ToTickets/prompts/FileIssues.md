File one issue per ticket in `tickets` on the tracker named by `tracker`, in the project
`trackerProject` (for GitHub: `gh issue create --repo <trackerProject>`), in ticket order, blockers
first, so each ticket's blockers already have identifiers.

Each issue body follows this template: `## Parent` (only when `parentIssue` is given), `## What to
build`, `## Acceptance criteria` (checkboxes), `## Blocked by` (omit it when you set the tracker's native
blocking relationship instead). Use the native blocking relationship where the tracker has one. When
`parentIssue` is given, make each issue its sub-issue. Apply the label in `label`
(`ready-for-agent` when absent).

Do NOT close or modify the parent issue.

Write `published.md`, one line per ticket: `<n> <identifier> <title> blocked by <identifiers>`, and
return `issueIds` (`{ "1": "#101", ... }`). When `trackerProject` is missing or the tracker refuses
(no access, unknown project), stop and report the failure, so the run ends `failed`.
