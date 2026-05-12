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
        const { data: profile } = await supabase
          .from('tekuteku_users')
          .select('display_name')
          .eq('id', user.id)
          .single()
        if (!profile?.display_name) {
          return NextResponse.redirect(`${getBaseUrl(request)}/onboarding`)
        }
      }
      // next パラメータは許可パスのみに制限（オープンリダイレクト対策）
      const ALLOWED_NEXT = ['/dashboard', '/onboarding', '/settings', '/steps', '/goals', '/nutrition', '/routes']
      const safeNext = ALLOWED_NEXT.includes(next) ? next : '/dashboard'
      return NextResponse.redirect(`${getBaseUrl(request)}${safeNext}`)
    }
    console.error('[auth/callback] exchangeCodeForSession error:', error.message)
    return NextResponse.redirect(
      `${getBaseUrl(request)}/login?error=${encodeURIComponent(error.message)}`
    )
  }

  return NextResponse.redirect(`${getBaseUrl(request)}/login?error=auth_callback_error`)
}

function getBaseUrl(request: Request): string {
  const forwardedHost = request.headers.get('x-forwarded-host')
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https'
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`
  const { origin } = new URL(request.url)
  return origin
}
