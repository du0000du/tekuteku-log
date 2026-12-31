/** 0 から最大値までを 1・2・5 の倍数で区切った、見慣れた間隔の目盛り */
function stepTicks(max: number): number[] {
  const top = Math.max(max, 1000)
  const unit = 10 ** Math.floor(Math.log10(top / 5))
  const step = [1, 2, 5, 10].map(n => n * unit).find(s => s >= top / 5)!
  return Array.from({ length: Math.ceil(top / step) + 1 }, (_, i) => i * step)
}

/** 狭い画面で切れないよう「5千」「1.2万」のように短くする */
export function shortSteps(v: number): string {
  if (v >= 10000) return `${v / 10000}万`
  if (v >= 1000) return `${v / 1000}千`
  return String(v)
}

/** YAxis に渡す設定。values には棒の値と目標線の値を入れる */
export function stepAxis(values: (number | null)[]) {
  const ticks = stepTicks(Math.max(...values.map(v => v ?? 0)))
  return { ticks, domain: [0, ticks[ticks.length - 1]], tickFormatter: shortSteps }
}
