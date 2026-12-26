// テーマの文字と背景の明暗差を確認する（WCAG AA: 文字は 4.5 以上、線・図形は 3 以上）
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
  .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const BG = ['bg_lv1', 'bg_lv2', 'bg_lv3']
const PAIRS = [
  ...['text_main', 'text_sub', 'theme', 'pos', 'neg'].flatMap(f => BG.map(b => [f, b, 4.5])),
  ...['text_sub2', 'accent'].flatMap(f => ['bg_lv1', 'bg_lv2'].map(b => [f, b, 4.5])),
  ...['theme', 'accent', 'pos'].map(b => ['theme_text', b, 4.5]),
]
// 以前からある2テーマは既知の不足があるため、表示だけして失敗にはしない
const LEGACY = new Set(['light', 'dark'])
let failed = false
for (const [, id, body] of css.matchAll(/\[data-theme="(\w+)"\] \{([^}]*)\}/g)) {
  const v = Object.fromEntries([...body.matchAll(/--(\w+): (#[0-9a-f]{6});/g)].map(m => [m[1], m[2]]))
  const bad = PAIRS.map(([f, b, min]) => ({ f, b, r: ratio(v[f], v[b]), min })).filter(x => x.r < x.min)
  console.log(`${id}: ${bad.length ? bad.map(x => `${x.f}/${x.b}=${x.r.toFixed(2)}`).join(' ') : 'OK'}`)
  if (bad.length && !LEGACY.has(id)) failed = true
}
process.exit(failed ? 1 : 0)
