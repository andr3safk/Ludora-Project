import type { Metadata, Viewport } from "next"
import { Figtree, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: {
    default: "Ludora",
    template: "%s · Ludora",
  },
  description:
    "Tu diario de videojuegos: reseñas, calificaciones, estadísticas y un resumen anual.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // El meta theme-color no resuelve var(): son los valores de referencia de
  // background en cada tema, no estilos de componentes.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn("h-full", figtree.variable, geistMono.variable)}
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="top-center"
            closeButton
            containerAriaLabel="Notificaciones"
            toastOptions={{ closeButtonAriaLabel: "Cerrar notificación" }}
          />
        </ThemeProvider>
      </body>
    </html>
  )
}
