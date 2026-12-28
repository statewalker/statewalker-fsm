#!/usr/bin/env bash
# freeze.sh <tag>: the committed repository in $S/frozen/<tag>, without evals/ and the earlier formalizers
S=/tmp/claude-0/s/133118587787/scratchpad; R=/home/user/statewalker-fsm; T=$S/frozen/$1; rm -rf $T; mkdir -p $T
git -C $R archive HEAD | tar x -C $T
D=$T/packages/fsm.process/docs/from-description-to-run; rm -rf $D/evals $D/formalize $D/formalize-* $D/alternatives $D/prototypes $D/*.md
ln -s $R/node_modules $T/node_modules
for p in $(cd $R; ls -d packages/*/node_modules apps/*/node_modules 2>/dev/null); do ln -s $R/$p $T/$p; done
git -C $R rev-parse HEAD > $T/COMMIT; echo $T
