'use client'
import { useEffect, useState } from 'react'
import { startOfWeek, addDays, ymd } from '@/lib/date'
import { DEFAULT_DAILY_GOAL, useHealthData, type StepLog } from '@/lib/health-data'
import { LoadState, RefreshFailed } from '../_components/LoadState'
import Link from 'next/link'

type Weather = { code: number; temperature: number }

function weatherMessage(code: number): { emoji: string; msg: string } {
  if (code === 0) return { emoji: '☀️', msg: '快晴！絶好の散歩日和です' }
  if (code <= 3) return { emoji: '⛅', msg: '気持ちよく歩ける天気です' }
  if (code >= 45 && code <= 48) return { emoji: '🌫️', msg: '霧に注意。視界が悪い場所は避けて' }
  if (code >= 51 && code <= 67) return { emoji: '🌧️', msg: '雨模様。室内ストレッチも◎' }
  if (code >= 71 && code <= 77) return { emoji: '❄️', msg: '雪に注意。暖かい服装で' }
  if (code >= 80 && code <= 82) return { emoji: '🌦️', msg: 'にわか雨に注意。傘を持って出かけましょう' }
  if (code >= 95) return { emoji: '⛈️', msg: '雷雨です。今日は無理せず室内で' }
  return { emoji: '🌤️', msg: '今日も歩いてリフレッシュしましょう' }
}

function calcStreaks(logs: StepLog[], dailyGoal: number): { current: number; longest: number } {
  const map = new Map<string, number>()
  logs.forEach(l => map.set(l.log_date, l.step_count))

  // 現在のストリーク：今日が未達成なら昨日から、達成なら今日からカウント
  const today = new Date()
  const todayKey = ymd(today)
  const todayCount = map.get(todayKey) ?? 0

  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (todayCount < dailyGoal) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let current = 0
  for (let i = 0; i < 400; i++) {
    const key = ymd(cursor)
    const v = map.get(key)
    if (v == null || v < dailyGoal) break
    current++
    cursor.setDate(cursor.getDate() - 1)
  }

  // 最長：日付順に走査
  const sorted = [...logs].sort((a, b) => a.log_date.localeCompare(b.log_date))
  let longest = 0
  let run = 0
  let prevDate: Date | null = null
  for (const l of sorted) {
    const d = new Date(l.log_date)
    if (l.step_count >= dailyGoal) {
      if (prevDate) {
        const diff = Math.round((d.getTime() - prevDate.getTime()) / 86400000)
        run = diff === 1 ? run + 1 : 1
      } else {
        run = 1
      }
      if (run > longest) longest = run
    } else {
      run = 0
    }
    prevDate = d
  }
  longest = Math.max(longest, current)
  return { current, longest }
}

