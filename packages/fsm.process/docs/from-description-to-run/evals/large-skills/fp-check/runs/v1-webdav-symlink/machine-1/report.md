# Verification: intermediate directory symlink escapes the `FilesystemProvider` root

## Verdict: TRUE POSITIVE

With `follow_symlinks=false`, an existing directory symlink that points outside the share lets a WebDAV client read, and with write access modify or delete, files outside the root, because containment is checked lexically and `islink` only examines the last path component.

**Count:** 1 true positive, 0 false positives.

**Precondition:** the outward directory symlink must already exist in the share. No WebDAV method examined creates one.

Paths below are relative to `repo/`.

## Root cause

- `wsgidav/fs_dav_provider.py:454-455`: `os.path.abspath(os.path.join(root, *parts))` normalizes the string only and does not resolve symlinks.
- `:463-468`: the containment check is a string prefix test, so `<root>/link/x` passes.
- `:484`: `os.path.islink` uses `lstat`, which follows every component except the last, so an intermediate link is not seen.
- The OS then resolves `link` when the file operation runs.

## Data flow

Sources are `PATH_INFO` and, for COPY/MOVE, the `Destination` header. Both are untrusted.

| Hop | Location | What happens |
|---|---|---|
| 1 | `wsgidav/wsgidav_app.py:422-443` | `PATH_INFO` is re-encoded from latin-1 to UTF-8. It is unquoted only if the `unquote_path_info` hotfix is on (default off). |
| 2 | `wsgidav/wsgidav_app.py:451-467` | The share prefix selects the provider and is stripped. Segments are not filtered. |
| 3 | `wsgidav/request_resolver.py:222-223` | `RequestServer(provider)` is called. |
| 4 | `wsgidav/request_server.py:98-125` | The method name picks `do_<METHOD>`. |
| 5 | `request_server.py:1475-1476` (GET/HEAD), `:686-689` (PUT), `:552-587` (DELETE), `:787-791` (COPY/MOVE source), `:848-914` (destination) | The path goes to `get_resource_inst`. The directory browser does the same first (`dir_browser/_dir_browser.py:81-85`). |
| 6 | `wsgidav/fs_dav_provider.py:454-455` | Lexical `abspath`. |
| 7 | `fs_dav_provider.py:463-468` | Lexical prefix check. |
| 8 | `fs_dav_provider.py:482-488` | `exists`, leaf `islink`, then `FileResource` / `FolderResource` with that path. |

**Sinks** (all follow the intermediate link):

- Read: `open(..., "rb")` at `fs_dav_provider.py:90`, reached from `request_server.py:1593`.
- Write: `open(..., "wb")` at `fs_dav_provider.py:102` (`request_server.py:736`) and `:288` (`request_server.py:728`, `:1252`).
- Delete: `os.unlink` at `:111`, `shutil.rmtree` at `:311`.
- Create directory: `os.mkdir` at `:302` (`request_server.py:534`) and `:323`.
- Copy/move: `shutil.copy2` at `:122`, `shutil.move` at `:152` and `:359`. Destinations are resolved by `_loc_to_file_path` (`:119`, `:148`, `:319`, `:355`), which has no `islink` check.

## Executable evidence

The requests were run on Linux with Python 3.12.3, calling `WsgiDAVApp` as a WSGI application (no network server), against disposable fixtures. Access was anonymous and `follow_symlinks` was left at its default. `link` points from the share to a directory outside it. The proof scripts and fixtures are not among the delivered files.

