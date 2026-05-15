'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

type Mode = 'loss' | 'maintain' | 'gain'
type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active'

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'ほぼ運動しない',
  light: '軽い運動（週1〜2回）',
  moderate: '中程度の運動（週3〜5回）',
  active: '活発な運動（週6〜7回）',
}
const ACTIVITY_MUL: Record<ActivityLevel, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725,
}

function calcBMR(gender: string, weight: number, height: number, age: number) {
  if (gender === 'female') return 10 * weight + 6.25 * height - 5 * age - 161
  return 10 * weight + 6.25 * height - 5 * age + 5
}
function calcTDEE(bmr: number, level: ActivityLevel) { return Math.round(bmr * ACTIVITY_MUL[level]) }
function calcTarget(tdee: number, mode: Mode) {
  if (mode === 'loss') return tdee - 500
  if (mode === 'gain') return tdee + 300
  return tdee
}
function calcPFC(cal: number) {
  return {
    protein: Math.round((cal * 0.15) / 4),
    fat: Math.round((cal * 0.25) / 9),
    carbs: Math.round((cal * 0.60) / 4),
  }
}

// 目標モードごとの塩分量目安（厚労省 食事摂取基準準拠）
// 計算用の数値と、UI表示用のレンジラベル
const SALT_BY_MODE: Record<Mode, { value: number; label: string; note: string }> = {
  loss:     { value: 6,   label: '6g未満',  note: '高血圧予防・WHO推奨レンジを意識' },
  maintain: { value: 7.5, label: '7〜8g',   note: '日本人の食事摂取基準 2020 目標値' },
  gain:     { value: 9,   label: '8〜10g',  note: 'トレーニング時の発汗ロスを考慮' },
}

// 朝食25% / 昼食35% / 夕食40% の配分
const MEAL_RATIO: Array<{ key: 'breakfast' | 'lunch' | 'dinner'; label: string; emoji: string; ratio: number }> = [
  { key: 'breakfast', label: '朝食', emoji: '🌅', ratio: 0.25 },
  { key: 'lunch',     label: '昼食', emoji: '☀️', ratio: 0.35 },
  { key: 'dinner',    label: '夕食', emoji: '🌙', ratio: 0.40 },
]

