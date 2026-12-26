import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )
  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl
  const publicPaths = ['/login', '/auth', '/api/sync-steps', '/guide', '/system-design']
  const isPublicPath = publicPaths.some(p => pathname.startsWith(p))
  if (!user && !isPublicPath) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  // 初回ログイン時はオンボーディングへ誘導（cookieで完了済みか判定）
  // 公開ページ（/guide, /system-design）はログイン済みでもナビ無しで閲覧可
  if (user && !isPublicPath && !pathname.startsWith('/onboarding') && !pathname.startsWith('/api/')) {
    const onboardingDone = request.cookies.get('tekuteku_onboarding')?.value
    if (!onboardingDone) {
      return NextResponse.redirect(new URL('/onboarding', request.url))
    }
  }
  return supabaseResponse
}

export const config = {
  matcher: [{
    source: '/((?!api/cafes|api/keepalive|_next/static|_next/image|favicon.ico|manifest.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    // 画面の先読みではログイン確認をしない（表示時に確認する。先読みの内容に個人データは含まれない）
    missing: [{ type: 'header', key: 'next-router-prefetch' }],
  }],
}
