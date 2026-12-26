import { NextResponse, type NextRequest } from 'next/server'

export const maxDuration = 30

// 公開 Overpass サーバー。応答が不安定なので、失敗または遅延時に次も並行して試す
const MIRRORS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]
const HEDGE_MS = 2500
const TIMEOUT_MS = 12000
const ROUNDS = 2

const RADIUS_M = 4500 // 画面の最大4km + 座標の丸め分
const RINGS_M = [700, 1700, 3000, RADIUS_M]
const PER_RING = 80
const KEEP_TAGS = ['name', 'opening_hours', 'stars', 'star_rating', 'addr:city', 'addr:suburb', 'addr:district', 'addr:quarter']

type RawNode = { id: number; lat?: number; lon?: number; tags?: Record<string, string> }

function parseCoord(raw: string | null, min: number, max: number): number | null {
  if (!raw || !/^-?\d{1,3}(\.\d{1,8})?$/.test(raw)) return null
  const n = Number(raw)
  return n >= min && n <= max ? n : null
}

function buildQuery(lat: number, lng: number): string {
  // 半径ごとに上限を設け、近い場所の候補が遠い場所の候補に埋もれないようにする
  const rings = RINGS_M.map(
    r => `node["amenity"="cafe"]["name"](around:${r},${lat},${lng});out body ${PER_RING};`,
  )
  return `[out:json][timeout:10];${rings.join('')}`
}

async function queryMirror(mirror: string, query: string, signal: AbortSignal): Promise<RawNode[]> {
  const res = await fetch(mirror, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'User-Agent': 'tekuteku-log/1.0 (https://app-du0000dus-projects.vercel.app)',
    },
    body: `data=${encodeURIComponent(query)}`,
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  })
  if (!res.ok) throw new Error(`status ${res.status}`)
  const data = await res.json()
  // Overpass は時間切れでも 200 と空の結果を返し、remark に理由を書く
  if (!Array.isArray(data.elements) || data.remark) throw new Error('incomplete result')
  return data.elements
}

/** 最初に成功した結果を返す。失敗したら即、遅ければ HEDGE_MS 後に次のサーバーを試す */
function firstSuccess(query: string): Promise<RawNode[]> {
  const targets = Array.from({ length: ROUNDS }, () => MIRRORS).flat()
  const stop = new AbortController()
  return new Promise((resolve, reject) => {
    let next = 0
    let running = 0
    let done = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const start = () => {
      clearTimeout(timer)
      if (done || next >= targets.length) return
      const mirror = targets[next++]
      running++
      queryMirror(mirror, query, stop.signal).then(
        elements => {
          if (done) return
          done = true
          clearTimeout(timer)
          stop.abort()
          resolve(elements)
        },
        (e: unknown) => {
          running--
          if (done) return
          console.warn(`[cafes] ${new URL(mirror).host}: ${e instanceof Error ? e.message : 'failed'}`)
          if (next < targets.length) start()
          else if (running === 0) {
            done = true
            reject(new Error('all mirrors failed'))
          }
        },
      )
      timer = setTimeout(start, HEDGE_MS)
    }
    start()
  })
}

export async function GET(request: NextRequest) {
  const lat = parseCoord(request.nextUrl.searchParams.get('lat'), -90, 90)
  const lng = parseCoord(request.nextUrl.searchParams.get('lng'), -180, 180)
  if (lat === null || lng === null) {
    return NextResponse.json({ error: 'lat/lng required' }, { status: 400 })
  }

  try {
    const byId = new Map<number, { id: number; lat: number; lon: number; tags: Record<string, string> }>()
    for (const el of await firstSuccess(buildQuery(lat, lng))) {
      if (el.lat == null || el.lon == null || byId.has(el.id)) continue
      const tags: Record<string, string> = {}
      for (const k of KEEP_TAGS) if (el.tags?.[k]) tags[k] = el.tags[k]
      byId.set(el.id, { id: el.id, lat: el.lat, lon: el.lon, tags })
    }
    return NextResponse.json(
      { elements: [...byId.values()] },
      // カフェの情報は頻繁に変わらないため、1日保存し、期限後も裏で更新しながら使う
      { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=2592000' } },
    )
  } catch {
    return NextResponse.json({ error: 'cafe search unavailable' }, { status: 502 })
  }
}
