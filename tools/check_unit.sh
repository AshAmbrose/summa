#!/bin/sh
# Check one unit while you write it: sh tools/check_unit.sh c6a 20     (20 = how many sentences it should have)
cd "$(dirname "$0")/.." || exit 1
python3 bank/build.py > /tmp/summa-build.$$ 2>&1 || { grep ERROR /tmp/summa-build.$$; echo "Fix this first: the bank doesn't build."; exit 1; }
node tools/check_unit.js "$1" "$2"
