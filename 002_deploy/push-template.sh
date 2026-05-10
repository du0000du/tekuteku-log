#!/bin/bash
# ============================================================
# 汎用デプロイスクリプト
# 使い方:
#   1. REPO, APP, FILES を変更する
#   2. run-template.bat をダブルクリックして実行
# ============================================================
set -e

# --- 設定 ---
REPO="/c/Users/YOUR_USERNAME/Desktop/temp-YOUR_APP"   # 一時クローン先
APP="/c/Users/YOUR_USERNAME/Desktop/YOUR_APP_FOLDER"  # アプリ作業フォルダ
COMMIT_MSG="feat: YOUR_COMMIT_MESSAGE"                # コミットメッセージ
LOG="$APP/push_log.txt"
GIT_EMAIL="YOUR_EMAIL"
GIT_NAME="YOUR_NAME"

# --- デプロイするファイル一覧 ---
# cp "$APP/SOURCE" "DEST_IN_REPO"
FILES=(
  "app/globals.css:app/globals.css"
  "app/layout.tsx:app/layout.tsx"
  "tailwind.config.ts:tailwind.config.ts"
  "app/(protected)/dashboard/page.tsx:app/(protected)/dashboard/page.tsx"
  "app/(protected)/settings/page.tsx:app/(protected)/settings/page.tsx"
)

# --- 以下は変更不要 ---
echo "=== Start $(date) ===" > "$LOG"

if [ ! -d "$REPO/.git" ]; then
  echo "Cloning repo..." >> "$LOG"
  git clone https://github.com/YOUR_GITHUB/YOUR_REPO.git "$REPO" >> "$LOG" 2>&1
else
  echo "Pulling latest..." >> "$LOG"
  cd "$REPO" && git pull origin main >> "$LOG" 2>&1
fi

cd "$REPO"
echo "Copying files..." >> "$LOG"

for entry in "${FILES[@]}"; do
  src="${entry%%:*}"
  dst="${entry##*:}"
  cp "$APP/$src" "$dst"
  echo "  copied: $dst" >> "$LOG"
done

echo "Files copied." >> "$LOG"

git add -A >> "$LOG" 2>&1

if git diff --cached --quiet; then
  echo "Nothing new to commit. Already deployed." >> "$LOG"
else
  git -c user.email="$GIT_EMAIL" -c user.name="$GIT_NAME" \
    commit -m "$COMMIT_MSG" >> "$LOG" 2>&1
  echo "Committed." >> "$LOG"
fi

echo "Pushing..." >> "$LOG"
git push origin main >> "$LOG" 2>&1
echo "Push exit: $?" >> "$LOG"
echo "HEAD: $(git log --oneline -1)" >> "$LOG"
echo "=== Done $(date) ===" >> "$LOG"
