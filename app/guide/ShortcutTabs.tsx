'use client'
import { useState } from 'react'

type TabKey = 'daily' | 'week7' | 'day30' | 'day90plus'

const TABS: { key: TabKey; label: string; subtitle: string }[] = [
  { key: 'daily',     label: '① 毎日',     subtitle: '今日の歩数を1タップで送る' },
  { key: 'week7',     label: '② 7日分',    subtitle: '過去7日分をまとめて取り込む' },
  { key: 'day30',     label: '③ 30日分',   subtitle: '初回や月1回の一括取り込み' },
  { key: 'day90plus', label: '④ 過去90日+', subtitle: '30日以上前のデータを分割取り込み' },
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

function CommonMistakes() {
  return (
    <div className="p-3 rounded-xl text-xs mt-4 space-y-1" style={{ backgroundColor: 'var(--bg_lv3)' }}>
      <p className="font-semibold text-main">⚠️ よくある間違い</p>
      <p>❌ グループ分けを「毎回尋ねる」のまま実行 → 必ず「<b>日</b>」に変更</p>
      <p>❌ 書式設定で「値（歩数）」を選ぶ → 必ず「<b>開始日</b>」を選択</p>
      <p>❌ step_count フィールドをテキスト型にする → 「<b>数字</b>」型を選択</p>
      <p>❌ 辞書（Dictionary）ステップを本文に使う → URLアクションの「<b>新規フィールドを追加</b>」で直接設定</p>
    </div>
  )
}

function TwoHundredError() {
  return (
    <div
      className="p-3 rounded-xl text-xs mt-3 space-y-1"
      style={{ backgroundColor: 'var(--bg_lv3)', border: '1px solid var(--neg)' }}
    >
      <p className="font-semibold" style={{ color: 'var(--neg)' }}>
        ⚠️「200個のヘルスケア項目…許可されていません」エラーが出た場合
      </p>
      <p><b>対策A（推奨）：</b>「設定」→「プライバシーとセキュリティ」→「ヘルスケア」→「ショートカット」→「すべてのヘルスケアデータへのアクセスを許可」をオン</p>
      <p><b>対策B：</b>④の分割取り込み方式を使う（30日ずつ3回に分けて実行）</p>
    </div>
  )
}

function DailyContent() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        毎日1回タップするだけで、今日の歩数が自動でアプリに記録されます。
      </p>
      <div className="space-y-3">
        <Step n="1">「<b>ショートカット</b>」アプリ → 右上「<b>＋</b>」で新規作成</Step>
        <Step n="2">
          「<b>ヘルスケアのサンプルを検索</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>種類：<b>Steps</b></li>
            <li>フィルタ：「開始日 が今日である」</li>
            <li>グループ分け：<b>日</b></li>
            <li>並び順序：開始日 / 新しい順</li>
            <li>制限：オン / <b>1項目</b></li>
          </ul>
        </Step>
        <Step n="3">
          「<b>繰り返し項目を書式設定</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>変数「繰り返し項目」をタップ → <b>「開始日」を選択</b>（※「値」ではない）</li>
            <li>日付の書式：<b>カスタム</b> → <code>yyyy-MM-dd</code></li>
          </ul>
        </Step>
        <Step n="4">
          「<b>URLの内容を取得</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>URL：<code className="break-all" style={{ color: 'var(--theme)' }}>{APP_URL}/api/sync-steps</code></li>
            <li>方法：<b>POST</b></li>
            <li>ヘッダー①：<code>Authorization</code> ／ <code>Bearer &lt;トークン&gt;</code>（半角スペース必須）</li>
            <li>ヘッダー②：<code>Content-Type</code> ／ <code>application/json</code></li>
            <li>本文を要求：<b>JSON</b></li>
            <li>「新規フィールドを追加」→ <b>数字</b> → キー <code>step_count</code> → 値「繰り返し項目」をタップ → <b>「値」を選択</b></li>
            <li>「新規フィールドを追加」→ <b>テキスト</b> → キー <code>log_date</code> → 値「フォーマット済みの日付」を選択</li>
          </ul>
        </Step>
        <Step n="5">名前を「<b>てくてくlog 今日の歩数</b>」にして保存 → ホーム画面に追加</Step>
      </div>
      <CommonMistakes />
    </div>
  )
}

