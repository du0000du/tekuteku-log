import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

// anon key で十分（RPC関数が SECURITY DEFINER で RLS を迂回する）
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

  // api_token からユーザーIDを取得（SECURITY DEFINER RPC）
  const { data: userId, error: rpcErr } = await supabase.rpc(
    'get_user_id_by_api_token',
    { p_token: token },
  )
  if (rpcErr || !userId) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }

  let body: { step_count?: unknown; log_date?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const step_count = Number(body.step_count)
  const log_date = String(body.log_date ?? '')

  if (!Number.isInteger(step_count) || step_count < 0) {
    return NextResponse.json(
      { error: 'step_count must be a non-negative integer' },
      { status: 400 },
    )
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(log_date)) {
    return NextResponse.json({ error: 'log_date must be YYYY-MM-DD' }, { status: 400 })
  }

  // 同日は上書き（UPSERT）
  const { error: upsertErr } = await supabase
    .from('tekuteku_step_logs')
    .upsert(
      {
        user_id: userId,
        log_date,
        step_count,
        source: 'healthkit',
        synced_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,log_date' },
    )

  if (upsertErr) {
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }

  return NextResponse.json({ success: true, log_date, step_count })
}
