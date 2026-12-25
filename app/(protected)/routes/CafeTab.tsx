'use client'
import { useEffect, useState } from 'react'

type Cafe = {
  id: number
  lat: number
  lon: number
  tags: Record<string, string>
  _address?: string
}

type DistanceM = 1000 | 2000 | 4000

const DISTANCE_OPTIONS: Array<{ value: DistanceM; label: string }> = [
  { value: 1000, label: '1km' },
  { value: 2000, label: '2km' },
  { value: 4000, label: '4km' },
]

function lonLatToTile(lat: number, lon: number, z: number) {
  const x = Math.floor(((lon + 180) / 360) * Math.pow(2, z))
  const y = Math.floor(
    ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) *
      Math.pow(2, z)
  )
  return { x, y }
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

async function fetchNearbyCafes(lat: number, lng: number, distance: DistanceM): Promise<Cafe[]> {
  const res = await fetch(`/api/cafes?lat=${lat}&lng=${lng}&distance=${distance}`)
  if (!res.ok) throw new Error(`api error ${res.status}`)
  const data = await res.json()
  return (data.elements ?? []) as Cafe[]
}

type Props = {
  lat: number | null
  lng: number | null
  savedCafeIds: Set<number>
  onToggleSave: (cafe: Cafe, distanceM: number, mapsUrl: string) => void | Promise<void>
  saving?: number | null
}

