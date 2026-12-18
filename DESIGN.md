# AMBIENT — Design System

Instalación de arte digital contemporáneo: carbón profundo, un solo acento cálido (brasa), luz como protagonista.

## Color (tokens en `src/index.css` `@theme`)
| Token | Valor | Uso |
|---|---|---|
| `--color-ink-950` | #070708 | Fondo base, proyección |
| `--color-ink-900` | #0e0e10 | Superficies |
| `--color-ink-800` | #17171a | Tarjetas, sheets |
| `--color-ink-700` | #232328 | Bordes fuertes, controles |
| `--color-ink-500` | #5d5d66 | Texto terciario (solo decorativo) |
| `--color-ink-300` | #a3a3ad | Texto secundario (7.9:1 sobre 900) |
| `--color-ink-100` | #ededf0 | Texto principal |
| `--color-ember-500` | #ff7a45 | Acento / acción primaria |
| `--color-ember-300` | #ffb27a | Acento hover |
| `--color-gold-300` | #ffd56b | Realce secundario |
| `--color-ok` | #5fd39a | Conectado |
| `--color-warn` | #f2b84b | Atención |
| `--color-danger` | #ff5a5f | Blackout activo, error |

Sin gradientes violeta-azul. Gradiente permitido: brasa a oro, solo en el icono y la barra de progreso.

## Tipografía
- Display: **Fraunces Variable** (títulos de pantalla, nombres de visuales).
- UI: **Inter Variable** (todo el texto de interfaz; etiquetas en minúscula/sentence case, sin tracking).
- Datos: **JetBrains Mono Variable** (coordenadas, FPS, códigos de emparejamiento).

## Forma y espacio
- Radio: 14px controles, 22px sheets/tarjetas, 999px chips.
- Objetivo táctil mínimo 44x44. Espaciado en múltiplos de 4.
- Safe areas respetadas (`env(safe-area-inset-*)`).

## Movimiento
- Transiciones 160-280ms, ease-out-expo. Solo `transform`/`opacity`.
- `prefers-reduced-motion`: sin desplazamientos, solo fundidos.
- Press: escala 0.97. Focus visible inmediato (anillo brasa 2px).

## Componentes
Button (primary/ghost/danger), Sheet inferior, Slider, Segmented, Toggle, VisualCard (preview animado), StatusChip.
