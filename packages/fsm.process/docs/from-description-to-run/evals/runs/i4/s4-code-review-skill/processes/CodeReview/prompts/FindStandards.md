List every file of the repository at `repo` that documents how code should be written: coding
standards, contributing guides, style guides, conventions, architecture rules
(`git -C <repo> ls-files` and read the candidates). `CODING_STANDARDS.md` and `CONTRIBUTING.md` must be
on the list whenever they exist. A README is on the list only if it has a section about how to write code.
Tool configuration (linters, formatters) is not a standards document.

Set `standardsSources` to a JSON array of paths relative to the repository (`[]` when there are none).
Do not change the repository. When done: `standardsSources` is set.
