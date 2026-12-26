'use client'
import {
  ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine,
  ResponsiveContainer, Legend,
} from 'recharts'

type Log = { log_date: string; step_count: number }

type Props = {
  logs: Log[]
  dailyGoal: number
  year: number
  month: number  // 0-indexed
}

type DayData = {
  day: number
  label: string
  dailySteps: number
  cumulativeActual: number | null
  cumulativeTarget: number
  projection: number | null
  isToday: boolean
}

function buildChartData(logs: Log[], dailyGoal: number, year: number, month: number): DayData[] {
  const totalDays = new Date(year, month + 1, 0).getDate()
  const today = new Date()
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month
  const todayDay = isCurrentMonth ? today.getDate() : totalDays

  const logMap = new Map<string, number>()
  logs.forEach(l => logMap.set(l.log_date, l.step_count))

  const monthlyGoal = dailyGoal * totalDays
  const totalActual = logs.reduce((s, l) => s + l.step_count, 0)
  const dailyAvg = todayDay > 0 ? totalActual / todayDay : 0

  let cumActual = 0
  const result: DayData[] = []

  for (let day = 1; day <= totalDays; day++) {
    const mm = String(month + 1).padStart(2, '0')
    const dd = String(day).padStart(2, '0')
    const dateStr = `${year}-${mm}-${dd}`
    const isFuture = day > todayDay
    const daily = logMap.get(dateStr) ?? 0

    let cumActualVal: number | null = null
    if (!isFuture) {
      cumActual += daily
      cumActualVal = cumActual
    }

    // 今日時点の累積から先を投影（today以降の点は今日の累積 + 平均 × 経過日数）
    const projection = isFuture
      ? Math.round(totalActual + dailyAvg * (day - todayDay))
      : null

    // 月末の投影点（最終日だけ）は今日の累積から繋げる
    const projectionVal = isFuture ? projection : (day === todayDay ? totalActual : null)

    result.push({
      day,
      label: `${day}`,
      dailySteps: isFuture ? 0 : daily,
      cumulativeActual: cumActualVal,
      cumulativeTarget: Math.round(dailyGoal * day),
      projection: projectionVal,
      isToday: day === todayDay,
    })
  }

  return result
}

function formatSteps(v: number): string {
  if (v >= 10000) return `${(v / 10000).toFixed(1)}万`
  return `${Math.round(v / 1000)}k`
}

// カスタムTooltip
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-xl p-3 text-xs shadow-lg"
      style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)', minWidth: 140 }}
    >
      <p className="font-semibold text-main mb-1">{label}日</p>
      {payload.map((p, i) => (
        p.value != null && p.value > 0 ? (
          <p key={i} style={{ color: p.color }}>
            {p.name}: {p.value.toLocaleString()}歩
          </p>
        ) : null
      ))}
    </div>
  )
}

