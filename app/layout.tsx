import type { Metadata, Viewport } from 'next'
import { themeInitScript } from '@/lib/themes'
import './globals.css'

export const metadata: Metadata = {
  title: 'てくてくlog',
  description: '歩数管理・散歩コース提案・栄養管理をまとめてサポート',
  manifest: '/manifest.json',
  appleWebApp: { title: 'てくてくlog' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
