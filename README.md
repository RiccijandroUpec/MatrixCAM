<div align="center">

<img src="./banner.svg" alt="matrix-cam banner" width="100%">

# 🟢 matrix-cam

**Convierte el video de tu cámara en un efecto Matrix en tiempo real — 100% en el navegador.**

Sin frameworks. Sin backend. Sin dependencias. Sin subir un solo byte a ningún servidor.

<p>
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
</p>
<p>
  <img alt="Canvas API" src="https://img.shields.io/badge/Canvas%20API-000000?style=for-the-badge&logo=html5&logoColor=00FF41">
  <img alt="getUserMedia" src="https://img.shields.io/badge/WebRTC%20getUserMedia-000000?style=for-the-badge&logo=webrtc&logoColor=00FF41">
  <img alt="MediaRecorder" src="https://img.shields.io/badge/MediaRecorder%20API-000000?style=for-the-badge&logoColor=00FF41">
</p>
<p>
  <img alt="No frameworks" src="https://img.shields.io/badge/frameworks-none-brightgreen?style=flat-square">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square">
  <img alt="Build step" src="https://img.shields.io/badge/build%20step-none-brightgreen?style=flat-square">
  <img alt="Made with" src="https://img.shields.io/badge/hecho%20con-%E2%9D%A4%20y%20caf%C3%A9-red?style=flat-square">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-brightgreen?style=flat-square"></a>
</p>

</div>

---

## 📖 ¿Qué es esto?

`matrix-cam` es una **aplicación web de una sola página** que toma el video de tu cámara y lo transforma en tiempo real en distintos efectos visuales inspirados en Matrix: lluvia de código, ASCII cam, siluetas y contornos. Todo el procesamiento —muestreo de video, cálculo de brillo, renderizado de caracteres— ocurre **en el cliente**, frame a frame, con la API de Canvas 2D. No hay servidor, no hay build, no hay que instalar nada.

## 🛠️ Herramientas y tecnologías usadas

| | Tecnología | Uso en el proyecto |
|---|---|---|
| 🧱 | **HTML5** | Estructura semántica de la única página (`index.html`) |
| 🎨 | **CSS3** | Estética Matrix (negro + verde neón): variables CSS, `backdrop-filter`, gradientes para scanlines/viñeta, `@keyframes`, `aspect-ratio`, diseño responsive |
| ⚡ | **JavaScript (ES6+) vanilla** | Toda la lógica de la app, sin frameworks ni librerías, en un único módulo (`app.js`) |
| 🎥 | **`getUserMedia` / `enumerateDevices`** | Acceso a la cámara, manejo de errores por tipo y selector de dispositivo |
| 🖼️ | **Canvas 2D API** | Downsampling del video vía `drawImage`, lectura de píxeles con `getImageData`, renderizado de glifos con `fillText` + `shadowBlur` (glow) |
| 🔴 | **`MediaRecorder` + `captureStream`** | Grabación del efecto ya renderizado, exportado como `.webm` |
| 📸 | **`canvas.toDataURL`** | Captura de foto en `.png` |
| ⛶ | **Fullscreen API** | Modo pantalla completa |
| 🔁 | **`requestAnimationFrame`** | Bucle de renderizado en tiempo real |

> Sin React, Vue, jQuery, Webpack, Vite, ni backend de ningún tipo. Son **3 archivos estáticos** que corren en cualquier hosting estático (GitHub Pages, Netlify, XAMPP, etc.).

## ✨ Funcionalidades

### 🎭 Modos de renderizado

| Modo | Descripción |
|---|---|
| 🔤 **ASCII CAM** | Grilla de celdas (6–20px), brillo promedio por celda → carácter katakana/número/símbolo, con persistencia (no parpadea cada frame) |
| 🌧️ **MATRIX RAIN** | Lluvia de código clásica, con múltiples gotas simultáneas por columna, moduladas por el brillo real captado en cada columna |
| 👤 **SILUETA RAIN** | Solo cae código dentro de tu silueta, detectada comparando contra un fondo calibrado por ti |
| 🧩 **CONTORNO ASCII** | Dibuja caracteres únicamente en los bordes/contornos detectados, con sensibilidad ajustable |

### 🎨 Color

6 temas: 🟢 verde clásico · 🔵 cian · 🟡 ámbar · 🔴 rojo centinela · 🌈 arcoíris por profundidad · 🎬 color real (RGB muestreado). Más un toggle de **destellos** ✨ y un toggle de **glow** 💡 (activable/desactivable por rendimiento).

### ⚙️ Ajustes

Tamaño de celda · velocidad de lluvia · densidad de lluvia · sensibilidad (silueta/contorno) · espejo 🪞 (selfie) · selector de cámara 🎥.

### 🎁 Extra

📸 Captura de foto (PNG) · 🎬 grabación de video (WebM) · ⛶ pantalla completa · 📊 contador de FPS · ⚠️ manejo de errores de cámara con mensajes claros.

## 🚀 Cómo usarlo

```bash
git clone https://github.com/RiccijandroUpec/MatrixCAM.git
```

1. Sirve la carpeta desde `localhost`/`127.0.0.1` o HTTPS — el navegador exige un **contexto seguro** para `getUserMedia`. Con XAMPP: colócala en `htdocs` y ábrela como `http://localhost/matrix/`.
2. Pulsa **▶ Iniciar cámara** y concede el permiso.
3. Elige modo, color y ajustes desde el panel de pestañas (`MODO` / `COLOR` / `AJUSTES` / `EXTRA`).

## 📁 Estructura del proyecto

```
matrix-cam/
├── index.html   # Estructura de la página y controles
├── style.css    # Estética Matrix, layout, animaciones
├── app.js       # Cámara, muestreo, renderizado, controles
├── banner.svg   # Banner del README
└── LICENSE      # Licencia MIT
```

## 🌐 Compatibilidad

Requiere un navegador con soporte de `getUserMedia` y Canvas 2D (Chrome, Firefox, Edge recientes). Para grabar video hace falta además `MediaRecorder`/`captureStream` — Safari tiene soporte parcial de esta última.

## 📄 Licencia

Este proyecto está bajo la licencia [MIT](./LICENSE) — puedes usarlo, copiarlo y modificarlo libremente, incluso en proyectos comerciales, siempre que mantengas el aviso de copyright.

---

<div align="center">
<sub>🟢 Wake up... the code is real.</sub>
</div>
