#!/usr/bin/env bash
# Takes the manual's pictures from a demo copy, three chapters at a time. Usage: tools/run.sh [chapter ...]   (no names: all)
# Needs DEMO_URL, DEMO_EMAIL, DEMO_PASSWORD and DEMO_FILES. Never point it at the real website: it adds and deletes content.
cd "$(dirname "$0")/capture" || exit 1
: "${DEMO_URL:?}" "${DEMO_EMAIL:?}" "${DEMO_PASSWORD:?}" "${DEMO_FILES:?}"
[ "$DEMO_EMAIL" = admin@example.com ] || { echo 'Refusing: use a demo copy whose admin is admin@example.com'; exit 1; }
# "a+b" runs b after a, because b uses what a made.
[ $# -gt 0 ] || set -- projects+plans+change common start confirm pictures $(ls *.mjs | sed 's/\.mjs$//' | grep -vxE 'projects|plans|change|common|start|confirm|pictures')
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'for n in $(echo {} | tr + " "); do node $n.mjs 2>&1 || { echo "$n: STOPPED"; break; }; done'
