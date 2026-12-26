'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Step = 1 | 2 | 3

interface Props {
  userId: string
  apiToken: string
}

const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'ほぼ運動しない', desc: 'デスクワーク中心' },
  { value: 'light',     label: '軽い運動（週1〜2回）', desc: '軽いウォーキング程度' },
  { value: 'moderate',  label: '中程度の運動（週3〜5回）', desc: '毎日1万歩程度' },
  { value: 'active',    label: '活発な運動（週6〜7回）', desc: '本格的な運動習慣' },
]

export function OnboardingWizard({ userId, apiToken }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<Step>(1)
  const [saving, setSaving] = useState(false)
  const [testResult, setTestResult] = useState<'idle' | 'ok' | 'error'>('idle')
  const [copied, setCopied] = useState(false)

  const [form, setForm] = useState({
    display_name: '',
    gender: 'female' as 'female' | 'male',
    height_cm: '',
    weight_kg: '',
    age: '',
    activity_level: 'sedentary',
  })

  function update(key: string, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function saveProfile() {
    if (!form.display_name.trim()) return
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from('tekuteku_users').upsert({
      id:             userId,
      display_name:   form.display_name.trim(),
      gender:         form.gender,
      height_cm:      form.height_cm ? Number(form.height_cm) : null,
      weight_kg:      form.weight_kg ? Number(form.weight_kg) : null,
      age:            form.age       ? Number(form.age)       : null,
      activity_level: form.activity_level,
      updated_at:     new Date().toISOString(),
    }, { onConflict: 'id' })
    setSaving(false)
    if (error) {
      alert('保存できませんでした。通信状況を確認して、もう一度お試しください')
      return
    }
    setStep(2)
  }

  function copyToken() {
    navigator.clipboard.writeText(apiToken)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function testSync() {
    setTestResult('idle')
    const today = new Date().toISOString().slice(0, 10)
    try {
      const res = await fetch('/api/sync-steps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify({ step_count: 0, log_date: today }),
      })
      setTestResult(res.ok ? 'ok' : 'error')
    } catch {
      setTestResult('error')
    }
  }

  async function finish() {
    // cookie をセット（Server Action の代わりに API route 経由）
    await fetch('/api/complete-onboarding', { method: 'POST' })
    router.push('/dashboard')
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : ''

  return (
    <div className="min-h-screen bg-lv1 flex items-start justify-center p-4 pt-10">
      <div className="w-full max-w-md">

        {/* ステップインジケーター */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map(n => (
            <div key={n} className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all"
                style={{
                  backgroundColor: step >= n ? 'var(--theme)' : 'var(--bg_lv3)',
                  color: step >= n ? 'var(--theme_text)' : 'var(--text_sub)',
                }}
              >
                {n}
              </div>
              {n < 3 && (
                <div
                  className="w-8 h-0.5 rounded"
                  style={{ backgroundColor: step > n ? 'var(--theme)' : 'var(--bg_lv3)' }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: プロフィール */}
        {step === 1 && (
          <div className="card">
            <h1 className="text-xl font-bold text-main mb-1">はじめに</h1>
            <p className="text-sm text-sub mb-6">基本情報を入力してください</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-sub mb-1">表示名 *</label>
                <input
                  className="input"
                  placeholder="例：やまだ"
                  value={form.display_name}
                  onChange={e => update('display_name', e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-sub mb-2">性別</label>
                <div className="flex gap-3">
                  {(['female', 'male'] as const).map(g => (
                    <button
                      key={g}
                      onClick={() => update('gender', g)}
                      className="flex-1 py-2 rounded-xl text-sm font-medium border transition-all"
                      style={{
                        backgroundColor: form.gender === g ? 'var(--theme)' : 'var(--bg_lv3)',
                        color: form.gender === g ? 'var(--theme_text)' : 'var(--text_main)',
                        borderColor: form.gender === g ? 'var(--theme)' : 'var(--border_main)',
                      }}
                    >
                      {g === 'female' ? '女性' : '男性'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-sub mb-1">身長(cm)</label>
                  <input className="input" type="number" placeholder="170" value={form.height_cm} onChange={e => update('height_cm', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-sub mb-1">体重(kg)</label>
                  <input className="input" type="number" placeholder="60" value={form.weight_kg} onChange={e => update('weight_kg', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-sub mb-1">年齢</label>
                  <input className="input" type="number" placeholder="35" value={form.age} onChange={e => update('age', e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-sub mb-2">活動量</label>
                <div className="space-y-2">
                  {ACTIVITY_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => update('activity_level', opt.value)}
                      className="w-full text-left p-3 rounded-xl border transition-all"
                      style={{
                        backgroundColor: form.activity_level === opt.value ? 'var(--bg_lv3)' : 'transparent',
                        borderColor: form.activity_level === opt.value ? 'var(--theme)' : 'var(--border_main)',
                      }}
                    >
                      <div className="text-sm font-medium text-main">{opt.label}</div>
                      <div className="text-xs text-sub">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              className="btn btn-primary w-full mt-6"
              onClick={saveProfile}
              disabled={saving || !form.display_name.trim()}
            >
              {saving ? '保存中…' : '次へ'}
            </button>
          </div>
        )}

        {/* Step 2: iOSショートカット設定 */}
        {step === 2 && (
          <div className="card">
            <h1 className="text-xl font-bold text-main mb-1">
              iOSショートカットの設定 <span className="text-sm font-normal text-sub">（任意）</span>
            </h1>
            <p className="text-sm text-sub mb-2">
              設定すると毎日1タップで歩数を自動記録できます。後から設定画面でもセットアップできます。
            </p>
            <p className="text-xs text-sub mt-2 mb-6 p-3 rounded-xl" style={{ backgroundColor: 'var(--bg_lv3)' }}>
              💡 ショートカットは後からでも設定できます。設定方法は「設定」→「ショートカットのセットアップ方法」から確認できます。
            </p>

            {/* APIトークン */}
            <div className="mb-6">
              <p className="text-sm font-medium text-sub mb-2">① あなたのAPIトークンをコピー</p>
              <div
                className="rounded-xl p-3 font-mono text-xs break-all mb-2"
                style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}
              >
                {apiToken}
              </div>
              <button className="btn btn-secondary w-full" onClick={copyToken}>
                {copied ? 'コピーしました！' : 'トークンをコピー'}
              </button>
            </div>

            {/* ショートカット作成手順 */}
            <div className="space-y-3 mb-6">
              <p className="text-sm font-medium text-sub">② iPhoneでショートカットを作成</p>
              {[
                { num: '1', text: '「ショートカット」アプリを開き「+」で新規作成' },
                { num: '2', text: '「アクションを追加」→「ヘルスケア」→「ヘルスケアのサンプルを検索」→「歩数」→「今日」' },
                { num: '3', text: '「アクションを追加」→「スクリプティング」→「日付」を追加。「日付のフォーマット」を選択し「カスタム」で yyyy-MM-dd に設定' },
                { num: '4', text: '「アクションを追加」→「辞書」を追加。キーに step_count / 値に「歩数の変数」、キーに log_date / 値に「日付の変数」を入力' },
                {
                  num: '5',
                  text: `「URLの内容を取得」を追加。URL: ${appUrl}/api/sync-steps、方法: POST、ヘッダー: Authorization = Bearer <コピーしたトークン>、本文: JSON として辞書を選択`,
                },
                { num: '6', text: 'ショートカットを「てくてくログ同期」という名前で保存してホーム画面に追加' },
              ].map(item => (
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

            <div className="flex gap-3">
              <button className="btn btn-secondary flex-1" onClick={() => setStep(1)}>戻る</button>
              <button className="btn btn-primary flex-1" onClick={() => setStep(3)}>次へ</button>
            </div>
            <button
              className="w-full mt-3 text-sm text-sub underline underline-offset-2"
              onClick={() => setStep(3)}
            >
              後で設定する →
            </button>
          </div>
        )}

        {/* Step 3: テスト同期 */}
        {step === 3 && (
          <div className="card">
            <h1 className="text-xl font-bold text-main mb-1">テスト同期</h1>
            <p className="text-sm text-sub mb-6">
              設定が正しいか確認します。ショートカットを一度実行してみてください。
              <br />
              または以下のボタンでAPIの疎通確認だけ行うこともできます。
            </p>

            <button
              className="btn btn-secondary w-full mb-4"
              onClick={testSync}
            >
              APIの疎通確認（テスト送信）
            </button>

            {testResult === 'ok' && (
              <div
                className="rounded-xl p-3 text-sm text-center mb-4"
                style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--pos)' }}
              >
                接続成功！ APIが正常に動作しています
              </div>
            )}
            {testResult === 'error' && (
              <div
                className="rounded-xl p-3 text-sm text-center mb-4"
                style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--neg)' }}
              >
                接続に失敗しました。トークンを確認してください
              </div>
            )}

            <div className="flex gap-3 mt-2">
              <button className="btn btn-secondary flex-1" onClick={() => setStep(2)}>戻る</button>
              <button className="btn btn-primary flex-1" onClick={finish}>
                完了してダッシュボードへ
              </button>
            </div>
            <button
              className="w-full mt-3 text-sm text-sub underline underline-offset-2"
              onClick={finish}
            >
              スキップしてダッシュボードへ →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
