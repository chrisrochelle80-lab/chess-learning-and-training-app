#!/bin/bash
# usage: verify.sh <output dir>; runs all four parts side by side
cd "$(dirname "$0")"; i=0
for a in "lessons 0/2" "lessons 1/2" "openings 0/2" "openings 1/2"; do i=$((i+1)); timeout 110 node verify.js $a > "$1/v$i.txt" 2>&1 & done; wait; timeout 30 node verify.js endgames 0/1 > "$1/v5.txt" 2>&1
cat "$1"/v[1-5].txt
