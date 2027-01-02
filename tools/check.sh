#!/bin/sh
# Everything in one go: build, all tests, and the ready-to-publish check. Stops at the first thing that fails.
# While a chapter is still being written, "sh tools/check.sh draft" skips the publish check.
# GitHub runs this before every publish (.github/workflows/publish.yml).
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp)
cp bank.js "$out.bank"
python3 bank/build.py > "$out" 2>&1 || { tail -5 "$out"; echo "The sentence bank doesn't build."; exit 1; }
if ! cmp -s bank.js "$out.bank"; then
  echo "bank.js was out of date and has been rebuilt."
  [ "$1" = draft ] || { echo "Commit the new bank.js, then run this again."; exit 1; }
fi
python3 -m unittest discover -s tests > "$out" 2>&1 || { grep -E "^(FAIL|ERROR|AssertionError)" "$out"; echo "Build tests failed."; exit 1; }
echo "Build tests pass."
node --test tests/test_app.js tests/test_content.js tests/test_ends.js > "$out" 2>&1 || { grep -E "^ *not ok|^ +(c[0-9]|rejects|.*to fix)|planted" "$out" | head -60; echo "App or content tests failed."; exit 1; }
echo "App and content tests pass."
[ "$1" = draft ] || node tools/ready.js ${SUMMA_LIVE:+"$SUMMA_LIVE"}
