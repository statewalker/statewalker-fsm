The repository is the folder named in `repo`. Search it (`git -C <repo> ls-files`, then read the candidates) for every file that documents how code should be written: coding standards, contributing guides, style guides, lint or architecture rules written for people. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.

Set `standardsSources` to those paths, relative to the repository, one per line; set it to `none` when the repository documents nothing. Do not change the repository.
