#!/usr/bin/env bash
set -euo pipefail
project=micrommo-77c6e
cd "$(dirname "$0")/.."
command -v gcloud >/dev/null
command -v firebase >/dev/null
command -v openssl >/dev/null
npm ci --prefix rtl
firebase projects:list --non-interactive --json | node -e '
let raw=""; process.stdin.on("data",x=>raw+=x); process.stdin.on("end",()=>{
  const r=JSON.parse(raw); if(!r.result?.some(p=>p.projectId==="micrommo-77c6e")){
    console.error("Sign in to Cloud Shell with a Firebase owner of micrommo-77c6e.");process.exit(1);
  }
});'
if ! gcloud billing projects describe "$project" --format='value(billingEnabled)' | grep -qi '^true$'; then
  echo "Open the Firebase console and link the approved Blaze billing account to The Rec Club first."
  exit 1
fi
gcloud services enable secretmanager.googleapis.com cloudscheduler.googleapis.com --project "$project"
if ! gcloud secrets describe RTL_ENTROPY --project "$project" >/dev/null 2>&1; then
  openssl rand -hex 32 | firebase functions:secrets:set RTL_ENTROPY --data-file=- --project "$project" --non-interactive
fi
firebase deploy --only 'firestore:indexes,functions:rtl' --project "$project" --non-interactive
printf '\n%s\n' "Firebase functions and index deployment submitted for The Rec Club." "No existing rules were published. Verify Cloud Scheduler and wait for new indexes to build before merging the Pages branch."
