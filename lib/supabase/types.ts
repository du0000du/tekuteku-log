export type Gender = 'female' | 'male'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active'
export type PFCMode = 'loss' | 'maintain' | 'gain'

export interface UserProfile {
  id: string
  display_name: string | null
  gender: Gender
  height_cm: number | null
  weight_kg: number | null
  age: number | null
  activity_level: ActivityLevel
  api_token: string
  created_at: string
  updated_at: string
}

export interface StepGoal {
  id: string
  user_id: string
  daily_goal: number
  weekly_goal: number
  monthly_goal: number
  updated_at: string
}

export interface StepLog {
  id: string
  user_id: string
  log_date: string
  step_count: number
  source: 'healthkit' | 'manual'
  synced_at: string
  created_at: string
}
