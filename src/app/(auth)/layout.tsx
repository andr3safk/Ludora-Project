import Link from "next/link"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex justify-center px-4 pt-[calc(2rem+env(safe-area-inset-top))] pb-6">
        <Link
          href="/"
          className="rounded-lg font-heading text-2xl font-extrabold tracking-tight text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Ludora
        </Link>
      </header>

      <main
        id="contenido"
        className="flex flex-1 items-center justify-center px-4 pb-[calc(2rem+env(safe-area-inset-bottom))]"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
