#!/bin/sh
cd "$(dirname "$0")" && for t in test/*.mjs; do node "$t" || exit 1; done
