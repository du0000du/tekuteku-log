'use client'
import { useState } from 'react'
import { addDays, startOfWeek, ymd } from '@/lib/date'
import type { StepLog } from '@/lib/health-data'

type DayCell = {
  date: string        // YYYY-MM-DD
  steps: number | null
  pct: number         // 達成率 % (0 = データなし)
}

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']

// 今日を含む週の日曜まで、過去5週分（35マス）を月曜始まりで作る
function buildCells(logs: StepLog[], dailyGoal: number): DayCell[] {
  const today = ymd(new Date())
  const start = addDays(startOfWeek(new Date()), -28)
  const byDate = new Map(logs.map(l => [l.log_date, l.step_count]))
  return Array.from({ length: 35 }, (_, i) => {
    const date = ymd(addDays(start, i))
    if (date > today) return { date, steps: null, pct: -1 }
    const steps = byDate.get(date) ?? null
    return { date, steps, pct: steps != null ? Math.round((steps / dailyGoal) * 100) : 0 }
  })
}

export function HeatmapCalendar({ logs, dailyGoal, onEdit }: { logs: StepLog[]; dailyGoal: number; onEdit: (date: string) => void }) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const cells = buildCells(logs, dailyGoal)
  const selected = cells.find(c => c.date === selectedDate)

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
            onClick={() => c.pct !== -1 && setSelectedDate(c.date)}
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
          className="mt-3 p-3 rounded-xl text-sm"
          style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs text-sub">{selected.date}</p>
            <button onClick={() => setSelectedDate(null)} className="text-xs text-sub hover:text-main -m-2 p-2">閉じる ✕</button>
          </div>
          <div>
            {selected.steps != null ? (
              <p className="font-bold text-main">
                {selected.steps.toLocaleString()}歩
                <span className="text-xs text-sub ml-2">達成率 {selected.pct}%</span>
              </p>
            ) : (
              <p className="text-main">データなし</p>
            )}
          </div>
          <button onClick={() => onEdit(selected.date)} className="btn btn-secondary w-full mt-3">この日の歩数を入力</button>
        </div>
      )}
    </div>
  )
}
