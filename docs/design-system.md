# Sistema de diseño de Ludora

Base visual compartida por todas las pantallas. La estética es limpia y de alto
contraste: blanco, negro, naranja de marca y azul cielo como acento. Sin gradientes
llamativos ni decoración que compita con el contenido.

## Dónde vive

- Tokens y estilos globales: `src/app/globals.css`.
- Componentes de interfaz: `src/components/ui/`.
- Navegación compartida: `src/config/navigation.ts`.
- Layout de la app: `src/app/(app)/layout.tsx`.
- Muestra visual: `src/app/(dev)/design/page.tsx` (solo fuera de producción).

## Paleta y roles

Los valores se escriben en `oklch` en `globals.css`. La tabla usa hex como referencia
para diseñar y revisar.

| Rol | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `background` | `#FFFFFF` | `#0A0A0A` | Fondo general |
| `foreground` | `#0A0A0A` | `#FAFAFA` | Texto principal |
| `card` | `#FFFFFF` | `#141414` | Superficies |
| `card-foreground` | `#0A0A0A` | `#FAFAFA` | Texto sobre tarjetas |
| `primary` | `#FF7A1A` | `#FF7A1A` | Naranja de marca, solo como fondo/relleno |
| `primary-foreground` | `#0A0A0A` | `#0A0A0A` | Texto sobre naranja: siempre negro |
| `primary-text` | `#C2410C` | `#FF7A1A` | Naranja seguro para texto sobre fondo |
| `secondary` | `#E0F2FE` | `#0C4A6E` | Superficie secundaria azul |
| `secondary-foreground` | `#0C4A6E` | `#E0F2FE` | Texto sobre secundario |
| `muted` | `#F5F5F5` | `#262626` | Fondos apagados |
| `muted-foreground` | `#525252` | `#A3A3A3` | Texto secundario |
| `accent` | `#E0F2FE` | `#38BDF8` | Acento azul cielo |
| `accent-foreground` | `#0C4A6E` | `#0A0A0A` | Texto sobre acento |
| `destructive` | `#DC2626` | `#F87171` | Errores y acciones destructivas |
| `destructive-foreground` | `#FFFFFF` | `#0A0A0A` | Texto sobre destructivo |
| `success` | `#15803D` | `#4ADE80` | Confirmaciones |
| `success-foreground` | `#FFFFFF` | `#0A0A0A` | Texto sobre éxito |
| `warning` | `#B45309` | `#F59E0B` | Advertencias, sin confundir con naranja |
| `warning-foreground` | `#FFFFFF` | `#0A0A0A` | Texto sobre advertencia |
| `link` | `#0369A1` | `#38BDF8` | Enlaces y texto de acento |
| `border` | `#E5E5E5` | `#262626` | Separadores decorativos |
| `input` | `#8A8A8A` | `#737373` | Bordes de controles (3:1) |
| `ring` | `#0284C7` | `#38BDF8` | Foco visible |

### Gráficas

| Token | Claro | Oscuro | Nota |
| --- | --- | --- | --- |
| `chart-1` | `#EA580C` | `#FF7A1A` | Naranja; en claro se oscurece para verse sobre blanco |
| `chart-2` | `#0284C7` | `#38BDF8` | Azul cielo |
| `chart-3` | `#404040` | `#D4D4D4` | Neutro que contrasta con el fondo |
| `chart-4` | `#0369A1` | `#0369A1` | Azul cielo oscuro |
| `chart-5` | `#C2410C` | `#C2410C` | Naranja oscuro |

## Contraste WCAG AA

Medido con un script temporal de Node sin dependencias. Texto normal: mínimo 4.5:1.
Componentes de UI, foco y gráficas: mínimo 3:1.

