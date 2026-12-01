"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  ComputerIcon,
  Moon02Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const themeOptions: ReadonlyArray<{
  value: "system" | "light" | "dark"
  label: string
  icon: IconSvgElement
}> = [
  { value: "system", label: "Sistema", icon: ComputerIcon },
  { value: "light", label: "Claro", icon: Sun03Icon },
  { value: "dark", label: "Oscuro", icon: Moon02Icon },
]

const emptySubscribe = () => () => {}

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )
}

type ThemeToggleProps = {
  showLabel?: boolean
  className?: string
}

export function ThemeToggle({
  showLabel = false,
  className,
}: ThemeToggleProps) {
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()

  const currentIndex = Math.max(
    0,
    themeOptions.findIndex((option) => option.value === theme),
  )
  const current = themeOptions[currentIndex]
  const next = themeOptions[(currentIndex + 1) % themeOptions.length]

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? "default" : "icon"}
      className={cn("gap-2", !showLabel && "size-11", className)}
      onClick={() => setTheme(next.value)}
      aria-label={`Tema actual: ${current.label}. Cambiar a ${next.label}.`}
      title={`Tema: ${current.label}`}
      disabled={!mounted}
    >
      <HugeiconsIcon
        icon={current.icon}
        strokeWidth={2}
        className="size-4"
        aria-hidden="true"
      />
      {showLabel ? (
        <span className="text-sm">{current.label}</span>
      ) : (
        <span className="sr-only">{current.label}</span>
      )}
    </Button>
  )
}
