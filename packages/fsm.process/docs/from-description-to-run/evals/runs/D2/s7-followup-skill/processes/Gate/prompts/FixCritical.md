Fix in checkout, tests first, each finding verdict.md asks to be fixed, and nothing else; push to the pull request's branch and wait for CI on the new head in a background until-loop. Follow laneBrief. Return the new head SHA once CI is green.

## What to read

- `checkout` (a start parameter, through `read_data`): The lane's checkout.
- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `pr` (a start parameter, through `read_data`): The pull request's number.
- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- the file `verdict.md` (`Read` it): The verdict: every pass's findings with judged severity and reason, the record rows with the gate line, the issues filed.

## What to produce

- Return the variable `head` through `submit_outputs`: The pull request's current head. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `criticalFixed`: The lane pushed the critical fixes with CI green. It needs `head`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