| Request | Share mode | Status | Effect outside the root |
|---|---|---|---|
| GET `/link/secret.txt` | read-write | 200 | contents returned |
| GET `/link/sub/s.txt` | read-only | 200 | contents returned |
| PUT `/link/sub/s.txt` | read-only | 403 | none |
| PUT `/link/sub/s.txt` | read-write | 204 | file overwritten |
| PUT `/link/sub/new.txt` | read-write | 201 | file created |
| DELETE `/link/sub/s.txt` | read-write | 204 | file removed |
| DELETE `/link/sub/deeper/` | read-write | 204 | tree removed |
| MKCOL `/link/sub/newdir` | read-write | 201 | directory created |
| COPY `/link/sub/s.txt` to `/got` | read-write | 201 | outside file copied into the share; outside tree unchanged |
| MOVE `/link/sub/s.txt` to `/got` | read-write | 201 | file moved into the share; source removed |
| PUT, DELETE, COPY `/link/secret.txt` | read-write | 403 | none |
| DELETE `/link/secret.txt/.` | read-write | 204 | **file removed** |
| MOVE `/link/secret.txt/.` to `/got` | read-write | 201 | **source removed** |
| DELETE `/dir/` (real directory holding a link) | read-write | 500 | **all outside files and subdirectories under the link target removed** |
| GET `/link/` | read-write | 403 | none |
| GET `/link/../../outside/secret.txt` | read-write | 500 | none (textual escape rejected) |

On a share with `readonly: True`, GET `/link/top.txt` also returned the outside contents, and PROPFIND `/link/sub/` listed them.

## Scope of the finding

**Reading** works at any depth under the link, including on a read-only share.

**Direct children of the link.** Plain PUT, DELETE and COPY on `/link/<file>` return 403. This comes from the parent lookup (`request_server.py:689`, `:587`, `:790`, `:914`): the parent is the link itself, so the leaf check fires. MKCOL (`:525`) and LOCK on an unmapped URL (`:1249`) look up the parent too. It is not a symlink defense:

- One real directory level below the link (`/link/sub/x`), the operations succeed.
- A trailing `/.` gets DELETE and MOVE past the parent lookup even for a direct child. PUT with `/.` was not tried.

**A second route the finding does not mention.** `FolderResource.get_member_names` and `get_member` (`fs_dav_provider.py:238-253`, `:261-274`) have their symlink skips commented out (`:244-246`, `:265-267`). A recursive DELETE of a real directory that contains the link walks through it (`dav_provider.py:454-457`, `request_server.py:623-654`). The outside contents are deleted before the final `rmtree` raises on the link, so the 500 response does not mean nothing happened.

## Containment argument

1. Let `root/L` be a directory symlink to a target `T` outside the root.
2. A client requests `/L/sub/x`, where `x` is not a link.
3. `abspath` yields the string `root/L/sub/x`, and the prefix check passes.
4. `islink` examines only `x` and returns false.
5. The OS resolves `L` during the file operation and acts on `T/sub/x`, outside the root.

So passing both checks does not imply that the real path is inside the root. No race is involved: the link is static and one request is enough.

## Impact

- **Disclosure:** read and list files outside the root. Read access suffices; `readonly: true` does not stop it.
- **Integrity and destruction:** with write access, overwrite, create, move and delete outside files.
- **Limits:** reach is the link's target tree (and further links inside it), bounded by the server process's filesystem permissions. With no outward directory link in the share, there is no impact. Remote code execution and privilege escalation were not shown.

## Protections and counter-arguments

- `HTTPAuthenticator` decides who may connect, not which filesystem object a path reaches.
- `readonly` blocks writes but not reads.
- No `realpath` check is applied to request paths, and no chroot or `openat2`-style confinement is set up.
- `fs.protected_symlinks` covers only links in sticky world-writable directories.
- `shadow_map` is empty by default (`default_conf.py:41`) and does not affect this path.
- **"The operator made the link, so exposure is intended."** `follow_symlinks: false` is documented as not serving symlinked files and folders (`sample_wsgidav.yaml:155-156`; CHANGELOG 4.3.0 says access raises 403). GET `/link/` is refused while the content beneath it is served. A link may also arrive through an archive, a checkout or another local user.

This is a failure of a primary control (confinement to the share root), not of a defense-in-depth layer.

## Not established

- Behavior on Windows (symlinks and junctions) or macOS.
- Behavior behind a real HTTP server or proxy. One that normalizes dot segments could stop the `/.` variant; the verdict does not depend on it.
- How often real deployments have outward directory links.

## Review gates

Process, reachability, real impact, PoC validation, bounds (no numeric bounds; the containment argument applies) and environment all passed.
