import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'てくてくlog システム設計書',
  description: 'てくてくlog 1次リリース版のアーキテクチャ・データモデル・業務フロー',
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-12 scroll-mt-6">
      <h2 className="text-lg font-bold text-main mb-3 pb-2" style={{ borderBottom: '1px solid var(--border_main)' }}>
        {title}
      </h2>
      <div className="text-sm text-main leading-relaxed">{children}</div>
    </section>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl px-4 py-3 inline-block" style={{ backgroundColor: 'var(--bg_lv3)', border: '1px solid var(--border_main)' }}>
      {children}
    </div>
  )
}

const TOC = [
  { id: 'overview',     label: '1. プロジェクト概要' },
  { id: 'architecture', label: '2. アーキテクチャ構成' },
  { id: 'stack',        label: '3. 技術スタック' },
  { id: 'data-model',   label: '4. データモデル' },
  { id: 'flow',         label: '5. 業務フロー' },
  { id: 'api',          label: '6. API仕様' },
  { id: 'roadmap',      label: '7. ロードマップ' },
]

export default function SystemDesignPage() {
  return (
    <div className="min-h-screen bg-lv1">
      <div className="max-w-3xl mx-auto px-4 py-8">

        {/* ヘッダー */}
        <header className="mb-8 text-center">
          <div className="text-5xl mb-2">📐</div>
          <h1 className="text-2xl font-bold text-main">てくてくlog システム設計書</h1>
          <p className="text-xs text-sub mt-2">1次リリース版（2026-05）／ Next.js 14 + Supabase + Vercel</p>
        </header>

        {/* 目次 */}
        <nav className="card mb-8">
          <p className="text-xs font-medium text-sub mb-2">目次</p>
          <ul className="space-y-1">
            {TOC.map(item => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="text-sm text-theme hover:underline">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* 1. プロジェクト概要 */}
        <Section id="overview" title="1. プロジェクト概要">
          <p className="mb-3">
            てくてくlogは個人ユーザー向けのウォーキング習慣管理アプリ。iPhoneのヘルスケアに蓄積された歩数を iOS ショートカット経由でSupabaseに同期し、日次・週次・月次の歩数推移、目標達成状況、推奨カロリーとPFCバランス、Google Maps を使った散歩コース提案を1つのWebアプリで提供する。
          </p>
          <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
            <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)' }}>
              <p className="text-sub mb-1">公開URL</p>
              <p className="text-main break-all">app-du0000dus-projects.vercel.app</p>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)' }}>
              <p className="text-sub mb-1">フェーズ</p>
              <p className="text-main">Phase 1（MVP）</p>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)' }}>
              <p className="text-sub mb-1">ホスティング</p>
              <p className="text-main">Vercel</p>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)' }}>
              <p className="text-sub mb-1">DB / Auth</p>
              <p className="text-main">Supabase（Tokyo）</p>
            </div>
          </div>
        </Section>

        {/* 2. アーキテクチャ */}
        <Section id="architecture" title="2. アーキテクチャ構成">
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="text-xs font-medium text-sub mb-2">📱 iPhone</p>
              <div className="flex flex-wrap gap-2 text-xs">
                <Card>ヘルスケア</Card>
                <span className="self-center text-sub">→</span>
                <Card>iOSショートカット</Card>
                <span className="self-center text-sub">→</span>
                <Card>POST /api/sync-steps</Card>
              </div>
              <p className="text-xs text-sub mt-2">Chrome / Safari からは Web アプリを利用</p>
            </div>

            <div className="text-center text-sub">↓</div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="text-xs font-medium text-sub mb-2">▲ Vercel（Next.js 14 App Router）</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <Card>/login</Card>
                <Card>/onboarding</Card>
                <Card>/dashboard</Card>
                <Card>/steps</Card>
                <Card>/goals</Card>
                <Card>/nutrition</Card>
                <Card>/routes</Card>
                <Card>/settings</Card>
                <Card>/api/sync-steps</Card>
                <Card>/guide（公開）</Card>
                <Card>/system-design（本ページ）</Card>
              </div>
            </div>

            <div className="text-center text-sub">↓</div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="text-xs font-medium text-sub mb-2">🗄 Supabase（PostgreSQL + Auth）</p>
              <div className="flex flex-wrap gap-2 text-xs">
                <Card>Auth（Google OAuth）</Card>
                <Card>tekuteku_users</Card>
                <Card>tekuteku_step_goals</Card>
                <Card>tekuteku_step_logs</Card>
              </div>
            </div>

            <div className="text-center text-sub">↓</div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="text-xs font-medium text-sub mb-2">☁ Google Cloud</p>
              <div className="flex flex-wrap gap-2 text-xs">
                <Card>OAuth 2.0</Card>
                <Card>Maps JavaScript API</Card>
                <Card>Directions API</Card>
              </div>
            </div>
          </div>
        </Section>

        {/* 3. 技術スタック */}
        <Section id="stack" title="3. 技術スタック">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg_lv3)' }}>
                  <th className="text-left p-2 font-medium text-sub">分類</th>
                  <th className="text-left p-2 font-medium text-sub">採用技術</th>
                  <th className="text-left p-2 font-medium text-sub">バージョン</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['フロントエンド', 'Next.js（App Router）', '14.x'],
                  ['CSS', 'Tailwind CSS', '3.x'],
                  ['言語', 'TypeScript', '5.x'],
                  ['グラフ', 'Recharts', '2.x'],
                  ['地図', 'Google Maps JavaScript API', '—'],
                  ['ルート生成', 'Google Directions API', '—'],
                  ['DB', 'Supabase（PostgreSQL）', '—'],
                  ['認証', 'Supabase Auth + Google OAuth', '—'],
                  ['ホスティング', 'Vercel', '—'],
                ].map(([cat, tech, ver], i) => (
                  <tr key={i} style={{ borderTop: '1px solid var(--border_main)' }}>
                    <td className="p-2 text-sub">{cat}</td>
                    <td className="p-2 text-main">{tech}</td>
                    <td className="p-2 text-sub">{ver}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* 4. データモデル */}
        <Section id="data-model" title="4. データモデル（PostgreSQL）">
          <div className="space-y-4">
            <div>
              <p className="font-medium text-main mb-2">tekuteku_users（ユーザープロフィール）</p>
              <pre className="text-xs p-3 rounded-xl overflow-x-auto" style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}>
{`id              uuid          PK / auth.users.id と一致
display_name    text          表示名
gender          text          'female' | 'male'
height_cm       numeric       身長
weight_kg       numeric       体重
age             integer       年齢
activity_level  text          'sedentary' | 'light' | 'moderate' | 'active'
api_token       uuid          iOSショートカット認証用（不変）
created_at      timestamptz
updated_at      timestamptz`}
              </pre>
            </div>

            <div>
              <p className="font-medium text-main mb-2">tekuteku_step_goals（歩数目標）</p>
              <pre className="text-xs p-3 rounded-xl overflow-x-auto" style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}>
{`id              uuid          PK
user_id         uuid          FK → tekuteku_users.id
daily_goal      integer       日次目標歩数（既定 8,000）
weekly_goal     integer       週次目標歩数（既定 56,000）
monthly_goal    integer       月次目標歩数（既定 240,000）
updated_at      timestamptz`}
              </pre>
            </div>

            <div>
              <p className="font-medium text-main mb-2">tekuteku_step_logs（歩数記録）</p>
              <pre className="text-xs p-3 rounded-xl overflow-x-auto" style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}>
{`id              uuid          PK
user_id         uuid          FK → tekuteku_users.id
log_date        date          記録日（YYYY-MM-DD）
step_count      integer       歩数
source          text          'healthkit' | 'manual'
synced_at       timestamptz
created_at      timestamptz

UNIQUE (user_id, log_date)   -- 同日同期は UPSERT で上書き`}
              </pre>
            </div>

            <p className="text-xs text-sub p-3 rounded-xl" style={{ backgroundColor: 'var(--bg_lv2)' }}>
              🔐 全テーブルで Row Level Security（RLS）有効。<code>auth.uid() = user_id</code> のレコードのみ読み書き可。
            </p>
          </div>
        </Section>

        {/* 5. 業務フロー */}
        <Section id="flow" title="5. 業務フロー">
          <div className="space-y-6">
            <div>
              <p className="font-medium text-main mb-2">5-1. 初回セットアップ</p>
              <ol className="list-decimal list-inside text-sub space-y-1 ml-2">
                <li>Google OAuthでログイン</li>
                <li><code>handle_new_user</code> トリガーで <code>tekuteku_users</code> 行が自動作成</li>
                <li>オンボーディング Step 1：プロフィール入力</li>
                <li>オンボーディング Step 2：APIトークン確認 + ショートカット作成（任意）</li>
                <li>オンボーディング Step 3：疎通テスト → ダッシュボードへ</li>
              </ol>
            </div>

            <div>
              <p className="font-medium text-main mb-2">5-2. 毎日の歩数記録（iOSショートカット）</p>
              <ol className="list-decimal list-inside text-sub space-y-1 ml-2">
                <li>ヘルスケアから当日の歩数を取得</li>
                <li>日付を <code>yyyy-MM-dd</code> 形式に整形</li>
                <li>辞書 <code>{`{step_count, log_date}`}</code> を構築</li>
                <li><code>POST /api/sync-steps</code>（Bearer 認証）</li>
                <li>サーバー側で <code>(user_id, log_date)</code> を UPSERT</li>
              </ol>
            </div>

            <div>
              <p className="font-medium text-main mb-2">5-3. データセキュリティ</p>
              <ul className="list-disc list-inside text-sub space-y-1 ml-2">
                <li>セッションは Supabase Cookie ベース（SSR対応）</li>
                <li>API ルートは Bearer Token で <code>tekuteku_users.api_token</code> を検索し user_id を特定</li>
                <li>RLS で他人のレコードへのアクセスは不可</li>
                <li>HTTPS 経由のみ（Vercel）</li>
              </ul>
            </div>
          </div>
        </Section>

        {/* 6. API仕様 */}
        <Section id="api" title="6. API仕様">
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg_lv3)' }}>
                  <th className="text-left p-2 font-medium text-sub">エンドポイント</th>
                  <th className="text-left p-2 font-medium text-sub">メソッド</th>
                  <th className="text-left p-2 font-medium text-sub">認証</th>
                  <th className="text-left p-2 font-medium text-sub">用途</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['/api/sync-steps', 'POST', 'Bearer Token', '歩数同期（iOSショートカット）'],
                  ['/api/complete-onboarding', 'POST', 'Cookie', 'オンボーディング完了Cookie発行'],
                  ['/auth/callback', 'GET', '—', 'Google OAuth コールバック'],
                ].map(([ep, m, auth, use], i) => (
                  <tr key={i} style={{ borderTop: '1px solid var(--border_main)' }}>
                    <td className="p-2 text-main font-mono">{ep}</td>
                    <td className="p-2 text-sub">{m}</td>
                    <td className="p-2 text-sub">{auth}</td>
                    <td className="p-2 text-sub">{use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <p className="font-medium text-main mb-2">/api/sync-steps リクエスト例</p>
            <pre className="text-xs p-3 rounded-xl overflow-x-auto" style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}>
{`POST /api/sync-steps
Content-Type: application/json
Authorization: Bearer <tekuteku_users.api_token>

{
  "log_date": "2026-05-11",
  "step_count": 8423
}

-- Response
{ "success": true, "log_date": "2026-05-11", "step_count": 8423 }`}
            </pre>
          </div>
        </Section>

        {/* 7. ロードマップ */}
        <Section id="roadmap" title="7. ロードマップ">
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="font-medium text-main mb-2">Phase 1（MVP）— 〜2ヶ月 ★ 今すぐ着手</p>
              <p className="text-xs text-sub mb-2">植松代表が日常使いできる最小機能版をリリース</p>
              <ul className="list-disc list-inside text-xs text-sub space-y-1">
                <li>認証（Supabase Auth + Google OAuth）</li>
                <li>初回設定（プロフィール + iOSショートカット手順）</li>
                <li>ダッシュボード（今日の歩数・達成率・週次サマリー）</li>
                <li>歩数記録（同期 + 日/曜日/月別グラフ）</li>
                <li>目標管理（日/週/月）</li>
                <li>コース提案（6コース・Google Maps）</li>
                <li>栄養管理（PFC・推奨カロリー）</li>
                <li>設定（プロフィール編集・テーマ切替）</li>
              </ul>
            </div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="font-medium text-main mb-2">Phase 2 — 3〜4ヶ月目</p>
              <p className="text-xs text-sub mb-2">継続利用を促すモチベーション機能の追加</p>
              <ul className="list-disc list-inside text-xs text-sub space-y-1">
                <li>コース保存（お気に入り）</li>
                <li>Google Maps アプリへのナビ連携</li>
                <li>達成バッジ（日/週/月）</li>
                <li>歩数の手動修正・削除</li>
                <li>達成履歴のカレンダー表示</li>
              </ul>
            </div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
              <p className="font-medium text-main mb-2">Phase 3 — 5ヶ月目〜（別途検討）</p>
              <p className="text-xs text-sub mb-2">利便性・継続性をさらに向上</p>
              <ul className="list-disc list-inside text-xs text-sub space-y-1">
                <li>PWA化（ホーム画面追加・プッシュ通知）</li>
                <li>AI コーチ機能（Claude API 連携） — 検討中</li>
                <li>体重ログ連携</li>
                <li>複数ユーザー共有（家族・友人） — 検討中</li>
              </ul>
            </div>
          </div>
        </Section>

        <footer className="text-center text-xs text-sub2 mt-12 mb-4">
          <p>📐 てくてくlog システム設計書 — 1次リリース版（2026-05）</p>
        </footer>
      </div>
    </div>
  )
}