export default function DashboardPage() {
  const { data, error } = useHealthData()
  const [weather, setWeather] = useState<Weather | null>(null)

  useEffect(() => {
    let cancelled = false
    const fetchWeather = async (lat: number, lng: number) => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`
        )
        const data = await res.json()
        const cw = data?.current_weather
        if (!cancelled && cw) {
          setWeather({ code: Number(cw.weathercode), temperature: Number(cw.temperature) })
        }
      } catch {
        // 失敗時は何も表示しない
      }
    }
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(35.6762, 139.6503),
        { timeout: 5000, maximumAge: 600000 }
      )
    } else {
      fetchWeather(35.6762, 139.6503)
    }
    return () => { cancelled = true }
  }, [])

  if (!data) return <LoadState error={error} />

  const { logs, displayName: userName } = data
  const dailyGoal = data.goal?.daily ?? DEFAULT_DAILY_GOAL
  const weekGoal = data.goal?.weekly ?? dailyGoal * 7
  const now = new Date()
  const sumBetween = (from: Date, to?: Date) => {
    const a = ymd(from)
    const b = to ? ymd(to) : '9999-12-31'
    return logs.reduce((t, l) => (l.log_date >= a && l.log_date <= b ? t + l.step_count : t), 0)
  }
  // 今日の記録がまだ届いていない状態を、本当の0歩と区別する
  const todayLog = logs.find(l => l.log_date === ymd(now))
  const steps = todayLog?.step_count ?? 0
  const syncedAt = todayLog?.synced_at ? new Date(todayLog.synced_at) : null
  const syncedTime = syncedAt && ymd(syncedAt) === ymd(now)
    ? `${syncedAt.getHours()}:${String(syncedAt.getMinutes()).padStart(2, '0')}`
    : null
  const monday = startOfWeek(now)
  const weekSteps = sumBetween(monday)
  // 今日の歩数はまだ途中なので、昨日までの分を先週の同じ曜日までと比べる
  const isMonday = ymd(monday) === ymd(now)
  const weekStepsToYesterday = isMonday ? 0 : sumBetween(monday, addDays(now, -1))
  const lastWeekSteps = isMonday ? 0 : sumBetween(addDays(monday, -7), addDays(now, -8))
  // 先月は同じ日付まで（月末を超える日付は先月末まで）で比べる
  const monthSteps = sumBetween(new Date(now.getFullYear(), now.getMonth(), 1))
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
  const lastMonthSteps = sumBetween(
    new Date(now.getFullYear(), now.getMonth() - 1, 1),
    new Date(lastMonthEnd.getFullYear(), lastMonthEnd.getMonth(), Math.min(now.getDate(), lastMonthEnd.getDate())),
  )
  const { current: currentStreak, longest: longestStreak } = calcStreaks(logs, dailyGoal)

  const dayPct = Math.min(100, Math.round((steps / dailyGoal) * 100))
  const weekPct = Math.min(100, Math.round((weekSteps / weekGoal) * 100))
  const dayShort = Math.max(0, dailyGoal - steps)
  const weekShort = Math.max(0, weekGoal - weekSteps)

  // 前期間比
  const weekDiffPct = lastWeekSteps > 0 ? Math.round(((weekStepsToYesterday - lastWeekSteps) / lastWeekSteps) * 100) : null
  const monthDiffPct = lastMonthSteps > 0 ? Math.round(((monthSteps - lastMonthSteps) / lastMonthSteps) * 100) : null

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'おはようございます' : hour < 17 ? 'こんにちは' : 'こんばんは'

  const renderDiff = (pct: number | null) => {
    if (pct == null) return <span className="text-xs text-sub">— 前期間比データなし</span>
    if (pct > 0) return <span className="text-xs font-semibold" style={{ color: 'var(--pos)' }}>↑ +{pct}%</span>
    if (pct < 0) return <span className="text-xs font-semibold" style={{ color: 'var(--neg)' }}>↓ {pct}%</span>
    return <span className="text-xs text-sub">→ ±0%</span>
  }

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      {/* あいさつ */}
      <div className="mb-6">
        <p className="text-sub text-sm">{greeting}👋</p>
        <h1 className="text-2xl font-bold text-main">
          {userName ? `${userName}さん` : 'てくてくlog'}
        </h1>
      </div>

      {error && <RefreshFailed />}

      {/* 今日歩こうアクションカード */}
      {dayShort > 0 ? (
        <Link
          href="/routes"
          className="card mb-4 block"
          style={{
            background: 'linear-gradient(135deg, var(--theme), var(--accent))',
            color: 'var(--theme_text)',
            borderColor: 'transparent',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">
                {todayLog ? `🚶 今日のゴールまであと ${dayShort.toLocaleString()}歩` : `🚶 今日の目標は ${dailyGoal.toLocaleString()}歩`}
              </p>
              <p className="text-xs opacity-90 mt-0.5">
                {todayLog ? 'コースを確認して出かけよう！' : '同期すると、残りの歩数が分かります'}
              </p>
            </div>
            <span className="text-sm font-medium whitespace-nowrap">コースを探す →</span>
          </div>
        </Link>
      ) : (
        <div
          className="card mb-4 text-center"
          style={{ backgroundColor: 'var(--pos)', color: 'var(--theme_text)', borderColor: 'transparent' }}
        >
          <p className="text-sm font-semibold">🎉 今日の目標達成！お疲れさまでした</p>
        </div>
      )}

      {/* 今日の天気 */}
      {weather && (
        <div className="card mb-4 flex items-center gap-3">
          <span className="text-3xl">{weatherMessage(weather.code).emoji}</span>
          <div className="flex-1">
            <p className="text-sm font-medium text-main">{weatherMessage(weather.code).msg}</p>
            <p className="text-xs text-sub mt-0.5">現在 {Math.round(weather.temperature)}℃</p>
          </div>
        </div>
      )}

      {/* ストリーク */}
      {currentStreak > 0 && (
        <div
          className="card mb-4 flex items-center justify-between"
          style={{ borderColor: 'var(--theme)', borderWidth: 1 }}
        >
          <div>
            <p className="text-sm font-semibold text-main">🔥 {currentStreak}日連続達成中！</p>
            <p className="text-xs text-sub mt-0.5">この調子でいきましょう</p>
          </div>
          <span className="text-xs text-sub">自己最高：{longestStreak}日</span>
        </div>
      )}
      {currentStreak === 0 && longestStreak > 0 && (
        <div className="card mb-4">
          <p className="text-sm text-main">💪 今日から再スタート</p>
          <p className="text-xs text-sub mt-0.5">自己最高：{longestStreak}日連続</p>
        </div>
      )}

      {/* 今日の歩数 */}
      <div className="card mb-4 text-center">
        <p className="text-sub text-sm mb-1">今日の歩数</p>
        <div className="flex items-end justify-center gap-1 mb-3">
          <span className="text-5xl font-bold text-theme">{todayLog ? steps.toLocaleString() : '—'}</span>
          <span className="text-sub text-base mb-1">歩</span>
        </div>
        {!todayLog && (
          <div className="mb-3">
            <p className="text-sm text-main mb-2">今日はまだ同期されていません</p>
            <Link href="/steps#input" className="btn btn-secondary inline-block">歩数を入力</Link>
          </div>
        )}
        {syncedTime && <p className="text-xs text-sub mb-3">{syncedTime} に同期</p>}
        <div className="progress-track mb-2">
          <div className="progress-fill" style={{ width: `${dayPct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-sub">
          <span>目標 {dailyGoal.toLocaleString()}歩</span>
          <span className={dayShort === 0 ? 'text-pos font-semibold' : ''}>
            {!todayLog ? '未同期' : dayShort === 0 ? '🎉 達成！' : `あと ${dayShort.toLocaleString()}歩`}
          </span>
        </div>
      </div>

      {/* 今週 */}
      <div className="card mb-4">
        <div className="flex justify-between items-center mb-3">
          <p className="text-sm font-medium text-main">今週の進捗</p>
          <span className="text-xs text-sub">{weekPct}%</span>
        </div>
        <div className="progress-track mb-2">
          <div className="progress-fill" style={{ width: `${weekPct}%`, backgroundColor: 'var(--accent)' }} />
        </div>
        <div className="flex justify-between text-xs text-sub">
          <span>{weekSteps.toLocaleString()}歩 / {weekGoal.toLocaleString()}歩</span>
          <span>{weekShort === 0 ? '🎉 達成！' : `あと ${weekShort.toLocaleString()}歩`}</span>
        </div>
        <div className="flex justify-between items-center mt-2 pt-2 border-t" style={{ borderColor: 'var(--border_main)' }}>
          {isMonday ? (
            <span className="text-xs text-sub">先週との比較は明日から表示します</span>
          ) : (
            <>
              <div className="text-xs text-sub">
                <p>先週の同じ曜日までとの比較</p>
                <p className="mt-0.5">昨日まで {weekStepsToYesterday.toLocaleString()}歩 / 先週 {lastWeekSteps.toLocaleString()}歩</p>
              </div>
              {renderDiff(weekDiffPct)}
            </>
          )}
        </div>
      </div>

      {/* 今月 */}
      <div className="card mb-4">
        <div className="flex justify-between items-center mb-1">
          <p className="text-sm font-medium text-main">今月の進捗</p>
          <span className="text-xs text-sub">{monthSteps.toLocaleString()}歩</span>
        </div>
        <div className="flex justify-between items-center mt-2 pt-2 border-t" style={{ borderColor: 'var(--border_main)' }}>
          <span className="text-xs text-sub">先月同日比（{lastMonthSteps.toLocaleString()}歩）</span>
          {renderDiff(monthDiffPct)}
        </div>
      </div>

      {/* クイックアクション */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Link href="/routes" className="card text-center hover:opacity-80 transition-opacity cursor-pointer">
          <div className="text-3xl mb-2">🗺️</div>
          <p className="text-sm font-medium text-main">コース提案</p>
          <p className="text-xs text-sub mt-0.5">今すぐ散歩に出かけよう</p>
        </Link>
        <Link href="/steps" className="card text-center hover:opacity-80 transition-opacity cursor-pointer">
          <div className="text-3xl mb-2">📊</div>
          <p className="text-sm font-medium text-main">歩数グラフ</p>
          <p className="text-xs text-sub mt-0.5">過去の記録を振り返る</p>
        </Link>
      </div>

      {/* 栄養 */}
      <Link href="/nutrition" className="card block hover:opacity-80 transition-opacity">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🥗</span>
          <div>
            <p className="text-sm font-medium text-main">栄養管理</p>
            <p className="text-xs text-sub">今日のPFCバランスを確認する</p>
          </div>
          <span className="ml-auto text-sub2">›</span>
        </div>
      </Link>
    </div>
  )
}
