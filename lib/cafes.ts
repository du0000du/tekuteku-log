export type Cafe = {
  id: number
  lat: number
  lon: number
  tags: { name: string; opening_hours?: string }
}

export const CAFE_GRID_DEG = 0.005 // 約500m。近い場所からの検索で結果を使い回すための丸め幅
const MAX_ITEMS = 15
const BANDS = 3

export function toGrid(v: number): string {
  return (Math.round(v / CAFE_GRID_DEG) * CAFE_GRID_DEG).toFixed(3)
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

/**
 * 半径内のカフェから最大15件を選び、近い順に返す。
 * 単純に近い順だと都市部では半径を変えても同じ結果になるため、
 * 距離を3つの帯に分けて各帯の近い順に5件ずつ取り、余りは近い順で埋める。
 */
export function selectCafes(all: Cafe[], lat: number, lng: number, radiusM: number): Cafe[] {
  const within = all
    .map(cafe => ({ cafe, m: haversineKm(lat, lng, cafe.lat, cafe.lon) * 1000 }))
    .filter(x => x.m <= radiusM)
    .sort((a, b) => a.m - b.m)

  const perBand = MAX_ITEMS / BANDS
  const counts = new Array<number>(BANDS).fill(0)
  const picked = new Set<number>()
  for (const { cafe, m } of within) {
    const band = Math.min(BANDS - 1, Math.floor((m / radiusM) * BANDS))
    if (counts[band] < perBand) {
      counts[band]++
      picked.add(cafe.id)
    }
  }
  for (const { cafe } of within) {
    if (picked.size >= MAX_ITEMS) break
    picked.add(cafe.id)
  }
  return within.filter(x => picked.has(x.cafe.id)).map(x => x.cafe)
}

// 取得結果は画面を移動しても使い回す
const cafeCache = new Map<string, Promise<Cafe[]>>()

export function fetchCafes(lat: number, lng: number): Promise<Cafe[]> {
  const key = `${toGrid(lat)},${toGrid(lng)}`
  const hit = cafeCache.get(key)
  if (hit) return hit
  const p = fetch(`/api/cafes?lat=${toGrid(lat)}&lng=${toGrid(lng)}`).then(async res => {
    if (!res.ok) throw new Error(`api error ${res.status}`)
    const items: [number, number, number, string, string?][] = (await res.json()).items ?? []
    return items.map(([id, la, lo, name, hours]) => ({
      id,
      lat: la,
      lon: lo,
      tags: hours ? { name, opening_hours: hours } : { name },
    }))
  })
  cafeCache.set(key, p)
  p.catch(() => cafeCache.delete(key)) // 失敗は残さず、再試行できるようにする
  return p
}

// 町名（国土地理院の逆ジオコーダー）。失敗しても一覧の表示には影響させない
const areaCache = new Map<number, string>()

export async function fetchArea(cafe: Cafe): Promise<string> {
  const hit = areaCache.get(cafe.id)
  if (hit !== undefined) return hit
  try {
    const res = await fetch(
      `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${cafe.lat}&lon=${cafe.lon}`,
      { signal: AbortSignal.timeout(4000) },
    )
    const name = (await res.json())?.results?.lv01Nm
    const area = typeof name === 'string' && name !== '−' ? name : ''
    areaCache.set(cafe.id, area)
    return area
  } catch {
    return ''
  }
}
