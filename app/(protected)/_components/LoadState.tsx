'use client'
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
