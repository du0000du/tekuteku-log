'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/dashboard', label: 'ホーム',   icon: '🏠' },
  { href: '/steps',     label: '歩数',     icon: '👣' },
  { href: '/goals',     label: '目標',     icon: '🎯' },
  { href: '/routes',    label: 'コース',   icon: '🗺️' },
  { href: '/nutrition', label: '栄養',     icon: '🥗' },
  { href: '/settings',  label: '設定',     icon: '⚙️' },
]

export function Nav() {
  const pathname = usePathname()
  return (
    <>
      {/* サイドバー（PC） */}
      <aside className="hidden md:flex flex-col w-60 min-h-screen bg-lv2 border-r border-border-main px-4 py-6 fixed left-0 top-0">
        <div className="mb-8 px-2">
          <span className="text-2xl">🚶‍♀️</span>
          <span className="ml-2 font-bold text-lg text-main">てくてくlog</span>
        </div>
        <nav className="flex-1 space-y-1">
          {navItems.map(item => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-theme text-white'
                    : 'text-sub hover:bg-lv3'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* ボトムナビ（スマホ）- 6項目を等間隔配置 + Safe Area */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-lv2 border-t border-border-main z-50"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex w-full">
          {navItems.map(item => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center justify-center py-2 px-1 text-[10px] transition-colors ${
                  active ? 'text-theme' : 'text-sub'
                }`}
              >
                <span className="text-xl leading-none">{item.icon}</span>
                <span className="mt-0.5 truncate w-full text-center">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
