'use client'
import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import CafeTab from './CafeTab'
import DestinationTab, { destinationPatternKey, type DestinationPattern } from './DestinationTab'

declare global {
  interface Window {
    google?: any
    __tekutekuPlacesInited?: boolean
  }
}

type RouteKind = 'triangle-r' | 'triangle-l' | 'roundtrip'
type TabKey = 'course' | 'cafe' | 'destination' | 'saved'
type SortOrder = 'newest' | 'oldest'

type SavedRoute = {
  id: string
  name: string | null
  duration_min: number | null
  start_lat: number | null
  start_lng: number | null
  waypoints: any
  maps_url: string | null
  created_at: string
}

type Course = {
  duration: number
  distance: number
  steps: number
  calories: number
  bearing: number
}

type SelectedCourse = {
  duration: number
  kind: RouteKind
}

type BaseCourse = {
  duration: number
  baseDistance: number
  baseSteps: number
  baseCalories: number
}

type CafeInput = {
  id: number
  lat: number
  lon: number
  tags: Record<string, string>
}

type DestinationInput = {
  id: number
  lat: number
  lng: number
  name: string
}

const BASE_COURSES: BaseCourse[] = [
  { duration: 30, baseDistance: 2400, baseSteps: 3200, baseCalories: 120 },
  { duration: 45, baseDistance: 3600, baseSteps: 4800, baseCalories: 170 },
  { duration: 60, baseDistance: 4800, baseSteps: 6400, baseCalories: 230 },
]

function todayDateNum(): number {
  const t = new Date()
  return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
}

// 日付シードベースの bearing（度）。同じ日・同じ seed なら同じ方向。
function getDailyBearing(seed: number): number {
  return (todayDateNum() * 137 + seed * 53) % 360
}

// 日付シードベースの距離係数（0.9〜1.1）
function getDistanceFactor(seed: number): number {
  return 0.9 + ((todayDateNum() * 31 + seed * 17) % 20) / 100
}

const DURATION_EMOJI: Record<number, string> = { 30: '🌸', 45: '🌿', 60: '⛰️' }
const DURATION_NAME: Record<number, string> = { 30: 'お気軽', 45: 'ノーマル', 60: 'しっかり' }

const KIND_LABEL: Record<RouteKind, string> = {
  'triangle-r': '🔺 三角ルート（右回り）',
  'triangle-l': '🔺 三角ルート（左回り）',
  'roundtrip': '↩️ 往復ルート',
}

const ROUTE_KINDS: RouteKind[] = ['triangle-r', 'triangle-l', 'roundtrip']

function offsetPoint(lat: number, lng: number, bearingDeg: number, distanceM: number) {
  const R = 6371000
  const b = (bearingDeg * Math.PI) / 180
  const lat1 = (lat * Math.PI) / 180
  const lng1 = (lng * Math.PI) / 180
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(distanceM / R) + Math.cos(lat1) * Math.sin(distanceM / R) * Math.cos(b))
  const lng2 = lng1 + Math.atan2(Math.sin(b) * Math.sin(distanceM / R) * Math.cos(lat1), Math.cos(distanceM / R) - Math.sin(lat1) * Math.sin(lat2))
  return { lat: (lat2 * 180) / Math.PI, lng: (lng2 * 180) / Math.PI }
}

// 三角ルート: start → P1 → P2 → start (直角二等辺三角形)
// 各辺合計 = d + d√2 + d = d(2+√2) → d = distance / (2 + √2)
// turn: +90° は右回り、-90° は左回り
function calcTriangle(lat: number, lng: number, bearingDeg: number, distanceM: number, turn: 1 | -1) {
  const d = distanceM / (2 + Math.SQRT2)
  const p1 = offsetPoint(lat, lng, bearingDeg, d)
  const p2 = offsetPoint(lat, lng, bearingDeg + 90 * turn, d)
  return { p1, p2 }
}

// 往復ルート: start → destination → start
// 目的地までの距離は distance/2 (往復で distance になる)
function calcRoundtrip(lat: number, lng: number, bearingDeg: number, distanceM: number) {
  const dest = offsetPoint(lat, lng, bearingDeg, distanceM / 2)
  return { dest }
}

