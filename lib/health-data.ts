'use client'
import { useEffect, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ymd } from '@/lib/date'

export type StepLog = { log_date: string; step_count: number; synced_at: string | null }

export type HealthData = {
  userId: string
  displayName: string
  /** 未設定なら null */
  goal: { daily: number; weekly: number } | null
  /** 直近1年分。新しい日付が先頭 */
  logs: StepLog[]
}

export const DEFAULT_DAILY_GOAL = 8000

type State = { data: HealthData | null; error: boolean }

// ホーム・歩数・目標の3画面で同じデータを使うため、取得は1か所にまとめて使い回す
const EMPTY: State = { data: null, error: false }
const FRESH_MS = 30_000
let state: State = EMPTY
let fetchedAt = 0
let generation = 0
let inflight: Promise<void> | null = null
const listeners = new Set<() => void>()

function setState(next: State) {
  state = next
  listeners.forEach(l => l())
}

async function fetchHealthData(): Promise<HealthData | null> {
  const supabase = createClient()
  // 端末内のログイン情報を使う（本人確認は DB 側の RLS が行う）
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    window.location.assign('/login') // ログインが切れている
    return null
  }
  const userId = session.user.id
  const now = new Date()
  const oneYearAgo = ymd(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()))

  const [profile, goal, logs] = await Promise.all([
    supabase.from('tekuteku_users').select('display_name').eq('id', userId).maybeSingle(),
    supabase.from('tekuteku_step_goals').select('daily_goal, weekly_goal').eq('user_id', userId).maybeSingle(),
    supabase.from('tekuteku_step_logs').select('log_date, step_count, synced_at').eq('user_id', userId)
      .gte('log_date', oneYearAgo).order('log_date', { ascending: false }),
  ])
  const failed = profile.error ?? goal.error ?? logs.error
  if (failed) throw failed

  const daily = goal.data?.daily_goal
  return {
    userId,
    displayName: profile.data?.display_name ?? '',
    goal: daily > 0 ? { daily, weekly: goal.data?.weekly_goal ?? daily * 7 } : null,
    logs: logs.data ?? [],
  }
}

/** 最新のデータを取り直す（保存した直後など） */
export function refreshHealthData(): Promise<void> {
  const mine = ++generation
  const run = fetchHealthData()
    .then(data => {
      if (mine !== generation) return
      fetchedAt = Date.now()
      setState({ data, error: false })
    })
    .catch(e => {
      if (mine !== generation) return
      console.error('[health-data]', e?.message ?? e)
      // 表示中のデータがあれば、そのまま残す
      setState({ data: state.data, error: true })
    })
    .finally(() => { if (inflight === run) inflight = null })
  inflight = run
  return run
}

/** ログアウト時に呼び、次の人に前の人のデータを見せない */
export function clearHealthData() {
  generation++
  fetchedAt = 0
  inflight = null
  setState(EMPTY)
}

function refreshIfStale() {
  if (!inflight && Date.now() - fetchedAt > FRESH_MS) void refreshHealthData()
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** 前回のデータをすぐ返し、古ければ裏で更新する。アプリに戻ったときも更新する */
export function useHealthData(): State {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => EMPTY)
  useEffect(() => {
    refreshIfStale()
    const onVisible = () => { if (document.visibilityState === 'visible') refreshIfStale() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  return snapshot
}
