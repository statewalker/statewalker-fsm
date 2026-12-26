Decide whether the issues and pull requests hold everything the next session needs to continue, by `docs/process/handoffs.md` (under the folder `docs`, "When to write a note"). `progress.md` says what was done and what is left; read the issues it names when you doubt what they hold. `ticket` is empty when the human named a list: there is then no Progress comment, and the issues and pull requests themselves must hold what is left.

- They do when each waiting issue and pull request carries its own steps: return `event` `issuesSuffice` with `subject` empty.
- When something is left that no issue can hold, return `event` `noteNeeded` and say in `subject` which subject it belongs to (the folder whose `handoffs/` holds its notes) and what the issues cannot hold.

Post nothing and write nothing. Name the repository in every `gh` command (`-R <repo>`). Return `judgedNote` with your `reason`.
