'use client'
import { useEffect, useRef, useState } from 'react'

type NominatimResult = {
  place_id: number
  lat: string
  lon: string
  display_name: string
}

type Destination = {
  lat: number
  lng: number
  name: string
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

type Props = {
  originLat: number | null
  originLng: number | null
  originName: string
}

export default function DestinationTab({ originLat, originLng, originName }: Props) {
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

  const handleDestSelect = (s: NominatimResult) => {
    setDestination({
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

  let cards: Array<{
    label: string
    emoji: string
    color: string
    distanceM: number
    url: string
  }> = []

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

    cards = [
      {
        label: '最短ルート',
        emoji: '🔵',
        color: '#3b82f6',
        distanceM: directM * 2,
        url: shortestUrl,
      },
      {
        label: '立ち寄りルート',
        emoji: '🟡',
        color: '#eab308',
        distanceM: stopoverExtraM + directM,
        url: stopoverUrl,
      },
      {
        label: 'しっかり散歩',
        emoji: '🔴',
        color: '#ef4444',
        distanceM: longerExtraM + directM,
        url: longerUrl,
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
            {cards.map(card => {
              const steps = Math.round(card.distanceM / 0.75)
              const minutes = Math.round(card.distanceM / 80)
              return (
                <div key={card.label} className="card">
                  <p className="text-sm font-bold text-main mb-2">
                    {card.emoji} {card.label}
                  </p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-sub">往復距離</span>
                      <span className="text-main font-medium">
                        {(card.distanceM / 1000).toFixed(2)}km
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
                      <span className="text-theme font-semibold">約{minutes}分</span>
                    </div>
                  </div>
                  <a
                    href={card.url}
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
