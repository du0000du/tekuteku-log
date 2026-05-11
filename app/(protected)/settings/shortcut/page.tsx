'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type TabId = 'today' | 'week' | 'month'

const TABS: { id: TabId; label: string; desc: string }[] = [
  { id: 'today', label: '毎日',   desc: '毎日1タップで今日の歩数を送信' },
  { id: 'week',  label: '7日分',  desc: '過去7日分をまとめて取り込み' },
  { id: 'month', label: '30日分', desc: '初回の30日分をまとめて取り込み' },
]

export default function ShortcutSetupPage() {
  const router = useRouter()
  const [tab, setTab] = useState<TabId>('today')
  const [apiToken, setApiToken] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('tekuteku_users')
        .select('api_token')
        .eq('id', user.id)
        .single()
      if (data?.api_token) setApiToken(data.api_token)
    }
    load()
  }, [])

  const copyToken = () => {
    if (!apiToken) return
    navigator.clipboard.writeText(apiToken)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : ''

  return (
    <div className="px-4 py-6 pb-24 max-w-2xl mx-auto">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-sub mb-4 hover:text-main transition-colors"
      >
        ← 設定に戻る
      </button>
      <h1 className="text-xl font-bold text-main mb-2">📱 ショートカットのセットアップ</h1>
      <p className="text-sm text-sub mb-6">
        iPhoneのヘルスケアの歩数を、てくてくlog に送信するためのショートカット手順です。
      </p>

      {/* APIトークン */}
      <div className="card mb-6">
        <p className="text-xs text-sub mb-2">あなたの APIトークン</p>
        <div
          className="rounded-xl p-3 font-mono text-xs break-all mb-3"
          style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}
        >
          {apiToken || '読み込み中…'}
        </div>
        <button className="btn btn-secondary w-full" onClick={copyToken} disabled={!apiToken}>
          {copied ? 'コピーしました！' : 'トークンをコピー'}
        </button>
      </div>

      {/* タブ */}
      <div className="flex gap-2 mb-4">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="flex-1 py-2 rounded-xl text-sm font-medium border transition-all"
            style={{
              backgroundColor: tab === t.id ? 'var(--theme)' : 'var(--bg_lv3)',
              color: tab === t.id ? 'var(--theme_text)' : 'var(--text_main)',
              borderColor: tab === t.id ? 'var(--theme)' : 'var(--border_main)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card">
        <p className="text-sm text-sub mb-4">{TABS.find(t => t.id === tab)?.desc}</p>

        {tab === 'today' && <TodayShortcut appUrl={appUrl} />}
        {tab === 'week'  && <RangeShortcut appUrl={appUrl} days={7}  shortcutName="てくてくlog 7日分取り込み" />}
        {tab === 'month' && <RangeShortcut appUrl={appUrl} days={30} shortcutName="てくてくlog 30日分取り込み" />}
      </div>

      <p className="text-xs text-sub2 mt-6">
        ⚠️ Bearer の後ろには半角スペースを必ず1つ入れてください。<br />
        辞書のキー名 <code>step_count</code> / <code>log_date</code> は半角・小文字で正確に入力してください。
      </p>
    </div>
  )
}

function StepRow({ num, children }: { num: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 items-start">
      <div
        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
        style={{ backgroundColor: 'var(--theme)', color: 'var(--theme_text)' }}
      >
        {num}
      </div>
      <div className="text-sm text-main">{children}</div>
    </div>
  )
}

function TodayShortcut({ appUrl }: { appUrl: string }) {
  return (
    <div className="space-y-3">
      <StepRow num="1">「ショートカット」アプリを開き <strong>＋</strong> で新規ショートカット作成</StepRow>
      <StepRow num="2">
        <strong>ヘルスケアのサンプルを検索</strong>：種類 <em>歩数</em> / フィルタ「<em>開始日 が今日である</em>」 / グループ分け<em>日</em> / 並び順序<em>開始日（新しい順）</em> / 制限 <em>1項目</em>
      </StepRow>
      <StepRow num="3">
        <strong>日付のフォーマット</strong>：日付 = ヘルスケアのサンプルの「<em>開始日</em>」、書式 <em>カスタム</em> = <code>yyyy-MM-dd</code>
      </StepRow>
      <StepRow num="4">
        <strong>辞書</strong>：
        <ul className="list-disc pl-4 mt-1 space-y-0.5">
          <li>キー <code>step_count</code> / 値 = ヘルスケアのサンプルの「値」（数値）</li>
          <li>キー <code>log_date</code> / 値 = フォーマット済みの日付</li>
        </ul>
      </StepRow>
      <StepRow num="5">
        <strong>URLの内容を取得</strong>：
        <ul className="list-disc pl-4 mt-1 space-y-0.5">
          <li>URL: <code className="break-all">{appUrl}/api/sync-steps</code></li>
          <li>方法: <code>POST</code></li>
          <li>ヘッダー: <code>Authorization</code> = <code>Bearer &lt;トークン&gt;</code></li>
          <li>ヘッダー: <code>Content-Type</code> = <code>application/json</code></li>
          <li>本文: <code>JSON</code> → 辞書（手順4の変数）</li>
        </ul>
      </StepRow>
      <StepRow num="6">
        ショートカット名を <strong>「てくてくlog 今日の歩数」</strong> として保存。ホーム画面に追加すると毎日タップしやすい
      </StepRow>
    </div>
  )
}

function RangeShortcut({ appUrl, days, shortcutName }: { appUrl: string; days: number; shortcutName: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-sub">
        「毎日」ショートカットとほぼ同じ手順。フィルタ・繰り返し・変数を以下に変更します。
      </p>
      <StepRow num="1">
        <strong>ヘルスケアのサンプルを検索</strong>：種類 <em>歩数</em> / フィルタ「<em>開始日 が次の過去の期間内 {days}日</em>」 / グループ分け<em>日（必須）</em> / 並び順序<em>開始日（古い順）</em> / 制限<em>オフ</em>
      </StepRow>
      <StepRow num="2">
        <strong>各項目を繰り返す</strong>を追加（繰り返す対象 = ヘルスケアのサンプル）。<br />
        以降の <em>日付のフォーマット</em>・<em>辞書</em>・<em>URLの内容を取得</em> はすべて「繰り返し」の中に入れる
      </StepRow>
      <StepRow num="3">
        <strong>日付のフォーマット</strong>の日付は「<em>繰り返し項目の開始日</em>」に変更（書式 <code>yyyy-MM-dd</code>）
      </StepRow>
      <StepRow num="4">
        <strong>辞書</strong>の <code>step_count</code> の値は「<em>繰り返し項目の値</em>」に変更
      </StepRow>
      <StepRow num="5">
        <strong>URLの内容を取得</strong>：
        <ul className="list-disc pl-4 mt-1 space-y-0.5">
          <li>URL: <code className="break-all">{appUrl}/api/sync-steps</code></li>
          <li>方法: <code>POST</code></li>
          <li>ヘッダー: <code>Authorization</code> = <code>Bearer &lt;トークン&gt;</code></li>
          <li>ヘッダー: <code>Content-Type</code> = <code>application/json</code></li>
          <li>本文: <code>JSON</code> → 辞書（手順4の変数）</li>
        </ul>
      </StepRow>
      <StepRow num="6">
        ショートカット名を <strong>「{shortcutName}」</strong> として保存
      </StepRow>
    </div>
  )
}
