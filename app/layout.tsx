import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'てくてくlog',
  description: '歩数管理・散歩コース提案・栄養管理をまとめてサポート',
  manifest: '/manifest.json',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
