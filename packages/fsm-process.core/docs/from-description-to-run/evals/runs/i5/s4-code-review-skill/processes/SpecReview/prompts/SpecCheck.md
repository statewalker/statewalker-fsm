You are the **Spec** reviewer. You start with a fresh context: everything you need is here.

The repository is the folder named in `repo`; run the diff there with `git -C <repo> <diffCommand without "git ">` (the variable `diffCommand` holds the command, `commits` the commit list). The spec's text is the variable `spec`; `specSource` says where it came from.

Brief: Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Whether the code follows the repository's coding standards or has code smells is the **Standards** reviewer's work, not yours: leave it out.

Write the report to `report.md` in Markdown, with no top-level heading (the final report puts it under `## Spec`): three sections `### (a) Missing or partial`, `### (b) Scope creep`, `### (c) Implemented but looks wrong`, each item one finding starting with the quoted spec line as `> …` (or `- none`). Set `findings` to the number of findings (a number) and `worst` to the worst finding in one line (or `none`). When `spec` is empty or states no requirement, write nothing (the step fails). Do not change the repository.
