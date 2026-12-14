import { connection } from "next/server"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { BottomNav } from "@/components/layout/bottom-nav"
import { MobileHeader } from "@/components/layout/mobile-header"
import { requireUser } from "@/lib/auth/session"

// `cacheComponents` no permite `export const dynamic = "force-dynamic"`.
// `instant = false` autoriza que la ruta bloquee mientras se comprueba la
// sesión y `connection()` fuerza el render en cada petición, así que el build
// con cero variables no prerenderiza un redirect a /login.
export const instant = false

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await connection()
  await requireUser()

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus:ring-[3px] focus:ring-ring focus:ring-offset-2 focus:ring-offset-background focus:outline-none"
      >
        Saltar al contenido
      </a>

      <MobileHeader />
      <AppSidebar />

      <div className="md:pl-64">
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pt-10 md:pb-12"
        >
          {children}
        </main>
      </div>

      <BottomNav />
    </div>
  )
}
