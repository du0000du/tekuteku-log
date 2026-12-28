'use client'
import { useState } from 'react'
import { refreshHealthData } from '@/lib/health-data'

/** 読み込み中は画面の形に近い枠を出し、失敗したら再読み込みできるようにする */
export function LoadState({ error }: { error: boolean }) {
  if (error) {
    return (
      <div className="px-4 py-20 text-center">
        <p className="text-sm text-main mb-4">データを読み込めませんでした</p>
        <button className="btn btn-primary" onClick={() => void refreshHealthData()}>再読み込み</button>
      </div>
    )
  }
  return (
    <div className="px-4 py-6 max-w-2xl mx-auto animate-pulse" role="status" aria-label="読み込み中">
      <div className="h-7 w-40 rounded-lg bg-lv3 mb-6" />
      {[88, 140, 120, 220].map(h => (
        <div key={h} className="rounded-2xl bg-lv2 mb-4" style={{ height: h }} />
      ))}
    </div>
  )
}

/** 前回のデータを表示したまま、最新の取得に失敗したことを知らせる */
export function RefreshFailed() {
  const [retrying, setRetrying] = useState(false)
  const retry = async () => {
    setRetrying(true)
    await refreshHealthData()
    setRetrying(false)
  }
  return (
    <div className="card mb-4 flex items-center justify-between gap-3" role="status">
      <p className="text-sm text-main">最新の歩数を読み込めませんでした</p>
      <button className="btn btn-secondary shrink-0" onClick={() => void retry()} disabled={retrying}>
        {retrying ? '読み込み中…' : '再読み込み'}
      </button>
    </div>
  )
}
