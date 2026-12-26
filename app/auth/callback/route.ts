import { createClient } from '@/lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'

// 戻り先はアプリ内の固定パスだけにする（URL の値から組み立てると外部サイトへ誘導されうる）
export async function GET(request: NextRequest) {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin))
  const { searchParams } = request.nextUrl

  if (searchParams.get('error')) {
    console.error('[auth/callback] OAuth error:', searchParams.get('error'), searchParams.get('error_description'))
    return go(searchParams.get('error') === 'access_denied' ? '/login?error=cancelled' : '/login?error=failed')
  }

  const code = searchParams.get('code')
  if (!code) return go('/login?error=failed')

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    console.error('[auth/callback] exchangeCodeForSession error:', error.message)
    return go('/login?error=expired')
  }

  // ログイン直後に display_name の有無で行き先を決める
  const { data: profile } = await supabase
    .from('tekuteku_users')
    .select('display_name')
    .eq('id', data.user.id)
    .maybeSingle()
  return go(profile?.display_name ? '/dashboard' : '/onboarding')
}
