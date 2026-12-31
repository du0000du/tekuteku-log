'use client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'

export function StepsBarChart({ data, goal }: { data: { label: string; steps: number | null }[]; goal: number | null }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 6, right: 0, left: -20, bottom: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text_sub)' }} />
        <YAxis tick={{ fontSize: 10, fill: 'var(--text_sub)' }} />
        <Tooltip
          contentStyle={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)', borderRadius: 12, fontSize: 12 }}
          formatter={(v: number) => [`${v.toLocaleString()}歩`, '歩数']}
        />
        {goal && (
          <ReferenceLine
            y={goal}
            stroke="var(--pos)"
            strokeWidth={2}
            strokeDasharray="6 3"
            label={{
              value: `目標 ${goal.toLocaleString()}`,
              position: 'insideTopRight',
              fontSize: 10,
              fill: 'var(--pos)',
            }}
          />
        )}
        <Bar dataKey="steps" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill="var(--theme)" fillOpacity={0.75 + 0.25 * (i / data.length)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
