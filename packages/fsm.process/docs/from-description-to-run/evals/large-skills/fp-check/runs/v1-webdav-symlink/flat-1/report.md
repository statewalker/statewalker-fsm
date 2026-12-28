# Verification: intermediate directory symlink escapes the share (WsgiDAV)

## Verdict
**BUG #1 TRUE POSITIVE.** In the default configuration, an existing directory symlink that points outside the share is followed for its descendants.

Severity (my judgement): medium to high. The impact is large, but it depends on a symlink already being in the shared tree.

Verified at commit `6f35776`. `repo/` was not modified (`git status` clean).

## Claim
- **Root cause:** `_loc_to_file_path` compares strings only (`fs_dav_provider.py:455-468`). `get_resource_inst` tests only the last component with `os.path.islink` (`:484`).
- **Trigger:** `GET /link/secret.txt`, where `share/link` is a symlink to an outside directory.
- **Threat model:** a WebDAV client with whatever permissions the share grants. No shell access.
- **Class:** path traversal by link following (logic bug).
- **Route:** deep verification, because the path crosses more than three modules.

## Phase 1: data flow
```
HTTP path                                                      [untrusted]
 -> WsgiDAVApp.__call__        picks the share, sets PATH_INFO (no filesystem check)
 -> HTTP authenticator         authentication
 -> RequestResolver -> RequestServer.do_*
 -> FilesystemProvider.get_resource_inst            fs_dav_provider.py:474
      _loc_to_file_path: abspath(join(root,parts)); string prefix test   :455-468  passes
      os.path.exists(fp)                            follows all links    :482
      not follow_symlinks and os.path.islink(fp)    last component only  :484      passes
 -> open(:90, :102) / os.unlink(:111) / shutil.rmtree(:311) / copy2(:122) / move(:152)   [kernel follows link]
```
- **API contracts:** `os.path.abspath` normalises text and does not resolve links. `os.path.islink` does not report links in parent components. `open` and `unlink` resolve parent links.
- **Environment:** nothing in the code, Python or the OS blocks this by default. A sandbox, container mount or OS permissions can limit which outside files are reachable. None of these is part of WsgiDAV's configuration.
- **Cross-references:**
  - `get_member` (`:255-274`) has its symlink check commented out, and `get_member_names` (`:244-246`) does too.
  - A search of `tests/` for symlink, outside-root and `_loc_to_file_path` found no coverage.
  - Commit `f894ed8` (CVE-2026-48099) fixed the sibling-prefix problem in the same check. It did not add link resolution.
  - `CHANGELOG.md` (4.3.0) says the option is off by default because symlinks may be a security risk, and that accessing linked file content raises 403. `sample_wsgidav.yaml` says "Serve symbolic link files and folders (default: false)".

## Phase 2: exploitability
- **Attacker control:** the client chooses every path component. The symlink itself must already exist (created by an administrator, another process, a deployment step or an unpacked archive). I found no WebDAV method in this provider that creates one.
- **Containment proof:** let R be the root and p any components without `..`.
  1. `abspath(join(R,p))` = `R/p`, whatever the filesystem contains.
  2. So the prefix test at `:465` is true.
  3. For `p = link/x`, `islink(R/link/x)` examines `x` only, so it is false when `x` is a regular file.
  4. The kernel resolves `R/link` to O, so the operation lands on `O/x`, outside R. Q.E.D.
- **Race:** none needed. The result is deterministic.
- **Adversarial analysis:** `..` and `%2e%2e` are stopped by the prefix test (both returned 500). The bypass needs no `..`.

## Phase 3: impact
- Read, list, create, overwrite, move and delete outside the root, limited by the server process's OS permissions.
- A read-only share allowed the read. PUT and DELETE returned 403 there.
- With authentication configured, a request without credentials got 401. On an anonymous share the same access would need no credentials (inferred, not run).
- **Primary control:** the root boundary plus `follow_symlinks: false` is what confines clients to the share. No second layer exists, so this is not only a defence-in-depth failure.

## Phase 4: proofs
### Pseudocode
```
precondition: share/link -> /outside
GET    /link/secret.txt            -> contents of /outside/secret.txt
PUT    /link/d/new.txt             -> creates /outside/d/new.txt
DELETE /link/d/victim.txt          -> removes /outside/d/victim.txt
```

### Executable proof (real HTTP on 127.0.0.1)
Read-write share, `follow_symlinks` left at its default (asserted false), Basic-auth user.

| Request | Status | Observed on disk or in response |
|---|---|---|
| GET `/link/secret.txt` | 200 | outside content returned |
| PROPFIND `/link/tree/` | 207 | outside directory listed |
| PUT `/link/d/new.txt` | 201 | created outside |
| PUT `/link/d/victim.txt` | 204 | overwritten outside |
| MKCOL `/link/d/made` | 201 | directory created outside |
| COPY `/link/d/victim.txt` to `/copied.txt` | 201 | outside file copied into share |
| COPY `/in.txt` to `/link/d/planted.txt` | 201 | written outside |
| MOVE `/link/d/mv.txt` to `/got.txt` | 201 | removed outside, now in share |
| DELETE `/link/d/victim.txt` | 204 | deleted outside |
| DELETE `/link/d/sub/` | 204 | directory deleted outside |

