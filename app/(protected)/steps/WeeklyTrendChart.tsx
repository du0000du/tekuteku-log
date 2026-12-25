'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts'

type Row = {
  day: string
  thisWeek: number | null
  lastWeek: number | null
  twoWeeksAgo: number | null
  threeWeeksAgo: number | null
}

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']

function startOfWeek(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = out.getDay() // 0=日..6=土
  const offset = (day + 6) % 7 // 月曜=0
  out.setDate(out.getDate() - offset)
  return out
}

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function WeeklyTrendChart() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const thisWeekStart = startOfWeek(new Date())
      const lastWeekStart = new Date(thisWeekStart); lastWeekStart.setDate(lastWeekStart.getDate() - 7)
      const twoWeeksAgoStart = new Date(thisWeekStart); twoWeeksAgoStart.setDate(twoWeeksAgoStart.getDate() - 14)
      const threeWeeksAgoStart = new Date(thisWeekStart); threeWeeksAgoStart.setDate(threeWeeksAgoStart.getDate() - 21)

      const { data: logs } = await supabase
        .from('tekuteku_step_logs')
        .select('log_date, step_count')
        .eq('user_id', user.id)
        .gte('log_date', ymd(threeWeeksAgoStart))

      const map = new Map<string, number>()
      ;(logs ?? []).forEach(l => map.set(l.log_date, l.step_count))

      const today = ymd(new Date())
      const built: Row[] = WEEKDAYS.map((day, i) => {
        const dThis = new Date(thisWeekStart); dThis.setDate(dThis.getDate() + i)
        const dLast = new Date(lastWeekStart); dLast.setDate(dLast.getDate() + i)
        const dTwo = new Date(twoWeeksAgoStart); dTwo.setDate(dTwo.getDate() + i)
        const dThree = new Date(threeWeeksAgoStart); dThree.setDate(dThree.getDate() + i)
        const thisStr = ymd(dThis)
        // 未来の曜日は null（折れ線を途切れさせる）
        const thisVal = thisStr > today ? null : (map.get(thisStr) ?? 0)
        return {
          day,
          thisWeek: thisVal,
          lastWeek: map.get(ymd(dLast)) ?? 0,
          twoWeeksAgo: map.get(ymd(dTwo)) ?? 0,
          threeWeeksAgo: map.get(ymd(dThree)) ?? 0,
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
        <p className="text-sm text-sub">週次トレンドを読み込み中…</p>
      </div>
    )
  }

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
              tickFormatter={(v) => `${Math.round(v / 1000)}k`}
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
