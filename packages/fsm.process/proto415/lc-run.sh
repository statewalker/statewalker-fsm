#!/bin/bash
# usage: lc-run.sh <cmd> <size>
cd /home/user/proto415-lifecycle/packages/fsm.process
exec timeout 900 node --expose-gc --conditions=source --import /home/user/proto415-lifecycle/node_modules/.pnpm/tsx@4.23.15/node_modules/tsx/dist/esm/index.mjs proto415/lifecycle.ts "$@"
