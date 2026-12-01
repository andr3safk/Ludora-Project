import type { IconSvgElement } from "@hugeicons/react"
import {
  BookOpen01Icon,
  ChartLineIcon,
  Search01Icon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons"

export type NavItem = {
  href: string
  label: string
  icon: IconSvgElement
}

export const navItems: ReadonlyArray<NavItem> = [
  { href: "/diary", label: "Diario", icon: BookOpen01Icon },
  { href: "/search", label: "Buscar", icon: Search01Icon },
  { href: "/stats", label: "Estadísticas", icon: ChartLineIcon },
  { href: "/profile", label: "Perfil", icon: UserCircleIcon },
]

export function isNavItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
