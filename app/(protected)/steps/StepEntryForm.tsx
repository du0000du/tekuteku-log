'use client'
import { useEffect, useRef, useState } from 'react'
import { ymd } from '@/lib/date'
import type { StepLog } from '@/lib/health-data'

type Props = {
  logs: StepLog[]
  initialDate: string
  /** 保存できたら true */
  onSave: (date: string, count: number) => Promise<boolean>
  onClose: () => void
}

/** 歩数の手入力。今の記録を見せ、少ない数字で上書きするときだけ確かめる */
export function StepEntryForm({ logs, initialDate, onSave, onClose }: Props) {
  const [date, setDate] = useState(initialDate)
  const [count, setCount] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const formRef = useRef<HTMLDivElement>(null)

  // 達成度マップなど、画面の下から開いたときも入力欄が見えるようにする
  useEffect(() => { formRef.current?.scrollIntoView({ block: 'center' }) }, [])

  const now = new Date()
  // 画面が持つ記録は直近1年分なので、それより前の日は今の記録が分からない
  const unknown = date !== '' && date < ymd(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()))
  const current = logs.find(l => l.log_date === date)?.step_count
  const next = Math.round(Number(count))

  const edit = (change: () => void) => {
    change()
    setConfirming(false)
    setFailed(false)
  }

  const save = async () => {
    setSaving(true)
    setFailed(false)
    const ok = await onSave(date, next)
    if (ok) return // 親が入力欄を閉じる
    setSaving(false)
    setConfirming(false)
    setFailed(true)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (current != null && next < current && !confirming) setConfirming(true)
    else void save()
  }

  return (
    <div ref={formRef} className="card mb-4 border-2" style={{ borderColor: 'var(--theme)' }}>
      <h3 className="text-sm font-semibold text-main mb-3">✏️ 歩数を入力</h3>
      <p className="text-xs text-sub mb-3">iPhoneのヘルスケアアプリで歩数を確認して入力してください</p>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="entry-date" className="text-xs text-sub block mb-1">日付</label>
          <input id="entry-date" type="date" value={date} onChange={e => edit(() => setDate(e.target.value))}
            max={ymd(now)} required disabled={saving} className="input" />
          {date && (
            <p className="text-xs text-sub mt-1">
              {current != null ? <>今の記録: <strong className="text-main">{current.toLocaleString()}歩</strong></>
                : unknown ? '1年より前の日は、今の記録を確認できません' : 'この日の記録はまだありません'}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="entry-count" className="text-xs text-sub block mb-1">歩数</label>
          <input id="entry-count" type="number" value={count} onChange={e => edit(() => setCount(e.target.value))}
            placeholder="例: 8423" min={0} max={200000} inputMode="numeric" required disabled={saving} className="input" />
        </div>
        {failed && (
          <p role="alert" className="text-sm text-neg">保存できませんでした。通信状況を確認して、もう一度お試しください</p>
        )}
        {confirming && current != null && (
          <p role="alert" className="text-sm text-main">
            {current.toLocaleString()}歩を{next.toLocaleString()}歩に変えますか？
          </p>
        )}
        {/* 「保存」の二度押しで上書きが確定しないよう、確認中は同じ位置に「戻る」を置く */}
        {confirming ? (
          <div key="confirm" className="flex gap-2">
            <button type="button" disabled={saving} onClick={() => setConfirming(false)} className="btn btn-secondary flex-1">戻る</button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">{saving ? '保存中...' : '変える'}</button>
          </div>
        ) : (
          <div key="edit" className="flex gap-2">
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">{saving ? '保存中...' : '保存'}</button>
            <button type="button" disabled={saving} onClick={onClose} className="btn btn-secondary flex-1">キャンセル</button>
          </div>
        )}
      </form>
      <div className="mt-3 p-3 rounded-xl text-xs text-sub" style={{ backgroundColor: 'var(--bg_lv3)' }}>
        💡 <strong>iOSショートカットで自動同期</strong>（設定 → ショートカット設定手順を参照）
      </div>
    </div>
  )
}
