'use client'
import { useState, useEffect, useRef } from 'react'

declare global {
  interface Window {
    google?: any
    __tekutekuPlacesInited?: boolean
  }
}

type Course = {
  name: string
  duration: number
  distance: number
  steps: number
  calories: number
  bearing: number
  pattern: string
}

const COURSES: Course[] = [
  { name: 'お気軽', duration: 30, distance: 2400, steps: 3200, calories: 120, bearing: 0, pattern: 'A' },
  { name: 'お気軽', duration: 30, distance: 2400, steps: 3200, calories: 120, bearing: 180, pattern: 'B' },
  { name: 'ノーマル', duration: 45, distance: 3600, steps: 4800, calories: 170, bearing: 90, pattern: 'A' },
  { name: 'ノーマル', duration: 45, distance: 3600, steps: 4800, calories: 170, bearing: 270, pattern: 'B' },
  { name: 'しっかり', duration: 60, distance: 4800, steps: 6400, calories: 230, bearing: 45, pattern: 'A' },
  { name: 'しっかり', duration: 60, distance: 4800, steps: 6400, calories: 230, bearing: 225, pattern: 'B' },
]

const DURATION_EMOJI: Record<number, string> = { 30: '🌸', 45: '🌿', 60: '⛰️' }
const DURATION_DESC: Record<number, string> = {
  30: 'お気軽コース（30分・三角ルート）',
  45: 'ノーマルコース（45分・三角ルート）',
  60: 'しっかりコース（60分・三角ルート）',
}

function offsetPoint(lat: number, lng: number, bearingDeg: number, distanceM: number) {
  const R = 6371000
  const b = (bearingDeg * Math.PI) / 180
  const lat1 = (lat * Math.PI) / 180
  const lng1 = (lng * Math.PI) / 180
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(distanceM / R) + Math.cos(lat1) * Math.sin(distanceM / R) * Math.cos(b))
  const lng2 = lng1 + Math.atan2(Math.sin(b) * Math.sin(distanceM / R) * Math.cos(lat1), Math.cos(distanceM / R) - Math.sin(lat1) * Math.sin(lat2))
  return { lat: (lat2 * 180) / Math.PI, lng: (lng2 * 180) / Math.PI }
}

// 三角形ルート: start → P1 → P2 → start
// P1 はスタートから bearing 方向、P2 は bearing+90° 方向に同距離。
// 直角二等辺三角形になるので、各辺の合計距離 = d + d√2 + d = d(2+√2)
// → d = distance / (2 + √2)
function calcTriangle(lat: number, lng: number, bearingDeg: number, distanceM: number) {
  const d = distanceM / (2 + Math.SQRT2)
  const p1 = offsetPoint(lat, lng, bearingDeg, d)
  const p2 = offsetPoint(lat, lng, bearingDeg + 90, d)
  return { p1, p2 }
}

