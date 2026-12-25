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
  connection/     Protocolo zod, reglas de reconexión, manager PeerJS, envío de archivos, estado de conexión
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

- Funciona con WebGL 2 o, en proyectores que no lo tienen, con WebGL 1. Mensaje claro si no hay ninguno.
- Manejo de `webglcontextlost` y `webglcontextrestored`.
- `Governor` de calidad adaptativa: mide el intervalo entre cuadros, así detecta también una GPU saturada. Baja la resolución interna si llegan tarde y la recupera con cautela: cada recaída duplica la espera, hasta 5 minutos.
- Los previews usan un segundo contexto pequeño y solo animan tarjetas visibles (`IntersectionObserver`).
- Un shader que falla al compilar se marca como fallido y se sustituye por uno de respaldo.

## Color y movimiento de la interfaz

- `ui/accent.ts` convierte el tono del visual activo en cuatro colores que cumplen AA, y `useAccent` los escribe en `--color-accent*`. Están registrados con `@property` para que el cambio sea gradual.
- `lib/shownScreen.ts` cambia de pantalla cuando llega su código y dice de qué lado entra. No usa View Transitions: en WebKit las capturas con nombre salían vacías y la escena se apagaba durante el cambio.

## Persistencia

- Perfiles y medios: IndexedDB (`idb-keyval`), con guardado debounced.
- Preferencias: `localStorage` (`ambient:prefs:v1`).
- Los perfiles se validan con zod al leer; un registro corrupto se omite sin romper la app.
- Exportar/Importar JSON usa el mismo esquema, versionado (`schemaVersion`) con migraciones.

## Modo Receptor

El iPhone y el proyector se emparejan una vez. Cada dato tiene un solo dueño:

| Dueño | Datos | Mensaje |
| --- | --- | --- |
| iPhone | **Escena**: perfil (superficies, color, parámetros, rotación) y lista de rotación ya resuelta | `scene` |
| iPhone | **Guía** de calibración: patrón y bordes | `guide` |
| Proyector | **Show**: visual actual, pausa, blackout y temporizador | `show` |

El iPhone no escribe el show: pide cambios con `show-set` y adopta lo que el proyector responde. El visual que viaja dentro de `scene` se ignora.

### Protocolo v2

- Señalización por el servidor público de PeerJS. Los mensajes viajan por un `DataChannel` WebRTC (STUN de Google) y se validan con zod.
- `hello` abre la conexión. El del proyector incluye el tamaño de su pantalla y su show. Si las versiones no coinciden, ambos lados lo avisan.
- Cada `show-set` lleva un `seq`, y cada `show` devuelve en `ack` el último recibido en esa conexión. Los tiempos van como duraciones, así los relojes no tienen que coincidir.
- `ping`/`pong` cada 2 s miden la latencia y las imágenes por segundo de la pared, que son 0 si el proyector dejó de dibujar.
- `connection/wall.ts` decide qué dice Inicio. «Ya puedes bloquear el iPhone» exige enlace vivo, imágenes en la pared, todos los archivos de la escena en el proyector (`media-have`) y el último toque confirmado. Tras 6 s sin mensajes la conexión se da por perdida.

### Reconexión (`connection/link.ts`)

`link.ts` es puro y decide quién manda al reconectar:

- Con toques sin confirmar, el iPhone los envía. Sobreviven a un corte de conexión, pero no a cerrar la app.
- Sin toques pendientes, adopta el show del proyector.
- Un `show` cuyo `ack` no es el último `seq` se ignora, para que un eco tardío no revierta un toque nuevo.
- El `hello` del proyector trae el último `seq` que aplicó. Si coincide con el del iPhone, el toque llegó y solo se perdió la confirmación, así que no se repite. Un temporizador vencido sin conexión se descarta.
- En el primer emparejamiento el proyector recibe el show completo del iPhone.

La rotación, el temporizador y la adopción del show pasan por `unattended` (`lib/playback.ts`) y por eso nunca cuentan como toques.

### iPhone

- Recuerda el código (`ambient:projector:v1`) y se conecta al abrir la app. Reintenta sin límite, con espera de hasta 15 s, y al instante cuando la página vuelve a verse o vuelve la red. Oculta no llama.
- Un primer emparejamiento falla con un mensaje tras 5 intentos. **Olvidar proyector** borra el código; cancelar un intento con otro código vuelve al recordado.
- No rota ni ejecuta el temporizador mientras controla un proyector. La excepción es la pantalla de proyección sin conexión, por si el iPhone está duplicado en la pared.
- Si la relación de aspecto del proyector difiere más de 1 % de la salida del perfil, ajusta la salida a esa pantalla, también al cambiar de perfil.

### Proyector

- Código, token de PeerJS y estado de emparejamiento viven en `ambient:receiver:v1`. El token permite recuperar el mismo código tras un reinicio. Solo un receptor nunca emparejado puede cambiar de código.
- Sin el iPhone sigue rotando y respeta el temporizador; solo se borra la guía. Al recargar restaura escena, visual y lista de rotación. También la pausa, el blackout y el temporizador; al apagar y encender el proyector solo se conserva el temporizador, para que nunca arranque a oscuras.
- Perder la señalización no corta un canal abierto. Si el servidor no contesta en el plazo, vuelve a registrarse.
- Si se pierde la GPU, la pared queda en negro. A los 15 s sin recuperarla, recarga la página.
- El código se muestra antes del primer emparejamiento o al pulsar OK. La primera pulsación pide pantalla completa. Se oculta a los 20 s, con OK o con Escape.
- Dibuja a 30 FPS y mantiene la pantalla encendida, también en blackout.

### Archivos propios (`connection/media.ts`)

El iPhone ofrece los archivos de hasta 25 MB que usan la escena y la rotación, primero el que está en la pared. Los envía de a uno y espera cuando el canal acumula 256 KB. Un archivo a medias se descarta si se corta la conexión. La rotación del proyector salta los que aún no llegaron.

## Decisiones de diseño

- Coordenadas normalizadas `[0,1]` en el marco de salida: los perfiles son independientes de la resolución real.
- El historial de deshacer guarda snapshots de `surfaces`, no del perfil completo.
- Router por hash para funcionar en GitHub Pages sin reglas de servidor.
