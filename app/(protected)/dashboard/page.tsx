'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function DashboardPage() {
  const [todaySteps, setTodaySteps] = useState<number | null>(null)
  const [dailyGoal, setDailyGoal] = useState(8000)
  const [weekSteps, setWeekSteps] = useState(0)
  const [weekGoal, setWeekGoal] = useState(56000)
  const [loading, setLoading] = useState(true)
  const [userName, setUserName] = useState('')

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // プロフィール
      const { data: profile } = await supabase
        .from('tekuteku_users')
        .select('display_name')
        .eq('id', user.id)
        .single()
      if (profile) setUserName(profile.display_name || '')

      // 目標
      const { data: goal } = await supabase
        .from('tekuteku_step_goals')
        .select('daily_goal, weekly_goal')
        .eq('user_id', user.id)
        .single()
      if (goal) {
        setDailyGoal(goal.daily_goal)
        setWeekGoal(goal.weekly_goal)
      }

      // 今日の歩数
      const today = new Date().toISOString().split('T')[0]
      const { data: todayLog } = await supabase
        .from('tekuteku_step_logs')
        .select('step_count')
        .eq('user_id', user.id)
        .eq('log_date', today)
        .single()
      setTodaySteps(todayLog?.step_count ?? 0)

      // 今週の歩数合計
      const weekStart = new Date()
      weekStart.setDate(weekStart.getDate() - weekStart.getDay())
      const { data: weekLogs } = await supabase
        .from('tekuteku_step_logs')
        .select('step_count')
        .eq('user_id', user.id)
        .gte('log_date', weekStart.toISOString().split('T')[0])
      const total = weekLogs?.reduce((s, l) => s + l.step_count, 0) ?? 0
      setWeekSteps(total)

      setLoading(false)
    }
    load()
  }, [])

  const steps = todaySteps ?? 0
  const dayPct = Math.min(100, Math.round((steps / dailyGoal) * 100))
  const weekPct = Math.min(100, Math.round((weekSteps / weekGoal) * 100))
  const dayShort = Math.max(0, dailyGoal - steps)
  const weekShort = Math.max(0, weekGoal - weekSteps)

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'おはようございます' : hour < 17 ? 'こんにちは' : 'こんばんは'

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-sub text-sm">読み込み中...</div>
    </div>
  )

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      {/* あいさつ */}
      <div className="mb-6">
        <p className="text-sub text-sm">{greeting}👋</p>
        <h1 className="text-2xl font-bold text-main">
          {userName ? `${userName}さん` : 'てくてくlog'}
        </h1>
      </div>

      {/* 今日の歩数 */}
      <div className="card mb-4 text-center">
        <p className="text-sub text-sm mb-1">今日の歩数</p>
        <div className="flex items-end justify-center gap-1 mb-3">
          <span className="text-5xl font-bold text-theme">{steps.toLocaleString()}</span>
          <span className="text-sub text-base mb-1">歩</span>
        </div>
        <div className="progress-track mb-2">
          <div className="progress-fill" style={{ width: `${dayPct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-sub">
          <span>目標 {dailyGoal.toLocaleString()}歩</span>
          <span className={dayShort === 0 ? 'text-pos font-semibold' : ''}>
            {dayShort === 0 ? '🎉 達成！' : `あと ${dayShort.toLocaleString()}歩`}
          </span>
        </div>
      </div>

      {/* 今週 */}
      <div className="card mb-4">
        <div className="flex justify-between items-center mb-3">
          <p className="text-sm font-medium text-main">今週の進捗</p>
          <span className="text-xs text-sub">{weekPct}%</span>
        </div>
        <div className="progress-track mb-2">
          <div className="progress-fill" style={{ width: `${weekPct}%`, backgroundColor: 'var(--accent)' }} />
        </div>
        <div className="flex justify-between text-xs text-sub">
          <span>{weekSteps.toLocaleString()}歩 / {weekGoal.toLocaleString()}歩</span>
          <span>{weekShort === 0 ? '🎉 達成！' : `あと ${weekShort.toLocaleString()}歩`}</span>
        </div>
      </div>

      {/* クイックアクション */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Link href="/routes" className="card text-center hover:opacity-80 transition-opacity cursor-pointer">
          <div className="text-3xl mb-2">🗺️</div>
          <p className="text-sm font-medium text-main">コース提案</p>
          <p className="text-xs text-sub mt-0.5">今すぐ散歩に出かけよう</p>
        </Link>
        <Link href="/steps" className="card text-center hover:opacity-80 transition-opacity cursor-pointer">
          <div className="text-3xl mb-2">📊</div>
          <p className="text-sm font-medium text-main">歩数グラフ</p>
          <p className="text-xs text-sub mt-0.5">過去の記録を振り返る</p>
        </Link>
      </div>

      {/* 栄養 */}
      <Link href="/nutrition" className="card block hover:opacity-80 transition-opacity">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🥗</span>
          <div>
            <p className="text-sm font-medium text-main">栄養管理</p>
            <p className="text-xs text-sub">今日のPFCバランスを確認する</p>
          </div>
          <span className="ml-auto text-sub2">›</span>
        </div>
      </Link>
    </div>
  )
}
