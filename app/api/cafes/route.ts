import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse, type NextRequest } from 'next/server'
import { haversineKm } from '@/lib/cafes'

// [id, 緯度, 経度, 店名, 営業時間?]
type Row = [number, number, number, string, string?]

const RADIUS_KM = 4.5 // 画面の最大4km + 座標の丸め分
const KM_PER_LAT = 111.2

// 全国のカフェデータ（毎月更新: scripts/update-cafes.mjs）。関数の起動ごとに1回だけ読み込む
let rowsPromise: Promise<Row[]> | undefined
function loadRows(): Promise<Row[]> {
  rowsPromise ??= readFile(path.join(process.cwd(), 'data/cafes.json'), 'utf8').then(t => JSON.parse(t).items)
  return rowsPromise
}

function parseCoord(raw: string | null, limit: number): number | null {
  if (!raw || !/^-?\d{1,3}(\.\d{1,8})?$/.test(raw)) return null
  const n = Number(raw)
  return Math.abs(n) <= limit ? n : null
}

export async function GET(request: NextRequest) {
  const lat = parseCoord(request.nextUrl.searchParams.get('lat'), 90)
  const lng = parseCoord(request.nextUrl.searchParams.get('lng'), 180)
  if (lat === null || lng === null) {
    return NextResponse.json({ error: 'lat/lng required' }, { status: 400 })
  }
  const dLat = RADIUS_KM / KM_PER_LAT
  const rows = (await loadRows()).filter(
    r => Math.abs(r[1] - lat) <= dLat && haversineKm(lat, lng, r[1], r[2]) <= RADIUS_KM,
  )
  return NextResponse.json(
    { items: rows },
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } },
  )
}
