#!/bin/bash
# Makes the resume PDF from its web page, with a local server and a headless Chrome of its own.
# Usage: bash tools/build-resume.sh [input.html] [output.pdf]
# Stops, and keeps the old PDF, unless the new one has exactly one page (set PAGES for another number).
# Full resume: PAGES=2 bash tools/build-resume.sh pages/resume.html assets/docs/anmol-gupta-resume-full.pdf
# Defaults: tools/resume-one-page.html and assets/docs/anmol-gupta-resume.pdf. The input must be inside this repo.
# Set CHROME to use a Chrome binary from another location.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd -P)
chrome=${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
want=${PAGES:-1}
input=${1:-$root/tools/resume-one-page.html}
output=${2:-$root/assets/docs/anmol-gupta-resume.pdf}
fail() { echo "build-resume: $*" >&2; exit 1; }

[ -f "$input" ] || fail "no such page: $input"
[ -d "$(dirname "$output")" ] || fail "no such folder: $(dirname "$output")"
[ -x "$chrome" ] || fail "Chrome not found at $chrome; set CHROME"
input=$(cd "$(dirname "$input")" && pwd -P)/$(basename "$input")
case $input in "$root"/*) ;; *) fail "the page must be inside $root" ;; esac

tmp=$(mktemp -d)
server= browser=
cleanup() {
  for pid in $browser $server; do kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; done
  rm -rf "$tmp"
}
trap cleanup EXIT
trap 'exit 1' INT TERM

python3 -u -m http.server 0 --bind 127.0.0.1 --directory "$root" >"$tmp/server.log" 2>&1 &
server=$!
port=
for _ in $(seq 50); do
  port=$(sed -n 's/^Serving HTTP on .* port \([0-9]*\).*/\1/p' "$tmp/server.log")
  [ -n "$port" ] && break
  sleep 0.1
done
[ -n "$port" ] || fail "the local server did not start: $(cat "$tmp/server.log")"

"$chrome" --headless=new --user-data-dir="$tmp/profile" --no-first-run --no-default-browser-check \
  --disable-extensions --no-pdf-header-footer --print-to-pdf="$tmp/resume.pdf" \
  "http://127.0.0.1:$port/${input#"$root"/}" >"$tmp/chrome.log" 2>&1 &
browser=$!
for _ in $(seq 600); do
  kill -0 "$browser" 2>/dev/null || break
  sleep 0.1
done
kill -0 "$browser" 2>/dev/null && fail "Chrome did not finish within 60 seconds"
status=0
wait "$browser" || status=$?
browser=
[ "$status" -eq 0 ] || fail "Chrome exited with error $status: $(cat "$tmp/chrome.log")"

[ -s "$tmp/resume.pdf" ] || fail "Chrome made no PDF: $(cat "$tmp/chrome.log")"
# Chrome writes one uncompressed "/Type /Page" object per page.
pages=$(LC_ALL=C grep -aoE '/Type */Page([^s]|$)' "$tmp/resume.pdf" | wc -l | tr -d ' ')
[ "$pages" -eq "$want" ] || fail "the PDF has $pages pages, needs exactly $want; kept the old file. Shorten the content or lower the --r-* sizes"
mv "$tmp/resume.pdf" "$output"
echo "Wrote $output"
