#!/bin/sh
set -eu
mkdir -p .runtime
.runtime/ironplcc compile -o .runtime/test.iplc conveyor.st test/scan.st
.runtime/ironplcvm run .runtime/test.iplc --scans 8 --dump-vars >.runtime/trace
grep '^Cycle: 8$' .runtime/trace
grep '^Passed: 8$' .runtime/trace
