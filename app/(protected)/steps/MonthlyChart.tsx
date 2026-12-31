'use client'
import { stepAxis } from '@/lib/chart-axis'
import { daysInMonth } from '@/lib/date'
import { compareWithLastMonth } from '@/lib/step-summary'
import type { StepLog } from '@/lib/health-data'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'

type MonthRow = { label: string; key: string; steps: number; goal: number; achieved: boolean }

function buildPastMonths(count: number): { year: number; month: number; key: string; label: string }[] {
  const now = new Date()
  const out: { year: number; month: number; key: string; label: string }[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const y = d.getFullYear()
    const m = d.getMonth()
    out.push({
      year: y,
      month: m,
      key: `${y}-${String(m + 1).padStart(2, '0')}`,
      label: `${m + 1}月`,
    })
  }
  return out
}

// 今月の棒には「途中」を添え、終わった月と区別する
function MonthTick({ x, y, payload, lastIndex }: any) {
  return (
    <text x={x} y={y + 10} textAnchor="middle" fontSize={11} fill="var(--text_sub)">
      <tspan x={x}>{payload.value}</tspan>
      {payload.index === lastIndex && <tspan x={x} dy={13}>（途中）</tspan>}
    </text>
  )
}

export function MonthlyChart({ logs, dailyGoal }: { logs: StepLog[]; dailyGoal: number }) {
  const sumByMonth = new Map<string, number>()
  logs.forEach(l => {
    const key = l.log_date.slice(0, 7)
    sumByMonth.set(key, (sumByMonth.get(key) || 0) + l.step_count)
  })
  const rows: MonthRow[] = buildPastMonths(6).map(m => {
    const steps = sumByMonth.get(m.key) ?? 0
    const goal = dailyGoal * daysInMonth(m.year, m.month)
    return { label: m.label, key: m.key, steps, goal, achieved: steps >= goal }
  })

  // 今月はまだ途中なので、先月も同じ日付までで比べる
  const { thisMonth, lastMonth, pct } = compareWithLastMonth(logs, new Date())
  let diffComment = ''
  let diffColor = 'var(--text_sub)'
  if (pct != null) {
    diffComment = `先月の同じ日まで（${lastMonth.toLocaleString()}歩）より ${pct > 0 ? '+' : pct === 0 ? '±' : ''}${pct}%`
    if (pct > 0) diffColor = 'var(--pos)'
    if (pct < 0) diffColor = 'var(--neg)'
  } else if (thisMonth > 0) {
    diffComment = '先月の同じ日までの記録がないため、比較はありません'
  }

  // 月の平均歩数ライン（参考用）
  const refLine = dailyGoal * 30

  return (
    <div className="card mb-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold text-main">📊 月別実績（過去6ヶ月）</p>
      </div>
      <p className="text-xs text-sub mb-3">点線は月の目安（日次目標 × 30日 = {refLine.toLocaleString()}歩）</p>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={rows} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <XAxis dataKey="label" height={38} interval={0} tick={<MonthTick lastIndex={rows.length - 1} />} />
          <YAxis
            width={44}
            {...stepAxis([refLine, ...rows.map(r => r.steps)])}
            tick={{ fontSize: 10, fill: 'var(--text_sub)' }}
          />
          <Tooltip
            contentStyle={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)', borderRadius: 12, fontSize: 12 }}
            formatter={(v: number, _name, ctx: any) => {
              if (ctx?.dataKey === 'steps') return [`${v.toLocaleString()}歩`, '実績']
              return [v, '']
            }}
            labelFormatter={(label, payload) => {
              const r = payload?.[0]?.payload as MonthRow | undefined
              return r ? `${label}（目標 ${r.goal.toLocaleString()}歩）` : String(label)
            }}
          />
          <ReferenceLine
            y={refLine}
            stroke="var(--pos)"
            strokeWidth={2}
            strokeDasharray="6 3"
          />
          <Bar dataKey="steps" radius={[6, 6, 0, 0]}>
            {rows.map((r, i) => (
              <Cell
                key={i}
                fill={r.achieved || i === rows.length - 1 ? 'var(--theme)' : 'var(--text_sub2)'}
                fillOpacity={i === rows.length - 1 && !r.achieved ? 0.45 : 0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {diffComment && (
        <p className="text-xs mt-3 text-center" style={{ color: diffColor }}>{diffComment}</p>
      )}
    </div>
  )
}
