# The vcs-git command-line sandbox

## Status

The sandbox is listed in the demo table as `git-cli-sandbox | demo | Git CLI over the porcelain API (stale, unmaintained)`. It is stale and unmaintained: it is kept for reference only, it is not updated with the library, and its test failures are ignored. The demo is described in [Numbered examples and demo applications](example-apps.md).

The code is in `apps/demos/git-cli-sandbox`. It runs on node and is documented as supporting init, clone, add, rm, status, commit, branch, checkout, merge, log, diff, remote, and fetch, pull and push over HTTP. It uses a file-backed store, `@statewalker/vcs-store-files`.

## Package and invocation

The package is `@statewalker/vcs-demo-git-cli-sandbox`, version `0.1.1`. It is private and has `"type": "module"`. Its `bin` entry maps `vcs-git` to `./dist/main.js`. The `dist/` folder is not part of the source, so the built bin was not inspected.

The package has these scripts:

- `start`: `tsx src/main.ts`
- `git`: `tsx src/main.ts`
- `typecheck`: `tsc --noEmit`

From the source, commands are run with `pnpm git <command>`. The documented start command is:

```
pnpm --filter @statewalker/vcs-demo-git-cli-sandbox start
```

## Commands

Each command has a description and a usage line in the `commands` table of `src/main.ts`. Where the command's own file parses options that the usage line leaves out, those options are listed as well.

- **`init`**: Create an empty Git repository. Usage: `init [directory] [--bare]`. The command checks for an existing `.git` even when `--bare` is set, and fails with `Reinitialized existing Git repository in ...` if one exists.
- **`clone`**: Clone a repository via HTTP. Usage: `clone <url> [directory] [--branch <name>] [--depth <n>]`. The parser also accepts `-b` for `--branch` and `--bare`. The default branch is `main`.
- **`add`**: Add file contents to the index. Usage: `add <pathspec>... [-u]`. Also accepts `--update`.
- **`status`**: Show the working tree status. Usage: `status`. It takes no options.
- **`rm`**: Remove files from the working tree and index. Usage: `rm <file>... [--cached]`. The parser also accepts `-r` (recursive).
- **`commit`**: Record changes to the repository. Usage: `commit -m <message> [--author <name>]`. Also accepts `--message`, `--allow-empty` and `--amend`.
- **`branch`**: List, create, or delete branches. Usage: `branch [name] [-d <branch>] [-m <old> <new>] [-a]`. The code also renames with `--move`, and parses `-v` / `--verbose` and `--all`.
- **`checkout`**: Switch branches or restore files. Usage: `checkout <branch> [-b <new-branch>]`.
- **`merge`**: Join two development histories together. Usage: `merge <branch> [--no-ff] [--squash]`.
- **`log`**: Show commit logs. Usage: `log [-n <number>] [--oneline]`. The parser also accepts `--all` and `--graph`; `--graph` is parsed but not used. The default count is 10, set with `-n`, `--max-count` or `-n<number>`.
- **`diff`**: Show changes between commits. Usage: `diff [<commit>] [<commit>]`. The parser also accepts `--cached`, `--staged` and `--stat`.
- **`remote`**: Manage remote repositories. Usage: `remote [-v] | remote add <name> <url> | remote remove <name>`. Also handles `set-url <name> <url>`; `-v` / `--verbose` is accepted.
- **`fetch`**: Download objects from remote repository. Usage: `fetch [remote]`.
- **`pull`**: Fetch and integrate remote changes. Usage: `pull [remote] [branch]`. Also accepts `--rebase` / `-r`.
- **`push`**: Update remote refs. Usage: `push [remote] [branch] [-f]`. Also accepts `-u` / `--set-upstream`, which is parsed but not used.

Example, using forms from the usage lines:

```
pnpm git init my-repo
pnpm git commit -m "message"
```

## Help behaviour

- With no arguments, or with `--help` or `-h` as the first argument, the general help is printed and the program returns. It shows the title `VCS Git CLI Sandbox`, the line `Usage: vcs-git <command> [options]`, the command list, an Examples block, and the line ``Run `vcs-git <command> --help` for more information on a command.``
- If `--help` or `-h` appears in any later argument and the command name is known, only `Usage: vcs-git <usage>` and the description are printed. The command is not run.

## Errors and exit codes

- An unknown command prints `vcs-git: '<name>' is not a command. See 'vcs-git --help'.` to stderr and exits with code 1.
- A message starting with `fatal:` is printed as it is. Other errors go through `fatal(...)`. In both cases the exit code is 1.
- Errors outside `main` print `Unexpected error:`.

## Sources

- `apps/demos/git-cli-sandbox/src/main.ts`
- `apps/demos/git-cli-sandbox/package.json`
- `docs/example-applications.md`
- `apps/demos/git-cli-sandbox/src/commands/init.ts`
- `apps/demos/git-cli-sandbox/src/commands/clone.ts`
- `apps/demos/git-cli-sandbox/src/commands/staging.ts`
- `apps/demos/git-cli-sandbox/src/commands/commit.ts`
- `apps/demos/git-cli-sandbox/src/commands/branch.ts`
- `apps/demos/git-cli-sandbox/src/commands/merge.ts`
- `apps/demos/git-cli-sandbox/src/commands/history.ts`
- `apps/demos/git-cli-sandbox/src/commands/remote.ts`
