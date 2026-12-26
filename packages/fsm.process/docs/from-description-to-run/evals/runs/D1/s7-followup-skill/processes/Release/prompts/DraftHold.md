By releaseState. firstPublish: write `Waiting on human: first publish of <package>`, then the repository's own steps from its mechanics (publish the first version, add its npm trusted publisher). publisherMissing: a `Waiting on human:` line, the `npm trust github …` command of each package, held-back dependents included where they need one, and "re-run the failed publish job". notServed: a `Waiting on human:` line and what publishNotes shows. Return in heldNow the other repositories of queue whose release depends on the packages not served, read from their package manifests.

## What to read

- the variable `releasing` (through `read_data`): The lane whose repository is being released.
- the variable `releaseState` (through `read_data`): Where the repository's release stands.
- the file `release.md` (`Read` it): What the lane of the repository being released handed back: its version pull request, head SHA and gate record.
- the variable `publishNotes` (through `read_data`): What the publish job and npm view showed when the versions are not served. It may be absent: then go on without it.
- the variable `queue` (through `read_data`): The lanes to release, lowest layer first.
- the file `hold.md` (`Read` it): The comment telling the human what the release waits for. It may be absent: then go on without it.

## What to produce

- Write the file `hold.md`: The comment telling the human what the release waits for. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `heldNow` through `submit_outputs`: The repositories this held release holds back; empty when none depends on it. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `holdDrafted`: The session's release comment passed the check. It needs `hold.md`. The run checks: `size(outputs.heldNow) >= 0 && (files["hold.md"].contains("Waiting on human:") && (vars.releaseState != "firstPublish" || files["hold.md"].contains("first publish of")) && (vars.releaseState != "publisherMissing" || (files["hold.md"].contains("npm trust github") && files["hold.md"].contains("re-run the failed publish job"))))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
