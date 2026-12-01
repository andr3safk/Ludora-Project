"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { Undo02Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

type ToastWithUndoOptions = {
  description?: string
  duration?: number
  id?: string | number
}

export function toastWithUndo(
  message: string,
  onUndo: () => void,
  options: ToastWithUndoOptions = {},
) {
  const toastId = options.id ?? crypto.randomUUID()

  toast(message, {
    description: options.description,
    duration: options.duration ?? 6000,
    id: toastId,
    action: {
      label: (
        <span className="inline-flex items-center gap-1.5">
          <HugeiconsIcon
            icon={Undo02Icon}
            strokeWidth={2}
            className="size-4"
            aria-hidden="true"
          />
          Deshacer
        </span>
      ),
      onClick: () => {
        toast.dismiss(toastId)
        onUndo()
      },
    },
  })

  return toastId
}
