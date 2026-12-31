'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ymd } from '@/lib/date'
import { DEFAULT_DAILY_GOAL, refreshHealthData, useHealthData } from '@/lib/health-data'
import { LoadState } from '../_components/LoadState'
import { HeatmapCalendar } from './HeatmapCalendar'
import { StepEntryForm } from './StepEntryForm'

// グラフの部品は大きいので、数字を先に表示してから読み込む
const box = (height: number) => {
  const Placeholder = () => <div className="card mb-4" style={{ height }} />
  return Placeholder
}
const StepsBarChart = dynamic(() => import('./StepsBarChart').then(m => m.StepsBarChart), { ssr: false, loading: () => <div style={{ height: 220 }} /> })
const WeeklyTrendChart = dynamic(() => import('./WeeklyTrendChart').then(m => m.WeeklyTrendChart), { ssr: false, loading: box(300) })
const MonthlyChart = dynamic(() => import('./MonthlyChart').then(m => m.MonthlyChart), { ssr: false, loading: box(330) })

export default function StepsPage() {
  const { data, error } = useHealthData()
  const [tab, setTab] = useState<'daily' | 'weekday' | 'monthly'>('daily')
  /** 手入力する日付。null なら入力欄を閉じている。id は開くたびに変え、同じ日でも開き直せるようにする */
  const [entry, setEntry] = useState<{ date: string; id: number } | null>(null)
  const [savedMessage, setSavedMessage] = useState('')

  const openEntry = (date: string) => {
    setSavedMessage('')
    setEntry({ date, id: Date.now() })
  }

  // ホームの「歩数を入力」から来たときは、入力欄を開いておく
  useEffect(() => {
    if (window.location.hash !== '#input') return
    openEntry(ymd(new Date()))
    window.history.replaceState(null, '', '/steps')
  }, [])

  const saveSteps = async (date: string, count: number): Promise<boolean> => {
    if (!data) return false
    const { error: saveError } = await createClient().from('tekuteku_step_logs').upsert({
      user_id: data.userId,
      log_date: date,
      step_count: count,
      source: 'manual',
      synced_at: new Date().toISOString(),
    }, { onConflict: 'user_id,log_date' })
    if (saveError) return false
    const [, month, day] = date.split('-').map(Number)
    setEntry(null)
    setSavedMessage(`${month}月${day}日を${count.toLocaleString()}歩で保存しました`)
    void refreshHealthData()
    return true
  }

  if (!data) return <LoadState error={error} />
  const { logs } = data
  const dailyGoal = data.goal?.daily ?? DEFAULT_DAILY_GOAL
  const lastSynced = logs[0]?.log_date

  // 日別データ（直近30日）
  const dailyData = [...logs].reverse().slice(-30).map(l => ({
    date: l.log_date.slice(5),
    steps: l.step_count,
  }))

  // 曜日別平均（月曜始まり）
  const byWeekday = Array.from({ length: 7 }, (_, i) => ({ day: ['月','火','水','木','金','土','日'][i], total: 0, count: 0 }))
  logs.forEach(l => {
    const d = new Date(l.log_date).getDay()      // 日=0..土=6
    const idx = (d + 6) % 7                       // 月=0..日=6
    byWeekday[idx].total += l.step_count
    byWeekday[idx].count++
  })
  const weekdayData = byWeekday.map(w => ({ day: w.day, steps: w.count > 0 ? Math.round(w.total / w.count) : 0 }))

  // 月別合計（直近12ヶ月）
  const monthMap = new Map<string, number>()
  logs.forEach(l => {
    const m = l.log_date.slice(0, 7)
    monthMap.set(m, (monthMap.get(m) || 0) + l.step_count)
  })
  const monthlyData = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([m, steps]) => ({ month: m.slice(5) + '月', steps }))

  const chartData = tab === 'daily' ? dailyData.map(d => ({ label: d.date, steps: d.steps }))
    : tab === 'weekday' ? weekdayData.map(d => ({ label: d.day, steps: d.steps }))
    : monthlyData.map(d => ({ label: d.month, steps: d.steps }))

  const today = ymd(new Date())
  const todaySteps = logs.find(l => l.log_date === today)?.step_count ?? 0

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-main">歩数記録 👣</h1>
        <button onClick={() => openEntry(today)} className="btn btn-primary text-xs py-1.5 px-3">
          + 歩数を入力
        </button>
      </div>

      {/* 今日の歩数 */}
      <div className="card mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-sub">今日の歩数</p>
          <p className="text-3xl font-bold text-theme">{todaySteps.toLocaleString()}<span className="text-sm text-sub ml-1">歩</span></p>
        </div>
        {lastSynced && <p className="text-xs text-sub2">最終同期: {lastSynced}</p>}
      </div>

      {/* 手入力 */}
      {savedMessage && <p role="status" className="card mb-4 text-sm text-main">{savedMessage}</p>}
      {entry && (
        <StepEntryForm key={entry.id} logs={logs} initialDate={entry.date} onSave={saveSteps} onClose={() => setEntry(null)} />
      )}

      {/* タブ切替 */}
      <div className="flex gap-1 mb-4 p-1 rounded-2xl" style={{ backgroundColor: 'var(--bg_lv3)' }}>
        {[{ id: 'daily', label: '日別' }, { id: 'weekday', label: '曜日別' }, { id: 'monthly', label: '月別' }].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`flex-1 py-1.5 rounded-xl text-sm font-medium transition-colors ${
              tab === t.id ? 'bg-lv1 text-theme shadow-sm' : 'text-sub'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* グラフ */}
      <div className="card">
        <p className="text-xs text-sub mb-3">
          {tab === 'daily' ? '直近30日間の歩数' : tab === 'weekday' ? '曜日別平均歩数' : '月別歩数合計'}
        </p>
        {chartData.length === 0 ? (
          <div className="text-center py-12 text-sub text-sm">
            <p className="text-3xl mb-2">👣</p>
            データがありません。歩数を同期してみましょう！
          </div>
        ) : (
          <StepsBarChart data={chartData} goal={tab === 'daily' ? data.goal?.daily ?? null : null} />
        )}
      </div>

      {/* 週次トレンド比較（今週 vs 先週 vs 2週前 vs 3週前） */}
      <div className="mt-4">
        <WeeklyTrendChart logs={logs} />
      </div>

      {/* ヒートマップ（過去5週） */}
      <div className="mt-4">
        <HeatmapCalendar logs={logs} dailyGoal={dailyGoal} onEdit={openEntry} />
      </div>

      {/* 月別実績（過去6ヶ月） */}
      <MonthlyChart logs={logs} dailyGoal={dailyGoal} />
    </div>
  )
}
