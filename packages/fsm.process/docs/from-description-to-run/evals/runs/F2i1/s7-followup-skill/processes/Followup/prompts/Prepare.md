Read `lanes` and `processDocs` with `read_data`. For each repository in `lanes`, in order:

1. Make it available with push access. In a cloud session attach it with `add_repo` and `access: "push"`, clone it and register it; elsewhere clone it to a folder that outlives this step, outside your working folder. Its lane works in that checkout.
2. List its deferred bugs from its tracker, naming the repository in every command.
3. Read its release mechanics in its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works. Say which packages npm does not know yet (`npm view <package>`).

Each repository gets one branch name: this session's branch. Do not start on the issues, and open no pull request.

Return `repos`: a list with one entry per repository, `{ "repo": "owner/repo", "checkout": "<absolute path>", "branch": "<the session branch>", "deferredBugs": ["owner/repo#n", …], "mechanics": "<the version pull request, the publish job, the steps of a first publish, the packages npm does not know>" }`. When a repository cannot be attached or cloned, leave it out: never invent a checkout.
