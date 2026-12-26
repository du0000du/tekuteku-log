'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { applyTheme, currentTheme, THEMES, type ThemeId } from '@/lib/themes'
import { clearHealthData, refreshHealthData } from '@/lib/health-data'

type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active'

export default function SettingsPage() {
  const router = useRouter()
  const [displayName, setDisplayName] = useState('')
  const [gender, setGender] = useState('female')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [age, setAge] = useState('')
  const [level, setLevel] = useState<ActivityLevel>('light')
  const [theme, setTheme] = useState<ThemeId>('light')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [userId, setUserId] = useState('')
  const [apiToken, setApiToken] = useState('')
  const [copied, setCopied] = useState(false)
  const [showToken, setShowToken] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [email, setEmail] = useState('')

  useEffect(() => {
    setTheme(currentTheme())
    const load = async () => {
      const supabase = createClient()
      const user = (await supabase.auth.getSession()).data.session?.user
      if (!user) return
      setUserId(user.id)
      setEmail(user.email ?? '')
      const { data } = await supabase.from('tekuteku_users').select('*').eq('id', user.id).single()
      if (data) {
        setDisplayName(data.display_name || '')
        setGender(data.gender || 'female')
        setHeight(data.height_cm?.toString() || '')
        setWeight(data.weight_kg?.toString() || '')
        setAge(data.age?.toString() || '')
        setLevel(data.activity_level || 'light')
        setApiToken(data.api_token || '')
      }
    }
    load()
  }, [])

  const handleTheme = (id: ThemeId) => {
    setTheme(id)
    applyTheme(id)
  }

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from('tekuteku_users').upsert({
      id: userId,
      display_name: displayName,
      gender,
      height_cm: height ? Number(height) : null,
      weight_kg: weight ? Number(weight) : null,
      age: age ? Number(age) : null,
      activity_level: level,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' })
    setSaving(false)
    if (error) {
      alert('保存できませんでした。通信状況を確認して、もう一度お試しください')
      return
    }
    void refreshHealthData()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleCopyToken = () => {
    navigator.clipboard.writeText(apiToken)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRegenToken = async () => {
    if (!confirm('APIトークンを再生成しますか？\n既存のiOSショートカットは更新が必要になります。')) return
    setRegenerating(true)
    const supabase = createClient()
    const { data } = await supabase.rpc('regenerate_api_token', { p_user_id: userId })
    if (data) setApiToken(data)
    setRegenerating(false)
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    clearHealthData()
    router.push('/login')
  }

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-main mb-6">設定 ⚙️</h1>

      {/* ログイン中アカウント */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-1">ログイン中のアカウント</h2>
        <p className="text-xs text-sub mb-3">別のアカウントに切り替えるには一度ログアウトしてください</p>
        <div
          className="rounded-xl p-3 text-sm font-medium break-all"
          style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}
        >
          {email || '—'}
        </div>
      </div>

      {/* プロフィール */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-4">プロフィール</h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-sub block mb-1">表示名</label>
            <input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="名前" className="input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-sub block mb-1">性別</label>
              <select value={gender} onChange={e => setGender(e.target.value)} className="input">
                <option value="female">女性</option>
                <option value="male">男性</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-sub block mb-1">年齢</label>
              <input type="number" value={age} onChange={e => setAge(e.target.value)} placeholder="歳" className="input" />
            </div>
            <div>
              <label className="text-xs text-sub block mb-1">身長（cm）</label>
              <input type="number" value={height} onChange={e => setHeight(e.target.value)} placeholder="cm" className="input" />
            </div>
            <div>
              <label className="text-xs text-sub block mb-1">体重（kg）</label>
              <input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg" className="input" />
            </div>
          </div>
          <div>
            <label className="text-xs text-sub block mb-1">活動量レベル</label>
            <select value={level} onChange={e => setLevel(e.target.value as ActivityLevel)} className="input">
              <option value="sedentary">ほぼ運動しない</option>
              <option value="light">軽い運動（週1〜2回）</option>
              <option value="moderate">中程度の運動（週3〜5回）</option>
              <option value="active">活発な運動（週6〜7回）</option>
            </select>
          </div>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn btn-primary w-full mt-4 py-3">
          {saving ? '保存中...' : saved ? '✅ 保存しました' : 'プロフィールを保存'}
        </button>
      </div>

      {/* テーマ */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-3">テーマ</h2>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="テーマ">
          {THEMES.map(t => {
            const selected = theme === t.id
            return (
              // data-theme を付けると、このカードの中だけがそのテーマの色になる（見本）
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={selected}
                data-theme={t.id}
                onClick={() => handleTheme(t.id)}
                className={`rounded-2xl p-3 text-left bg-lv1 border-2 ${selected ? 'border-theme' : 'border-border-main'}`}
              >
                <span className="flex items-center justify-between text-sm font-medium text-main mb-2">
                  <span>{t.icon} {t.label}</span>
                  {selected && <span className="text-xs text-theme">✓ 使用中</span>}
                </span>
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-5 flex-1 rounded-md bg-theme" />
                  <span className="h-5 flex-1 rounded-md bg-accent" />
                  <span className="h-5 flex-1 rounded-md bg-lv3" />
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-xs text-sub mt-3">この端末にだけ保存されます</p>
      </div>

      {/* APIトークン */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-1">iOSショートカット用 APIトークン</h2>
        <p className="text-xs text-sub mb-3">このトークンをiOSショートカットに貼り付けると歩数を同期できます。知られると歩数を書き換えられるため、人に見せないでください</p>
        <div
          className="rounded-xl p-3 font-mono text-xs break-all mb-3"
          style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)' }}
        >
          {!apiToken ? '—' : showToken ? apiToken : `${'•'.repeat(12)}${apiToken.slice(-4)}`}
        </div>
        <button
          type="button"
          className="text-xs text-sub underline mb-3"
          onClick={() => setShowToken(v => !v)}
          disabled={!apiToken}
        >
          {showToken ? 'トークンを隠す' : 'トークンを表示'}
        </button>
        <div className="flex gap-2">
          <button className="btn btn-secondary flex-1 text-xs" onClick={handleCopyToken} disabled={!apiToken}>
            {copied ? 'コピーしました！' : 'トークンをコピー'}
          </button>
          <button className="btn btn-secondary flex-1 text-xs" onClick={handleRegenToken} disabled={regenerating || !userId}>
            {regenerating ? '再生成中...' : 'トークンを再生成'}
          </button>
        </div>
      </div>

      {/* ヘルプ・ガイド */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-3">ヘルプ・ガイド</h2>
        <div className="space-y-2">
          <a
            href="/guide"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between w-full p-3 rounded-xl text-sm text-main"
            style={{ backgroundColor: 'var(--bg_lv3)' }}
          >
            <span>📖 セットアップガイドを見る</span>
            <span className="text-sub text-xs">↗</span>
          </a>
          <a
            href="/settings/shortcut"
            className="flex items-center justify-between w-full p-3 rounded-xl text-sm text-main"
            style={{ backgroundColor: 'var(--bg_lv3)' }}
          >
            <span>📱 ショートカットのセットアップ方法</span>
            <span className="text-sub text-xs">→</span>
          </a>
        </div>
      </div>

      {/* アカウント（ログアウト） */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-3">アカウント</h2>
        <button
          onClick={handleLogout}
          className="w-full py-3 rounded-xl text-sm font-medium"
          style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--neg)' }}
        >
          ログアウト
        </button>
        <p className="text-xs text-sub mt-2 text-center">
          別のユーザーがこの端末を使う場合はログアウトしてください
        </p>
      </div>
    </div>
  )
}
