import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingWizard } from './OnboardingWizard'

// プロフィールは初めてこのアプリを使うときに作る。
// 登録時に自動で作ると、ログインを共有する草野球アプリの新規登録まで巻き込むため
async function loadOrCreateProfile(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const found = await supabase
    .from('tekuteku_users')
    .select('display_name, api_token')
    .eq('id', userId)
    .maybeSingle()
  if (found.error || found.data) return found.data

  // 作成と取得を1回で行う（同じ内容の取得をもう一度呼ぶと、Next.js が直前の「なし」を使い回す）。
  // 同時に開いて行が先にできていても、id 以外は変わらない
  const created = await supabase
    .from('tekuteku_users')
    .upsert({ id: userId }, { onConflict: 'id' })
    .select('display_name, api_token')
    .single()
  if (created.error) console.error('[onboarding] profile create error:', created.error.message)
  return created.data
}

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await loadOrCreateProfile(supabase, user.id)
  if (!profile) {
    return (
      <div className="p-6 text-center">
        <p className="text-main mb-4">準備ができませんでした。通信状況を確認して、もう一度お試しください</p>
        {/* 取得し直すため、画面ごと読み込む */}
        <a href="/onboarding" className="btn btn-primary">もう一度試す</a>
      </div>
    )
  }

  // プロフィール設定済みなら完了 cookie を付けてダッシュボードへ。
  // ページ内では cookie を書き込めないため、API 経由で設定する。
  if (profile.display_name) redirect('/api/complete-onboarding')

  return (
    <OnboardingWizard
      userId={user.id}
      apiToken={profile.api_token}
    />
  )
}
