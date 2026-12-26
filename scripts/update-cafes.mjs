// 全国のカフェ（名前のあるもの）を OpenStreetMap から取得し data/cafes.json に保存する。
// 使い方: node scripts/update-cafes.mjs （通常は GitHub Actions が毎月実行する）
import { readFile, writeFile } from 'node:fs/promises'

const MIRRORS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]
const OUT = new URL('../data/cafes.json', import.meta.url)
const QUERY = '[out:json][timeout:180];area["ISO3166-1"="JP"][admin_level=2]->.jp;nwr["amenity"="cafe"]["name"](area.jp);out tags center;'
const MIN_COUNT = 5000

async function download() {
  for (let round = 1; round <= 4; round++) {
    for (const url of MIRRORS) {
      const host = new URL(url).host
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
            'User-Agent': 'tekuteku-log-data/1.0 (https://github.com/du0000du/tekuteku-log)',
          },
          body: `data=${encodeURIComponent(QUERY)}`,
          signal: AbortSignal.timeout(240_000),
        })
        if (!res.ok) throw new Error(`status ${res.status}`)
        const json = await res.json()
        if (json.remark) throw new Error(json.remark)
        if (!(json.elements?.length >= MIN_COUNT)) throw new Error(`only ${json.elements?.length ?? 0} elements`)
        console.log(`${host}: ${json.elements.length} elements`)
        return json
      } catch (e) {
        console.warn(`${host}: ${e.message}`)
      }
    }
    await new Promise(r => setTimeout(r, round * 30_000))
  }
  throw new Error('all mirrors failed')
}

const json = await download()
const TYPE = { node: 1, way: 2, relation: 3 }
const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const items = json.elements
  .map(el => {
    const lat = el.lat ?? el.center?.lat
    const lon = el.lon ?? el.center?.lon
    const name = clean(el.tags?.['name:ja'] || el.tags?.name, 60)
    if (lat == null || lon == null || !name) return null
    // node はこれまで保存済みの ID と一致させる。way / relation は負の値にして衝突を避ける
    const id = TYPE[el.type] === 1 ? el.id : -(el.id * 10 + TYPE[el.type])
    const row = [id, Number(lat.toFixed(5)), Number(lon.toFixed(5)), name]
    const hours = clean(el.tags?.opening_hours, 80)
    if (hours) row.push(hours)
    return row
  })
  .filter(Boolean)
  .sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0])

const prev = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null)
if (prev && items.length < prev.items.length * 0.8) {
  throw new Error(`件数が急に減ったため保存しません: ${prev.items.length} → ${items.length}`)
}
const updated = (json.osm3s?.timestamp_osm_base ?? new Date().toISOString()).slice(0, 10)
await writeFile(OUT, `{"updated":"${updated}","items":[\n${items.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`)
console.log(`saved ${items.length} cafes (${updated})`)
