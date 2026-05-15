'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MonthProgressChart } from './MonthProgressChart'

type MonthDiffRow = {
  year: number
  month: number          // 0..11
  key: string            // YYYY-MM
  label: string          // 2026年4月
  steps: number
  goal: number
  isCurrent: boolean
}

function daysInCurrentMonth(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
}

function daysInMonth(year: number, monthIdx0: number): number {
  return new Date(year, monthIdx0 + 1, 0).getDate()
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function mondayOfCurrentWeek(): string {
  const today = new Date()
  const day = today.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() + diffToMonday)
  startOfWeek.setHours(0, 0, 0, 0)
  return toLocalDateStr(startOfWeek)
}

function buildPastMonths(count: number) {
  const now = new Date()
  const out: { year: number; month: number; key: string; label: string; isCurrent: boolean }[] = []
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const y = d.getFullYear()
    const m = d.getMonth()
    out.push({
      year: y,
      month: m,
      key: `${y}-${String(m + 1).padStart(2, '0')}`,
      label: `${y}年${m + 1}月`,
      isCurrent: i === 0,
    })
  }
  return out
}

export default function GoalsPage() {
  const [dailyGoal, setDailyGoal] = useState(8000)
  const [todaySteps, setTodaySteps] = useState(0)
  const [weekSteps, setWeekSteps] = useState(0)
  const [monthSteps, setMonthSteps] = useState(0)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')
  const [monthDiffs, setMonthDiffs] = useState<MonthDiffRow[]>([])
  const [currentMonthLogs, setCurrentMonthLogs] = useState<{ log_date: string; step_count: number }[]>([])

  const weeklyGoal  = dailyGoal * 7
  const monthlyGoal = dailyGoal * daysInCurrentMonth()

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const { data: goal } = await supabase.from('tekuteku_step_goals')
        .select('*').eq('user_id', user.id).single()
      const dg = goal?.daily_goal ?? 8000
      if (goal) setDailyGoal(dg)

      const today = new Date().toISOString().split('T')[0]
      const { data: t } = await supabase.from('tekuteku_step_logs').select('step_count').eq('user_id', user.id).eq('log_date', today).single()
      setTodaySteps(t?.step_count ?? 0)

      const { data: w } = await supabase.from('tekuteku_step_logs').select('step_count').eq('user_id', user.id).gte('log_date', mondayOfCurrentWeek())
      setWeekSteps(w?.reduce((s, l) => s + l.step_count, 0) ?? 0)

      const monthStart = new Date(); monthStart.setDate(1)
      const { data: m } = await supabase.from('tekuteku_step_logs').select('log_date, step_count').eq('user_id', user.id).gte('log_date', monthStart.toISOString().split('T')[0])
      setMonthSteps(m?.reduce((s, l) => s + l.step_count, 0) ?? 0)
      setCurrentMonthLogs(m ?? [])

      // 過去6ヶ月分の月別実績集計
      const months = buildPastMonths(6)
      const oldest = months[months.length - 1]
      const startStr = new Date(oldest.year, oldest.month, 1).toISOString().split('T')[0]
      const { data: monthLogs } = await supabase
        .from('tekuteku_step_logs')
        .select('log_date, step_count')
        .eq('user_id', user.id)
        .gte('log_date', startStr)
      const sumByMonth = new Map<string, number>()
      ;(monthLogs ?? []).forEach(l => {
        const k = l.log_date.slice(0, 7)
        sumByMonth.set(k, (sumByMonth.get(k) || 0) + l.step_count)
      })
      const diffs: MonthDiffRow[] = months.map(mo => ({
        year: mo.year,
        month: mo.month,
        key: mo.key,
        label: mo.label,
        steps: sumByMonth.get(mo.key) ?? 0,
        goal: dg * daysInMonth(mo.year, mo.month),
        isCurrent: mo.isCurrent,
      }))
      setMonthDiffs(diffs)

      setLoading(false)
    }
    load()
  }, [])

  const saveGoals = async () => {
    setSaving(true)
    const supabase = createClient()
    await supabase.from('tekuteku_step_goals').upsert({
      user_id:      userId,
      daily_goal:   dailyGoal,
      weekly_goal:  dailyGoal * 7,
      monthly_goal: dailyGoal * daysInCurrentMonth(),
      updated_at:   new Date().toISOString(),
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

  const MonthDiffCard = ({ row }: { row: MonthDiffRow }) => {
    const pct = row.goal > 0 ? Math.round((row.steps / row.goal) * 100) : 0
    const diff = row.steps - row.goal
    const achieved = row.steps >= row.goal && row.goal > 0
    const accentColor = achieved ? 'var(--theme)' : 'var(--text_sub2)'
    const fillWidth = Math.min(100, pct)
    // 当月のペース計算
    const today = new Date()
    const isThisYearMonth = row.year === today.getFullYear() && row.month === today.getMonth()
    const dayOfMonth = today.getDate()
    const totalDays = daysInMonth(row.year, row.month)
    const dailyAvg = row.isCurrent && dayOfMonth > 0 ? row.steps / dayOfMonth : 0
    const projected = row.isCurrent ? Math.round(row.steps + dailyAvg * (totalDays - dayOfMonth)) : 0

    return (
      <div
        className="rounded-2xl mb-3 overflow-hidden"
        style={{
          backgroundColor: 'var(--bg_lv2)',
          border: '1px solid var(--border_main)',
        }}
      >
        <div className="flex">
          {/* アクセントバー */}
          <div style={{ width: 4, backgroundColor: accentColor }} />
          <div className="flex-1 p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-main">{row.label}</p>
              {row.isCurrent ? (
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--bg_lv1)' }}
                >
                  進行中
                </span>
              ) : achieved ? (
                <span className="text-xs font-semibold" style={{ color: 'var(--pos)' }}>
                  ✅ 達成
                </span>
              ) : (
                <span className="text-xs font-semibold" style={{ color: 'var(--neg)' }}>
                  未達
                </span>
              )}
            </div>

            <div className="flex justify-between text-xs text-sub mb-1">
              <span>実績 <span className="text-main font-medium">{row.steps.toLocaleString()}歩</span></span>
              <span>目標 <span className="text-main font-medium">{row.goal.toLocaleString()}歩</span></span>
            </div>

            <div className="progress-track mb-2">
              <div
                className="progress-fill"
                style={{
                  width: `${fillWidth}%`,
                  backgroundColor: achieved ? 'var(--pos)' : 'var(--theme)',
                }}
              />
            </div>

            <div className="flex justify-between text-xs">
              <span style={{ color: achieved ? 'var(--pos)' : 'var(--neg)', fontWeight: 600 }}>
                達成率 {pct}%
              </span>
              <span style={{ color: diff >= 0 ? 'var(--pos)' : 'var(--neg)' }}>
                {diff >= 0 ? '+' : ''}{diff.toLocaleString()}歩
              </span>
            </div>

            {row.isCurrent && isThisYearMonth && (
              <p className="text-[11px] text-sub mt-2">
                日割りペース: 1日 {Math.round(dailyAvg).toLocaleString()}歩 / 月末予測 {projected.toLocaleString()}歩
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // 今月末の達成ペース予測
  const today = new Date()
  const dayOfMonth = today.getDate()
  const totalDaysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const remaining = totalDaysInMonth - dayOfMonth
  const dailyAvg = dayOfMonth > 0 ? monthSteps / dayOfMonth : 0
  const projected = Math.round(monthSteps + dailyAvg * remaining)
  const projectedPct = monthlyGoal > 0 ? Math.round((projected / monthlyGoal) * 100) : 0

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
          <div className="mb-4">
            <label className="text-xs text-sub block mb-1">1日の目標（歩）</label>
            <input
              type="number"
              value={dailyGoal}
              onChange={e => setDailyGoal(Number(e.target.value))}
              className="input"
              step={1000}
            />
          </div>
          <div className="rounded-xl p-3 text-xs text-sub space-y-1 mb-4"
               style={{ backgroundColor: 'var(--bg_lv3)' }}>
            <p>📅 週の目標（×7日）：<strong className="text-main">{(dailyGoal * 7).toLocaleString()} 歩</strong></p>
            <p>🗓️ 月の目標（×{daysInCurrentMonth()}日）：<strong className="text-main">{(dailyGoal * daysInCurrentMonth()).toLocaleString()} 歩</strong></p>
          </div>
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

          {/* 月次歩数進捗チャート */}
          <MonthProgressChart
            logs={currentMonthLogs}
            dailyGoal={dailyGoal}
            year={today.getFullYear()}
            month={today.getMonth()}
          />

          {/* 今月末の達成ペース予測 */}
          <div className="card mb-3">
            <p className="text-xs text-sub mb-1">📈 このペースだと今月末の予測</p>
            <p className="text-lg font-bold" style={{ color: projectedPct >= 100 ? 'var(--pos)' : 'var(--theme)' }}>
              {projected.toLocaleString()} 歩（達成率 {projectedPct}%）
            </p>
            <p className="text-xs text-sub mt-1">
              残り{remaining}日 / 1日平均 {Math.round(dailyAvg).toLocaleString()}歩のペース
            </p>
          </div>

          {/* 月別目標 vs 実績差分（過去6ヶ月） */}
          <div className="mt-5">
            <h2 className="text-sm font-semibold text-main mb-2">📒 月別 目標 vs 実績（過去6ヶ月）</h2>
            <p className="text-xs text-sub mb-3">日次目標 × その月の日数を月の目標としています</p>
            {monthDiffs.length === 0 ? (
              <div className="card text-center text-sm text-sub py-6">データがありません</div>
            ) : (
                       monthDiffs.map(row => <MonthDiffCard key={row.key} row={row} />)
            )}
          </div>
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
