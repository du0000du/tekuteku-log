# Next.js 14 + Supabase スターターテンプレート

草野球記録アプリから抽出した汎用スターター。  
**認証・テーマ・デザイントークン・クエリキャッシュ・PWA・デプロイスクリプト**がセットになっている。

## このテンプレートが含むもの

| カテゴリ | ファイル | 内容 |
|---|---|---|
| 認証 | `middleware.ts` | Supabase Auth ルートガード |
| 認証 | `lib/supabase/client.ts` | ブラウザクライアント |
| 認証 | `lib/supabase/server.ts` | サーバークライアント（SSR対応） |
| 認証 | `app/login/page.tsx` | メールリンク認証UI |
| 認証 | `app/auth/callback/route.ts` | Auth コールバック処理 |
| テーマ | `app/(protected)/_components/ThemeProvider.tsx` | light/dark/system 切替 |
| テーマ | `app/globals.css` | デザイントークン（CSS変数）+ Tailwind ベース |
| テーマ | `tailwind.config.ts` | トークン→Tailwindクラスのマッピング |
| キャッシュ | `lib/query-cache.ts` | クライアントサイドQueryCache（30秒TTL・重複排除） |
| レイアウト | `app/layout.tsx` | RootLayout（テーマ・PWA manifest） |
| レイアウト | `app/(protected)/_components/Nav.tsx` | サイドバーナビゲーション |
| ダッシュボード | `app/(protected)/dashboard/page.tsx` | ダッシュボードひな型 |
| 設定 | `app/(protected)/settings/page.tsx` | テーマ切替・ログアウト |
| PWA | `public/manifest.json` | PWA マニフェスト |
| デプロイ | `002_deploy/push-template.sh` | GitHub→Vercel デプロイスクリプト |
| デプロイ | `002_deploy/run-template.bat` | Windows バッチ（ダブルクリック実行） |
| ドキュメント | `CLAUDE.md` | Claude Code 向けプロジェクト設定 |

## クイックスタート

### 1. リポジトリ作成

```bash
# GitHub で新規リポジトリを作成してから:
git clone https://github.com/YOUR_NAME/YOUR_APP.git
cd YOUR_APP
cp -r /path/to/this-template/* .
npm install
```

### 2. Supabase プロジェクト作成

1. https://supabase.com でプロジェクト新規作成
2. Settings → API から URL と anon key をコピー
3. `.env.local` を作成:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

4. Authentication → Email → "Enable Email Confirmations" を OFF（マジックリンクのみ使う場合）

### 3. ローカル起動

```bash
npm run dev
```

http://localhost:3000 → ログイン画面 → メールを入力 → マジックリンクでログイン

### 4. Vercel デプロイ

1. Vercel で新規プロジェクト → GitHub リポジトリ連携
2. Environment Variables に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` を追加
3. `002_deploy/run-template.bat` をダブルクリックして初回プッシュ

---

## カスタマイズガイド

### アプリ名を変える

- `app/layout.tsx` の `metadata.title` と `description`
- `public/manifest.json` の `name` と `short_name`
- `app/(protected)/_components/Nav.tsx` のロゴ部分

### テーマカラーを変える

`app/globals.css` の `:root` と `.dark` ブロック内の CSS 変数を変更:

```css
:root {
  --bg_lv1: #ffffff;    /* ページ背景 */
  --bg_lv2: #f5f5f5;    /* カード背景 */
  --theme: #2563eb;     /* アクセントCTA（ブランドカラー） */
  --accent: #f59e0b;    /* 強調色 */
  /* ... */
}
```

### ナビゲーション項目を変える

`app/(protected)/_components/Nav.tsx` の `navItems` 配列を編集。

### DB テーブルを追加する

Supabase SQL エディターでマイグレーションを実行後、`lib/supabase/types.ts` に型定義を追加。

---

## ファイル構造

```
YOUR_APP/
├── app/
│   ├── (protected)/          # 認証必須ルート
│   │   ├── _components/      # 共通コンポーネント
│   │   │   ├── Nav.tsx
│   │   │   └── ThemeProvider.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   └── settings/
│   │       └── page.tsx
│   ├── auth/callback/
│   │   └── route.ts
│   ├── login/
│   │   └── page.tsx
│   ├── globals.css
│   └── layout.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── types.ts
│   └── query-cache.ts
├── public/
│   └── manifest.json
├── middleware.ts
├── tailwind.config.ts
├── next.config.ts
├── CLAUDE.md
└── 002_deploy/
    ├── push-template.sh
    └── run-template.bat
```

---

## 依存パッケージ

```json
{
  "dependencies": {
    "next": "14.x",
    "react": "18.x",
    "react-dom": "18.x",
    "@supabase/ssr": "latest",
    "@supabase/supabase-js": "latest"
  },
  "devDependencies": {
    "typescript": "5.x",
    "tailwindcss": "3.x",
    "autoprefixer": "latest",
    "postcss": "latest",
    "@types/react": "18.x",
    "@types/node": "latest"
  }
}
```

---

## このテンプレートの設計思想（草野球アプリで実証済み）

- **ハードコードカラー禁止**: すべての色を CSS 変数経由で管理 → テーマ切替が容易
- **Server Component ファースト**: データフェッチはサーバーサイドで、インタラクションだけ Client Component
- **クエリキャッシュで UX 向上**: 30秒 TTL のシンプルなキャッシュで重複リクエストを排除
- **認証は Supabase Magic Link**: パスワード管理不要で友人への展開が簡単
- **デプロイは bat ダブルクリックで完結**: `temp-` ワークディレクトリ方式で本番リポジトリへ安全プッシュ
