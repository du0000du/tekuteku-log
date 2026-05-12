import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

// anon key で OK — upsert_step_log が SECURITY DEFINER で api_token を内部検証する
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
)

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const token = authHeader.slice(7).trim()

  let body: { step_count?: unknown; log_date?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // 歩数: 有限整数 かつ 0〜100,000 の範囲
  const step_count = Math.round(Number(body.step_count))
  if (!Number.isFinite(step_count) || step_count < 0 || step_count > 100_000) {
    return NextResponse.json({ error: 'step_count must be an integer between 0 and 100000' }, { status: 400 })
  }

  // 日付: YYYY-MM-DD 形式 + 実在する日付 + 未来日は拒否
  const log_date = String(body.log_date ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(log_date)) {
    return NextResponse.json({ error: 'log_date must be YYYY-MM-DD' }, { status: 400 })
  }
  const dateObj = new Date(log_date + 'T00:00:00')
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)
  if (isNaN(dateObj.getTime()) || dateObj > todayEnd) {
    return NextResponse.json({ error: 'log_date is invalid or in the future' }, { status: 400 })
  }

  // upsert_step_log RPC が api_token でユーザーを特定し書き込む
  // （外部から user_id を注入できない設計）
  const { error } = await supabase.rpc('upsert_step_log', {
    p_api_token:  token,
    p_log_date:   log_date,
    p_step_count: step_count,
  })

  if (error) {
    const status = error.message.includes('Invalid api_token') ? 401 : 500
    return NextResponse.json({ error: status === 401 ? 'Invalid token' : 'Database error' }, { status })
  }

  return NextResponse.json({ success: true, log_date, step_count })
}
