Post hold.md, unchanged, on the version pull request of releasing named in release.md. Do not merge or close anything.

## What to read

- the file `hold.md` (`Read` it): The comment telling the human what the release waits for.
- the variable `releasing` (through `read_data`): The lane whose repository is being released.
- the file `release.md` (`Read` it): What the lane of the repository being released handed back: its version pull request, head SHA and gate record.

## What to produce

- Return the variable `holdUrl` through `submit_outputs`: The posted release comment's address. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `holdPosted`: The session posted the release comment. It needs `holdUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
