"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  BookOpen01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ThemeToggle } from "@/components/theme-toggle"
import { toastWithUndo } from "@/lib/toast"

type ColorToken = {
  token: string
  label: string
  foreground?: string
}

const baseTokens: ReadonlyArray<ColorToken> = [
  { token: "background", label: "Background", foreground: "foreground" },
  { token: "card", label: "Card", foreground: "card-foreground" },
  { token: "popover", label: "Popover", foreground: "popover-foreground" },
  { token: "muted", label: "Muted", foreground: "muted-foreground" },
  { token: "primary", label: "Primary", foreground: "primary-foreground" },
  { token: "primary-text", label: "Primary text" },
  { token: "secondary", label: "Secondary", foreground: "secondary-foreground" },
  { token: "accent", label: "Accent", foreground: "accent-foreground" },
  {
    token: "destructive",
    label: "Destructive",
    foreground: "destructive-foreground",
  },
  { token: "success", label: "Success", foreground: "success-foreground" },
  { token: "warning", label: "Warning", foreground: "warning-foreground" },
  { token: "link", label: "Link" },
  { token: "ring", label: "Ring" },
  { token: "border", label: "Border" },
  { token: "input", label: "Input" },
]

const chartTokens: ReadonlyArray<ColorToken> = [
  { token: "chart-1", label: "Chart 1" },
  { token: "chart-2", label: "Chart 2" },
  { token: "chart-3", label: "Chart 3" },
  { token: "chart-4", label: "Chart 4" },
  { token: "chart-5", label: "Chart 5" },
]

function ShowcaseSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-heading text-xl font-semibold tracking-tight">
          {title}
        </h2>
        {description ? (
          <p className="max-w-3xl text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

function Swatch({ token, label, foreground }: ColorToken) {
  return (
    <div className="space-y-2">
      <div
        aria-hidden="true"
        className="flex h-16 items-center justify-center rounded-xl border border-border shadow-inner"
        style={{
          backgroundColor: `var(--${token})`,
          color: foreground ? `var(--${foreground})` : undefined,
        }}
      >
        {foreground ? (
          <span className="text-sm font-semibold">Aa</span>
        ) : null}
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-medium">{label}</p>
        <code className="block truncate text-[10px] text-muted-foreground">
          --{token}
        </code>
      </div>
    </div>
  )
}

function ThemePreview({ mode }: { mode: "light" | "dark" }) {
  return (
    <section className={mode === "dark" ? "dark" : "light"}>
      <div className="rounded-3xl border border-border bg-background p-5 text-foreground shadow-sm">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-heading text-base font-semibold">
              {mode === "dark" ? "Modo oscuro" : "Modo claro"}
            </h3>
            <p className="text-sm text-muted-foreground">
              Tokens aplicados dentro de este bloque.
            </p>
          </div>
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            Marca
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {baseTokens.map((color) => (
            <Swatch key={color.token} {...color} />
          ))}
        </div>

        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Gráficas
          </p>
          <div className="grid grid-cols-5 gap-2">
            {chartTokens.map((color) => (
              <div key={color.token} className="space-y-1.5">
                <div
                  aria-hidden="true"
                  className="h-10 rounded-lg border border-border"
                  style={{ backgroundColor: `var(--${color.token})` }}
                />
                <code className="block truncate text-[10px] text-muted-foreground">
                  {color.label}
                </code>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            Primario
          </span>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            Secundario
          </span>
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
            Acento
          </span>
          <span className="rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
            Destructivo
          </span>
          <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
            Éxito
          </span>
          <span className="rounded-full bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
            Advertencia
          </span>
        </div>
      </div>
    </section>
  )
}

export function DesignShowcase() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
        <header className="mb-10 flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-link">
              Sistema de diseño
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-4xl">
              Ludora
            </h1>
            <p className="max-w-2xl text-muted-foreground">
              Tokens, componentes y estados base. Esta página no forma parte de la
              navegación y solo está disponible fuera de producción.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle showLabel />
            <Link
              href="/diary"
              className={buttonVariants({ variant: "outline" })}
            >
              Volver al diario
            </Link>
          </div>
        </header>

        <div className="space-y-12">
          <ShowcaseSection
            title="Tipografía"
            description="Figtree para interfaz y títulos; Geist Mono para datos técnicos. La escala se apoya en pesos y tamaños, no en colores llamativos."
          >
            <div className="grid gap-6 rounded-2xl border border-border bg-card p-6 text-card-foreground md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Escala
                </p>
                <p className="font-heading text-3xl font-semibold tracking-tight">
                  Ludora
                </p>
                <p className="font-heading text-2xl font-semibold">
                  Título de sección
                </p>
                <p className="text-lg font-medium">Subtítulo de apoyo</p>
                <p className="text-sm">
                  Texto de interfaz para descripciones y formularios.
                </p>
                <p className="text-xs text-muted-foreground">
                  Texto auxiliar y metadatos.
                </p>
              </div>
              <div className="space-y-3">
                <p className="text-sm">
                  Enlaces:{" "}
                  <span className="font-medium text-link underline underline-offset-4">
                    azul cielo oscuro
                  </span>
                </p>
                <p className="text-sm">
                  Acento naranja:{" "}
                  <span className="font-semibold text-primary-text">
                    naranja seguro para texto
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">
                  El naranja vivo se reserva para fondos y elementos gráficos. El
                  texto sobre naranja siempre es negro.
                </p>
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Botones"
            description="Variantes, tamaños y estados. Todos los controles tienen foco visible con el token ring."
          >
            <div className="space-y-5 rounded-2xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button">Primario</Button>
                <Button type="button" variant="secondary">
                  Secundario
                </Button>
                <Button type="button" variant="outline">
                  Outline
                </Button>
                <Button type="button" variant="ghost">
                  Ghost
                </Button>
                <Button type="button" variant="destructive">
                  Destructivo
                </Button>
                <Button type="button" variant="success">
                  Éxito
                </Button>
                <Button type="button" variant="warning">
                  Advertencia
                </Button>
                <Button type="button" variant="link">
                  Enlace
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="xs">
                  Extra pequeño
                </Button>
                <Button type="button" size="sm">
                  Pequeño
                </Button>
                <Button type="button">Normal</Button>
                <Button type="button" size="lg">
                  Grande
                </Button>
                <Button type="button" size="icon" aria-label="Agregar juego">
                  <HugeiconsIcon
                    icon={Add01Icon}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" disabled>
                  Deshabilitado
                </Button>
                <Button type="button" variant="outline" disabled>
                  Outline deshabilitado
                </Button>
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Formularios"
            description="Campos con etiqueta visible, ayuda y estado inválido. El borde de los controles usa el token input."
          >
            <div className="grid gap-5 rounded-2xl border border-border bg-card p-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="design-game-title">Título del juego</Label>
                <Input id="design-game-title" placeholder="El nombre del juego" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="design-invalid">Campo con error</Label>
                <Input
                  id="design-invalid"
                  aria-invalid="true"
                  aria-describedby="design-invalid-error"
                  defaultValue="Valor inválido"
                />
                <p id="design-invalid-error" className="text-xs text-destructive">
                  Este campo es obligatorio.
                </p>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="design-review">Reseña</Label>
                <Textarea
                  id="design-review"
                  placeholder="¿Qué te pareció el juego?"
                />
                <p className="text-xs text-muted-foreground">
                  Máximo 500 caracteres.
                </p>
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Tarjetas y badges"
            description="Superficies con borde, sombra sutil y jerarquía clara. Los badges cubren los estados del sistema."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Juego destacado</CardTitle>
                  <CardDescription>
                    Una entrada de ejemplo con todos los elementos.
                  </CardDescription>
                  <CardAction>
                    <Badge>Nuevo</Badge>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Texto de contenido dentro de una tarjeta. La jerarquía se
                    mantiene sin recurrir a gradientes.
                  </p>
                </CardContent>
                <CardFooter className="gap-2">
                  <Button type="button" size="sm">
                    Ver reseña
                  </Button>
                  <Button type="button" size="sm" variant="outline">
                    Editar
                  </Button>
                </CardFooter>
              </Card>

              <Card size="sm">
                <CardHeader>
                  <CardTitle>Tarjeta compacta</CardTitle>
                  <CardDescription>
                    Variante pequeña para listas y resúmenes.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Ideal para elementos secundarios o paneles laterales.
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-6">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="destructive">Destructivo</Badge>
              <Badge variant="success">Éxito</Badge>
              <Badge variant="warning">Advertencia</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="ghost">Ghost</Badge>
              <Badge variant="link">Enlace</Badge>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Carga y estado vacío"
            description="Los esqueletos mantienen la estructura mientras llegan los datos. EmptyState se usa para los 'Aún no has agregado nada'."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
                <Skeleton className="h-24 w-full" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-24 rounded-full" />
                  <Skeleton className="h-9 w-24 rounded-full" />
                </div>
              </div>

              <EmptyState
                icon={BookOpen01Icon}
                title="Aún no has agregado nada"
                description="Busca un juego y registra tu primera entrada para empezar tu diario."
                action={
                  <Link href="/search" className={buttonVariants()}>
                    <HugeiconsIcon
                      icon={Search01Icon}
                      strokeWidth={2}
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                    Buscar juegos
                  </Link>
                }
              />
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Diálogos"
            description="El diálogo base atrapa el foco y se cierra con Escape. ConfirmDialog reutiliza el patrón para acciones destructivas."
          >
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-6">
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger render={<Button variant="outline" />}>
                  Abrir diálogo
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Agregar al diario</DialogTitle>
                    <DialogDescription>
                      Ejemplo de modal con campos y acciones.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2">
                    <Label htmlFor="design-dialog-note">Nota</Label>
                    <Textarea
                      id="design-dialog-note"
                      placeholder="Escribe una nota rápida"
                    />
                  </div>
                  <DialogFooter showCloseButton>
                    <Button type="button" onClick={() => setDialogOpen(false)}>
                      Guardar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button
                type="button"
                variant="destructive"
                onClick={() => setConfirmOpen(true)}
              >
                Eliminar entrada
              </Button>

              <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Eliminar entrada"
                description="Esta acción no se puede deshacer. La entrada se borrará de tu diario."
                confirmLabel="Eliminar"
                variant="destructive"
                onConfirm={() => toast.success("Entrada eliminada")}
              />
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Toasts"
            description="Sonner está montado en el layout raíz. toastWithUndo añade la acción 'Deshacer' que usarán las eliminaciones."
          >
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => toast("Entrada guardada")}
              >
                Toast simple
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  toastWithUndo(
                    "Entrada eliminada",
                    () => toast.success("Entrada restaurada"),
                    { description: "Puedes deshacer esta acción." },
                  )
                }
              >
                Toast con deshacer
              </Button>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Tokens de color"
            description="Los mismos tokens semánticos se aplican en claro y oscuro. Los swatches muestran la pareja de fondo y texto cuando existe."
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <ThemePreview mode="light" />
              <ThemePreview mode="dark" />
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="Tema"
            description="Tres opciones: sistema, claro y oscuro. El toggle es un botón nativo, accesible por teclado y con aria-label dinámico."
          >
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-6">
              <ThemeToggle showLabel />
              <p className="text-sm text-muted-foreground">
                El valor por defecto es <strong>sistema</strong> y se guarda en
                localStorage.
              </p>
            </div>
          </ShowcaseSection>
        </div>
      </div>
    </div>
  )
}