function BulkContent({ days, name }: { days: 7 | 30; name: string }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        過去{days}日分の歩数をループで送信します。同じ日付は最新値で上書きされるので何度実行しても安全です。
      </p>
      <div className="space-y-3">
        <Step n="1">「<b>ショートカット</b>」アプリ → 新規作成</Step>
        <Step n="2">
          「<b>ヘルスケアのサンプルを検索</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>種類：<b>Steps</b></li>
            <li>開始日：<b>過去の期間内 {days}日</b></li>
            <li>グループ分け：<b>日</b>（「毎回尋ねる」のままにしない）</li>
            <li>入力がありません：オン</li>
            <li>並び順序：開始日 / <b>古い順</b></li>
            <li>制限：<b>オフ</b>（全件取得）</li>
          </ul>
        </Step>
        <Step n="3">「<b>各項目を繰り返す</b>」が自動追加される（ループ開始）</Step>
        <Step n="4">
          ループ内に「<b>繰り返し項目を書式設定</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>「繰り返し項目」 → <b>「開始日」を選択</b>（※「値」を選ぶと歩数が日付として変換されてしまう）</li>
            <li>日付の書式：<b>カスタム</b> → <code>yyyy-MM-dd</code></li>
          </ul>
        </Step>
        <Step n="5">
          ループ内に「<b>URLの内容を取得</b>」を追加：
          <ul className="list-disc list-inside mt-1 text-sub">
            <li>URL：<code className="break-all" style={{ color: 'var(--theme)' }}>{APP_URL}/api/sync-steps</code></li>
            <li>方法：<b>POST</b></li>
            <li>ヘッダー①：<code>Authorization</code> ／ <code>Bearer &lt;トークン&gt;</code></li>
            <li>ヘッダー②：<code>Content-Type</code> ／ <code>application/json</code></li>
            <li>本文を要求：<b>JSON</b></li>
            <li><b>数字</b>フィールド <code>step_count</code>：繰り返し項目の「<b>値</b>」</li>
            <li><b>テキスト</b>フィールド <code>log_date</code>：フォーマット済みの日付</li>
          </ul>
        </Step>
        <Step n="6">「<b>繰り返しの終了</b>」は自動で追加される</Step>
        <Step n="7">名前を「<b>{name}</b>」にして保存</Step>
      </div>
      <CommonMistakes />
      {days === 30 && <TwoHundredError />}
    </div>
  )
}

function Day90PlusContent() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sub">
        30日以上前のデータは「<b>過去の期間内 90日</b>」のように指定すると iOS のプライバシー制限で 200 件エラーが出やすくなります。<b>30日ごとに3本のショートカット</b>に分割するのが安全です。
      </p>
      <div className="p-3 rounded-xl text-xs text-sub" style={{ backgroundColor: 'var(--bg_lv3)' }}>
        💡 iPhoneのヘルスケアは通常3〜6ヶ月分のデータを保持しています。同じ日付は最新の値で上書きされるため、何度実行しても安全です。
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-main">作るショートカット（3本）</p>

        <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
          <p className="text-sm font-semibold text-main mb-1">A. 直近30日</p>
          <p className="text-xs text-sub">③ 30日分タブの手順そのまま。名前：「<b>てくてくlog 直近30日</b>」</p>
        </div>

        <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
          <p className="text-sm font-semibold text-main mb-2">B. 31〜60日前</p>
          <ol className="list-decimal list-inside text-xs text-sub space-y-1">
            <li>「<b>日付</b>」アクション（現在の日時を取得）</li>
            <li>「<b>日付を調整</b>」：現在の日付に <b>-31日</b> → 変数「<code>31日前</code>」</li>
            <li>「<b>日付を調整</b>」：現在の日付に <b>-60日</b> → 変数「<code>60日前</code>」</li>
            <li>
              「<b>ヘルスケアのサンプルを検索</b>」：種類 Steps / フィルタ①「開始日 が <b>60日前</b> よりも新しい」/ フィルタ②「開始日 が <b>31日前</b> よりも古い」/ グループ分け 日 / 古い順 / 制限オフ
            </li>
            <li>「各項目を繰り返す」 → 書式設定（開始日, yyyy-MM-dd）→「URLの内容を取得」（step_count/log_date を JSON で送信）</li>
            <li>名前：「<b>てくてくlog 31〜60日前取り込み</b>」</li>
          </ol>
        </div>

        <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}>
          <p className="text-sm font-semibold text-main mb-2">C. 61〜90日前</p>
          <ol className="list-decimal list-inside text-xs text-sub space-y-1">
            <li>「日付を調整」で <b>-61日</b> → 変数「<code>61日前</code>」</li>
            <li>「日付を調整」で <b>-90日</b> → 変数「<code>90日前</code>」</li>
            <li>フィルタ①「開始日 が <b>90日前</b> よりも新しい」 / フィルタ②「開始日 が <b>61日前</b> よりも古い」</li>
            <li>あとは B と同じ。名前：「<b>てくてくlog 61〜90日前取り込み</b>」</li>
          </ol>
        </div>
      </div>

      <div className="p-3 rounded-xl text-xs" style={{ backgroundColor: 'var(--bg_lv3)' }}>
        <p className="text-main"><b>実行順</b>：C（61〜90日前）→ B（31〜60日前）→ A（直近30日）の順で実行すると、歩数ページに時系列で反映されます。</p>
      </div>

      <CommonMistakes />
      <TwoHundredError />
    </div>
  )
}

export function ShortcutTabs() {
  const [active, setActive] = useState<TabKey>('daily')

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className="py-2 px-2 rounded-xl text-xs font-medium transition-all border"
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
      {active === 'daily'     && <DailyContent />}
      {active === 'week7'     && <BulkContent days={7}  name="てくてくlog 7日分取り込み" />}
      {active === 'day30'     && <BulkContent days={30} name="てくてくlog 30日分取り込み" />}
      {active === 'day90plus' && <Day90PlusContent />}
    </div>
  )
}
