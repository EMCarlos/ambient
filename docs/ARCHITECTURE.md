# Arquitectura

## Capas

```
src/
  engine/
    mapping/      Geometría pura: homografía, triangulación, hit-test, snap, historial
    visuals/      VisualEngine: shaders GLSL3, render targets, crossfade, medios
    renderer/     Engine singleton (rAF), ProjectionRenderer, color, calidad, previews
    audio/        Analizador opcional (micrófono)
  profiles/       Esquema zod v2, migraciones, serialización, presets, repositorio IndexedDB
  store/          Zustand: estado de app, perfil activo, historial de superficies
  connection/     Protocolo zod, manager PeerJS, store de estado de conexión
  features/       Pantallas: home, library, studio, settings, projection, receiver, onboarding, connect
  ui/             Componentes base accesibles
  lib/            Router por hash, controlador de reproducción, almacenamiento
```

## Flujo de render

1. El `Engine` es un singleton fuera de React con un único bucle `requestAnimationFrame`. Lee el estado con `useStore.getState()`, así React no re-renderiza por cuadro.
2. `VisualEngine` renderiza cada visual activo a un `WebGLRenderTarget`. Durante una transición mantiene dos (origen y destino) y mezcla.
3. `ProjectionRenderer` dibuja cada superficie con una malla triangulada (ear clipping). El fragment shader aplica la **homografía inversa por píxel** (cuadrado unitario → cuadrilátero, método de Heckbert) para muestrear el visual sin deformación de perspectiva.
   - Modo continuo: se muestrea en coordenadas del marco de salida.
   - Modo independiente: se muestrea en coordenadas de la superficie.
   - Las máscaras pintan negro sobre las demás superficies.
4. Un `ColorPipeline` aplica gamma, exposición, contraste y balance RGB del preset elegido.
5. El marco de salida mantiene su relación de aspecto con letterbox mediante viewport y scissor.

## Robustez

- Detección de WebGL 2 y mensaje claro si no existe.
- Manejo de `webglcontextlost` y `webglcontextrestored`.
- `Governor` de calidad adaptativa: baja la resolución interna si los FPS caen.
- Los previews usan un segundo contexto pequeño y solo animan tarjetas visibles (`IntersectionObserver`).
- Un shader que falla al compilar se marca como fallido y se sustituye por uno de respaldo.

## Persistencia

- Perfiles y medios: IndexedDB (`idb-keyval`), con guardado debounced.
- Preferencias: `localStorage` (`ambient:prefs:v1`).
- Los perfiles se validan con zod al leer; un registro corrupto se omite sin romper la app.
- Exportar/Importar JSON usa el mismo esquema, versionado (`schemaVersion`) con migraciones.

## Modo Receptor

- Señalización: servidor público de PeerJS; media y comandos viajan por un `DataChannel` WebRTC (STUN de Google).
- Mensajes validados con zod. Heartbeat con latencia medida y reconexión con backoff.
- El estado mostrado es el real de la conexión; no existen estados simulados.
- Los archivos propios se envían en fragmentos (hasta 25 MB).

## Decisiones de diseño

- Coordenadas normalizadas `[0,1]` en el marco de salida: los perfiles son independientes de la resolución real.
- El historial de deshacer guarda snapshots de `surfaces`, no del perfil completo.
- Router por hash para funcionar en GitHub Pages sin reglas de servidor.
