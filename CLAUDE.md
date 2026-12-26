# CLAUDE.md — てくてくlog

## 開発の流れ（クラウド）

GitHub がコードの正本。ローカルPCのフォルダには依存しない。

1. `master` から作業ブランチを切る（`feat/…`・`fix/…`）
2. 修正して `npm run typecheck` と `npm run build` を通す
3. push して Pull Request を作る → Vercel がプレビューURLを自動で作る
4. 植松さんがスマホでプレビューを確認し、承認する
5. `master` にマージ → 本番へ自動デプロイ

毎週の改善の回し方・承認の取り方・公開前の確認は `docs/運用フロー.md`。

## 鉄則

- **承認前に `master` へマージしない・直接 push しない。** マージした時点で本番に公開される
- **`npx vercel --prod` や `002_deploy/` のスクリプトを使わない。** GitHub と本番の中身がずれる（旧PC運用の名残）
- **DBは本番1つだけで、草野球成績アプリと共有。** 変更前に `supabase/README.md` を読み、SQLを提示して承認を得る
- **ハードコードカラー禁止。** `bg-blue-500` 等ではなく下記のデザイントークンを使う
- **秘密情報をコミットしない。** 環境変数は Vercel で管理（項目は `.env.example`）
- 1つの改修 = 1つの Pull Request。編集するファイルは先に全文を読む

## プロジェクト概要

- **本番URL**: https://app-du0000dus-projects.vercel.app （iPhoneのショートカットもこのURLに送信しているため変更しない）
- **Vercel**: `du0000dus-projects/app`（`prj_RRoCqITfQ0tEI9bRWjD2TCeAJQXu`）
- **Supabase**: `gankicjpcfmiarmhzeqs`
- **スタック**: Next.js 15 App Router / Supabase / Tailwind CSS / Recharts
- **認証**: Google OAuth（Supabase Auth）

## セットアップ

```bash
npm ci
npm run typecheck
# 値がなくてもダミーでビルド確認できる
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy npm run build
```

## デザイントークン

| クラス | 用途 |
|---|---|
| `bg-lv1` / `bg-lv2` / `bg-lv3` | ページ / カード / 入力・テーブルの背景 |
| `text-main` / `text-sub` / `text-sub2` | 本文 / 補足 / 最小テキスト |
| `bg-theme` / `text-theme` | ブランドカラー |
| `bg-accent` / `text-accent` | アクセントカラー |
| `text-pos` / `text-neg` | 良い / 悪い |
| `border-border-main` | ボーダー |
| `text-on-theme` | テーマ色の上に置く文字（白とは限らない） |

テーマは6種類。追加するときは `lib/themes.ts` と `app/globals.css` の両方に足し、`node scripts/check-contrast.mjs` を通す。

## ファイルマップ

- `app/(protected)/` — ログイン必須の画面（dashboard, steps, goals, routes, nutrition, settings, onboarding）
- `app/api/sync-steps/` — iPhoneショートカットからの歩数受信
- `app/api/cafes/` — 周辺カフェ検索（OpenStreetMap）
- `app/guide/`・`app/system-design/` — ログイン不要の公開ページ
- `middleware.ts` — ログインとオンボーディングの誘導
- `lib/health-data.ts` — 歩数・目標・名前の共通の取得元（ホーム・歩数・目標が使い回す）
- `lib/date.ts` — 日付の計算（端末の時刻で判定。`toISOString()` で「今日」を作らない）
- `docs/` — 運用フロー・要件定義・技術設計・ロードマップ・改修案
