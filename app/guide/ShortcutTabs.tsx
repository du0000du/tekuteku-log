'use client'
import { useState } from 'react'

type TabKey = 'daily' | 'weekly' | 'monthly'

const TABS: { key: TabKey; label: string; subtitle: string }[] = [
  { key: 'daily',   label: '① 毎日',   subtitle: '今日の歩数を1タップで送る' },
  { key: 'weekly',  label: '② 7日分',  subtitle: 'まとめて7日分を取り込む' },
  { key: 'monthly', label: '③ 30日分', subtitle: '初期導入で過去30日分を取り込む' },
]

const APP_URL = 'https://app-du0000dus-projects.vercel.app'

function Step({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 items-start">
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
        style={{ backgroundColor: 'var(--theme)', color: 'var(--theme_text)' }}
      >
        {n}
      </div>
      <div className="text-sm text-main leading-relaxed">{children}</div>
    </div>
  )
}

function DailyContent() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        毎日1回タップするだけで、その日の歩数が自動でアプリに記録されます。
      </p>
      <div className="space-y-3">
        <Step n="1">「<b>ショートカット</b>」アプリを開き、右上の「<b>＋</b>」で新規ショートカットを作成</Step>
        <Step n="2">
          「<b>ヘルスケアのサンプルを検索</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>種類：<b>Steps（歩数）</b></li>
            <li>フィルタ：「開始日 が今日である」</li>
            <li>グループ分け：<b>日</b></li>
            <li>並び順序：開始日 / 新しい順</li>
            <li>制限：オン / <b>1項目</b></li>
          </ul>
        </Step>
        <Step n="3">
          「<b>日付のフォーマット</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>日付：ヘルスケアのサンプルの「開始日」</li>
            <li>書式：<b>カスタム</b> → <code className="px-1 rounded" style={{ backgroundColor: 'var(--bg_lv3)' }}>yyyy-MM-dd</code></li>
          </ul>
        </Step>
        <Step n="4">
          「<b>辞書</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>キー：<code>step_count</code> ／ 値：ヘルスケアのサンプルの「値」（<b>数値</b>）</li>
            <li>キー：<code>log_date</code> ／ 値：フォーマット済みの日付</li>
          </ul>
        </Step>
        <Step n="5">
          「<b>URLの内容を取得</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>URL：<code className="break-all" style={{ color: 'var(--theme)' }}>{APP_URL}/api/sync-steps</code></li>
            <li>方法：<b>POST</b></li>
            <li>ヘッダー① ：<code>Authorization</code> ／ <code>Bearer &lt;あなたのトークン&gt;</code>（半角スペース必須）</li>
            <li>ヘッダー② ：<code>Content-Type</code> ／ <code>application/json</code></li>
            <li>本文：<b>JSON</b> → 辞書（④の変数）を選択</li>
          </ul>
        </Step>
        <Step n="6">右上「<b>完了</b>」→ 名前を「<b>てくてくlog 今日の歩数</b>」にして保存し、ホーム画面に追加</Step>
      </div>
    </div>
  )
}

function WeeklyContent() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        週1回タップで、過去7日分の歩数をまとめて記録します。毎日ショートカットを下記の通りに変えるだけ。
      </p>
      <div className="space-y-3">
        <Step n="1">
          アクション①のフィルタを変更：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>フィルタ：「開始日 が次の過去の期間内 <b>7日</b>」</li>
            <li>グループ分け：<b>日</b>（必須）</li>
            <li>並び順序：開始日 / <b>古い順</b></li>
            <li>制限：<b>オフ</b>（全件取得）</li>
          </ul>
        </Step>
        <Step n="2">
          アクション②〜④を <b>繰り返しブロックの中</b> に入れる：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>「各項目を繰り返す」を追加（繰り返し対象：ヘルスケアのサンプル）</li>
            <li>②の日付は「<b>繰り返し項目の開始日</b>」に変更</li>
            <li>③の <code>step_count</code> の値は「<b>繰り返し項目の値</b>」に変更</li>
          </ul>
        </Step>
        <Step n="3">名前は「<b>てくてくlog 7日分取り込み</b>」で保存</Step>
      </div>
    </div>
  )
}

function MonthlyContent() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        初回セットアップ時の過去30日分の取り込み用です。<b>7日分ショートカットのフィルタを「30日」に変えるだけ</b>。
      </p>
      <div className="space-y-3">
        <Step n="1">
          アクション①のフィルタを「開始日 が次の過去の期間内 <b>30日</b>」に変更
        </Step>
        <Step n="2">名前は「<b>てくてくlog 30日分取り込み</b>」で保存</Step>
      </div>
      <p className="text-xs text-sub mt-2 p-3 rounded-xl" style={{ backgroundColor: 'var(--bg_lv3)' }}>
        💡 同じ日付は最新の値で上書きされる仕様なので、何度実行しても安全です。
      </p>
    </div>
  )
}

export function ShortcutTabs() {
  const [active, setActive] = useState<TabKey>('daily')

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className="flex-1 py-2 px-3 rounded-xl text-sm font-medium transition-all border"
            style={{
              backgroundColor: active === t.key ? 'var(--theme)' : 'var(--bg_lv3)',
              color: active === t.key ? 'var(--theme_text)' : 'var(--text_main)',
              borderColor: active === t.key ? 'var(--theme)' : 'var(--border_main)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-sub mb-4">
        {TABS.find(t => t.key === active)?.subtitle}
      </p>
      {active === 'daily'   && <DailyContent />}
      {active === 'weekly'  && <WeeklyContent />}
      {active === 'monthly' && <MonthlyContent />}
    </div>
  )
}