export function MonthProgressChart({ logs, dailyGoal, year, month }: Props) {
  try {
    const totalDays = new Date(year, month + 1, 0).getDate()
    const today = new Date()
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month
    const todayDay = isCurrentMonth ? today.getDate() : totalDays
    const monthlyGoal = dailyGoal * totalDays
    const totalActual = logs.reduce((s, l) => s + l.step_count, 0)
    const dailyAvg = todayDay > 0 ? Math.round(totalActual / todayDay) : 0
    const remaining = totalDays - todayDay
    const remainingGoal = Math.max(0, monthlyGoal - totalActual)
    const requiredDaily = remaining > 0 ? Math.round(remainingGoal / remaining) : 0
    const projected = Math.round(totalActual + dailyAvg * remaining)
    const projectedPct = monthlyGoal > 0 ? Math.round((projected / monthlyGoal) * 100) : 0
    const targetToDate = dailyGoal * todayDay
    const paceRatio = targetToDate > 0 ? Math.round((totalActual / targetToDate) * 100) : 0

    const badge = projectedPct >= 100
      ? { label: '🟢 達成ペース', color: 'var(--pos)' }
      : projectedPct >= 85
      ? { label: '🟡 要注意',     color: 'var(--accent)' }
      : { label: '🔴 要挽回',     color: 'var(--neg)' }

    const data = buildChartData(logs, dailyGoal, year, month)

    // X軸ラベル間引き（5日おき）
    const xTickFormatter = (v: string) => {
      const d = parseInt(v)
      return d === 1 || d % 5 === 0 || d === totalDays ? `${d}` : ''
    }

    return (
      <div className="card mb-3">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-main">📈 今月の歩数進捗</h2>
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ backgroundColor: 'var(--bg_lv3)', color: badge.color }}
          >
            {badge.label}
          </span>
        </div>

        {/* チャート */}
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border_main)" opacity={0.4} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: 'var(--text_sub)' }}
                tickFormatter={xTickFormatter}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: 'var(--text_sub)' }}
                tickFormatter={formatSteps}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />

              {/* 今日の縦参照線 */}
              {isCurrentMonth && (
                <ReferenceLine
                  x={String(todayDay)}
                  stroke="var(--text_sub)"
                  strokeDasharray="4 2"
                  label={{ value: '今日', position: 'top', fontSize: 9, fill: 'var(--text_sub)' }}
                />
              )}

              {/* 日別歩数バー（背景） */}
              <Bar
                dataKey="dailySteps"
                name="当日歩数"
                fill="var(--theme)"
                opacity={0.25}
                radius={[2, 2, 0, 0]}
              />

              {/* 累積目標ライン（破線グレー） */}
              <Line
                dataKey="cumulativeTarget"
                name="目標ペース"
                stroke="var(--text_sub2)"
                strokeWidth={1.5}
                strokeDasharray="6 3"
                dot={false}
                activeDot={false}
              />

              {/* 累積実績ライン（実線テーマカラー） */}
              <Line
                dataKey="cumulativeActual"
                name="累積実績"
                stroke="var(--theme)"
                strokeWidth={2.5}
                dot={false}
                connectNulls={false}
                activeDot={{ r: 4, fill: 'var(--theme)' }}
              />

              {/* ペース投影ライン（点線オレンジ） */}
              <Line
                dataKey="projection"
                name="月末予測"
                stroke="var(--accent)"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                dot={false}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* 凡例 */}
        <div className="flex flex-wrap gap-3 mt-2 mb-3 text-xs text-sub justify-center">
          <span style={{ color: 'var(--theme)', fontWeight: 600 }}>━━ 累積実績</span>
          <span style={{ color: 'var(--text_sub)' }}>╌╌ 目標ペース</span>
          <span style={{ color: 'var(--accent)' }}>┅┅ 月末予測</span>
        </div>

        {/* KPIサマリー */}
        <div
          className="grid grid-cols-2 gap-2 p-3 rounded-xl text-xs"
          style={{ backgroundColor: 'var(--bg_lv3)' }}
        >
          <div>
            <p className="text-sub mb-0.5">理想比（{todayDay}日時点）</p>
            <p className="font-bold text-main text-sm"
               style={{ color: paceRatio >= 100 ? 'var(--pos)' : paceRatio >= 85 ? undefined : 'var(--neg)' }}>
              {paceRatio}%
            </p>
          </div>
          <div>
            <p className="text-sub mb-0.5">1日平均</p>
            <p className="font-bold text-main text-sm">{dailyAvg.toLocaleString()} 歩</p>
          </div>
          <div>
            <p className="text-sub mb-0.5">残り{remaining}日に必要なペース</p>
            <p className="font-bold text-sm" style={{ color: requiredDaily > dailyAvg ? 'var(--neg)' : 'var(--pos)' }}>
              {remaining > 0 ? `${requiredDaily.toLocaleString()} 歩/日` : '—'}
            </p>
          </div>
          <div>
            <p className="text-sub mb-0.5">月末予測</p>
            <p className="font-bold text-main text-sm">
              {projected.toLocaleString()} 歩
              <span className="text-xs font-normal text-sub ml-1">({projectedPct}%)</span>
            </p>
          </div>
        </div>
      </div>
    )
  } catch {
    return null
  }
}