export default function NutritionPage() {
  const [gender, setGender] = useState('female')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [age, setAge] = useState('')
  const [level, setLevel] = useState<ActivityLevel>('light')
  const [mode, setMode] = useState<Mode>('maintain')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('tekuteku_users').select('gender,height_cm,weight_kg,age,activity_level').eq('id', user.id).single()
      if (data) {
        setGender(data.gender || 'female')
        setHeight(data.height_cm?.toString() || '')
        setWeight(data.weight_kg?.toString() || '')
        setAge(data.age?.toString() || '')
        setLevel(data.activity_level || 'light')
      }
      setLoaded(true)
    }
    load()
  }, [])

  const hasProfile = height && weight && age
  const bmr = hasProfile ? calcBMR(gender, Number(weight), Number(height), Number(age)) : 0
  const tdee = hasProfile ? calcTDEE(bmr, level) : 0
  const targetCal = hasProfile ? calcTarget(tdee, mode) : 0
  const pfc = hasProfile ? calcPFC(targetCal) : { protein: 0, fat: 0, carbs: 0 }

  const modeConfig: Record<Mode, { label: string; desc: string; diff: string }> = {
    loss: { label: '減量モード', desc: '体重を減らす', diff: 'TDEE −500kcal' },
    maintain: { label: '現状維持モード', desc: '体重をキープする', diff: 'TDEE' },
    gain: { label: '増量モード', desc: '筋肉をつける', diff: 'TDEE +300kcal' },
  }

  const pieData = [
    { name: 'タンパク質', value: pfc.protein * 4, g: pfc.protein, color: '#f43f5e' },
    { name: '脂質', value: pfc.fat * 9, g: pfc.fat, color: '#f97316' },
    { name: '炭水化物', value: pfc.carbs * 4, g: pfc.carbs, color: '#fb923c' },
  ]

  if (!loaded) return <div className="flex items-center justify-center h-screen"><div className="text-sub text-sm">読み込み中...</div></div>

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-main mb-6">栄養管理 🥗</h1>

      {/* プロフィール入力 */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-3">あなたのプロフィール</h2>
        <div className="grid grid-cols-2 gap-3 mb-3">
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
            <input type="number" value={height} onChange={e => setHeight(e.target.value)} placeholder="例: 160" className="input" />
          </div>
          <div>
            <label className="text-xs text-sub block mb-1">体重（kg）</label>
            <input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="例: 55" className="input" />
          </div>
        </div>
        <div>
          <label className="text-xs text-sub block mb-1">活動量レベル</label>
          <select value={level} onChange={e => setLevel(e.target.value as ActivityLevel)} className="input">
            {Object.entries(ACTIVITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      {/* モード切替 */}
      <div className="flex gap-2 mb-4">
        {(Object.entries(modeConfig) as [Mode, typeof modeConfig[Mode]][]).map(([k, v]) => (
          <button key={k} onClick={() => setMode(k)}
            className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all border ${
              mode === k ? 'border-theme text-theme' : 'border-border-main text-sub'
            }`}
            style={{ backgroundColor: mode === k ? 'var(--bg_lv3)' : 'transparent' }}>
            {v.label.replace('モード', '')}
          </button>
        ))}
      </div>

      {!hasProfile ? (
        <div className="card text-center py-8">
          <p className="text-3xl mb-2">📋</p>
          <p className="text-sub text-sm">プロフィールを入力すると<br />あなたに合った推奨カロリーが表示されます</p>
        </div>
      ) : (
        <>
          {/* カロリー表示 */}
          <div className="card mb-4">
            <div className="text-center mb-4">
              <p className="text-xs text-sub mb-1">{modeConfig[mode].desc}の目標カロリー</p>
              <p className="text-4xl font-bold text-theme">{targetCal.toLocaleString()}<span className="text-base text-sub ml-1">kcal/日</span></p>
              <p className="text-xs text-sub2 mt-1">基礎代謝 {Math.round(bmr).toLocaleString()}kcal / TDEE {tdee.toLocaleString()}kcal（{modeConfig[mode].diff}）</p>
            </div>

            {/* PFC円グラフ */}
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" strokeWidth={0}>
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => [`${v}kcal`]} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>

            {/* PFC内訳 */}
            <div className="grid grid-cols-3 gap-3 mt-2">
              {pieData.map(p => (
                <div key={p.name} className="text-center">
                  <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: p.color }} />
                  <p className="text-xs text-sub">{p.name}</p>
                  <p className="text-lg font-bold text-main">{p.g}<span className="text-xs">g</span></p>
                  <p className="text-xs text-sub2">{p.value}kcal</p>
                </div>
              ))}
            </div>
          </div>

          {/* 塩分量目安（目標モード別） */}
          <div className="card mb-4">
            <h2 className="text-sm font-semibold text-main mb-2">🧂 塩分量の目安（{modeConfig[mode].label.replace('モード', '')}）</h2>
            <div className="flex items-end justify-center gap-2 mb-2">
              <p className="text-4xl font-bold" style={{ color: 'var(--accent)' }}>
                {SALT_BY_MODE[mode].label}
                <span className="text-base text-sub ml-1">/日</span>
              </p>
            </div>
            <p className="text-xs text-sub2 text-center">
              {SALT_BY_MODE[mode].note}
            </p>
            <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
              {(['loss', 'maintain', 'gain'] as Mode[]).map(m => (
                <div
                  key={m}
                  className={`text-center p-2 rounded-lg border ${mode === m ? 'border-theme' : 'border-border-main'}`}
                  style={{ backgroundColor: mode === m ? 'var(--bg_lv3)' : 'transparent' }}
                >
                  <p className="text-sub2">{modeConfig[m].label.replace('モード', '')}</p>
                  <p className="text-main font-semibold mt-0.5">{SALT_BY_MODE[m].label}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-sub2 text-center mt-2">
              ※ 高血圧予防には1日6g未満（WHO推奨は5g未満）が望ましいとされています
            </p>
          </div>

          {/* 朝昼夕の配分テーブル */}
          <div className="card mb-4">
            <h2 className="text-sm font-semibold text-main mb-1">🍽️ 朝・昼・夕の食事バランス目安</h2>
            <p className="text-xs text-sub mb-3">朝食25% / 昼食35% / 夕食40% で配分した目安です</p>
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border-main">
                    <th className="py-2 px-2 text-left text-sub font-medium">食事</th>
                    <th className="py-2 px-2 text-right text-sub font-medium">kcal</th>
                    <th className="py-2 px-2 text-right text-sub font-medium">P (g)</th>
                    <th className="py-2 px-2 text-right text-sub font-medium">F (g)</th>
                    <th className="py-2 px-2 text-right text-sub font-medium">C (g)</th>
                    <th className="py-2 px-2 text-right text-sub font-medium">塩 (g)</th>
                  </tr>
                </thead>
                <tbody>
                  {MEAL_RATIO.map(m => {
                    const mealCal = Math.round(targetCal * m.ratio)
                    const mealP = Math.round((mealCal * 0.15) / 4)
                    const mealF = Math.round((mealCal * 0.25) / 9)
                    const mealC = Math.round((mealCal * 0.60) / 4)
                    const mealSalt = (SALT_BY_MODE[mode].value * m.ratio).toFixed(1)
                    return (
                      <tr key={m.key} className="border-b border-border-main">
                        <td className="py-2 px-2 text-main font-medium">
                          <span className="mr-1">{m.emoji}</span>{m.label}
                          <span className="text-sub2 ml-1">({Math.round(m.ratio * 100)}%)</span>
                        </td>
                        <td className="py-2 px-2 text-right text-main">{mealCal.toLocaleString()}</td>
                        <td className="py-2 px-2 text-right text-main">{mealP}</td>
                        <td className="py-2 px-2 text-right text-main">{mealF}</td>
                        <td className="py-2 px-2 text-right text-main">{mealC}</td>
                        <td className="py-2 px-2 text-right text-main">{mealSalt}</td>
                      </tr>
                    )
                  })}
                  <tr>
                    <td className="py-2 px-2 text-main font-bold">合計</td>
                    <td className="py-2 px-2 text-right text-theme font-bold">{targetCal.toLocaleString()}</td>
                    <td className="py-2 px-2 text-right text-theme font-bold">{pfc.protein}</td>
                    <td className="py-2 px-2 text-right text-theme font-bold">{pfc.fat}</td>
                    <td className="py-2 px-2 text-right text-theme font-bold">{pfc.carbs}</td>
                    <td className="py-2 px-2 text-right text-theme font-bold">{SALT_BY_MODE[mode].value.toFixed(1)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-sub2 mt-2">
              ※ 配分は一般的な目安です。生活リズムや運動タイミングに応じて調整してください
            </p>
          </div>

          <div className="card text-xs text-sub">
            <p className="font-semibold text-main mb-1">💡 PFCバランスについて</p>
            <p>P（タンパク質）15% / F（脂質）25% / C（炭水化物）60%の割合で計算しています。日本人の食事摂取基準（2020年版）の目標範囲内です。目安として活用してください。</p>
          </div>
        </>
      )}
    </div>
  )
}
