#!/bin/bash
# Builds the app, then runs every test side by side. One log per test in source/tests/logs.
cd "$(dirname "$0")"; export NODE_NO_WARNINGS=1; L=tests/logs; mkdir -p $L; node build.mjs || exit 1
T="tests/updater tests/model tests/duty tests/paste tests/alert tests/server tests/cal tests/mail tests/in tests/browser/in tests/browser/cal tests/browser/mail tests/browser/face tests/browser/move tests/browser/site tests/browser/start tests/browser/send tests/browser/ahead tests/browser/bin tests/browser/away tests/browser/another tests/browser/find tests/browser/tally tests/browser/roads tests/browser/fridge tests/browser/along tests/browser/selftest tests/browser/hostile tests/browser/app tests/browser/phones tests/browser/update tests/browser/buttons tests/browser/drives tests/browser/new"
for t in $T; do [ -f $t.test.mjs ] && (timeout 170 node $t.test.mjs > $L/$(echo ${t#tests/} | tr / -).log 2>&1; echo "exit $?" >> $L/$(echo ${t#tests/} | tr / -).log) & done
(timeout 170 node tests/browser/tour.test.mjs > $L/tour.log 2>&1; echo "exit $?" >> $L/tour.log) & wait
# the layout checker on every screen and pop-up, once per kind of family
for k in plain long xl none lots kid; do (timeout 170 node tests/browser/screens.test.mjs $k > $L/screens-$k.log 2>&1; echo "exit $?" >> $L/screens-$k.log) & done; wait
for f in $L/*.log; do echo "$(basename $f .log): $(grep -h ' passed' $f) $(tail -1 $f)"; done; ! grep -L '^exit 0' $L/*.log | grep .
