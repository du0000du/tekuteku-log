import { NextResponse, type NextRequest } from 'next/server'

// Vercel Hobby: serverless function max 60s
export const maxDuration = 30

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

type RawElement = {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

type NormalizedCafe = {
  id: number
  lat: number
  lon: number
  tags: Record<string, string>
  _address?: string
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=16&accept-language=ja`,
      {
        headers: {
          'User-Agent': 'tekuteku-log/1.0 (https://app-du0000dus-projects.vercel.app)',
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(4000),
      }
    )
    if (!res.ok) return ''
    const data = await res.json()
    const addr = data.address ?? {}
    const parts = [
      addr.city || addr.town || addr.village || '',
      addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || '',
    ].filter(Boolean)
    return parts.join(' ')
  } catch {
    return ''
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const lat = searchParams.get('lat')
  const lng = searchParams.get('lng')
  const distanceParam = searchParams.get('distance')

  if (!lat || !lng) {
    return NextResponse.json({ error: 'lat/lng required' }, { status: 400 })
  }

  // 距離は 1000 / 2000 / 4000 のみ許可（デフォルト 4000m）
  const allowed = new Set([1000, 2000, 4000])
  const parsedDistance = distanceParam ? parseInt(distanceParam, 10) : 4000
  const distance = allowed.has(parsedDistance) ? parsedDistance : 4000

  // node のみ（way unionは公開Overpassインスタンスで頻繁にタイムアウトするため）
  const query = `[out:json][timeout:15];node["amenity"="cafe"](around:${distance},${lat},${lng});out body 15;`

  const diag: Array<{ mirror: string; status?: number; ms: number; error?: string }> = []

  for (const mirror of MIRRORS) {
    const t0 = Date.now()
    try {
      console.log(`[cafes] trying ${mirror}`)
      const res = await fetch(mirror, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
          'User-Agent': 'tekuteku-log/1.0 (https://app-du0000dus-projects.vercel.app)',
        },
        body: `data=${encodeURIComponent(query)}`,
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) {
        const ms = Date.now() - t0
        console.error(`[cafes] ${mirror} returned ${res.status} in ${ms}ms`)
        diag.push({ mirror, status: res.status, ms })
        continue
      }
      const data = await res.json()
      const raw = (data.elements ?? []) as RawElement[]

      // 座標を正規化（way は center から取る）
      const normalized: NormalizedCafe[] = raw
        .map(el => {
          const elat = el.lat ?? el.center?.lat
          const elon = el.lon ?? el.center?.lon
          if (elat == null || elon == null) return null
          return {
            id: el.id,
            lat: elat,
            lon: elon,
            tags: el.tags ?? {},
          } as NormalizedCafe
        })
        .filter((x): x is NormalizedCafe => x !== null)

      // 先頭10件のみ逆ジオコード（並列）
      const head = normalized.slice(0, 10)
      const tail = normalized.slice(10)
      const addresses = await Promise.all(head.map(c => reverseGeocode(c.lat, c.lon)))
      head.forEach((c, i) => {
        if (addresses[i]) c._address = addresses[i]
      })
      const elements = [...head, ...tail]

      console.log(`[cafes] success from ${mirror}: ${elements.length} cafes (geo: ${head.length})`)
      return NextResponse.json(
        { elements },
        { headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate=600' } }
      )
    } catch (e: any) {
      const ms = Date.now() - t0
      const error = e?.name === 'TimeoutError' || e?.name === 'AbortError'
        ? 'timeout'
        : (e?.message ?? String(e))
      console.error(`[cafes] ${mirror} error in ${ms}ms:`, error)
      diag.push({ mirror, ms, error })
    }
  }

  return NextResponse.json({ error: 'all mirrors failed', diag }, { status: 502 })
}
