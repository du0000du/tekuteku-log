'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function GoalsPage() {
  const [dailyGoal, setDailyGoal] = useState(8000)
  const [weeklyGoal, setWeeklyGoal] = useState(56000)
  const [monthlyGoal, setMonthlyGoal] = useState(240000)
  const [todaySteps, setTodaySteps] = useState(0)
  const [weekSteps, setWeekSteps] = useState(0)
  const [monthSteps, setMonthSteps] = useState(0)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const { data: goal } = await supabase.from('tekuteku_step_goals')
        .select('*').eq('user_id', user.id).single()
      if (goal) { setDailyGoal(goal.daily_goal); setWeeklyGoal(goal.weekly_goal); setMonthlyGoal(goal.monthly_goal) }

      const today = new Date().toISOString().split('T')[0]
      const { data: t } = await supabase.from('tekuteku_step_logs').select('step_count').eq('user_id', user.id).eq('log_date', today).single()
      setTodaySteps(t?.step_count ?? 0)

      const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - weekStart.getDay())
      const { data: w } = await supabase.from('tekuteku_step_logs').select('step_count').eq('user_id', user.id).gte('log_date', weekStart.toISOString().split('T')[0])
      setWeekSteps(w?.reduce((s, l) => s + l.step_count, 0) ?? 0)

      const monthStart = new Date(); monthStart.setDate(1)
      const { data: m } = await supabase.from('tekuteku_step_logs').select('step_count').eq('user_id', user.id).gte('log_date', monthStart.toISOString().split('T')[0])
      setMonthSteps(m?.reduce((s, l) => s + l.step_count, 0) ?? 0)

      setLoading(false)
    }
    load()
  }, [])

  const saveGoals = async () => {
    setSaving(true)
    const supabase = createClient()
    await supabase.from('tekuteku_step_goals').upsert({
      user_id: userId, daily_goal: dailyGoal, weekly_goal: weeklyGoal, monthly_goal: monthlyGoal, updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })
    setSaving(false)
    setEditing(false)
  }

  const GoalCard = ({ label, current, goal, unit = '歩', emoji }: { label: string, current: number, goal: number, unit?: string, emoji: string }) => {
    const pct = Math.min(100, Math.round((current / goal) * 100))
    const short = Math.max(0, goal - current)
    const done = short === 0
    return (
      <div className="card mb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{emoji}</span>
            <div>
              <p className="text-sm font-semibold text-main">{label}</p>
              <p className="text-xs text-sub">目標: {goal.toLocaleString()}{unit}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-theme">{current.toLocaleString()}</p>
            <p className="text-xs text-sub">{unit}</p>
          </div>
        </div>
        <div className="progress-track mb-2">
          <div className="progress-fill" style={{ width: `${pct}%`, backgroundColor: done ? 'var(--pos)' : 'var(--theme)' }} />
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-sub">{pct}% 達成</span>
          <span className={done ? 'text-pos font-semibold' : 'text-sub'}>
            {done ? '🎉 目標達成！' : `あと ${short.toLocaleString()}${unit}`}
          </span>
        </div>
      </div>
    )
  }

  if (loading) return <div className="flex items-center justify-center h-screen"><div className="text-sub text-sm">読み込み中...</div></div>

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-main">目標管理 🎯</h1>
        <button onClick={() => editing ? saveGoals() : setEditing(true)} disabled={saving}
          className="btn btn-primary text-xs py-1.5 px-3">
          {saving ? '保存中...' : editing ? '保存' : '目標を編集'}
        </button>
      </div>

      {editing ? (
        <div className="card mb-4">
          <h3 className="text-sm font-semibold text-main mb-4">目標歩数を設定</h3>
          {[
            { label: '1日の目標', value: dailyGoal, set: setDailyGoal },
            { label: '1週間の目標', value: weeklyGoal, set: setWeeklyGoal },
            { label: '1ヶ月の目標', value: monthlyGoal, set: setMonthlyGoal },
          ].map(item => (
            <div key={item.label} className="mb-4">
              <label className="text-xs text-sub block mb-1">{item.label}（歩）</label>
              <input type="number" value={item.value} onChange={e => item.set(Number(e.target.value))}
                className="input" step={1000} />
            </div>
          ))}
          <div className="flex gap-2 mt-2">
            <button onClick={saveGoals} disabled={saving} className="btn btn-primary flex-1">{saving ? '保存中...' : '保存'}</button>
            <button onClick={() => setEditing(false)} className="btn btn-secondary flex-1">キャンセル</button>
          </div>
        </div>
      ) : (
        <>
          <GoalCard label="今日の目標" current={todaySteps} goal={dailyGoal} emoji="☀️" />
          <GoalCard label="今週の目標" current={weekSteps} goal={weeklyGoal} emoji="📅" />
          <GoalCard label="今月の目標" current={monthSteps} goal={monthlyGoal} emoji="🗓️" />
        </>
      )}

      {/* ヒント */}
      <div className="card mt-2 text-xs text-sub">
        <p className="font-semibold text-main mb-1">💡 推奨歩数の目安</p>
        <p>厚生労働省の推奨は女性 <strong className="text-main">8,000歩/日</strong>。まずはここを目標に！</p>
      </div>
    </div>
  )
}
