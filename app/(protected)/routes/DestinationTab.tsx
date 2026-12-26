'use client'
import { useEffect, useRef, useState } from 'react'

type NominatimResult = {
  place_id: number
  lat: string
  lon: string
  display_name: string
}

type Destination = {
  id: number
  lat: number
  lng: number
  name: string
}

export type DestinationPattern = {
  label: string
  emoji: string
  color: string
  distanceM: number
  durationMin: number
  url: string
  waypoints: any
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

function offsetPoint(lat: number, lng: number, bearingDeg: number, distanceM: number) {
  const R = 6371000
  const b = (bearingDeg * Math.PI) / 180
  const lat1 = (lat * Math.PI) / 180
  const lng1 = (lng * Math.PI) / 180
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(distanceM / R) +
      Math.cos(lat1) * Math.sin(distanceM / R) * Math.cos(b)
  )
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(b) * Math.sin(distanceM / R) * Math.cos(lat1),
      Math.cos(distanceM / R) - Math.sin(lat1) * Math.sin(lat2)
    )
  return { lat: (lat2 * 180) / Math.PI, lng: (lng2 * 180) / Math.PI }
}

function bearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const λ1 = (lng1 * Math.PI) / 180
  const λ2 = (lng2 * Math.PI) / 180
  const y = Math.sin(λ2 - λ1) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1)
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

export function destinationPatternKey(destinationId: number, variant: string): string {
  return `${destinationId}_${variant}`
}

type Props = {
  originLat: number | null
  originLng: number | null
  originName: string
  savedPatterns: Set<string>
  onToggleSave: (destination: Destination, pattern: DestinationPattern) => void | Promise<void>
  saving?: string | null
  onDestinationChange?: (destination: Destination | null) => void
}