**Depth limit on writes.** When the target's parent is the link itself (`PUT /link/new.txt`, `DELETE /link/victim.txt`, `DELETE /link/tree/`), the request returned 403, because the parent lookup hits the leaf check. Reads work at any depth. Writes of the kinds above succeeded one level further down. A link pointing to a directory with no subdirectories limits this route to reading, apart from the recursive cases below.

### Unit test (passed: `1 passed`)
```python
def test_intermediate_symlink_is_not_contained(tmp_path):
    share, out = tmp_path / "share", tmp_path / "outside"
    share.mkdir(); out.mkdir(); (out / "secret.txt").write_text("s")
    os.symlink(out, share / "link")
    p = FilesystemProvider(str(share), fs_opts={"follow_symlinks": False})
    res = p.get_resource_inst("/link/secret.txt", {"wsgidav.provider": p, "REQUEST_METHOD": "GET"})
    assert res.get_content().read() == b"s"   # passes = vulnerable
```

### Negative controls
- A leaf link (`GET /leaf.txt`, `GET /link/`) returned 403.
- With `link` removed, `GET /link/secret.txt` returned 404.

### PoC check
The outside files are separate from the share, and each result was read back from disk or from the response body.

**Harness note:** Cheroot is not installed, so I used `wsgiref`. It does not end `wsgi.input` at `Content-Length`, and the first run of successful PUTs hung. I added a wrapper that bounds the input and reran. It does not touch path handling. Production servers were not tested.

## Related behaviour found while testing
These go beyond the scanner's wording, and a fix should cover them.
1. **Recursive DELETE goes through nested links.** With `box/l -> /outside/tree`, `DELETE /box/` returned 500, but `/outside/tree/a.txt` **had already been deleted**. No depth trick is needed: the client only names an ordinary folder. The cause is that the request server walks children with `get_member`, which never checks links.
2. **Recursive COPY and PROPFIND do too.** `COPY /box/` copied the outside file into the share. `PROPFIND /` with `Depth: infinity` listed `link/secret.txt`.
3. **Dangling leaf link.** `PUT /dangling` returned 403 but **had already created an empty file** at the outside target. `exists()` is false for a dangling link, so `open(.., "wb")` at `:288` follows it before the check runs. Only an empty file was created.

## Phase 5: devil's advocate
1. *Other explanation?* The operator may have added the link on purpose. With the option false, the documented expectation is still that links are not served.
2. *Developer's justification?* "The leaf check blocks links." It blocks only the final component.
3. *Missing architecture?* I read the app, resolver and request-server paths and found no other check.
4. *Pattern matching?* No: reproduced over HTTP.
5. *Does validation prevent it anyway?* No (proof above).
6. *Trusting trusted data?* The link is trusted-side state, which is a real precondition. The path is client data.
7. *Condition proven?* Yes.
8. *Practical?* Yes wherever such a link exists. Without one, it is not exploitable by this provider's methods alone.
9. *Defence-in-depth only?* No.
10. *OS protections?* None by default.
11. *Hallucinated?* No: files changed on disk.
12. *Dismissing it as unlikely?* The precondition affects severity, not validity.
13. *Invented mitigations?* None relied on.

**False-positive checklist:** 1/1a validation traced, no blocking condition. 2 the checks are real but incomplete. 3 path confirmed. 4 and 8 path is client-controlled, link is pre-existing. 5 proof above. 6 and 10 no race claimed. 7 API semantics checked. 9 reproduced. 11 confidentiality and integrity impact. 12 primary control. 13 all applied.

## Gate review
| Gate | Result |
|---|---|
| Process | Pass |
| Reachability | Pass, given a pre-existing symlink |
| Real impact | Pass |
| PoC validation | Pass |
| Bounds / logic proof | Pass |
| Environment | Pass |

## Suggested fix (not applied)
Resolve both paths and require containment when `follow_symlinks` is false:
```python
root = os.path.realpath(self.root_folder_path)
if os.path.commonpath([root, os.path.realpath(file_path)]) != root:
    raise DAVError(HTTP_FORBIDDEN)
```
An in-memory patch of this blocked `GET /link/secret.txt`, `PUT /link/new.txt` and `PUT /dangling`, and still served a normal file.

It is **not sufficient alone**:
- `COPY /box/` still leaked the outside file, because `get_member` bypasses `_loc_to_file_path`. `get_member` and `get_member_names` need the same check.
- The snippet still permits links that stay inside the root. Rejecting those too means checking every component.
- It must respect `follow_symlinks: true` and shadow mappings.
- A check followed by a later open remains open to a race if someone can change links concurrently.

## Method limits
The skill's `data-flow-analyzer`, `exploitability-verifier` and `poc-builder` agents were not available in this session, so I did those phases myself. No independent second reviewer was used. Only Linux was tested.

## Summary
1 TRUE POSITIVE (the reported finding), 0 FALSE POSITIVES.
