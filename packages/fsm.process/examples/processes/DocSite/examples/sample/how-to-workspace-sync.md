# How to keep a folder in sync with a Git history

The package `@statewalker/vcs-workspace` has a local API in its root entry and a network API in `@statewalker/vcs-workspace/net`. Each workflow in the root entry is an async generator of events and ends with a `WorkspaceCheckpoint`. For the layers, see [Architecture and layers](architecture.md).

## Publish files and history

1. Implement the `Repository` interface: `manifest()`, `head()`, `hasChanges()`, `commit(opts: { message? })` returning `{ commit, changed }`, and `checkout(commit)`.
2. Implement the `GitRemote` interface: `push(refspecs: string[])` returning `{ commit }`, plus an optional `objects?: ContentStore`. The package ships no adapter. The README suggests writing one over `@statewalker/vcs-commands` (`commit()`, `checkout()`, `push()`).
3. Create a `Workspace` with `workingTree` and `repository`. Create `WorkspaceRemotes` with `fileRemotes` (a `Map`) and `historyRemotes` (a `Map`).
4. Set the policy and the options:

```js
const policy = { commitAfterSync: true, commitOnlyWhenChanged: true, pushAfterCommit: true };
const opts = { hashContent: sha256, message: "sync" };
```

`hashContent` is required. It must be the same function on every run.

5. Call `publish(ws, remotes, policy, opts)` and read the events. They arrive in this order: scan, transfer, commit, push, checkpoint.
6. Persist the checkpoint. It is plain JSON.

The commit step runs only when `commitAfterSync` is set and a repository is set. It is skipped when `commitOnlyWhenChanged` is set and `hasChanges()` returns false. The push uses the refspec `refs/heads/main:refs/heads/main` by default. Set `opts.refspecs` to override it.

A push failure yields `{ type: "failed", step: "push:<name>", reason }`, then a checkpoint, and the generator stops. Errors from the file sync or from `repository.commit()` are thrown instead.

## Resume after a failed push

1. Keep the checkpoint saved by the failed run.
2. Call `publish` again with that checkpoint as `resume`:

```js
await publish(ws, remotes, policy, { hashContent, resume: saved });
```

`resume` seeds `fileRemotes`, `historyRemotes` and `commit`. A file remote that is already synced emits `{ type: "skipped", step: "sync:<name>", reason: "already synced" }`. A history remote that is already pushed emits `reason: "already pushed"`. A commit recorded in `resume` is reused, not recreated.

## Pull files and take a checkpoint

- To pull, call `update(ws, remotes, {}, { hashContent })`. It copies from remote to local, creates no commit and fetches no history. Files that exist only locally stay.
- To record a snapshot, call `checkpoint(ws, remotes, { hashContent })`. It records manifests and HEAD.
- To restore, call `restore(ws, checkpoint)`. It calls `repository.checkout(checkpoint.commit)` and yields `{ type: "commit", commit, changed: false }`, then `{ type: "checkpoint" }`. With no repository or no recorded commit, it yields `{ type: "skipped", step: "checkout", reason: "no repository or commit recorded" }`. It does not re-sync file remotes.

## Sync over the network

1. Create a history and initialize it. The README example uses `createMemoryHistoryWithOperations()` from `@statewalker/vcs-core`, then `await history.initialize()`.
2. Open the workspace with `openGitWorkspace({ folder, history, identity })`. `identity` is `{ name, email }`. `branch` defaults to `main`, and `onConflict` defaults to `"stop"`. HEAD is pointed at the branch if it names nothing.
3. Run a sync with an HTTP remote:

```js
const result = await syncWorkspace(ws, httpRemote({ url: "https://example.com/notes.git" }));
```

`httpRemote` takes `url`, `name`, `auth`, `headers`, `fetchImpl` and `timeout`. `name` defaults to `"origin"`, which names the tracking ref `refs/remotes/origin/<branch>`. `fetchImpl` takes an httpeers connection through `meshRemoteFetch`.

To sync over a duplex channel instead, use `duplexRemote({ connect(service), name?, timeout? })`. It opens one connection per fetch (`"git-upload-pack"`) and one per push (`"git-receive-pack"`).

`syncWorkspace` accepts `message` (default `Workspace changes`), `maxAttempts` (default 5), `signal`, `onEvent`, `onConflict` and `include`. Each round commits the folder, fetches, integrates by fast-forward or merge, and pushes. It never forces a push. A refused push caused by a lost race starts a new round. After `maxAttempts` it throws `SyncError`. The result has `head`, `committed`, `integration` (`"up-to-date"`, `"fast-forward"`, `"merge"` or `"conflicted"`), `pushed`, `conflicts`, `attempts`, `skipped`, `rejoined` and `merge?`. A conflicted result has `pushed: false`.

## Handle a conflicted merge

With the default `onConflict: "stop"`, the merge result is written into the folder. Nothing is committed or pushed, and the merge stays in progress under `refs/workspace/merge/main`. While it is in progress, later syncs fetch, merge and push nothing, and return the same conflicted result.

1. Check the state with `readMergeState(ws)`. It returns the `MergeInProgress` record, or `undefined`.
2. Resolve the conflicted files in the folder, then run `concludeMerge(ws, { message?, force? })`. It makes the merge commit with both parents. While a conflicted text file still has a line starting with `<<<<<<<` or `>>>>>>>` followed by a space or line end, it throws `UnresolvedConflictsError` with `paths`. `force: true` skips that check. It throws `NoMergeInProgressError` when no merge is in progress.
3. Run `syncWorkspace` again to push.

To cancel instead, call `abortMerge(ws, { force? })`. It restores every path the merge changed to the branch tip's version and removes the files the merge added. If files that merged cleanly were edited after the stop, it throws `MergeAbortRefusedError` with `paths`, unless `force: true` is set. It throws `NoMergeInProgressError` when no merge is in progress.

## Serve a sync server

1. Call `createSyncServer({ repository, refStore, hooks?, logger?, requestPolicy?, uploadPackHooks?, hideRefs? })`. It returns `{ fetch, serve(duplex, service), hooks, subscribe(listener) }`. The served repository is bare.
2. For HTTP, pass `fetch` to the server, as in `Bun.serve({ fetch: server.fetch })`.
3. For a duplex channel, call `server.serve(duplex, service)`. The README example uses `serveOverPort` and `messagePortDuplex` from `@statewalker/vcs-transport`.
4. Set `requestPolicy: "REACHABLE_COMMIT"` to refuse fetches of objects that no branch or tag reaches. The default is git's own behavior: advertised refs over protocol v0, and any object over v2.
5. Call `subscribe(listener)` to be notified after each push that moved refs. The listener receives `[{ ref, oldOid?, newOid? }]`. The return value is an unsubscribe function. Another client can then pull with `syncWorkspace(otherWs, httpRemote({ url }))`.

## Sources

- `packages/vcs-workspace/README.md`
- `packages/vcs-workspace/src/net/index.ts`
- `packages/vcs-workspace/src/net/sync-workspace.ts`
- `packages/vcs-workspace/src/net/sync-remote.ts`
- `packages/vcs-workspace/src/net/sync-server.ts`
- `packages/vcs-workspace/src/publish.ts`
- `packages/vcs-workspace/src/net/git-workspace.ts`
- `packages/vcs-workspace/src/restore.ts`
