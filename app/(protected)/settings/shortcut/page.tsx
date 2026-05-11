'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Tab = 'today' | '7days' | '30days'

export default function ShortcutPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('today')
  const [apiToken, setApiToken] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    async function loadToken() {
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
    loadToken()
  }, [])

  function copyToken() {
    if (!apiToken) return
    navigator.clipboard.writeText(apiToken)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : ''

  const tabs: { id: Tab; label: string }[] = [
    { id: 'today',  label: '今日の歩数' },
    { id: '7days',  label: '7日分まとめて' },
    { id: '30days', label: '30日分まとめて' },
  ]

  const todaySteps = [
    { num: '1', text: '「ショートカット」アプリを開き「+」で新規作成' },
    { num: '2', text: '「アクションを追加」→「ヘルスケア」→「ヘルスケアのサンプルを検索」→「歩数」→「今日」' },
    { num: '3', text: '「アクションを追加」→「スクリプティング」→「日付」を追加。「日付のフォーマット」を選択し「カスタム」で yyyy-MM-dd に設定' },
    { num: '4', text: '「アクションを追加」→「辞書」を追加。キーに step_count / 値に「歩数の変数」、キーに log_date / 値に「日付の変数」を入力' },
    { num: '5', text: `「URLの内容を取得」を追加。URL: ${appUrl}/api/sync-steps、方法: POST、ヘッダー: Authorization = Bearer <コピーしたトークン>、本文: JSON として辞書を選択` },
    { num: '6', text: 'ショートカットを「てくてくログ同期」という名前で保存してホーム画面に追加' },
  ]

  const multiDaySteps = (days: number) => [
    { num: '1', text: '「ショートカット」アプリを開き「+」で新規作成' },
    { num: '2', text: `「アクションを追加」→「スクリプティング」→「繰り返す」を追加。繰り返し回数を ${days} に設定` },
    { num: '3', text: '繰り返しブロック内に「アクションを追加」→「スクリプティング」→「日付」を追加。「日付から加算/減算」で「繰り返しインデックス - 1」日を減算' },
    { num: '4', text: '「日付のフォーマット」を選択し「カスタム」で yyyy-MM-dd に設定' },
    { num: '5', text: '「アクションを追加」→「ヘルスケア」→「ヘルスケアのサンプルを検索」→「歩数」→「特定の日付範囲」で上記の日付を指定' },
    { num: '6', text: '「アクションを追加」→「辞書」を追加。キーに step_count / 値に「歩数の変数」、キーに log_date / 値に「フォーマット済み日付の変数」を入力' },
    { num: '7', text: `「URLの内容を取得」を追加。URL: ${appUrl}/api/sync-steps、方法: POST、ヘッダー: Authorization = Bearer <コピーしたトークン>、本文: JSON として辞書を選択` },
    { num: '8', text: `ショートカットを「てくてくログ ${days}日分同期」という名前で保存` },
  ]

  const currentSteps = tab === 'today' ? todaySteps : multiDaySteps(tab === '7days' ? 7 : 30)

  return (
    <div className="p-4 pb-24 max-w-lg mx-auto">
      {/* 戻るボタン */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-sub mb-4 hover:text-main transition-colors"
      >
        ← 設定に戻る
      </button>

      <h1 className="text-xl font-bold text-main mb-1">ショートカットのセットアップ</h1>
      <p className="text-sm text-sub mb-6">
        iPhoneのショートカットアプリを使って歩数を自動記録できます。
      </p>

      {/* APIトークン */}
      <div className="card mb-6">
        <p className="text-sm font-medium text-sub mb-2">① あなたのAPIトークンをコピー</p>
        <div
          className="rounded-xl p-3 font-mono text-xs break-all mb-2"
          style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}
        >
          {apiToken || '読み込み中…'}
        </div>
        <button
          className="btn btn-secondary w-full"
          onClick={copyToken}
          disabled={!apiToken}
        >
          {copied ? 'コピーしました！' : 'トークンをコピー'}
        </button>
      </div>

      {/* タブ切り替え */}
      <div className="card">
        <p className="text-sm font-medium text-sub mb-3">② 作成するショートカットの種類を選択</p>
        <div className="flex rounded-xl overflow-hidden mb-4" style={{ backgroundColor: 'var(--bg_lv3)' }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 py-2 text-xs font-medium transition-all rounded-xl"
              style={{
                backgroundColor: tab === t.id ? 'var(--theme)' : 'transparent',
                color: tab === t.id ? 'var(--theme_text)' : 'var(--text_sub)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 手順 */}
        <div className="space-y-3">
          {currentSteps.map(item => (
            <div key={item.num} className="flex gap-3 items-start">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                style={{ backgroundColor: 'var(--theme)', color: 'var(--theme_text)' }}
              >
                {item.num}
              </div>
              <p className="text-sm text-main">{item.text}</p>
            </div>
          ))}
        </div>

        {tab === 'today' && (
          <div
            className="mt-4 p-3 rounded-xl text-xs text-sub"
            style={{ backgroundColor: 'var(--bg_lv3)' }}
          >
            💡 毎日このショートカットを実行することで、今日の歩数が自動的に記録されます。ホーム画面に追加しておくと便利です。
          </div>
        )}
        {tab !== 'today' && (
          <div
            className="mt-4 p-3 rounded-xl text-xs text-sub"
            style={{ backgroundColor: 'var(--bg_lv3)' }}
          >
            💡 過去のデータをまとめて取り込みたい場合に使用します。初回セットアップ時や、しばらく記録できなかったときに便利です。
          </div>
        )}
      </div>
    </div>
  )
}