| Pareja | Claro | Oscuro | Mínimo | Resultado |
| --- | ---: | ---: | ---: | --- |
| `foreground` / `background` | 19.80:1 | 18.97:1 | 4.5 | AA |
| `primary-foreground` / `primary` | 7.59:1 | 7.59:1 | 4.5 | AA |
| `primary-text` / `background` | 5.18:1 | 7.59:1 | 4.5 | AA |
| `secondary-foreground` / `secondary` | 8.24:1 | 8.24:1 | 4.5 | AA |
| `accent-foreground` / `accent` | 8.24:1 | 9.24:1 | 4.5 | AA |
| `link` / `background` | 5.93:1 | 9.24:1 | 4.5 | AA |
| `muted-foreground` / `background` | 7.81:1 | 7.85:1 | 4.5 | AA |
| `muted-foreground` / `muted` | 7.17:1 | 6.00:1 | 4.5 | AA |
| `destructive-foreground` / `destructive` | 4.83:1 | 7.16:1 | 4.5 | AA |
| `destructive` / `background` | 4.83:1 | 7.16:1 | 4.5 | AA |
| `success-foreground` / `success` | 5.02:1 | 11.36:1 | 4.5 | AA |
| `warning-foreground` / `warning` | 5.02:1 | 9.22:1 | 4.5 | AA |
| `ring` / `background` | 4.10:1 | 9.24:1 | 3.0 | AA UI |
| `input` / `background` | 3.45:1 | 4.18:1 | 3.0 | AA UI |
| `chart-1` / `background` | 3.56:1 | 7.59:1 | 3.0 | AA gráficas |
| `chart-2` / `background` | 4.10:1 | 9.24:1 | 3.0 | AA gráficas |
| `chart-3` / `background` | 10.37:1 | 13.36:1 | 3.0 | AA gráficas |
| `chart-4` / `background` | 5.93:1 | 3.34:1 | 3.0 | AA gráficas |
| `chart-5` / `background` | 5.18:1 | 3.82:1 | 3.0 | AA gráficas |

`border` / `background` mide 1.26:1 en claro y 1.31:1 en oscuro. Es un separador
decorativo, no el límite de un control: los campos y botones outline usan `input`
(3.45:1 / 4.18:1) y las tarjetas añaden `shadow-sm` para separarse del fondo.

## Reglas de marca

1. El texto sobre naranja vivo es **siempre negro** (`text-primary-foreground`).
   El blanco sobre `#FF7A1A` no cumple AA.
2. El naranja vivo (`primary`) se usa como fondo, relleno o indicador. Para naranja
   como texto sobre fondo claro usa `primary-text` (`#C2410C`). Nunca uses
   `text-primary` para texto sobre blanco.
3. Para enlaces y texto de acento usa `text-link`, no `accent` directamente.
4. El foco usa `ring` a opacidad completa (`focus-visible:ring-ring`), no `/50`.
5. No escribas colores hex en componentes. Usa tokens semánticos de Tailwind
   (`bg-background`, `text-foreground`, `border-input`, etc.).

## Tipografía y espaciado

- Fuente de interfaz y títulos: **Figtree**, cargada con `next/font/google` y expuesta
  como `--font-sans`. Monospace: Geist Mono (`--font-geist-mono`).
