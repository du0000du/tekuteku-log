'use client'
import { shortSteps } from '@/lib/chart-axis'
import { addDays, startOfWeek, ymd } from '@/lib/date'
import type { StepLog } from '@/lib/health-data'
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts'

type Row = {
  day: string
  thisWeek: number | null
  lastWeek: number | null
  twoWeeksAgo: number | null
  threeWeeksAgo: number | null
}

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']

export function WeeklyTrendChart({ logs }: { logs: StepLog[] }) {
  const map = new Map(logs.map(l => [l.log_date, l.step_count]))
  const monday = startOfWeek(new Date())
  const today = ymd(new Date())
  const rows: Row[] = WEEKDAYS.map((day, i) => {
    const at = (weeksAgo: number) => map.get(ymd(addDays(monday, i - weeksAgo * 7))) ?? 0
    return {
      day,
      // 未来の曜日は null（折れ線を途切れさせる）
      thisWeek: ymd(addDays(monday, i)) > today ? null : at(0),
      lastWeek: at(1),
      twoWeeksAgo: at(2),
      threeWeeksAgo: at(3),
    }
  })

  const hasAny = rows.some(
    r =>
      (r.thisWeek ?? 0) > 0 ||
      (r.lastWeek ?? 0) > 0 ||
      (r.twoWeeksAgo ?? 0) > 0 ||
      (r.threeWeeksAgo ?? 0) > 0
  )

  return (
    <div className="card mb-4">
      <p className="text-sm font-semibold text-main mb-1">📈 週次トレンド比較</p>
      <p className="text-xs text-sub mb-3">今週・先週・2週前・3週前の曜日別歩数</p>

      {!hasAny ? (
        <div className="text-center py-8 text-sub text-sm">
          <p className="text-3xl mb-2">📉</p>
          データがまだありません
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={rows} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border_main)" />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text_sub)' }} />
            <YAxis
              width={52}
              tick={{ fontSize: 10, fill: 'var(--text_sub)' }}
              tickFormatter={shortSteps}
            />
            <Tooltip
              contentStyle={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)', borderRadius: 12, fontSize: 12 }}
              formatter={(v) => v == null ? ['—', ''] : [`${Number(v).toLocaleString()}歩`, '']}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line
              type="monotone"
              dataKey="threeWeeksAgo"
              name="3週前"
              stroke="var(--text_sub2)"
              strokeWidth={1.5}
              strokeDasharray="2 2"
              dot={{ r: 2 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="twoWeeksAgo"
              name="2週前"
              stroke="var(--text_sub)"
              strokeWidth={1.5}
              strokeDasharray="4 2"
              dot={{ r: 2 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="lastWeek"
              name="先週"
              stroke="var(--accent)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              dot={{ r: 2 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="thisWeek"
              name="今週"
              stroke="var(--theme)"
              strokeWidth={3}
              dot={{ r: 3 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
