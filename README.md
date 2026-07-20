# matrix-cam

Aplicación web de una sola página que convierte el video de tu cámara en un efecto visual estilo **Matrix** en tiempo real, corriendo **100% en el navegador**. No se envía ningún dato a ningún servidor: todo el procesamiento (muestreo de video, cálculo de brillo, renderizado de caracteres) ocurre en el cliente con Canvas 2D.

## Demo / uso

1. Abre `index.html` en un navegador moderno (Chrome, Firefox, Edge).
2. Debe servirse desde `localhost`/`127.0.0.1` o HTTPS — el navegador exige un contexto seguro para `getUserMedia`. Si usas XAMPP, colócalo dentro de `htdocs` y ábrelo como `http://localhost/matrix/`.
3. Pulsa **"Iniciar cámara"**, concede el permiso y elige modo/color/ajustes desde el panel de pestañas.

## Herramientas y tecnologías usadas

Proyecto **vanilla**, sin frameworks, sin bundlers y sin dependencias externas:

- **HTML5** — estructura de una sola página (`index.html`).
- **CSS3** — estética Matrix (negro + verde neón), sin librerías de UI: variables CSS, `backdrop-filter`, `repeating-linear-gradient` para scanlines, `radial-gradient` para viñeta, `aspect-ratio`, animaciones `@keyframes` (parpadeo de scanlines, pulso de REC), diseño responsive con `clamp()` y media queries.
- **JavaScript (ES6+) vanilla** — sin frameworks (no React/Vue/etc.) ni librerías (no jQuery, no p5.js). Toda la lógica en un único módulo con IIFE (`app.js`).

APIs del navegador utilizadas:

- **MediaDevices `getUserMedia`** — acceso a la cámara, con manejo de errores por tipo (`NotAllowedError`, `NotFoundError`, `NotReadableError`, navegador sin soporte).
- **`enumerateDevices`** — listado y cambio entre cámaras disponibles.
- **Canvas 2D API** — muestreo del frame de video reescalando a una grilla pequeña (truco de downsampling vía `drawImage`), lectura de píxeles con `getImageData`, y renderizado de los caracteres (`fillText`, `shadowBlur`/`shadowColor` para el glow).
- **`HTMLCanvasElement.captureStream` + `MediaRecorder`** — grabación del efecto ya renderizado como video `.webm`, descargable directamente.
- **`canvas.toDataURL`** — captura de foto en `.png`.
- **Fullscreen API** (`requestFullscreen`/`fullscreenchange`) — modo pantalla completa.
- **`requestAnimationFrame`** — bucle de renderizado en tiempo real.

No se usó ningún framework de frontend, gestor de paquetes, bundler (Webpack/Vite) ni backend: son 3 archivos estáticos servibles desde cualquier hosting estático (GitHub Pages, Netlify, XAMPP, etc.).

## Estructura del proyecto

```
matrix-cam/
├── index.html   # Estructura de la página y controles
├── style.css    # Estética Matrix, layout, animaciones
└── app.js       # Toda la lógica: cámara, muestreo, renderizado, controles
```

## Funcionalidades

### Modos de renderizado (combinables con cualquier tema de color)

- **ASCII CAM** — grilla de celdas (tamaño ajustable 6–20px), brillo promedio por celda, carácter katakana/número/símbolo con persistencia (no parpadea cada frame, se "refresca" cada cierto tiempo).
- **MATRIX RAIN** — lluvia de código clásica con múltiples gotas simultáneas por columna, velocidad y densidad moduladas por el brillo real de la cámara en cada columna.
- **SILUETA RAIN** — igual que Rain, pero solo dibuja caracteres donde detecta tu silueta (diferencia contra un fondo calibrado por el usuario con el botón "Calibrar fondo").
- **CONTORNO ASCII** — dibuja caracteres únicamente en los bordes/contornos detectados (gradiente de brillo entre celdas vecinas), con sensibilidad ajustable.

### Color

6 temas seleccionables: verde clásico, cian, ámbar, rojo centinela, arcoíris por profundidad y color real (RGB muestreado); más un toggle de "destellos" (cabezas/zonas brillantes en blanco) y un toggle de glow (brillo real vía `shadowBlur`, desactivable por rendimiento).

### Ajustes

Tamaño de celda, velocidad de lluvia, densidad de lluvia, sensibilidad (silueta/contorno), espejo (selfie), selector de cámara.

### Extra

Captura de foto (PNG), grabación de video con el efecto aplicado (WebM), pantalla completa, contador de FPS, manejo de errores de cámara con mensajes claros en pantalla.

## Notas

- Requiere un navegador con soporte de `getUserMedia`, Canvas 2D y, para grabar video, `MediaRecorder`/`captureStream` (Chrome, Firefox y Edge recientes lo soportan; Safari tiene soporte parcial).
- No hay build step: basta con abrir/servir los 3 archivos tal cual.