export default function RoutesPage() {
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [locationName, setLocationName] = useState('')
  const [locating, setLocating] = useState(false)
  const [selectedDuration, setSelectedDuration] = useState<number | null>(null)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const mapRef = useRef<HTMLDivElement>(null)
  const autocompleteRef = useRef<any>(null)

  useEffect(() => {
    setApiKey(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '')
  }, [])

  useEffect(() => {
    if (!apiKey) return

    const initAutocomplete = () => {
      const input = document.getElementById('place-search-input') as HTMLInputElement | null
      if (!input || !window.google?.maps?.places || autocompleteRef.current) return
      const autocomplete = new window.google.maps.places.Autocomplete(input, {
        types: ['geocode', 'establishment'],
        componentRestrictions: { country: 'jp' },
        fields: ['geometry', 'name', 'formatted_address'],
      })
      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace()
        if (!place?.geometry?.location) return
        const newLat = place.geometry.location.lat()
        const newLng = place.geometry.location.lng()
        setLat(newLat)
        setLng(newLng)
        setLocationName(place.name || place.formatted_address || '検索した場所')
        setSearchQuery('')
      })
      autocompleteRef.current = autocomplete
    }

    if (window.google?.maps?.places) {
      initAutocomplete()
      return
    }
    // 既にスクリプトが追加されている場合は重複ロードしない
    const existing = document.querySelector('script[data-tekuteku-gmaps]') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', initAutocomplete)
      return
    }
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=ja`
    script.async = true
    script.defer = true
    script.setAttribute('data-tekuteku-gmaps', 'true')
    script.onload = initAutocomplete
    document.head.appendChild(script)
  }, [apiKey])

  const getCurrentLocation = () => {
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      pos => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); setLocationName('現在地'); setLocating(false) },
      () => { alert('位置情報の取得に失敗しました'); setLocating(false) }
    )
  }

  const openInMaps = (course: Course) => {
    if (!lat || !lng) return
    const { p1, p2 } = calcTriangle(lat, lng, course.bearing, course.distance)
    const waypoints = `${p1.lat},${p1.lng}|${p2.lat},${p2.lng}`
    const url = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${lat},${lng}&waypoints=${waypoints}&travelmode=walking`
    window.open(url, '_blank')
  }

  const grouped = [30, 45, 60].map(dur => ({
    duration: dur,
    courses: COURSES.filter(c => c.duration === dur),
  }))

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-main mb-6">コース提案 🗺️</h1>

      {/* スタート地点 */}
      <div className="card mb-4">
        <h2 className="text-sm font-semibold text-main mb-3">スタート地点を設定</h2>
        <button onClick={getCurrentLocation} disabled={locating}
          className="btn btn-primary w-full py-3 mb-3">
          {locating ? '位置情報を取得中...' : '📍 現在地を使う'}
        </button>

        {/* 場所を検索（APIキーがある場合のみ） */}
        {apiKey && (
          <div className="mt-2">
            <p className="text-xs text-sub mb-1">または場所名・住所で検索</p>
            <input
              id="place-search-input"
              type="text"
              className="input w-full"
              placeholder="例：渋谷駅、代々木公園..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              autoComplete="off"
            />
          </div>
        )}

        {lat && lng && (
          <div
            className="mt-3 p-3 rounded-xl text-sm"
            style={{ backgroundColor: 'var(--bg_lv3)' }}
          >
            <p className="font-semibold text-main">📍 {locationName || 'スタート地点'}</p>
            <p className="text-xs text-sub mt-0.5">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </p>
            <button
              type="button"
              className="text-xs text-sub underline mt-1"
              onClick={() => { setLat(null); setLng(null); setLocationName(''); setSelectedCourse(null) }}
            >
              クリア
            </button>
          </div>
        )}
      </div>

      {/* Google Maps APIキー未設定の案内 */}
      {!apiKey && (
        <div className="card mb-4 border" style={{ borderColor: 'var(--accent)' }}>
          <p className="text-sm font-semibold text-main mb-1">⚙️ Google Maps APIキーの設定が必要です</p>
          <p className="text-xs text-sub">
            地図表示にはGoogle Maps APIキーが必要です。<br />
            <code className="text-xs bg-lv3 px-1 rounded">.env.local</code> に{' '}
            <code className="text-xs bg-lv3 px-1 rounded">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> を設定してください。<br />
            コース情報（歩数・距離・カロリー）はAPIキーなしでも確認できます。
          </p>
        </div>
      )}

      {/* コース一覧 */}
      {!lat ? (
        <div className="text-center py-12 text-sub">
          <p className="text-4xl mb-3">📍</p>
          <p className="text-sm">スタート地点を設定してコースを確認しましょう</p>
        </div>
      ) : (
        <>
          {grouped.map(group => (
            <div key={group.duration} className="mb-5">
              <h3 className="text-sm font-semibold text-main mb-1 flex items-center gap-2">
                <span>{DURATION_EMOJI[group.duration]}</span>
                {DURATION_DESC[group.duration]}
              </h3>
              <p className="text-xs text-sub mb-2">スタート → 地点1 → 地点2 → スタート の三角ルート</p>
              <div className="grid grid-cols-2 gap-3">
                {group.courses.map(course => (
                  <div key={`${course.duration}-${course.pattern}`}
                    onClick={() => setSelectedCourse(selectedCourse?.pattern === course.pattern && selectedCourse?.duration === course.duration ? null : course)}
                    className={`card cursor-pointer transition-all ${
                      selectedCourse?.pattern === course.pattern && selectedCourse?.duration === course.duration
                        ? 'border-2 border-theme' : ''
                    }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-main">パターン{course.pattern}</span>
                      <span className="text-xs text-sub">{course.duration}分</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-sub">距離</span>
                        <span className="text-main font-medium">{(course.distance / 1000).toFixed(1)}km</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-sub">歩数目安</span>
                        <span className="text-main font-medium">{course.steps.toLocaleString()}歩</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-sub">消費カロリー</span>
                        <span className="text-theme font-semibold">〜{course.calories}kcal</span>
                      </div>
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); openInMaps(course) }}
                      className="mt-3 w-full text-xs py-1.5 rounded-lg font-medium"
                      style={{ backgroundColor: 'var(--theme)', color: 'white' }}>
                      Google Mapsで開く 🗺️
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* 地図プレビュー（APIキーあり） */}
          {apiKey && selectedCourse && (
            <div className="card mt-2">
              <p className="text-xs text-sub mb-2">選択中: {selectedCourse.name}コース パターン{selectedCourse.pattern}</p>
              <div ref={mapRef} className="w-full rounded-xl overflow-hidden" style={{ height: 280 }}>
                <iframe
                  width="100%"
                  height="280"
                  style={{ border: 0 }}
                  loading="lazy"
                  src={`https://www.google.com/maps/embed/v1/directions?key=${apiKey}&origin=${lat},${lng}&destination=${lat},${lng}&waypoints=${
                    (() => {
                      const { p1, p2 } = calcTriangle(lat!, lng!, selectedCourse.bearing, selectedCourse.distance)
                      return `${p1.lat},${p1.lng}|${p2.lat},${p2.lng}`
                    })()
                  }&mode=walking`}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* 注意書き */}
      <div className="mt-4 text-xs text-sub2 text-center">
        ※ 歩数・消費カロリーは一般女性（体重55kg・歩幅75cm）を基準とした目安です
      </div>
    </div>
  )
}
