import { Nav } from './_components/Nav'

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-lv1">
      <Nav />
      <main className="md:ml-60 pb-28 md:pb-0">
        {children}
      </main>
    </div>
  )
}
