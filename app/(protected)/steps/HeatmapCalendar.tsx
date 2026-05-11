'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type DayCell = {
  date: string        // YYYY-MM-DD
  steps: number | null
  pct: number         // 達成率 % (0 = データなし)
}

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']

// 月曜始まりの曜日インデックス（月=0 ... 日=6）
function mondayIndex(d: Date): number {
  const day = d.getDay() // 日=0 ... 土=6
  return (day + 6) % 7
}

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function HeatmapCalendar() {
  const [cells, setCells] = useState<DayCell[]>([])
  const [selected, setSelected] = useState<DayCell | null>(null)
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

      // 今日を含む週の日曜まで埋めて、過去5週分（35マス）を月曜始まりで作る
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const endIdx = mondayIndex(today)        // 今日が今週の何日目か（月=0..日=6）
      const end = new Date(today)
      end.setDate(today.getDate() + (6 - endIdx)) // この週の日曜まで
      const start = new Date(end)
      start.setDate(end.getDate() - 34)            // 35マス前まで

      const { data: logs } = await supabase
        .from('tekuteku_step_logs')
        .select('log_date, step_count')
        .eq('user_id', user.id)
        .gte('log_date', ymd(start))
        .lte('log_date', ymd(end))

      const byDate = new Map<string, number>()
      ;(logs ?? []).forEach(l => byDate.set(l.log_date, l.step_count))

      const built: DayCell[] = []
      const cursor = new Date(start)
      for (let i = 0; i < 35; i++) {
        const dateStr = ymd(cursor)
        const steps = byDate.get(dateStr) ?? null
        const pct = steps != null && dg > 0 ? Math.round((steps / dg) * 100) : 0
        // 未来の日付は steps=null のまま
        const isFuture = cursor > today
        built.push({
          date: dateStr,
          steps: isFuture ? null : steps,
          pct: isFuture ? -1 : pct,
        })
        cursor.setDate(cursor.getDate() + 1)
      }
      setCells(built)
      setLoading(false)
    }
    load()
  }, [])

  function tileStyle(c: DayCell): React.CSSProperties {
    if (c.pct === -1) {
      // 未来
      return { backgroundColor: 'transparent', border: '1px dashed var(--border_main)' }
    }
    if (c.steps == null) {
      return { backgroundColor: 'var(--bg_lv3)' }
    }
    if (c.pct >= 100) {
      return { backgroundColor: 'var(--pos)', color: 'var(--theme_text)' }
    }
    if (c.pct >= 50) {
      return { backgroundColor: 'var(--theme)', color: 'var(--theme_text)', opacity: 0.85 }
    }
    return { backgroundColor: 'var(--theme)', color: 'var(--theme_text)', opacity: 0.4 }
  }

  function dayNum(date: string): string {
    return String(new Date(date).getDate())
  }

  if (loading) {
    return (
      <div className="card mb-4">
        <p className="text-sm text-sub">ヒートマップを読み込み中…</p>
      </div>
    )
  }

  return (
    <div className="card mb-4">
      <p className="text-sm font-semibold text-main mb-1">🗓️ 達成度マップ（過去5週）</p>
      <p className="text-xs text-sub mb-3">タイルをタップで詳細表示・色は日次目標 {dailyGoal.toLocaleString()}歩 比</p>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEKDAYS.map(d => (
          <div key={d} className="text-center text-xs text-sub2">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map(c => (
          <button
            key={c.date}
            type="button"
            onClick={() => c.pct !== -1 && setSelected(c)}
            disabled={c.pct === -1}
            className="aspect-square rounded-lg text-[10px] font-semibold flex items-center justify-center transition-transform active:scale-95"
            style={tileStyle(c)}
            aria-label={`${c.date}${c.steps != null ? ` ${c.steps}歩` : ' データなし'}`}
          >
            {c.pct === -1 ? '' : dayNum(c.date)}
          </button>
        ))}
      </div>

      {/* 凡例 */}
      <div className="flex items-center gap-3 mt-3 text-[10px] text-sub">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded" style={{ backgroundColor: 'var(--bg_lv3)' }} />
          なし
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded" style={{ backgroundColor: 'var(--theme)', opacity: 0.4 }} />
          〜50%
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded" style={{ backgroundColor: 'var(--theme)', opacity: 0.85 }} />
          〜99%
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded" style={{ backgroundColor: 'var(--pos)' }} />
          100%+
        </span>
      </div>

      {/* 選択時の詳細 */}
      {selected && (
        <div
          className="mt-3 p-3 rounded-xl text-sm flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}
        >
          <div>
            <p className="text-xs text-sub">{selected.date}</p>
            {selected.steps != null ? (
              <p className="font-bold text-main">
                {selected.steps.toLocaleString()}歩
                <span className="text-xs text-sub ml-2">達成率 {selected.pct}%</span>
              </p>
            ) : (
              <p className="text-main">データなし</p>
            )}
          </div>
          <button onClick={() => setSelected(null)} className="text-xs text-sub hover:text-main">閉じる ✕</button>
        </div>
      )}
    </div>
  )
}
