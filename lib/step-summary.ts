import { ymd } from '@/lib/date'

type Log = { log_date: string; step_count: number }

/** from〜to（両端を含む）の合計。to を省くと最新まで */
export function sumBetween(logs: Log[], from: Date, to?: Date): number {
  const a = ymd(from)
  const b = to ? ymd(to) : '9999-12-31'
  return logs.reduce((t, l) => (l.log_date >= a && l.log_date <= b ? t + l.step_count : t), 0)
}

/** 今月の今日までを、先月の同じ日付まで（月末を超える日付は先月末まで）と比べる。ホームと歩数で共通 */
export function compareWithLastMonth(logs: Log[], now: Date): { thisMonth: number; lastMonth: number; pct: number | null } {
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
  const thisMonth = sumBetween(logs, new Date(now.getFullYear(), now.getMonth(), 1))
  const lastMonth = sumBetween(
    logs,
    new Date(now.getFullYear(), now.getMonth() - 1, 1),
    new Date(lastMonthEnd.getFullYear(), lastMonthEnd.getMonth(), Math.min(now.getDate(), lastMonthEnd.getDate())),
  )
  return { thisMonth, lastMonth, pct: lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null }
}