- Escala base: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`, `text-3xl`.
- Títulos con `font-heading font-semibold tracking-tight`.
- Radios generosos: botones y badges usan `rounded-4xl`; tarjetas `rounded-2xl`;
  diálogos `rounded-4xl`. El token `--radius` es `0.625rem`.
- Contenedor de contenido: `max-w-6xl`, padding `px-4` en móvil y `md:px-8` desde
  tablet.

## Breakpoints y navegación

- Móvil: menos de `768px` (`md`). Barra inferior fija con 4 ítems, objetivos táctiles
  de al menos 44px y `padding-bottom: env(safe-area-inset-bottom)`.
- Tablet/escritorio: desde `768px`. Barra lateral fija de `16rem` con wordmark, los
  mismos 4 ítems y el `ThemeToggle` al final.
- El contenido reserva espacio inferior en móvil para que la barra no lo tape.
- La lista de navegación vive una sola vez en `src/config/navigation.ts`.
- El ítem activo usa `aria-current="page"`, fondo naranja con texto negro y peso
  seminegrita: no depende solo del color.

## Componentes disponibles

- `Button`: variantes `default`, `secondary`, `outline`, `ghost`, `destructive`,
  `success`, `warning`, `link`; tamaños `xs`, `sm`, `default`, `lg`, `icon`,
  `icon-xs`, `icon-sm`, `icon-lg`.
- `Input`, `Label`, `Textarea`.
- `Card` y sus partes (`CardHeader`, `CardTitle`, `CardDescription`, `CardAction`,
  `CardContent`, `CardFooter`).
- `Dialog` (modal Base UI con foco atrapado y Escape) y `ConfirmDialog`.
- `Badge`: incluye `success` y `warning`.
- `Skeleton`.
- `EmptyState`: icono, título, descripción y acción opcional.
- `sonner` con `<Toaster />` en el layout raíz y `toastWithUndo` en
  `src/lib/toast.tsx`.
- `ThemeToggle`: sistema, claro, oscuro; botón nativo con `aria-label` dinámico.

## Temas

- `next-themes` con `attribute="class"`, `defaultTheme="system"` y
  `enableSystem` en `src/components/theme-provider.tsx`.
- `<html suppressHydrationWarning>` evita el parpadeo de hidratación.
- `:root, .light` define el tema claro; `.dark` define el oscuro. La clase `.light`
  permite mostrar una vista previa clara dentro de una página oscura.
- `ThemeToggle` espera a estar montado con `useSyncExternalStore` para no provocar
  diferencias de hidratación.

## Accesibilidad

- Contraste mínimo AA en ambos temas (ver tabla).
- Foco visible con `focus-visible:ring-[3px] focus-visible:ring-ring` y offset en
  enlaces de navegación.
- Landmarks: `<header>`, `<nav aria-label="Principal">`, `<main id="contenido">`.
- Skip link "Saltar al contenido" al inicio del layout de la app.
- `aria-current="page"` en la navegación activa.
- Diálogo Base UI: foco atrapado, Escape para cerrar, título y descripción asociados.
- `aria-label` en botones que solo muestran icono.
- Objetivos táctiles de al menos 44px en la barra inferior.
- `prefers-reduced-motion` desactiva animaciones y scroll suave.
- Textos de interfaz en español.

## Cómo cambiar el color de marca

1. Edita `--primary` y `--primary-foreground` en `:root, .light` y `.dark` de
   `globals.css`. Mantén `primary-foreground` negro si el naranja sigue siendo vivo.
2. Ajusta `--primary-text` para que el naranja como texto cumpla 4.5:1 sobre el fondo.
3. Revisa `--ring`, `--link`, `--chart-1` y `--chart-5` si el cambio afecta al azul o
   al naranja.
4. Mide de nuevo las parejas con un script temporal de contraste (no se commitea).
5. Actualiza la tabla de este documento y la página `/design`.

## Cómo añadir un componente

1. Si existe en shadcn/ui, instálalo con el CLI respetando el preset:
   `pnpm exec shadcn add <componente> -y`.
2. Revisa el archivo generado: traduce textos en inglés, cambia `ring/50` por
   `ring-ring` y usa tokens (`input` para bordes de controles).
3. Si no existe, créalo a mano en `src/components/ui/` con `cn` y tokens.
4. Añádelo a la página `/design` con sus variantes y estados.
5. Ejecuta `pnpm check` completo y pruébalo a 360px, 768px y 1280px en claro y oscuro.

## Página de muestra

`/design` está fuera de la navegación y llama a `notFound()` cuando
`process.env.VERCEL_ENV === "production"`. En local y preview sirve para revisar
tokens, componentes, estados y ambos temas.

`themeColor` en `src/app/layout.tsx` usa los hex de referencia de `background` porque
el meta tag no resuelve `var(--background)`. Es una excepción de metadata, no un color
de componente.
