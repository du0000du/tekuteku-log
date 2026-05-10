#!/bin/bash
# てくてくlog — Vercel デプロイスクリプト
# 使い方: run-deploy.bat をダブルクリック

set -e
APP="/c/Users/daiki/Desktop/000_Uematsu/003_事業/04_てくてくlog/app"
LOG="$APP/push_log.txt"

echo "=== Deploy Start $(date) ===" > "$LOG"
cd "$APP"

# Gitコミット
git add -A >> "$LOG" 2>&1
if git diff --cached --quiet; then
  echo "No changes to commit." >> "$LOG"
else
  git -c user.email="d.uematsu@transdata.tv" -c user.name="Daiki Uematsu" \
    commit -m "feat: update" >> "$LOG" 2>&1
  echo "Committed." >> "$LOG"
fi

# Vercelへデプロイ
echo "Deploying to Vercel..." >> "$LOG"
npx vercel --prod --yes >> "$LOG" 2>&1
echo "Deploy exit: $?" >> "$LOG"
echo "=== Done $(date) ===" >> "$LOG"

cat "$LOG"
