'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { HeatmapCalendar } from './HeatmapCalendar'
import { MonthlyChart } from './MonthlyChart'
import { WeeklyTrendChart } from './WeeklyTrendChart'

type StepLog = { log_date: string; step_count: number }

export default function StepsPage() {
  const [logs, setLogs] = useState<StepLog[]>([])
  const [tab, setTab] = useState<'daily' | 'weekday' | 'monthly'>('daily')
  const [syncing, setSyncing] = useState(false)
  const [syncDate, setSyncDate] = useState('')
  const [syncCount, setSyncCount] = useState('')
  const [showSyncForm, setShowSyncForm] = useState(false)
  const [lastSynced, setLastSynced] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [dailyGoal, setDailyGoal] = useState<number | null>(null)

  const loadLogs = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('tekuteku_step_logs')
      .select('log_date, step_count')
      .eq('user_id', user.id)
      .order('log_date', { ascending: false })
      .limit(365)
    setLogs(data || [])
    if (data && data.length > 0) setLastSynced(data[0].log_date)

    const { data: goal } = await supabase
      .from('tekuteku_step_goals')
      .select('daily_goal')
      .eq('user_id', user.id)
      .single()
    if (goal?.daily_goal && goal.daily_goal > 0) setDailyGoal(goal.daily_goal)

    setLoading(false)
  }

  useEffect(() => { loadLogs() }, [])

  const handleSync = async (e: React.FormEvent) => {
    e.preventDefault()
    setSyncing(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('tekuteku_step_logs').upsert({
      user_id: user.id,
      log_date: syncDate,
      step_count: parseInt(syncCount),
      source: 'healthkit',
      synced_at: new Date().toISOString(),
    }, { onConflict: 'user_id,log_date' })
    setSyncing(false)
    setShowSyncForm(false)
    setSyncDate('')
    setSyncCount('')
    loadLogs()
  }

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

  const today = new Date().toISOString().split('T')[0]
  const todaySteps = logs.find(l => l.log_date === today)?.step_count ?? 0

  if (loading) return <div className="flex items-center justify-center h-screen"><div className="text-sub text-sm">読み込み中...</div></div>

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-main">歩数記録 👣</h1>
        <button onClick={() => setShowSyncForm(true)} className="btn btn-primary text-xs py-1.5 px-3">
          + 歩数を同期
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

      {/* 同期フォーム */}
      {showSyncForm && (
        <div className="card mb-4 border-2" style={{ borderColor: 'var(--theme)' }}>
          <h3 className="text-sm font-semibold text-main mb-3">📱 歩数を手動同期</h3>
          <p className="text-xs text-sub mb-3">iPhoneのヘルスケアアプリで歩数を確認して入力してください</p>
          <form onSubmit={handleSync} className="space-y-3">
            <div>
              <label className="text-xs text-sub block mb-1">日付</label>
              <input type="date" value={syncDate} onChange={e => setSyncDate(e.target.value)}
                required className="input" defaultValue={today} />
            </div>
            <div>
              <label className="text-xs text-sub block mb-1">歩数</label>
              <input type="number" value={syncCount} onChange={e => setSyncCount(e.target.value)}
                placeholder="例: 8423" required className="input" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={syncing} className="btn btn-primary flex-1">
                {syncing ? '保存中...' : '保存'}
              </button>
              <button type="button" onClick={() => setShowSyncForm(false)} className="btn btn-secondary flex-1">
                キャンセル
              </button>
            </div>
          </form>
          <div className="mt-3 p-3 rounded-xl text-xs text-sub" style={{ backgroundColor: 'var(--bg_lv3)' }}>
            💡 <strong>iOSショートカットで自動同期</strong>（設定 → ショートカット設定手順を参照）
          </div>
        </div>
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
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 6, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text_sub)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text_sub)' }} />
              <Tooltip
                contentStyle={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)', borderRadius: 12, fontSize: 12 }}
                formatter={(v: number) => [`${v.toLocaleString()}歩`, '歩数']}
              />
              {tab === 'daily' && dailyGoal && (
                <ReferenceLine
                  y={dailyGoal}
                  stroke="var(--pos)"
                  strokeWidth={2}
                  strokeDasharray="6 3"
                  label={{
                    value: `目標 ${dailyGoal.toLocaleString()}`,
                    position: 'insideTopRight',
                    fontSize: 10,
                    fill: 'var(--pos)',
                  }}
                />
              )}
              <Bar dataKey="steps" radius={[6, 6, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill="var(--theme)" fillOpacity={0.75 + 0.25 * (i / chartData.length)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* 週次トレンド比較（今週 vs 先週 vs 4週前） */}
      <div className="mt-4">
        <WeeklyTrendChart />
      </div>

      {/* ヒートマップ（過去5週） */}
      <div className="mt-4">
        <HeatmapCalendar />
      </div>

      {/* 月別実績（過去6ヶ月） */}
      <MonthlyChart />
    </div>
  )
}
