const isDev = process.env.NODE_ENV === 'development'
const isPreview = process.env.VERCEL_ENV === 'preview'
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
// 地図の埋め込みは API キーを設定したときだけ使う
const usesGoogleMaps = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)
const when = (cond, value) => (cond ? value : [])

// 画面が通信・読み込みをしてよい相手の一覧。外部サービスを足すときはここにも追加する
const csp = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'", "'unsafe-inline'",
    ...when(isDev, ["'unsafe-eval'"]),
    ...when(usesGoogleMaps, ['https://maps.googleapis.com']),
    ...when(isPreview, ['https://vercel.live']),
  ],
  'style-src': ["'self'", "'unsafe-inline'", ...when(usesGoogleMaps, ['https://fonts.googleapis.com'])],
  'font-src': ["'self'", ...when(usesGoogleMaps, ['https://fonts.gstatic.com']), ...when(isPreview, ['https://vercel.live', 'https://assets.vercel.com'])],
  'img-src': [
    "'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org',
    ...when(usesGoogleMaps, ['https://*.googleapis.com', 'https://*.gstatic.com']),
    ...when(isPreview, ['https://vercel.live', 'https://vercel.com']),
  ],
  'connect-src': [
    "'self'", supabase, supabase.replace(/^http/, 'ws'),
    'https://api.open-meteo.com', 'https://nominatim.openstreetmap.org', 'https://mreversegeocoder.gsi.go.jp',
    ...when(usesGoogleMaps, ['https://*.googleapis.com']),
    ...when(isPreview, ['https://vercel.live', 'wss://*.pusher.com']),
  ],
  'frame-src': [...when(usesGoogleMaps, ['https://www.google.com']), ...when(isPreview, ['https://vercel.live'])],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
}

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: Object.entries(csp).map(([k, v]) => `${k} ${v.filter(Boolean).join(' ') || "'none'"}`).join('; '),
  },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=(), payment=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // API が実行時に読むデータファイルをデプロイに含める
  outputFileTracingIncludes: { '/api/cafes': ['./data/cafes.json'] },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}
module.exports = nextConfig
