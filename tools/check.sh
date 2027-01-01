#!/bin/sh
# Everything in one go: build, all tests, and the ready-to-publish check.
# While a chapter is still being written, "sh tools/check.sh draft" skips the publish check.
cd "$(dirname "$0")/.." || exit 1
python3 bank/build.py > /dev/null || { python3 bank/build.py | tail -3; exit 1; }
python3 -m unittest discover -s tests 2>&1 | tail -1
node --test tests/test_app.js tests/test_content.js > /tmp/summa-tests.txt 2>&1; ok=$?
if [ $ok -ne 0 ]; then grep -E "^ *not ok|^ +(c[0-9]|rejects|.*to fix)" /tmp/summa-tests.txt | head -60; echo "Tests failed. Full output: /tmp/summa-tests.txt"; exit 1; fi
echo "App and content tests pass."
[ "$1" = draft ] || node tools/ready.js
