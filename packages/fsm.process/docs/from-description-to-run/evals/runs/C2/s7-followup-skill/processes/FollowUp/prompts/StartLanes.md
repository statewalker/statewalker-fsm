Write the brief every lane works by, and the notes for single issues.

Read `LANE-BRIEF.md` in the folder `skillFolder` and write the brief from it to `lane-brief.md`. Keep every rule it gives; fill in what it leaves open from `lanes` and `repositories`. Do not name one repository's issues in it: each lane is given its repository, checkout and ordered issues separately.

Return `laneNotes`: `{ ref, note }` for each issue with a risk to watch (credentials, revocation, a storage format, a published API, the release path, a production deploy), or whose change needs a package npm has never served (`first publish needed: <package>`). An issue with neither has no note; the list may be empty.
