import type { Metadata } from 'next'
import { ShortcutTabs } from './ShortcutTabs'

export const metadata: Metadata = {
  title: 'てくてくlog セットアップガイド',
  description: 'iPhoneショートカットを使った歩数自動記録の設定方法',
}

const APP_URL = 'https://app-du0000dus-projects.vercel.app'

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-10 scroll-mt-6">
      <h2 className="text-lg font-bold text-main mb-3 pb-2" style={{ borderBottom: '1px solid var(--border_main)' }}>
        {title}
      </h2>
      <div className="text-sm text-main leading-relaxed">{children}</div>
    </section>
  )
}

const TOC = [
  { id: 'intro',          label: '1. はじめに' },
  { id: 'env',            label: '2. 動作環境' },
  { id: 'login',          label: '3. ログイン手順' },
  { id: 'onboarding',     label: '4. 初回セットアップ' },
  { id: 'shortcut',       label: '5. iPhoneショートカット（任意）' },
  { id: 'troubleshoot',   label: '6. トラブルシューティング' },
]

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-lv1">
      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* ヘッダー */}
        <header className="mb-8 text-center">
          <div className="text-5xl mb-2">🚶‍♀️</div>
          <h1 className="text-2xl font-bold text-main">てくてくlog セットアップガイド</h1>
          <p className="text-sm text-sub mt-1">歩数自動記録の設定方法</p>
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

        {/* 1. はじめに */}
        <Section id="intro" title="1. はじめに">
          <p>
            てくてくlogは植松さん専用のウォーキング習慣管理アプリです。
            iPhoneのヘルスケアデータを iOS ショートカット経由でアプリに自動記録できます。
          </p>
        </Section>

        {/* 2. 動作環境 */}
        <Section id="env" title="2. 動作環境">
          <ul className="space-y-1">
            <li>・<b>ブラウザ</b>：Chrome（推奨）または Safari</li>
            <li>・<b>iPhone</b>：iOS 16以降推奨</li>
            <li>・<b>Googleアカウント</b>：必須</li>
          </ul>
          <p className="text-xs text-sub mt-3 p-3 rounded-xl" style={{ backgroundColor: 'var(--bg_lv3)' }}>
            ⚠️ Safari は ITP（Intelligent Tracking Prevention）の影響でログインが不安定になることがあります。Chromeの利用を強く推奨します。
          </p>
        </Section>

        {/* 3. ログイン手順 */}
        <Section id="login" title="3. ログイン手順">
          <ol className="list-decimal list-inside space-y-2">
            <li>iPhone で <b>Chrome</b> を開く</li>
            <li>
              <code className="break-all" style={{ color: 'var(--theme)' }}>{APP_URL}</code> にアクセス
            </li>
            <li>「<b>Googleでログイン</b>」をタップ</li>
            <li>Googleアカウントを選択</li>
            <li>オンボーディング画面が表示されたら次の章へ</li>
          </ol>
          <div className="mt-4 p-4 rounded-xl" style={{ backgroundColor: 'var(--bg_lv2)' }}>
            <p className="text-xs font-medium text-main mb-2">ホーム画面に追加する方法（Chrome）</p>
            <ol className="list-decimal list-inside text-xs text-sub space-y-1">
              <li>Chrome で URL を開いた状態で右上の「…」メニューをタップ</li>
              <li>「ホーム画面に追加」を選択</li>
              <li>名前を「てくてくlog」にして「追加」</li>
            </ol>
          </div>
        </Section>

        {/* 4. 初回セットアップ */}
        <Section id="onboarding" title="4. 初回セットアップ（オンボーディング）">
          <div className="space-y-4">
            <div>
              <p className="font-medium text-main">Step 1: プロフィール入力</p>
              <p className="text-sub mt-1">表示名・性別・身長・体重・年齢・活動量を入力 → 「次へ」</p>
            </div>
            <div>
              <p className="font-medium text-main">Step 2: APIトークン確認とショートカット作成（任意）</p>
              <p className="text-sub mt-1">画面に表示されたAPIトークンをコピーし、必要であれば下の章のショートカットを作成。後から設定してもOK。</p>
            </div>
            <div>
              <p className="font-medium text-main">Step 3: テスト送信</p>
              <p className="text-sub mt-1">「APIの疎通確認」で接続成功を確認 → 「完了してダッシュボードへ」</p>
            </div>
          </div>
          <p className="text-xs text-sub mt-3 p-3 rounded-xl" style={{ backgroundColor: 'var(--bg_lv3)' }}>
            💡 APIトークンはあとで「設定 → ショートカットのセットアップ方法」からも確認できます。
          </p>
        </Section>

        {/* 5. ショートカット作成 */}
        <Section id="shortcut" title="5. iPhoneショートカットの作り方（任意）">
          <p className="mb-4 text-sub">
            3 種類のショートカットを作ります。<b>① 毎日</b> をベースに、② ③ はフィルタを変えるだけです。
          </p>
          <ShortcutTabs />
        </Section>

        {/* 6. トラブルシューティング */}
        <Section id="troubleshoot" title="6. トラブルシューティング">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg_lv3)' }}>
                  <th className="text-left p-2 font-medium text-sub">症状</th>
                  <th className="text-left p-2 font-medium text-sub">対処法</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Safari でログインできない', 'Chrome に切り替える'],
                  ['ログイン後に再びログイン画面に戻る', 'プライベートブラウズ解除、Chromeを使う'],
                  ['APIトークンが表示されない', '設定画面 →「APIトークンを再生成」'],
                  ['歩数が記録されない', 'ショートカットの Bearer トークンを貼り直す'],
                  ['「接続失敗」と表示される', 'Wi-Fi/通信状態を確認して再試行'],
                  ['ショートカット実行後にエラー', 'Content-Type ヘッダーが application/json か確認'],
                  ['辞書のキーがエラーになる', 'step_count / log_date を厳密に半角・小文字で入力'],
                  ['取り込んだはずなのに反映されない', '同じ日付は上書きされる仕様（再送OK）'],
                ].map(([k, v], i) => (
                  <tr key={i} style={{ borderTop: '1px solid var(--border_main)' }}>
                    <td className="p-2 text-main">{k}</td>
                    <td className="p-2 text-sub">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <footer className="text-center text-xs text-sub2 mt-12 mb-4">
          <p>🚶‍♀️ てくてくlog で歩く習慣を楽しく続けましょう</p>
        </footer>
      </div>
    </div>
  )
}
