#!/usr/bin/env bash
# Fails when a change touches a frozen path. Reads the changed file names on stdin, one per line.
# Usage: git diff --name-only BASE...HEAD | scripts/check-frozen-paths.sh [allow]
#
# Frozen: packages/fsm/ (@statewalker/fsm). The human's condition on statewalker/statewalker-root#687:
# the fully-persistent runs work changes only @statewalker/fsm-process.core. Only the human lifts
# it for a pull request, with the `fsm-change-approved` label (passed here as "allow").
set -euo pipefail
frozen='^packages/fsm/'
hits=$(grep -E "$frozen" || true)
if [ -z "$hits" ]; then
  echo "No frozen path changed."
  exit 0
fi
if [ "${1:-}" = "allow" ]; then
  echo "Frozen paths changed, allowed by the fsm-change-approved label:"
  echo "$hits"
  exit 0
fi
echo "::error::This pull request changes packages/fsm/ (@statewalker/fsm), which is frozen (statewalker/statewalker-root#687). Only the human lifts it, with the fsm-change-approved label."
echo "$hits"
exit 1
