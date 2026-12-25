# Guía manual

Pasos que no puedo hacer por ti porque dependen de tu cuenta, de tu iPhone o de tu proyector.

## 1. Autenticar GitHub CLI y publicar

El token de `gh` en este equipo no es válido. En una terminal:

```bash
gh auth login -h github.com -s repo,workflow
```

Elige HTTPS o SSH y completa el flujo en el navegador. Después, desde la carpeta `ambient`:

```bash
gh repo create EMCarlos/ambient --public --source=. --remote=origin --push
```

Si el repositorio ya existe, basta con `git push -u origin main`.

## 2. Activar GitHub Pages

1. Entra en el repositorio, **Settings → Pages**.
2. En **Source** elige **GitHub Actions**.
3. Haz un push a `main` (o ejecuta el workflow *Deploy* desde la pestaña *Actions*).
4. La web quedará en `https://EMCarlos.github.io/ambient/`.

Desde terminal: `gh api -X POST repos/EMCarlos/ambient/pages -f build_type=workflow`.

## 3. Instalar la PWA en el iPhone

1. Abre la URL de Pages en **Safari**.
2. Toca **Compartir → Añadir a pantalla de inicio**.
3. Abre AMBIENT desde el icono: se ejecuta a pantalla completa y funciona sin conexión después de la primera carga.

## 4. Preparar el proyector HY320 Mini

1. Colócalo a 2–3 m de la pared y a la altura del centro de la escena.
2. En sus ajustes **desactiva el keystone automático**: distorsiona el mapping.
3. Pon la proyección en 1280×720 (16:9).
4. Oscurece la habitación. El HY320 tiene ~200 ANSI lúmenes.

## 5. Elegir cómo llega la imagen al proyector

| Opción | Pasos | Notas |
| --- | --- | --- |
| **Receptor (recomendada)** | En el navegador del proyector abre `emcarlos.github.io/ambient/tv`, descarga la app e instálala (o pulsa *Usar sin instalar*). Verás código y QR. En el iPhone: Inicio → Conectar proyector → Escanear el QR, o escribe el código. | Necesita Internet en ambos. El proyector dibuja por su cuenta. Cuando Inicio diga «Ya puedes bloquear el iPhone», puedes hacerlo. |
| **AirPlay** | Misma red Wi-Fi. En el proyector abre AirPlay/AirPin. En el iPhone: Centro de control → Duplicar pantalla → tu proyector. En AMBIENT: Conectar proyector → Otras formas → Proyectar desde este iPhone. | La web no puede iniciar ni detectar el espejo. |
| **HDMI** | Adaptador USB-C a HDMI (iPhone 15 o posterior) y cambia la fuente del proyector a HDMI. | Sin latencia. No es detectable desde la web. |

## 6. Lista de comprobación en hardware real

- [ ] La Kitchen Demo abre y anima en Safari.
- [ ] En Studio, arrastrar un vértice con el dedo mueve la esquina y aparece la lupa.
- [ ] El ajuste fino de 0,1 % desplaza la esquina sin saltos.
- [ ] Con los patrones rojo, verde, azul y blanco, la pared muestra colores reales.
- [ ] Cambiar de visual no mueve ninguna superficie.
- [ ] Guardar, cerrar la PWA y reabrir restaura el mapping.
- [ ] El modo proyección no muestra ningún control; mantener pulsado 0,6 s los muestra.
- [ ] Tocar dos veces con dos dedos activa el blackout al instante.
- [ ] Sobre madera oscura, el preset Dark Wood mejora la visibilidad.
- [ ] Receptor: el iPhone lee el QR del proyector dentro de la app y se conecta.
- [ ] Receptor: Inicio dice «Ya puedes bloquear el iPhone» y, al bloquearlo, la pared sigue.
- [ ] 30 FPS estables en el proyector; si no, usar Bajo consumo o calidad Media.

## 7. Si algo falla

- **El proyector no aparece en Duplicar pantalla**: ambos dispositivos deben estar en la misma red y el router no debe aislar clientes.
- **Imagen con franjas negras**: usa el iPhone en horizontal o ajusta la salida en Ajustes.
- **Receptor no conecta**: revisa el código, que AMBIENT siga abierto en el proyector y que haya Internet. Algunas redes bloquean WebRTC.
- **Imagen muy tenue**: baja la luz ambiente y usa Dark Wood o Black Surface. Los presets no añaden lúmenes físicos.

## 8. Opcional: dominio propio

Compila con `BASE_PATH=/ pnpm build` y publica `dist/` en el servicio que prefieras (Cloudflare Pages o Netlify tienen plan gratuito).
