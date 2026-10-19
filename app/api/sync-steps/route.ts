import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

// anon key で十分（sync_steps_by_token が DB 側でトークンを検証する）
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
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }

  let body: { step_count?: unknown; log_date?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const step_count = Math.round(Number(body.step_count))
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

  // トークン検証と書き込みを DB 側で一体化（sync_steps_by_token）。
  // 旧 get_user_id_by_api_token + upsert_step_log は user_id だけで書き込めたため廃止。
  const { error: upsertErr } = await supabase.rpc('sync_steps_by_token', {
    p_token:      token,
    p_log_date:   log_date,
    p_step_count: step_count,
  })

  if (upsertErr?.message?.includes('Unauthorized')) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }
  if (upsertErr?.message?.startsWith('invalid ')) {
    return NextResponse.json({ error: upsertErr.message }, { status: 400 })
  }
  if (upsertErr) {
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }

  return NextResponse.json({ success: true, log_date, step_count })
}
