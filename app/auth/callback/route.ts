import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'
  const errorParam = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  if (errorParam) {
    console.error('[auth/callback] OAuth error:', errorParam, errorDescription)
    const base = getBaseUrl(request)
    return NextResponse.redirect(
      `${base}/login?error=${encodeURIComponent(errorDescription ?? errorParam)}`
    )
  }

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // ログイン直後に display_name の有無で行き先を決める
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: pr