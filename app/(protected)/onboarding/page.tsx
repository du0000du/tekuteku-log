import { redirect } from 'next/navigation'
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

  // プロフィール設定済みなら完了 cookie を付けてダッシュボードへ。
  // ページ内では cookie を書き込めないため、API 経由で設定する。
  if (profile?.display_name) redirect('/api/complete-onboarding')

  return (
    <OnboardingWizard
      userId={user.id}
      apiToken={profile?.api_token ?? ''}
    />
  )
}
