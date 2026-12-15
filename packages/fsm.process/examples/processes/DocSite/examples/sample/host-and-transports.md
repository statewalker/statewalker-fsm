# Host environment, transports and serving

This section covers how non-portable behaviour reaches the working copy, how remotes are reached, which protocol versions are spoken, and how a repository is served. For the package layers, see [Architecture and layers](architecture.md).

## The host environment

All non-portable behaviour enters through one object, `GitHostEnvironment` (vcs-working-tree). A working copy opened without one behaves like git in a clean, empty environment. The object covers:

- File reads outside the repository: `readFile`, `hostFilesOf`, `realPath` and `statFile`.
- Configuration: `commandLineConfig`, `globalConfig`, `systemConfig`, and variables such as `gitDir`, `workTree` and `namespace`.
- `hookRunner`, which runs the hooks and programs git starts itself, such as credential helpers, `filter.<d>.process` and the fsmonitor hook.
- `signer` and `verifier`, for signing commits, tags and push certificates, and for checking signatures.
- `fsmonitor`, `openIpcPort` and `maintenanceScheduler`.

Clean and smudge filters, textconv and merge drivers are host callbacks too: `FilterDriver`, `TextconvRunner` and `MergeDriver`. Without a hook runner, a configured merge driver command cannot run. That path becomes a conflict that keeps ours, with a warning.

On Node, `createNodeGitHostEnvironment` in `@statewalker/vcs-utils-node` fills the environment from the process. Each option defaults from `process.env` and `node:os`, and tests pass `env` explicitly. `createNodeHookRunner`, `createNodeSigner` and `createNodeVerifier` run `gpg`, `gpgsm` and `ssh-keygen` as git does. `createSshSigner` and `createSshVerifier` in `@statewalker/vcs-commands` handle Ed25519 ssh signatures in-process, so a browser can sign too.

## Transport registry

A remote command asks a `GitTransportRegistry` for a connector that matches the URL. `createDefaultTransports(options)` always registers smart HTTP over the global `fetch`. It adds `git://`, ssh and `ext::` when the host supplies `openSocket`, `exec` or `extExec`. Local paths and `file://` URLs are served in process.

A connector returns a session over an HTTP client or a duplex byte stream. The duplex is a `MessagePort` whenever bytes cross a process boundary, because the transport never opens a socket or a process itself. For example, `createDefaultTransports({ openSocket: (host, port) => connectSocketPort({ host, port }) })` gives `git://` over TCP on Node.

On Node, `socketMessagePort`, `connectSocketPort` and `listenSocketPorts` in `@statewalker/vcs-utils-node/files` turn sockets into ports. A socket error, an abandoned output or a closed port destroys the socket and closes the port.

## Protocol versions

The transport speaks wire protocol v0, v1 and v2 on both ends. Over HTTP the client asks for v2 with `Git-Protocol: version=2`. A server that answers with a v0 advertisement gets v0, and `protocolVersion: 0` forces v0. Over a duplex the server speaks first.

The client uses the capabilities the server offers, including shallow and deepen, partial clone filters, bundle URIs, push options and atomic pushes. Dumb HTTP is read-only, so pushing to a dumb server is not supported. Bundles work as remotes.

On the server, `serveOverDuplex` takes `protocolVersion` as `"1"` or `"2"`, and v2 applies to upload-pack only. Receive-pack is always v0.

## Serving repositories

`servedRepositoryOf` (vcs-commands) opens a repository for serving under git's rules: ownership checks, confined config includes, hidden refs, `receive.*` and `uploadpack.*` settings, and lazy fetches only when opted in.

A served repository is then exposed in one of three ways:

- `createServedFetchHandler` takes a resolver that returns the result of `servedRepositoryOf`. It provides smart and dumb HTTP, as git's http-backend does.
- `serveOverDuplex` serves any duplex, such as a `MessagePort`.
- `createGitDaemon` serves git's daemon protocol. Its `serve(port, peer)` takes a port and a `SocketPeer` as `listenSocketPorts` provides them. Its full option list is not covered by the sources read.

Ref namespaces (`GIT_NAMESPACE`) are served as git serves them.

## Sources

- `ARCHITECTURE.md`
- `packages/vcs-utils-node/README.md`
- `packages/vcs-transport/README.md`
