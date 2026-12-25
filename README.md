# AMBIENT

PWA móvil de video mapping dinámico. Desde un iPhone controlas un proyector (pensado para el Magcubic HY320 Pro, Android 13) y conviertes puertas, paredes y muebles en superficies de luz.

Todo corre en el navegador, sin backend propio y con servicios gratuitos.

## Qué incluye

- **Mapping Studio**: un botón Agregar (4 esquinas, forma libre o toda la pantalla); se dibuja tocando las esquinas en cualquier orden. Lupa, zoom con dos dedos, ajuste fino (0,1 % / 1 %), imán a esquinas y rejilla, deshacer/rehacer, modos Editar / Vista previa / Proyección. La esquina que mueves se ilumina en la pared.
- **Foto de la pared**: el proyector muestra 4 marcas, tomas una foto desde cualquier lugar y la app la endereza a lo que ve el proyector, para dibujar encima. Es exacta en el plano de las marcas. Un botón cambia entre la foto y un fondo negro con las superficies. La foto se queda en el iPhone: no se envía ni se exporta.
- **Motor de mapping**: homografía inversa por píxel en el fragment shader, máscaras, opacidad, brillo, saturación y tinte por superficie, un visual que cruza todas las superficies y uno propio para las que elijas, coordenadas normalizadas y formato de salida estable.
- **22 visuales** en GLSL, con nombres en español: 12 de la lista base, 4 en estilo letras (Ramo de Lirios, Noche Buena, Dumbo, Lámpara de Lava) y 6 adaptados de Shadertoy con licencia abierta (créditos en Ajustes y en `src/engine/visuals/shaders/cc/NOTICE.md`), más importación de imágenes y videos MP4.
- **Calibración**: rejilla, bordes, identificadores, patrones rojo/verde/azul/blanco, medidor de FPS.
- **Perfiles** en IndexedDB con exportación e importación JSON validada (zod, esquema versionado) y perfil *Kitchen Demo*.
- **Presets de superficie**: Standard, Dark Wood, Black Surface, Bright Neon, White Surface.
- **El proyector dibuja solo**: abre AMBIENT (app descargable en `/tv` o su navegador), muestra un QR y un código, y el iPhone se empareja una vez por WebRTC (PeerJS). Inicio avisa cuándo puedes bloquear el iPhone, solo después de que el proyector lo confirma.
- **Conectar** con el QR, leído con la cámara dentro de la app, o con el código. Duplicar pantalla y HDMI están en "Otras formas".
- **Color del ambiente**: los botones y acentos toman el tono del visual activo, con contraste AA en los 22. Deslizar la escena cambia de ambiente.
- **Tutorial** de 4 pasos en español, reiniciable desde Ajustes.
- Reproducción automática, playlists, transiciones, temporizador de apagado, aleatorio, favoritos, bajo consumo, calidad gráfica, 30/60 FPS y reactivo al audio opcional.

## Requisitos

- Node 24 o superior
- pnpm 11 o superior

## Instalación y uso

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm build
pnpm preview
```

## Pruebas y calidad

```bash
pnpm lint
pnpm typecheck
pnpm test         # vitest: geometría, homografía, serialización, persistencia, selección
pnpm exec playwright install chromium
pnpm e2e          # Playwright con Page Object Model, proyectos iphone y desktop-chrome
```

Las pruebas del Modo Receptor usan el servidor de señalización público de PeerJS. Para omitirlas sin red: `SKIP_NETWORK_E2E=1 pnpm e2e`.

## Despliegue

El workflow `.github/workflows/deploy.yml` publica en GitHub Pages con `BASE_PATH=/ambient/`. Para otro dominio o repositorio, ajusta `BASE_PATH` (por ejemplo `/` en un dominio propio).

## Limitaciones conocidas

- **AirPlay no se puede iniciar ni detectar desde la web.** iOS exige que el usuario active *Duplicar pantalla* desde el Centro de control. AMBIENT lo guía paso a paso y lo declara como «no detectable desde la web». Tampoco detecta un cable HDMI.
- **Safari/iOS**: el reactivo al audio pide permiso de micrófono y el lector de QR, de cámara. Al duplicar pantalla o usar HDMI, bloquear el iPhone corta la proyección.
- **El proyector** necesita un navegador con WebGL 1 o 2, e Internet en ambos dispositivos para emparejarse. Redes muy restringidas pueden bloquear WebRTC.
- **Brillo físico**: los presets de superficie optimizan la imagen, pero no aumentan los lúmenes del proyector. Sobre madera oscura o negro, la imagen será tenue.
- El HY320 es un equipo de ~200 ANSI lúmenes: usa el espacio con poca luz ambiente.
- Los videos importados se limitan a 150 MB y se guardan en IndexedDB; Safari puede liberar almacenamiento si el dispositivo se queda sin espacio.
- Los visuales en estilo letras son implementaciones originales en GPU; no copian código ni dibujos de terceros. Dumbo es un elefante dibujado desde cero; el nombre es una marca de Disney, así que conviene cambiarlo si el proyecto se usa fuera de lo personal.
- El perfil *Kitchen Art* reproduce el estilo de composición de tres paneles de una escena de PLCHLDR; las ilustraciones son propias porque el contenido de esa escena pertenece a su autor.

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Guía manual de pasos que requieren tu intervención](GUIA-MANUAL.md)