export default function DestinationTab({
  originLat,
  originLng,
  originName,
  savedPatterns,
  onToggleSave,
  saving,
  onDestinationChange,
}: Props) {
  const [destQuery, setDestQuery] = useState('')
  const [destSuggestions, setDestSuggestions] = useState<NominatimResult[]>([])
  const [destination, setDestination] = useState<Destination | null>(null)
  const [searching, setSearching] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!destQuery || destQuery.length < 2) {
      setDestSuggestions([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          destQuery
        )}&format=json&limit=5&accept-language=ja&countrycodes=jp`
        const res = await fetch(url, { headers: { Accept: 'application/json' } })
        if (!res.ok) throw new Error('nominatim error')
        const data = (await res.json()) as NominatimResult[]
        setDestSuggestions(data)
      } catch {
        setDestSuggestions([])
      } finally {
        setSearching(false)
      }
    }, 400)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [destQuery])

  useEffect(() => {
    onDestinationChange?.(destination)
  }, [destination, onDestinationChange])

  const handleDestSelect = (s: NominatimResult) => {
    setDestination({
      id: s.place_id,
      lat: parseFloat(s.lat),
      lng: parseFloat(s.lon),
      name: s.display_name,
    })
    setDestQuery(s.display_name)
    setDestSuggestions([])
  }

  const clearDest = () => {
    setDestination(null)
    setDestQuery('')
    setDestSuggestions([])
  }

  if (originLat == null || originLng == null) {
    return (
      <div className="text-center py-12 text-sub">
        <p className="text-4xl mb-3">📍</p>
        <p className="text-sm">出発地を設定してください</p>
        <p className="text-xs text-sub2 mt-2">上の「現在地を使う」または場所検索で出発地を設定してください</p>
      </div>
    )
  }

  const directDistanceKm =
    destination != null ? haversineKm(originLat, originLng, destination.lat, destination.lng) : 0
  const tooFar = destination != null && directDistanceKm > 10

  let patterns: DestinationPattern[] = []

  if (destination && !tooFar) {
    const b = bearingDeg(originLat, originLng, destination.lat, destination.lng)
    const directM = directDistanceKm * 1000

    const shortestUrl = `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destination.lat},${destination.lng}&travelmode=walking`

    const w1 = offsetPoint(destination.lat, destination.lng, b + 45, 500)
    const stopoverUrl = `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destination.lat},${destination.lng}&waypoints=${w1.lat},${w1.lng}&travelmode=walking`
    const stopoverExtraM =
      haversineKm(originLat, originLng, w1.lat, w1.lng) * 1000 +
      haversineKm(w1.lat, w1.lng, destination.lat, destination.lng) * 1000

    const w2 = offsetPoint(originLat, originLng, b + 90, 800)
    const longerUrl = `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destination.lat},${destination.lng}&waypoints=${w2.lat},${w2.lng}&travelmode=walking`
    const longerExtraM =
      haversineKm(originLat, originLng, w2.lat, w2.lng) * 1000 +
      haversineKm(w2.lat, w2.lng, destination.lat, destination.lng) * 1000

    const shortestDistM = directM * 2
    const stopoverDistM = stopoverExtraM + directM
    const longerDistM = longerExtraM + directM

    patterns = [
      {
        label: '最短ルート',
        emoji: '🔵',
        color: 'var(--theme)',
        distanceM: shortestDistM,
        durationMin: Math.round(shortestDistM / 80),
        url: shortestUrl,
        waypoints: {
          kind: 'destination',
          variant: 'shortest',
          destinationId: destination.id,
          destinationLat: destination.lat,
          destinationLng: destination.lng,
          midpoints: [],
        },
      },
      {
        label: '立ち寄りルート',
        emoji: '🟡',
        color: 'var(--accent)',
        distanceM: stopoverDistM,
        durationMin: Math.round(stopoverDistM / 80),
        url: stopoverUrl,
        waypoints: {
          kind: 'destination',
          variant: 'stopover',
          destinationId: destination.id,
          destinationLat: destination.lat,
          destinationLng: destination.lng,
          midpoints: [{ lat: w1.lat, lng: w1.lng }],
        },
      },
      {
        label: 'しっかり散歩',
        emoji: '🔴',
        color: 'var(--pos)',
        distanceM: longerDistM,
        durationMin: Math.round(longerDistM / 80),
        url: longerUrl,
        waypoints: {
          kind: 'destination',
          variant: 'longer',
          destinationId: destination.id,
          destinationLat: destination.lat,
          destinationLng: destination.lng,
          midpoints: [{ lat: w2.lat, lng: w2.lng }],
        },
      },
    ]
  }

  return (
    <div>
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-3">目的地を指定</h2>
        <div className="mb-3">
          <p className="text-xs text-sub mb-1">出発地</p>
          <div
            className="p-2 rounded-xl text-sm"
            style={{ backgroundColor: 'var(--bg_lv3)' }}
          >
            📍 {originName || `${originLat.toFixed(4)}, ${originLng.toFixed(4)}`}
          </div>
        </div>
        <div>
          <p className="text-xs text-sub mb-1">目的地（場所名・住所で検索）</p>
          <input
            type="text"
            className="input w-full"
            placeholder="例：上野公園、東京タワー..."
            value={destQuery}
            onChange={e => {
              setDestQuery(e.target.value)
              if (destination) setDestination(null)
            }}
            autoComplete="off"
          />
          {searching && <p className="text-xs text-sub mt-1">検索中...</p>}
          {destSuggestions.length > 0 && (
            <ul
              className="mt-1 rounded-xl overflow-hidden"
              style={{ backgroundColor: 'var(--bg_lv3)', border: '1px solid var(--border_main)' }}
            >
              {destSuggestions.map(s => (
                <li
                  key={s.place_id}
                  onClick={() => handleDestSelect(s)}
                  className="px-3 py-2 text-xs text-main cursor-pointer hover:opacity-80"
                  style={{ borderBottom: '1px solid var(--border_sub)' }}
                >
                  {s.display_name}
                </li>
              ))}
            </ul>
          )}
          {destination && (
            <div
              className="mt-3 p-3 rounded-xl text-sm"
              style={{ backgroundColor: 'var(--bg_lv3)' }}
            >
              <p className="font-semibold text-main">🎯 {destination.name}</p>
              <p className="text-xs text-sub mt-0.5">
                {destination.lat.toFixed(4)}, {destination.lng.toFixed(4)}
              </p>
              <button
                type="button"
                className="text-xs text-sub underline mt-1"
                onClick={clearDest}
              >
                クリア
              </button>
            </div>
          )}
        </div>
      </div>

      {tooFar && (
        <div
          className="card mb-4"
          style={{ borderColor: 'var(--neg)' }}
        >
          <p className="text-sm font-semibold text-neg">
            ⚠️ 目的地が遠すぎます（{directDistanceKm.toFixed(1)}km）。10km以内の場所を指定してください
          </p>
        </div>
      )}

      {destination && !tooFar && (
        <div>
          <p className="text-xs text-sub mb-3">
            目的地まで直線で約{directDistanceKm.toFixed(2)}km・3パターンから選べます
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {patterns.map(pattern => {
              const steps = Math.round(pattern.distanceM / 0.75)
              const key = destinationPatternKey(destination.id, pattern.waypoints.variant)
              const isSaved = savedPatterns.has(key)
              const isSaving = saving === key
              return (
                <div key={pattern.label} className="card">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm font-bold text-main">
                      {pattern.emoji} {pattern.label}
                    </p>
                    <button
                      type="button"
                      aria-label={isSaved ? 'お気に入りから削除' : 'お気に入りに保存'}
                      onClick={() => onToggleSave(destination, pattern)}
                      disabled={isSaving}
                      className="text-lg leading-none shrink-0 transition-opacity"
                      style={{ opacity: isSaving ? 0.5 : 1 }}
                    >
                      {isSaved ? '❤️' : '🤍'}
                    </button>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-sub">往復距離</span>
                      <span className="text-main font-medium">
                        {(pattern.distanceM / 1000).toFixed(2)}km
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-sub">往復歩数</span>
                      <span className="text-main font-medium">
                        約{steps.toLocaleString()}歩
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-sub">往復時間</span>
                      <span className="text-theme font-semibold">約{pattern.durationMin}分</span>
                    </div>
                  </div>
                  <a
                    href={pattern.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 w-full block text-center text-xs py-1.5 rounded-lg font-medium"
                    style={{ backgroundColor: 'var(--theme)', color: 'var(--theme_text)' }}
                  >
                    Mapで開く 🗺️
                  </a>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