function buildMapsUrl(lat: number, lng: number, course: Course, kind: RouteKind) {
  if (kind === 'roundtrip') {
    const { dest } = calcRoundtrip(lat, lng, course.bearing, course.distance)
    return `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${lat},${lng}&waypoints=${dest.lat},${dest.lng}&travelmode=walking`
  }
  const turn: 1 | -1 = kind === 'triangle-r' ? 1 : -1
  const { p1, p2 } = calcTriangle(lat, lng, course.bearing, course.distance, turn)
  const waypoints = `${p1.lat},${p1.lng}|${p2.lat},${p2.lng}`
  return `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${lat},${lng}&waypoints=${waypoints}&travelmode=walking`
}

function buildEmbedWaypoints(lat: number, lng: number, course: Course, kind: RouteKind) {
  if (kind === 'roundtrip') {
    const { dest } = calcRoundtrip(lat, lng, course.bearing, course.distance)
    return `${dest.lat},${dest.lng}`
  }
  const turn: 1 | -1 = kind === 'triangle-r' ? 1 : -1
  const { p1, p2 } = calcTriangle(lat, lng, course.bearing, course.distance, turn)
  return `${p1.lat},${p1.lng}|${p2.lat},${p2.lng}`
}

// 保存済みからカフェID / 目的地パターンキーを抽出
function deriveSavedCafeIds(routes: SavedRoute[]): Set<number> {
  const ids = new Set<number>()
  for (const r of routes) {
    const wp = r.waypoints
    if (Array.isArray(wp) && wp.length > 0 && typeof wp[0]?.cafeId === 'number') {
      ids.add(wp[0].cafeId)
    }
  }
  return ids
}

function deriveSavedPatternKeys(routes: SavedRoute[]): Set<string> {
  const keys = new Set<string>()
  for (const r of routes) {
    const wp = r.waypoints
    if (wp && typeof wp === 'object' && !Array.isArray(wp) && wp.kind === 'destination') {
      const destId = wp.destinationId
      // 名前から patternLabel を復元（保存形式: "${destinationName} - ${patternLabel}"）
      const name = r.name ?? ''
      const lastDashIdx = name.lastIndexOf(' - ')
      const patternLabel = lastDashIdx >= 0 ? name.slice(lastDashIdx + 3) : ''
      if (typeof destId === 'number' && patternLabel) {
        keys.add(destinationPatternKey(destId, patternLabel))
      }
    }
  }
  return keys
}

