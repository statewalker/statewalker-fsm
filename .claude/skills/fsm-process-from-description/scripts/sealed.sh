#!/usr/bin/env bash
# sealed.sh <folder of fakes> <command…>: runs a command (a check's run with a real agent) that reaches the outside
# systems only through their fakes. An agent whose fake does not know a command looks for the real tool and calls it
# by its full path (evals f1, f2 s3 and f5 s7: /usr/local/bin/gh, with the person's credentials). So, for the command
# alone: the credentials of those tools are gone, gh knows no host, and, where the system allows a mount of its own
# (Linux, root), every real copy of a faked tool answers that it is out of reach. git and node stay: fixtures use them.
# Not covered: an agent that calls the service itself (curl), where a proxy of the machine adds credentials. Run a real
# agent on a library whose fakes stand for a service this machine can write to only with invented names in its source.
fakes=$1; shift
unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN GITLAB_TOKEN NPM_TOKEN NODE_AUTH_TOKEN
none=$(mktemp -d); trap 'rm -rf "$none"' EXIT
export GH_HOST=fake.invalid GH_CONFIG_DIR="$none" NPM_CONFIG_USERCONFIG="$none/npmrc" npm_config_userconfig="$none/npmrc"
real=()
for f in "$fakes"/*; do
  [ -f "$f" ] || continue
  name=$(basename "$f"); case $name in git|node) continue;; esac
  while read -r p; do p=$(readlink -f "$p"); [ "$p" = "$(readlink -f "$f")" ] || real+=("$p"); done < <(type -aP "$name")
done
if [ ${#real[@]} -gt 0 ]; then
  printf '#!/bin/sh\necho "$0 is out of reach in this test: call the tool by its name" >&2\nexit 127\n' > "$none/stub"; chmod +x "$none/stub"
  if unshare -m mount --bind "$none/stub" "${real[0]}" 2>/dev/null; then
    unshare -m bash -c 'stub=$1; n=$2; shift 2; for p in "${@:1:n}"; do mount --bind "$stub" "$p"; done; exec "${@:n+1}"' _ "$none/stub" "${#real[@]}" "${real[@]}" "$@"
    exit $?
  fi
  echo "sealed: ${real[*]} can still be called by path, without credentials (no mount allowed here)" >&2
fi
"$@"
