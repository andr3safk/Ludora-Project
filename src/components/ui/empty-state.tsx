import type { ReactNode } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { GameController01Icon } from "@hugeicons/core-free-icons"
import { cn } from "@/lib/utils"

type EmptyStateProps = {
  icon?: IconSvgElement
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon = GameController01Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <HugeiconsIcon
          icon={icon}
          strokeWidth={1.8}
          className="size-7"
          aria-hidden="true"
        />
      </div>
      <h2 className="font-heading text-lg font-semibold tracking-tight">
        {title}
      </h2>
      {description ? (
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}
