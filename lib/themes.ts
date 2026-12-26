// 色の値は app/globals.css の [data-theme="…"] で定義する。テーマを足すときは両方に追加する
export const THEMES = [
  { id: 'light',  label: 'さくら',     icon: '🌸' },
  { id: 'dark',   label: 'さくら（夜）', icon: '🌙' },
  { id: 'forest', label: '森',         icon: '🌿' },
  { id: 'ocean',  label: '海',         icon: '🌊' },
  { id: 'violet', label: 'すみれ',     icon: '💜' },
  { id: 'night',  label: '星空',       icon: '🌌' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']
const STORAGE_KEY = 'theme'

export function currentTheme(): ThemeId {
  const id = document.documentElement.dataset.theme
  return THEMES.some(t => t.id === id) ? (id as ThemeId) : 'light'
}

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    // 保存できない環境（プライベートブラウズなど）では、その場の表示だけ変える
  }
}

/** 最初の描画より前に実行し、開いた瞬間に別の色が見えるのを防ぐ */
export const themeInitScript = `try{var t=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});if(${JSON.stringify(
  THEMES.map(t => t.id),
)}.indexOf(t)>=0)document.documentElement.dataset.theme=t}catch(e){}`
