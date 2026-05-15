'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'

type MonthRow = { label: string; key: string; steps: number; goal: number; achieved: boolean }

function daysInMonth(year: number, monthIdx0: number): number {
  return new Date(year, monthIdx0 + 1, 0).getDate()
}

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

export function MonthlyChart() {
  const [rows, setRows] = useState<MonthRow[]>([])
  const [loading, setLoading] = useState(true)
  const [dailyGoal, setDailyGoal] = useState(8000)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: goal } = await supabase
        .from('tekuteku_step_goals')
        .select('daily_goal')
        .eq('user_id', user.id)
        .single()
      const dg = goal?.daily_goal ?? 8000
      setDailyGoal(dg)

      const months = buildPastMonths(6)
      const start = new Date(months[0].year, months[0].month, 1)
      const startStr = start.toISOString().split('T')[0]

      const { data: logs } = await supabase
        .from('tekuteku_step_logs')
        .select('log_date, step_count')
        .eq('user_id', user.id)
        .gte('log_date', startStr)

      const sumByMonth = new Map<string, number>()
      ;(logs ?? []).forEach(l => {
        const key = l.log_date.slice(0, 7)
        sumByMonth.set(key, (sumByMonth.get(key) || 0) + l.step_count)
      })

      const built: MonthRow[] = months.map(m => {
        const steps = sumByMonth.get(m.key) ?? 0
        const goalSteps = dg * daysInMonth(m.year, m.month)
        return {
          label: m.label,
          key: m.key,
          steps,
          goal: goalSteps,
          achieved: steps >= goalSteps,
        }
      })
      setRows(built)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="card mb-4">
        <p className="text-sm text-sub">月別実績を読み込み中…</p>
      </div>
    )
  }

  const thisMonth = rows[rows.length - 1]
  const lastMonth = rows[rows.length - 2]
  let diffComment = ''
  let diffColor = 'var(--text_sub)'
  if (thisMonth && lastMonth && lastMonth.steps > 0) {
    const pct = Math.round(((thisMonth.steps - lastMonth.steps) / lastMonth.steps) * 100)
    if (pct > 0) {
      diffComment = `📈 先月比 +${pct}% アップ！この調子！`
      diffColor = 'var(--pos)'
    } else if (pct < 0) {
      diffComment = `📉 先月比 ${pct}%。ペースを取り戻そう`
      diffColor = 'var(--neg)'
    } else {
      diffComment = '🟰 先月と同じペース'
    }
  } else if (thisMonth && thisMonth.steps > 0 && (!lastMonth || lastMonth.steps === 0)) {
    diffComment = '🆕 今月から本格スタート！'
    diffColor = 'var(--theme)'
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
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text_sub)' }} />
          <YAxis
            width={52}
            tick={{ fontSize: 10, fill: 'var(--text_sub)' }}
            tickFormatter={(v) => `${Math.round(v / 10000)}万`}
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
            label={{
              value: `目標 ${(refLine / 10000).toFixed(1)}万`,
              position: 'insideTopRight',
              fontSize: 10,
              fill: 'var(--pos)',
            }}
          />
          <Bar dataKey="steps" radius={[6, 6, 0, 0]}>
            {rows.map((r, i) => (
              <Cell
                key={i}
                fill={r.achieved ? 'var(--theme)' : 'var(--text_sub2)'}
                fillOpacity={i === rows.length - 1 ? 1 : 0.85}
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
