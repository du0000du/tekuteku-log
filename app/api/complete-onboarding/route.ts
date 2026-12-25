import { NextResponse, type NextRequest } from 'next/server'

function withOnboardingCookie(res: NextResponse) {
  res.cookies.set('tekuteku_onboarding', '1', {
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
  })
  return res
}

// 初回設定ウィザードの完了時
export async function POST() {
  return withOnboardingCookie(NextResponse.json({ ok: true }))
}

// 設定済みユーザーが新しい端末でログインしたとき（/onboarding から転送される）
export async function GET(request: NextRequest) {
  return withOnboardingCookie(NextResponse.redirect(new URL('/dashboard', request.url)))
}
