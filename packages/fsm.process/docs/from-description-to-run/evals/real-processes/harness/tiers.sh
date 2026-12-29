#!/usr/bin/env bash
# tiers.sh <path>…: names of models in copied logs become their tiers
grep -rlE 'claude-(haiku|sonnet|opus|fable)' "$@" | xargs -r sed -i -E 's/claude-haiku-[0-9-]+[0-9]/small tier/g; s/claude-sonnet-[0-9-]+[0-9]/normal tier/g; s/claude-(opus|fable)-[0-9-]+[0-9]/big tier/g'
