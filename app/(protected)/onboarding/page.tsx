import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { OnboardingWizard } from './OnboardingWizard'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('tekuteku_users')
    .select('display_name, api_token')
    .eq('id', user.id)
    .single()

  // プロフィール設定済みなら cookie をセットしてダッシュボードへ
  if (profile?.display_name) {
    const cookieStore = await cookies()
    cookieStore.set('tekuteku_onboarding', '1', {
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
    })
    redirect('/dashboard')
  }

  return (
    <OnboardingWizard
      userId={user.id}
      apiToken={profile?.api_token ?? ''}
    />
  )
}
