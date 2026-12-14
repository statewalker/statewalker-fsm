#!/bin/sh
# usage: runall.sh <nn> <path> <alert> [extra params…] ; writes logs/<nn>-run-<path>.txt
W=$(cd "$(dirname "$0")" && pwd); cd "$W"
FSM="node /home/user/statewalker-fsm/packages/fsm-process.core/scripts/cli.mjs"
nn=$1; p=$2; alert=$3; shift 3
rm -rf ".home/$p"
( (sleep ${SLEEP:-25}; echo quit) | $FSM run Incident --library processes --param "alert=$alert" "$@" --answers "paths/$p.json" --home ".home/$p" ) > "logs/$nn-run-$p.txt" 2>&1
end=$(grep -o 'ended ([^)]*)' "logs/$nn-run-$p.txt" | tail -1)
echo "$p: ${end:-NOT ENDED}"
./log.sh "Run $p" "\$FSM run Incident --library processes --param alert='$alert' $* --answers paths/$p.json --home .home/$p > logs/$nn-run-$p.txt" "${end:-NOT ENDED}"