export default function CafeTab({ lat, lng, savedCafeIds, onToggleSave, saving }: Props) {
  const [cafes, setCafes] = useState<Cafe[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [distance, setDistance] = useState<DistanceM>(4000)

  useEffect(() => {
    if (lat == null || lng == null) {
      setCafes(null)
      setError(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    setCafes(null)

    fetchNearbyCafes(lat, lng, distance)
      .then(elements => {
        if (cancelled) return
        const sorted = [...elements].sort(
          (a, b) => haversineKm(lat, lng, a.lat, a.lon) - haversineKm(lat, lng, b.lat, b.lon)
        )
        setCafes(sorted)
      })
      .catch(err => {
        if (cancelled) return
        console.error('Overpass fetch failed:', err)
        setError('カフェ情報の取得に失敗しました（時間をおいて再試行してください）')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [lat, lng, distance])

  const distanceFilter = (
    <div className="flex gap-1 mb-3 p-1 rounded-2xl" style={{ backgroundColor: 'var(--bg_lv3)' }}>
      {DISTANCE_OPTIONS.map(opt => {
        const active = distance === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setDistance(opt.value)}
            className="flex-1 py-1.5 rounded-xl text-xs font-medium transition-colors"
            style={{
              backgroundColor: active ? 'var(--bg_lv1)' : 'transparent',
              color: active ? 'var(--theme)' : 'var(--text_sub)',
              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
            }}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )

  if (lat == null || lng == null) {
    return (
      <div className="text-center py-12 text-sub">
        <p className="text-4xl mb-3">📍</p>
        <p className="text-sm">位置情報を許可してください</p>
        <p className="text-xs text-sub2 mt-2">上の「現在地を使う」または場所検索で出発地を設定してください</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div>
        {distanceFilter}
        <div className="text-center py-12 text-sub">
          <p className="text-sm">☕ 近くのカフェを検索中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        {distanceFilter}
        <div className="text-center py-12 text-sub">
          <p className="text-4xl mb-3">☕</p>
          <p className="text-sm" style={{ color: 'var(--neg)' }}>{error}</p>
          <button
            className="mt-4 text-sm px-4 py-2 rounded-full"
            style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)', border: '1px solid var(--border_main)' }}
            onClick={() => {
              setError(null)
              setLoading(true)
              fetchNearbyCafes(lat!, lng!, distance)
                .then(elements => {
                  const sorted = [...elements].sort(
                    (a, b) => haversineKm(lat!, lng!, a.lat, a.lon) - haversineKm(lat!, lng!, b.lat, b.lon)
                  )
                  setCafes(sorted)
                })
                .catch(() => setError('カフェ情報の取得に失敗しました。しばらく後にお試しください'))
                .finally(() => setLoading(false))
            }}
          >
            🔄 再試行する
          </button>
        </div>
      </div>
    )
  }

  if (!cafes || cafes.length === 0) {
    return (
      <div>
        {distanceFilter}
        <div className="text-center py-12 text-sub">
          <p className="text-4xl mb-3">☕</p>
          <p className="text-sm">この範囲にカフェが見つかりませんでした</p>
          <p className="text-xs text-sub2 mt-2">距離フィルターを広げてみてください</p>
        </div>
      </div>
    )
  }

  const distanceKmLabel = (distance / 1000).toFixed(0)

  return (
    <div>
      {distanceFilter}
      <p className="text-xs text-sub mb-3">
        ☕ 半径{distanceKmLabel}km以内のカフェを表示中（{cafes.length}件）
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {cafes.map(cafe => {
          const distanceKm = haversineKm(lat, lng, cafe.lat, cafe.lon)
          const distanceM = distanceKm * 1000
          const steps = Math.round((distanceM / 0.75) * 2)
          const minutes = Math.round((distanceM / 80) * 2)
          const name = cafe.tags.name || '名前不明'
          const stars = cafe.tags.stars || cafe.tags['star_rating'] || null
          const address =
            cafe._address ||
            [
              cafe.tags['addr:city'],
              cafe.tags['addr:suburb'] || cafe.tags['addr:district'] || cafe.tags['addr:quarter'],
            ]
              .filter(Boolean)
              .join(' ') ||
            null
          const url = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${cafe.lat},${cafe.lon}&travelmode=walking`
          const zoom = 17
          const { x: tileX, y: tileY } = lonLatToTile(cafe.lat, cafe.lon, zoom)
          const tileUrl = `https://tile.openstreetmap.org/${zoom}/${tileX}/${tileY}.png`
          const isSaved = savedCafeIds.has(cafe.id)
          const isSaving = saving === cafe.id
          return (
            <div key={cafe.id} className="card">
              {/* マップサムネイル（OSM静的タイル、APIキー不要） */}
              <div className="w-full h-24 rounded-xl overflow-hidden mb-3 relative" style={{ backgroundColor: 'var(--bg_lv3)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tileUrl}
                  alt={name}
                  className="w-full h-full object-cover"
                  style={{ opacity: 0.85 }}
                  onError={e => {
                    ;(e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-2xl drop-shadow">☕</span>
                </div>
              </div>

              {/* ヘッダー：名前＋評価＋保存 */}
              <div className="flex items-start justify-between mb-2 gap-2">
                <p className="text-sm font-bold text-main flex-1 min-w-0">{name}</p>
                <div className="flex items-center gap-2 shrink-0">
                  {stars && (
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                      style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--theme)' }}
                    >
                      ⭐ {stars}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={isSaved ? 'お気に入りから削除' : 'お気に入りに保存'}
                    onClick={() => onToggleSave(cafe, distanceM, url)}
                    disabled={isSaving}
                    className="text-lg leading-none transition-opacity"
                    style={{ opacity: isSaving ? 0.5 : 1 }}
                  >
                    {isSaved ? '❤️' : '🤍'}
                  </button>
                </div>
              </div>

              {/* 住所 */}
              {address && (
                <p className="text-xs mb-2" style={{ color: 'var(--text_sub)' }}>
                  📍 {address}
                </p>
              )}

              {/* 営業時間 */}
              {cafe.tags.opening_hours && (
                <p className="text-xs mb-2" style={{ color: 'var(--text_sub)' }}>
                  🕐 {cafe.tags.opening_hours}
                </p>
              )}

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-sub">往路距離</span>
                  <span className="text-main font-medium">{distanceKm.toFixed(2)}km</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-sub">往復歩数</span>
                  <span className="text-main font-medium">{steps.toLocaleString()}歩</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-sub">往復時間</span>
                  <span className="text-theme font-semibold">約{minutes}分</span>
                </div>
              </div>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 w-full block text-center text-xs py-1.5 rounded-lg font-medium"
                style={{ backgroundColor: 'var(--theme)', color: 'var(--theme_text)' }}
              >
                Google Mapsで開く 🗺️
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}
