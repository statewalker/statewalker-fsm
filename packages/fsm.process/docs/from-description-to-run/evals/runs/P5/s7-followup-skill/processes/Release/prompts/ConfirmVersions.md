A green job is not proof that npm serves the versions. Run npm view <package>@<version> version for each package and return in served what npm printed. The registry can lag behind the job: ask again for some minutes before you conclude that a version is missing. Return in problem each package and version npm does not serve, and what npm printed.

## What to read

- the variable `packages` (through `read_data`): Each package the version pull request releases, its new version, and whether it is brand-new to npm.

## What to produce

- Return the variable `served` through `submit_outputs`: Each package with the version npm view printed. A JSON list of objects with `name`, `version`.
- Return the variable `problem` through `submit_outputs`: What stopped the release: the failed job or refused merge, and its error. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `confirmed`: The versions npm serves passed the check. It needs `served`. The run checks: `vars.packages.all(p, outputs.served.exists(s, s.name == p.name && s.version == p.version))`.
  - `notServed`: The session saw npm not serve a new version. It needs `problem`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The npm registry, reached with npm. is reached with the `npm` command (Bash).
