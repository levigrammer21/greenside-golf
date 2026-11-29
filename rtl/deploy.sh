#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $# -ne 1 ]]; then
  printf '%s\n' 'Usage: bash rtl/deploy.sh FIREBASE_WORKER_UID'
  exit 2
fi
node rtl/spark-rules.mjs "$1"
