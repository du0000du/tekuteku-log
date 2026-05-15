# CLAUDE.md — てくてくlog

このプロジェクトで作業を開始する前に、必ず以下を参照すること。

## 鉄則（必ず守ること）

- **ハードコードカラー禁止**: `bg-blue-500` 等は使わず、デザイントークン（`bg-theme`, `text-main` 等）のみ使用する
- **デプロイ必須3点セット**: デプロイスクリプトに `layout.tsx` / `globals.css` / `tailwind.config.ts` を必ず含める
- **デプロイはダブルクリックで**: スクリプト作成後、`002_deploy/run-*.bat` をダブルクリックして自動デプロイまで完結させる

## プロジェクト概要

- **URL**: https://app-du0000dus-projects.vercel.app
- **Vercelプロジェクト**: du0000dus-projects/app
- **Supabase**: https://gankicjpcfmiarmhzeqs.supabase.co
- **スタック**: Next.js 14 App Router / Supabase / Tailwind CSS
- **作業ディレクトリ**: `C:\Users\daiki\Desktop\000_Uematsu\003_事業\04_てくてくlog\app\`

## デザイントークン早見表

| Tailwindクラス | 用途 |
|---|---|
| `bg-lv1` | ページ背景 |
| `bg-lv2` | カード背景 |
| `bg-lv3` | 入力・テーブル背景 |
| `text-main` | メインテキスト |
| `text-sub` | サブテキスト |
| `text-sub2` | 最小テキスト |
| `bg-theme` / `text-theme` | ブランドカラー |
| `bg-accent` / `text-accent` | アクセントカラー |
| `text-pos` | 正（利益・成功） |
| `text-neg` | 負（損失・エラー） |
| `border-border-main` | ボーダー |

## ファイルマップ

- `app/(protected)/` — 認証必須ルート
- `app/(protected)/_components/` — 共通コンポーネント（Nav, ThemeProvider）
- `app/login/` — ログイン画面（マジックリンク認証）
- `app/auth/callback/` — Auth コールバック
- `lib/supabase/` — Supabase クライアント（client.ts: ブラウザ, server.ts: SSR）
- `lib/query-cache.ts` — クライアントサイドQueryCache
- `middleware.ts` — ルートガード（未認証 → /login）
- `002_deploy/` — デプロイスクリプト（.sh + .bat）

## デプロイ手順

1. ファイルを編集して保存
2. `002_deploy/` の適切な `run-*.bat` をダブルクリック
3. ログファイルで `Push exit: 0` を確認
4. Vercel ダッシュボードで Ready を確認
