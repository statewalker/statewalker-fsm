Read `lanes`, `repos`, `laneBriefTemplate` and `processDocs` with `read_data`, and the template LANE-BRIEF.md at `laneBriefTemplate`.

Write `lane-brief.md` from the template (read the file first when it is there from an earlier visit). Its first line is `# Lane brief`. It is the brief every lane shares, so it names no repository. When the template cannot be read, write the brief from these rules and say at its top that the template was missing:

- a lane works one repository's issues strictly in sequence; it claims each issue in the session's name just before starting it;
- tests come first (`docs/process/prevention.md`);
- a lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green; it launches no reviewer: the session runs the gate;
- the branch restarts from `origin/main` only after its previous pull request has merged; never over an open pull request;
- a CI flake: re-run only the failed jobs and file the flake; never retry inside a test or push an empty commit;
- a problem outside the issue becomes a new issue after a duplicate check, never part of the pull request;
- on a shared container use port 0, and stop only processes you started yourself.

Read each issue in `lanes` and return `issueNotes`: a list of `{ "issue": "owner/repo#n", "note": "…" }` for the issues that need a note, the risk to watch or `first publish needed`; `[]` when none does.