export default function RoutesPage() {
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [locationName, setLocationName] = useState('')
  const [locating, setLocating] = useState(false)
  const [selected, setSelected] = useState<SelectedCourse | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [manualSeed, setManualSeed] = useState(0)
  const [activeTab, setActiveTab] = useState<TabKey>('course')
  const [startQuery, setStartQuery] = useState('')
  const [startSuggestions, setStartSuggestions] = useState<Array<{ display_name: string; lat: string; lon: string }>>([])
  const [startSearching, setStartSearching] = useState(false)
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([])
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savingCafeId, setSavingCafeId] = useState<number | null>(null)
  const [savingPatternKey, setSavingPatternKey] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const courses = useMemo<Course[]>(
    () =>
      BASE_COURSES.map((c, i) => {
        const seed = i + manualSeed
        const factor = getDistanceFactor(seed)
        return {
          duration: c.duration,
          distance: Math.round(c.baseDistance * factor),
          steps: Math.round(c.baseSteps * factor),
          calories: Math.round(c.baseCalories * factor),
          bearing: getDailyBearing(seed),
        }
      }),
    [manualSeed]
  )
  const mapRef = useRef<HTMLDivElement>(null)
  const autocompleteRef = useRef<any>(null)

  useEffect(() => {
    setApiKey(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '')
  }, [])

  useEffect(() => {
    const loadSaved = async () => {
      const sb = createClient()
      const { data: { user } } = await sb.auth.getUser()
      if (!user) return
      setUserId(user.id)
      const { data } = await sb
        .from('tekuteku_saved_routes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      setSavedRoutes((data || []) as SavedRoute[])
    }
    loadSaved()
  }, [])

  const savedCafeIds = useMemo(() => deriveSavedCafeIds(savedRoutes), [savedRoutes])
  const savedPatternKeys = useMemo(() => deriveSavedPatternKeys(savedRoutes), [savedRoutes])

  const findSaved = (duration: number, kind: RouteKind): SavedRoute | undefined => {
    if (lat == null || lng == null) return undefined
    return savedRoutes.find(r =>
      r.duration_min === duration &&
      r.waypoints?.kind === kind &&
      Math.abs((r.start_lat ?? 0) - lat) < 0.0005 &&
      Math.abs((r.start_lng ?? 0) - lng) < 0.0005
    )
  }

  const toggleSave = async (course: Course, kind: RouteKind) => {
    if (lat == null || lng == null) return
    const key = `${course.duration}-${kind}`
    if (savingId === key) return
    setSavingId(key)
    try {
      const sb = createClient()
      const { data: { user } } = await sb.auth.getUser()
      if (!user) return
      const existing = findSaved(course.duration, kind)
      if (existing) {
        await sb.from('tekuteku_saved_routes').delete().eq('id', existing.id)
        setSavedRoutes(rs => rs.filter(r => r.id !== existing.id))
      } else {
        const url = buildMapsUrl(lat, lng, course, kind)
        const waypoints: any = { kind, bearing: course.bearing, distance: course.distance }
        if (kind === 'roundtrip') {
          waypoints.dest = calcRoundtrip(lat, lng, course.bearing, course.distance).dest
        } else {
          const turn: 1 | -1 = kind === 'triangle-r' ? 1 : -1
          const { p1, p2 } = calcTriangle(lat, lng, course.bearing, course.distance, turn)
          waypoints.p1 = p1
          waypoints.p2 = p2
        }
        const name = `${course.duration}分・${KIND_LABEL[kind]}${locationName ? ' @ ' + locationName : ''}`
        const { data } = await sb.from('tekuteku_saved_routes').insert({
          user_id: user.id,
          name,
          duration_min: course.duration,
          start_lat: lat,
          start_lng: lng,
          waypoints,
          maps_url: url,
        }).select().single()
        if (data) setSavedRoutes(rs => [data as SavedRoute, ...rs])
      }
    } finally {
      setSavingId(null)
    }
  }

  // カフェ保存のトグル
  const onToggleSaveCafe = useCallback(async (cafe: CafeInput, distanceM: number, mapsUrl: string) => {
    if (lat == null || lng == null) return
    if (savingCafeId === cafe.id) return
    setSavingCafeId(cafe.id)
    try {
      const sb = createClient()
      const { data: { user } } = await sb.auth.getUser()
      if (!user) return
      const existing = savedRoutes.find(r => {
        const wp = r.waypoints
        return Array.isArray(wp) && wp.length > 0 && wp[0]?.cafeId === cafe.id
      })
      if (existing) {
        await sb.from('tekuteku_saved_routes').delete().eq('id', existing.id)
        setSavedRoutes(rs => rs.filter(r => r.id !== existing.id))
      } else {
        const payload = {
          user_id: user.id,
          name: cafe.tags?.name ?? 'カフェ',
          duration_min: Math.round((distanceM * 2) / 0.75 / 100),
          start_lat: lat,
          start_lng: lng,
          waypoints: [{ lat: cafe.lat, lon: cafe.lon, cafeId: cafe.id }],
          maps_url: mapsUrl,
        }
        const { data } = await sb
          .from('tekuteku_saved_routes')
          .insert(payload)
          .select()
          .single()
        if (data) setSavedRoutes(rs => [data as SavedRoute, ...rs])
      }
    } finally {
      setSavingCafeId(null)
    }
  }, [lat, lng, savedRoutes, savingCafeId])

  // 目的地パターン保存のトグル
  const onToggleSaveDestPattern = useCallback(
    async (destination: DestinationInput, pattern: DestinationPattern) => {
      if (lat == null || lng == null) return
      const key = destinationPatternKey(destination.id, pattern.label)
      if (savingPatternKey === key) return
      setSavingPatternKey(key)
      try {
        const sb = createClient()
        const { data: { user } } = await sb.auth.getUser()
        if (!user) return
        const existing = savedRoutes.find(r => {
          const wp = r.waypoints
          if (!wp || typeof wp !== 'object' || Array.isArray(wp)) return false
          if (wp.kind !== 'destination') return false
          if (wp.destinationId !== destination.id) return false
          const name = r.name ?? ''
          const lastDashIdx = name.lastIndexOf(' - ')
          const patternLabel = lastDashIdx >= 0 ? name.slice(lastDashIdx + 3) : ''
          return patternLabel === pattern.label
        })
        if (existing) {
          await sb.from('tekuteku_saved_routes').delete().eq('id', existing.id)
          setSavedRoutes(rs => rs.filter(r => r.id !== existing.id))
        } else {
          // 目的地名は長すぎることがあるので先頭部のみ
          const destShortName = destination.name.split(',')[0]
          const payload = {
            user_id: user.id,
            name: `${destShortName} - ${pattern.label}`,
            duration_min: pattern.durationMin,
            start_lat: lat,
            start_lng: lng,
            waypoints: pattern.waypoints,
            maps_url: pattern.url,
          }
          const { data } = await sb
            .from('tekuteku_saved_routes')
            .insert(payload)
            .select()
            .single()
          if (data) setSavedRoutes(rs => [data as SavedRoute, ...rs])
        }
      } finally {
        setSavingPatternKey(null)
      }
    },
    [lat, lng, savedRoutes, savingPatternKey]
  )

  const deleteSaved = async (id: string) => {
    const sb = createClient()
    await sb.from('tekuteku_saved_routes').delete().eq('id', id)
    setSavedRoutes(rs => rs.filter(r => r.id !== id))
  }

  const beginEdit = (route: SavedRoute) => {
    setEditingId(route.id)
    setEditingName(route.name ?? '')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditingName('')
  }

  const saveEditedName = async (id: string) => {
    const trimmed = editingName.trim()
    if (!trimmed) {
      cancelEdit()
      return
    }
    const sb = createClient()
    const { data } = await sb
      .from('tekuteku_saved_routes')
      .update({ name: trimmed })
      .eq('id', id)
      .select()
      .single()
    if (data) {
      setSavedRoutes(rs => rs.map(r => (r.id === id ? (data as SavedRoute) : r)))
    }
    cancelEdit()
  }

  const handleLongPressStart = (route: SavedRoute) => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
    longPressTimerRef.current = setTimeout(() => {
      beginEdit(route)
      longPressTimerRef.current = null
    }, 500)
  }

  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
  }, [])

  const sortedSavedRoutes = useMemo(() => {
    const copy = [...savedRoutes]
    copy.sort((a, b) => {
      const at = new Date(a.created_at).getTime()
      const bt = new Date(b.created_at).getTime()
      return sortOrder === 'newest' ? bt - at : at - bt
    })
    return copy
  }, [savedRoutes, sortOrder])

  useEffect(() => {
    if (!startQuery.trim() || startQuery.length < 2) {
      setStartSuggestions([])
      return
    }
    const timer = setTimeout(async () => {
      setStartSearching(true)
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(startQuery)}&format=json&limit=5&countrycodes=jp`,
          { headers: { 'Accept-Language': 'ja' } }
        )
        const results = await res.json()
        setStartSuggestions(results)
      } catch {
        setStartSuggestions([])
      } finally {
        setStartSearching(false)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [startQuery])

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

  const openInMaps = (course: Course, kind: RouteKind) => {
    if (!lat || !lng) return
    window.open(buildMapsUrl(lat, lng, course, kind), '_blank')
  }

  const selectedCourse = selected ? courses.find(c => c.duration === selected.duration) : null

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

        {/* Nominatim 場所検索（APIキー不要） */}
        <div className="mt-2 relative">
          <p className="text-xs text-sub mb-1">または場所名・住所で検索</p>
          <input
            type="text"
            className="input w-full"
            placeholder="例：渋谷駅、代々木公園、自由が丘..."
            value={startQuery}
            onChange={e => { setStartQuery(e.target.value); setStartSuggestions([]) }}
            autoComplete="off"
          />
          {startSearching && (
            <p className="text-xs text-sub mt-1">検索中...</p>
          )}
          {startSuggestions.length > 0 && (
            <div
              className="absolute z-10 w-full mt-1 rounded-xl overflow-hidden shadow-lg"
              style={{ backgroundColor: 'var(--bg_lv2)', border: '1px solid var(--border_main)' }}
            >
              {startSuggestions.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  className="w-full text-left px-3 py-2 text-sm hover:opacity-80 transition-opacity"
                  style={{
                    borderBottom: i < startSuggestions.length - 1 ? '1px solid var(--border_main)' : 'none',
                    color: 'var(--text_main)',
                  }}
                  onClick={() => {
                    setLat(parseFloat(s.lat))
                    setLng(parseFloat(s.lon))
                    setLocationName(s.display_name.split(',')[0])
                    setStartQuery('')
                    setStartSuggestions([])
                  }}
                >
                  <span className="font-medium">{s.display_name.split(',')[0]}</span>
                  <span className="text-xs ml-1" style={{ color: 'var(--text_sub)' }}>
                    {s.display_name.split(',').slice(1, 3).join(',')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>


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
              onClick={() => { setLat(null); setLng(null); setLocationName(''); setSelected(null) }}
            >
              クリア
            </button>
          </div>
        )}
      </div>

      {/* タブ切り替え */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {([
          { key: 'course', label: '🚶 コース' },
          { key: 'cafe', label: '☕ カフェ' },
          { key: 'destination', label: '🗺 目的地' },
          { key: 'saved', label: `❤️ 保存済み${savedRoutes.length > 0 ? `(${savedRoutes.length})` : ''}` },
        ] as Array<{ key: TabKey; label: string }>).map(t => {
          const isActive = activeTab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className="text-sm font-medium px-4 py-2 rounded-full whitespace-nowrap"
              style={{
                backgroundColor: isActive ? 'var(--theme)' : 'var(--bg_lv3)',
                color: isActive ? 'var(--theme_text)' : 'var(--text_main)',
                border: '1px solid var(--border_main)',
              }}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'cafe' && (
        <CafeTab
          lat={lat}
          lng={lng}
          savedCafeIds={savedCafeIds}
          onToggleSave={onToggleSaveCafe}
          saving={savingCafeId}
        />
      )}
      {activeTab === 'destination' && (
        <DestinationTab
          originLat={lat}
          originLng={lng}
          originName={locationName}
          savedPatterns={savedPatternKeys}
          onToggleSave={onToggleSaveDestPattern}
          saving={savingPatternKey}
        />
      )}

      {activeTab === 'saved' && (
        savedRoutes.length === 0 ? (
          <div className="text-center py-12 text-sub">
            <p className="text-4xl mb-3">❤️</p>
            <p className="text-sm">気に入ったコースの ❤️ をタップすると、ここに保存されます</p>
          </div>
        ) : (
          <div>
            {/* ソート切り替え */}
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-sub">{savedRoutes.length}件保存中・長押しで名前を編集</p>
              <div
                className="flex p-1 rounded-2xl"
                style={{ backgroundColor: 'var(--bg_lv3)' }}
              >
                {(['newest', 'oldest'] as SortOrder[]).map(opt => {
                  const active = sortOrder === opt
                  const label = opt === 'newest' ? '新しい順' : '古い順'
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSortOrder(opt)}
                      className="px-3 py-1 rounded-xl text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--bg_lv1)' : 'transparent',
                        color: active ? 'var(--theme)' : 'var(--text_sub)',
                      }}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="space-y-3">
              {sortedSavedRoutes.map(r => {
                const isEditing = editingId === r.id
                return (
                  <div key={r.id} className="card">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              className="input flex-1 text-sm"
                              value={editingName}
                              onChange={e => setEditingName(e.target.value)}
                              autoFocus
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  saveEditedName(r.id)
                                } else if (e.key === 'Escape') {
                                  cancelEdit()
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => saveEditedName(r.id)}
                              className="text-xs px-2 py-1 rounded-lg font-medium shrink-0"
                              style={{ backgroundColor: 'var(--theme)', color: 'var(--theme_text)' }}
                            >
                              保存
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="text-xs px-2 py-1 rounded-lg font-medium shrink-0 text-sub"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <>
                            <p
                              className="text-sm font-bold text-main select-none"
                              onMouseDown={() => handleLongPressStart(r)}
                              onMouseUp={handleLongPressEnd}
                              onMouseLeave={handleLongPressEnd}
                              onTouchStart={() => handleLongPressStart(r)}
                              onTouchEnd={handleLongPressEnd}
                              onTouchCancel={handleLongPressEnd}
                              title="長押しで名前を編集"
                            >
                              {r.name || '保存したコース'}
                            </p>
                            <p className="text-xs text-sub mt-0.5">
                              {r.start_lat != null && r.start_lng != null && (
                                <>📍 {r.start_lat.toFixed(4)}, {r.start_lng.toFixed(4)}</>
                              )}
                            </p>
                            <p className="text-xs text-sub2 mt-0.5">
                              {new Date(r.created_at).toLocaleDateString('ja-JP')} に保存
                            </p>
                          </>
                        )}
                      </div>
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => deleteSaved(r.id)}
                          aria-label="削除"
                          className="text-lg leading-none shrink-0"
                          title="削除"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                    {!isEditing && r.maps_url && (
                      <a
                        href={r.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 w-full text-center block text-xs py-1.5 rounded-lg font-medium"
                        style={{ backgroundColor: 'var(--theme)', color: 'white' }}
                      >
                        Google Mapsで開く 🗺️
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      )}

      {activeTab === 'course' && (!lat ? (
        <div className="text-center py-12 text-sub">
          <p className="text-4xl mb-3">📍</p>
          <p className="text-sm">スタート地点を設定してコースを確認しましょう</p>
        </div>
      ) : (
        <>
          {/* 別のコースを表示ボタン */}
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={() => setManualSeed(s => s + 1)}
              className="text-sm font-medium px-4 py-2 rounded-full"
              style={{ backgroundColor: 'var(--bg_lv3)', color: 'var(--text_main)', border: '1px solid var(--border_main)' }}
            >
              🔄 別のコースを表示
            </button>
          </div>

          {courses.map(course => (
            <div key={course.duration} className="mb-5">
              <h3 className="text-sm font-semibold text-main mb-1 flex items-center gap-2">
                <span>{DURATION_EMOJI[course.duration]}</span>
                {DURATION_NAME[course.duration]}コース（{course.duration}分）
              </h3>
              <p className="text-xs text-sub mb-2">3パターンから選べます（三角・右回り／左回り／往復）</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ROUTE_KINDS.map(kind => {
                  const isSelected = selected?.duration === course.duration && selected?.kind === kind
                  const saved = findSaved(course.duration, kind)
                  const key = `${course.duration}-${kind}`
                  return (
                    <div
                      key={`${course.duration}-${kind}`}
                      onClick={() => setSelected(isSelected ? null : { duration: course.duration, kind })}
                      className={`card cursor-pointer transition-all ${
                        isSelected ? 'border-2 border-theme' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2 gap-2">
                        <span className="text-sm font-bold text-main">{KIND_LABEL[kind]}</span>
                        <button
                          type="button"
                          aria-label={saved ? 'お気に入りから削除' : 'お気に入りに保存'}
                          onClick={e => { e.stopPropagation(); toggleSave(course, kind) }}
                          disabled={savingId === key}
                          className="text-lg leading-none shrink-0 transition-opacity"
                          style={{ opacity: savingId === key ? 0.5 : 1 }}
                        >
                          {saved ? '❤️' : '🤍'}
                        </button>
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
                        onClick={e => { e.stopPropagation(); openInMaps(course, kind) }}
                        className="mt-3 w-full text-xs py-1.5 rounded-lg font-medium"
                        style={{ backgroundColor: 'var(--theme)', color: 'white' }}
                      >
                        Google Mapsで開く 🗺️
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          {/* 地図プレビュー（APIキーあり） */}
          {apiKey && selected && selectedCourse && (
            <div className="card mt-2">
              <p className="text-xs text-sub mb-2">
                選択中: {DURATION_NAME[selectedCourse.duration]}コース／{KIND_LABEL[selected.kind]}
              </p>
              <div ref={mapRef} className="w-full rounded-xl overflow-hidden" style={{ height: 280 }}>
                <iframe
                  width="100%"
                  height="280"
                  style={{ border: 0 }}
                  loading="lazy"
                  src={`https://www.google.com/maps/embed/v1/directions?key=${apiKey}&origin=${lat},${lng}&destination=${lat},${lng}&waypoints=${buildEmbedWaypoints(lat!, lng!, selectedCourse, selected.kind)}&mode=walking`}
                />
              </div>
            </div>
          )}
        </>
      ))}

      {activeTab === 'course' && (
        <div className="mt-4 text-xs text-sub2 text-center">
          ※ 歩数・消費カロリーは一般女性（体重55kg・歩幅75cm）を基準とした目安です
        </div>
      )}
    </div>
  )
}
