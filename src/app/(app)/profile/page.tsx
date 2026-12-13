import type { Metadata } from "next"
import Link from "next/link"
import { eq } from "drizzle-orm"
import { UserCircleIcon } from "@hugeicons/core-free-icons"
import { LogoutButton } from "@/components/auth/logout-button"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { requireUser } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import { profiles } from "@/lib/db/schema"
import { logger } from "@/lib/logger"

export const metadata: Metadata = {
  title: "Perfil",
}

type ProfileSummary = {
  username: string
}

async function loadProfile(userId: string): Promise<ProfileSummary | null> {
  const rows = await getDb()
    .select({ username: profiles.username })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1)

  return rows[0] ?? null
}

function ProfileHeader() {
  return (
    <header className="space-y-1">
      <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
        Perfil
      </h1>
      <p className="text-muted-foreground">Tu identidad en Ludora.</p>
    </header>
  )
}

function ProfileError() {
  return (
    <EmptyState
      icon={UserCircleIcon}
      title="No pudimos cargar tu perfil"
      description="Vuelve a intentarlo en unos minutos. Mientras tanto, puedes seguir usando tu diario."
      action={
        <div className="flex w-full flex-col gap-2">
          <Link
            href="/diary"
            className={buttonVariants({ size: "lg", className: "h-11" })}
          >
            Volver al diario
          </Link>
          <LogoutButton />
        </div>
      }
    />
  )
}

export default async function ProfilePage() {
  const user = await requireUser()

  let profile: ProfileSummary | null = null
  let loadFailed = false

  try {
    profile = await loadProfile(user.id)
  } catch {
    loadFailed = true

    logger.error(
      "No pudimos cargar el perfil",
      new Error("Error al cargar el perfil"),
      { stage: "profile" },
    )
  }

  if (loadFailed || !profile) {
    return (
      <div className="space-y-6">
        <ProfileHeader />
        <ProfileError />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ProfileHeader />

      <Card>
        <CardHeader>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            @{profile.username}
          </h2>
          <p className="break-all text-sm text-muted-foreground">
            <span className="sr-only">Correo electrónico: </span>
            {user.email ?? "Correo no disponible"}
          </p>
        </CardHeader>
        <CardContent>
          <LogoutButton />
        </CardContent>
      </Card>
    </div>
  )
}
