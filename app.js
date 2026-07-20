(() => {
  'use strict';

  const CHARSET = (
    'アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズヅブプ' +
    'エェケセテネヘメレヱゲゼデベペオォコソトノホモヨョロヲゴゾドボポヴッン' +
    '0123456789:・."=*+-<>¦｜╌'
  ).split('');

  const MASK_W = 160;
  const MASK_H = 120;

  const THEME_HUES = { green: 120, cyan: 190, amber: 42, red: 355 };

  const state = {
    mode: 'ascii',
    colorTheme: 'green',
    highlights: true,
    glow: true,
    cellSize: 10,
    rainSpeed: 1,
    rainDensity: 2,
    sensitivity: 28,
    mirror: true,
    running: false,
    recording: false,
    stream: null,
    recorder: null,
    recordedChunks: [],
    recordStart: 0,
    recordTimerInterval: null,
    cols: 0,
    rows: 0,
    lastGridCellSize: 0,
    rainColumns: [],
    cellChars: null,
    rainbowShift: 0,
    bgMaskData: null,
    lastFrameTime: 0,
    fpsAccum: 0,
    fpsFrames: 0,
    rafId: null
  };

  const el = {
    video: document.getElementById('video'),
    canvas: document.getElementById('canvas'),
    placeholder: document.getElementById('placeholder'),
    startBtn: document.getElementById('startBtn'),
    stopBtn: document.getElementById('stopBtn'),
    controls: document.getElementById('controls'),
    errorBanner: document.getElementById('errorBanner'),
    modeButtons: document.getElementById('modeButtons'),
    cellSizeInput: document.getElementById('cellSize'),
    cellSizeValue: document.getElementById('cellSizeValue'),
    rainSpeedInput: document.getElementById('rainSpeed'),
    rainSpeedValue: document.getElementById('rainSpeedValue'),
    rainDensityInput: document.getElementById('rainDensity'),
    rainDensityValue: document.getElementById('rainDensityValue'),
    sensitivityInput: document.getElementById('sensitivity'),
    sensitivityValue: document.getElementById('sensitivityValue'),
    colorTheme: document.getElementById('colorTheme'),
    highlightsToggle: document.getElementById('highlightsToggle'),
    glowToggle: document.getElementById('glowToggle'),
    mirrorToggle: document.getElementById('mirrorToggle'),
    cameraSelect: document.getElementById('cameraSelect'),
    silhouetteControls: document.getElementById('silhouetteControls'),
    silhouetteHint: document.getElementById('silhouetteHint'),
    calibrateBtn: document.getElementById('calibrateBtn'),
    fps: document.getElementById('fps'),
    stage: document.getElementById('stage'),
    stageToolbar: document.getElementById('stageToolbar'),
    captureBtn: document.getElementById('captureBtn'),
    captureBtn2: document.getElementById('captureBtn2'),
    recordBtn: document.getElementById('recordBtn'),
    recordBtn2: document.getElementById('recordBtn2'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    fullscreenBtn2: document.getElementById('fullscreenBtn2'),
    recIndicator: document.getElementById('recIndicator'),
    recTimer: document.getElementById('recTimer'),
    tabs: document.getElementById('tabs'),
    titleMatrix: document.getElementById('titleMatrix'),
    titleCam: document.getElementById('titleCam')
  };

  const ctx = el.canvas.getContext('2d');

  const sampleCanvas = document.createElement('canvas');
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = MASK_W;
  maskCanvas.height = MASK_H;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

  // --- Utilities ---

  function showError(message) {
    el.errorBanner.textContent = message;
    el.errorBanner.classList.remove('hidden');
  }

  function clearError() {
    el.errorBanner.classList.add('hidden');
    el.errorBanner.textContent = '';
  }

  function luminance(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  function randomChar() {
    return CHARSET[(Math.random() * CHARSET.length) | 0];
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // --- Title decode animation ---

  function decodeText(node, finalText, duration) {
    const total = Math.max(10, Math.round(duration / 40));
    let frame = 0;
    const timer = setInterval(() => {
      let out = '';
      for (let i = 0; i < finalText.length; i++) {
        const ch = finalText[i];
        if (ch === ' ' || ch === '_') { out += ch; continue; }
        const revealAt = Math.floor((i / finalText.length) * total * 0.5) + Math.floor(total * 0.5);
        out += frame >= revealAt ? ch : CHARSET[(Math.random() * CHARSET.length) | 0];
      }
      node.textContent = out;
      frame++;
      if (frame > total) {
        node.textContent = finalText;
        clearInterval(timer);
      }
    }, 40);
  }

  decodeText(el.titleMatrix, 'MATRIX', 900);
  decodeText(el.titleCam, '_CAM', 900);

  // --- Camera lifecycle ---

  async function startCamera() {
    clearError();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showError('Este navegador no soporta acceso a la cámara (getUserMedia no disponible). Prueba con un navegador actualizado (Chrome, Firefox, Edge) y asegúrate de estar en HTTPS o localhost.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });

      state.stream = stream;
      el.video.srcObject = stream;
      await el.video.play();

      el.placeholder.classList.add('hidden');
      el.controls.classList.remove('hidden');
      el.fps.classList.remove('hidden');
      el.stageToolbar.classList.remove('hidden');

      const recordingSupported = !!(window.MediaRecorder && el.canvas.captureStream);
      el.recordBtn.disabled = !recordingSupported;
      el.recordBtn2.disabled = !recordingSupported;
      if (!recordingSupported) {
        el.recordBtn.title = 'Grabación no soportada en este navegador';
        el.recordBtn2.title = el.recordBtn.title;
      }

      resizeCanvas();
      state.running = true;
      state.bgMaskData = null;
      updateSilhouetteHint();
      state.lastFrameTime = performance.now();
      loop();

      populateCameraList();
    } catch (err) {
      state.running = false;
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        showError('Permiso de cámara denegado. Debes autorizar el acceso a la cámara en tu navegador para usar matrix-cam (revisa el icono de cámara en la barra de direcciones).');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        showError('No se encontró ninguna cámara disponible en este dispositivo.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        showError('La cámara está siendo usada por otra aplicación o no se pudo iniciar.');
      } else {
        showError('No se pudo acceder a la cámara: ' + (err.message || err.name || 'error desconocido') + '.');
      }
    }
  }

  function stopCamera() {
    if (state.recording) stopRecording();
    state.running = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    el.video.srcObject = null;
    el.controls.classList.add('hidden');
    el.fps.classList.add('hidden');
    el.stageToolbar.classList.add('hidden');
    el.silhouetteHint.classList.add('hidden');
    el.placeholder.classList.remove('hidden');
    ctx.clearRect(0, 0, el.canvas.width, el.canvas.height);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  async function populateCameraList() {
    if (!navigator.mediaDevices.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === 'videoinput');
      el.cameraSelect.innerHTML = '';
      cams.forEach((cam, i) => {
        const opt = document.createElement('option');
        opt.value = cam.deviceId;
        opt.textContent = cam.label || ('Cámara ' + (i + 1));
        el.cameraSelect.appendChild(opt);
      });
      if (state.stream) {
        const track = state.stream.getVideoTracks()[0];
        const settings = track && track.getSettings ? track.getSettings() : {};
        if (settings.deviceId) el.cameraSelect.value = settings.deviceId;
      }
      const group = el.cameraSelect.closest('.control-group');
      if (group) group.classList.toggle('hidden', cams.length < 2);
    } catch (e) {
      // enumerateDevices can fail on some browsers/contexts; non-critical
    }
  }

  async function switchCamera(deviceId) {
    if (!deviceId || !state.running) return;
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });
      if (state.stream) state.stream.getTracks().forEach((t) => t.stop());
      state.stream = newStream;
      el.video.srcObject = newStream;
      await el.video.play();
      state.bgMaskData = null;
      updateSilhouetteHint();
    } catch (err) {
      showError('No se pudo cambiar de cámara: ' + (err.message || err.name || 'error desconocido') + '.');
    }
  }

  // --- Canvas / grid sizing ---

  function resizeCanvas() {
    const w = el.stage.clientWidth;
    const h = el.stage.clientHeight;
    el.canvas.width = w;
    el.canvas.height = h;
    computeGrid(true);
  }

  function computeGrid(force) {
    if (!force && state.lastGridCellSize === state.cellSize && state.cols > 0) return;
    state.cols = Math.max(1, Math.floor(el.canvas.width / state.cellSize));
    state.rows = Math.max(1, Math.floor(el.canvas.height / state.cellSize));
    state.lastGridCellSize = state.cellSize;
    sampleCanvas.width = state.cols;
    sampleCanvas.height = state.rows;
    initRainColumns();
    initCellChars();
  }

  function initRainColumns() {
    state.rainColumns = new Array(state.cols).fill(null).map(() => ({ drops: [] }));
  }

  function initCellChars() {
    const n = state.cols * state.rows;
    state.cellChars = new Array(n);
    for (let i = 0; i < n; i++) {
      state.cellChars[i] = { ch: randomChar(), ttl: 1 + ((Math.random() * 12) | 0) };
    }
  }

  function getCellChar(idx) {
    const c = state.cellChars[idx];
    if (!c) return randomChar();
    c.ttl--;
    if (c.ttl <= 0) {
      c.ch = randomChar();
      c.ttl = 2 + ((Math.random() * 14) | 0);
    }
    return c.ch;
  }

  // --- Sampling ---

  function sampleVideoGrid() {
    sampleCtx.imageSmoothingEnabled = true;
    sampleCtx.save();
    if (state.mirror) {
      sampleCtx.translate(state.cols, 0);
      sampleCtx.scale(-1, 1);
    }
    sampleCtx.drawImage(el.video, 0, 0, state.cols, state.rows);
    sampleCtx.restore();
    return sampleCtx.getImageData(0, 0, state.cols, state.rows).data;
  }

  function sampleMaskGrid() {
    maskCtx.imageSmoothingEnabled = true;
    maskCtx.save();
    if (state.mirror) {
      maskCtx.translate(MASK_W, 0);
      maskCtx.scale(-1, 1);
    }
    maskCtx.drawImage(el.video, 0, 0, MASK_W, MASK_H);
    maskCtx.restore();
    return maskCtx.getImageData(0, 0, MASK_W, MASK_H).data;
  }

  // --- Color / glow ---

  function buildColor(lum, r, g, b, isHead, row, rows) {
    const theme = state.colorTheme;

    if (theme === 'real') {
      if (state.highlights && (isHead || lum > 205)) return '#ffffff';
      return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
    }

    let hue = THEME_HUES[theme] !== undefined ? THEME_HUES[theme] : 120;
    if (theme === 'rainbow') {
      hue = ((row / Math.max(1, rows)) * 300 + state.rainbowShift) % 360;
    }

    if (state.highlights && (isHead || lum > 205)) return '#ffffff';

    const l = isHead ? 85 : clamp(15 + (lum / 255) * 70, 15, 85);
    return 'hsl(' + hue + ',100%,' + l + '%)';
  }

  function applyGlow(color) {
    if (state.glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = Math.min(14, state.cellSize * 0.6);
    } else {
      ctx.shadowBlur = 0;
    }
  }

  // --- Renderers ---

  function renderAscii(data) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);
    ctx.font = state.cellSize + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cs = state.cellSize;
    for (let row = 0; row < state.rows; row++) {
      for (let col = 0; col < state.cols; col++) {
        const i = (row * state.cols + col) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const lum = luminance(r, g, b);
        if (lum < 14) continue;
        const idx = row * state.cols + col;
        const color = buildColor(lum, r, g, b, false, row, state.rows);
        applyGlow(color);
        ctx.fillStyle = color;
        ctx.fillText(getCellChar(idx), col * cs + cs / 2, row * cs + cs / 2);
      }
    }
    ctx.shadowBlur = 0;
  }

  function renderEdge(data) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);
    ctx.font = state.cellSize + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cs = state.cellSize;
    const cols = state.cols, rows = state.rows;

    const lumAt = (col, row) => {
      const i = (row * cols + col) * 4;
      return luminance(data[i], data[i + 1], data[i + 2]);
    };

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const here = lumAt(col, row);
        const right = col + 1 < cols ? lumAt(col + 1, row) : here;
        const down = row + 1 < rows ? lumAt(col, row + 1) : here;
        const edge = Math.abs(here - right) + Math.abs(here - down);
        if (edge < state.sensitivity) continue;

        const i = (row * cols + col) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const strength = Math.min(1, edge / 140);
        const idx = row * cols + col;
        const color = buildColor(here, r, g, b, strength > 0.75, row, rows);
        ctx.globalAlpha = 0.35 + strength * 0.65;
        applyGlow(color);
        ctx.fillStyle = color;
        ctx.fillText(getCellChar(idx), col * cs + cs / 2, row * cs + cs / 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function columnBrightness(data, col) {
    let sum = 0;
    for (let row = 0; row < state.rows; row++) {
      const i = (row * state.cols + col) * 4;
      sum += luminance(data[i], data[i + 1], data[i + 2]);
    }
    return sum / state.rows;
  }

  function columnColorAt(data, col, row) {
    const r = clamp(row, 0, state.rows - 1);
    const i = (r * state.cols + col) * 4;
    return { r: data[i], g: data[i + 1], b: data[i + 2] };
  }

  function isForeground(maskData, col, row, cols, rows) {
    if (!state.bgMaskData) return false;
    const rx = Math.min(MASK_W - 1, Math.floor((col / cols) * MASK_W));
    const ry = Math.min(MASK_H - 1, Math.floor((row / rows) * MASK_H));
    const mi = (ry * MASK_W + rx) * 4;
    const curLum = luminance(maskData[mi], maskData[mi + 1], maskData[mi + 2]);
    const bgLum = luminance(state.bgMaskData[mi], state.bgMaskData[mi + 1], state.bgMaskData[mi + 2]);
    return Math.abs(curLum - bgLum) > state.sensitivity;
  }

  function updateColumn(col, data, maskData) {
    const cs = state.cellSize;
    const cols = state.cols, rows = state.rows;
    const colState = state.rainColumns[col];
    const brightness = columnBrightness(data, col);

    const spawnChance = (0.01 + (brightness / 255) * 0.05) * (0.4 + state.rainDensity * 0.35);
    if (colState.drops.length < state.rainDensity && Math.random() < spawnChance) {
      const length = 8 + ((Math.random() * 14) | 0);
      colState.drops.push({
        y: -length,
        speed: 0.25 + Math.random() * 0.35,
        length,
        chars: Array.from({ length }, randomChar)
      });
    }

    for (let di = colState.drops.length - 1; di >= 0; di--) {
      const drop = colState.drops[di];
      drop.y += (drop.speed + (brightness / 255) * 0.6) * state.rainSpeed;

      if (Math.random() < 0.04) {
        const mi = (Math.random() * drop.length) | 0;
        drop.chars[mi] = randomChar();
      }

      if (drop.y - drop.length > rows) {
        colState.drops.splice(di, 1);
        continue;
      }

      for (let k = 0; k < drop.length; k++) {
        const row = Math.floor(drop.y) - k;
        if (row < 0 || row >= rows) continue;
        if (maskData && !isForeground(maskData, col, row, cols, rows)) continue;

        const isHead = k === 0;
        const { r, g, b } = columnColorAt(data, col, row);
        const lum = luminance(r, g, b);
        const color = buildColor(lum, r, g, b, isHead, row, rows);
        ctx.globalAlpha = isHead ? 1 : Math.max(0.06, 1 - k / drop.length);
        applyGlow(color);
        ctx.fillStyle = color;
        ctx.fillText(drop.chars[k], col * cs + cs / 2, row * cs + cs / 2);
      }
    }
  }

  function renderRain(data, maskData) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);
    ctx.font = state.cellSize + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let col = 0; col < state.cols; col++) {
      updateColumn(col, data, maskData);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  // --- Silhouette calibration ---

  function updateSilhouetteHint() {
    const isSilhouette = state.mode === 'silhouette';
    el.silhouetteControls.hidden = !isSilhouette;
    el.silhouetteHint.classList.toggle('hidden', !(isSilhouette && !state.bgMaskData));
  }

  function calibrateBackground() {
    if (!state.running) return;
    state.bgMaskData = new Uint8ClampedArray(sampleMaskGrid());
    updateSilhouetteHint();
  }

  // --- Photo capture ---

  function capturePhoto() {
    if (!state.running) return;
    const link = document.createElement('a');
    link.download = 'matrix-cam-' + Date.now() + '.png';
    link.href = el.canvas.toDataURL('image/png');
    link.click();
  }

  // --- Video recording ---

  function pickMimeType() {
    const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (const c of candidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c)) return c;
    }
    return '';
  }

  function syncRecordButtons() {
    el.recordBtn.textContent = state.recording ? '⏹' : '⏺';
    el.recordBtn2.textContent = state.recording ? '⏹ Detener grabación' : '⏺ Grabar video';
    [el.recordBtn, el.recordBtn2].forEach((b) => b.classList.toggle('recording', state.recording));
  }

  function startRecording() {
    if (!state.running || state.recording) return;
    if (!window.MediaRecorder || !el.canvas.captureStream) {
      showError('Tu navegador no soporta grabación de video (MediaRecorder / captureStream).');
      return;
    }
    const stream = el.canvas.captureStream(30);
    const mimeType = pickMimeType();
    try {
      state.recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch (e) {
      showError('No se pudo iniciar la grabación: ' + e.message);
      return;
    }
    state.recordedChunks = [];
    state.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) state.recordedChunks.push(e.data);
    };
    state.recorder.onstop = () => {
      const blob = new Blob(state.recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'matrix-cam-' + Date.now() + '.webm';
      link.click();
      URL.revokeObjectURL(url);
    };
    state.recorder.start();
    state.recording = true;
    state.recordStart = performance.now();
    el.recIndicator.classList.remove('hidden');
    syncRecordButtons();
    state.recordTimerInterval = setInterval(updateRecordTimer, 500);
    updateRecordTimer();
  }

  function stopRecording() {
    if (state.recorder && state.recording) state.recorder.stop();
    state.recording = false;
    el.recIndicator.classList.add('hidden');
    syncRecordButtons();
    if (state.recordTimerInterval) {
      clearInterval(state.recordTimerInterval);
      state.recordTimerInterval = null;
    }
  }

  function updateRecordTimer() {
    const secs = Math.floor((performance.now() - state.recordStart) / 1000);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    el.recTimer.textContent = mm + ':' + ss;
  }

  function toggleRecording() {
    if (state.recording) stopRecording(); else startRecording();
  }

  // --- Fullscreen ---

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const req = el.stage.requestFullscreen || el.stage.webkitRequestFullscreen;
      if (req) req.call(el.stage);
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document);
    }
  }

  document.addEventListener('fullscreenchange', () => {
    if (state.running) resizeCanvas();
  });

  // --- Main loop ---

  function loop() {
    if (!state.running) return;

    computeGrid(false);
    state.rainbowShift = (state.rainbowShift + 0.4) % 360;

    const gridData = sampleVideoGrid();

    if (state.mode === 'ascii') {
      renderAscii(gridData);
    } else if (state.mode === 'edge') {
      renderEdge(gridData);
    } else if (state.mode === 'rain') {
      renderRain(gridData, null);
    } else if (state.mode === 'silhouette') {
      const maskData = sampleMaskGrid();
      if (state.bgMaskData) {
        renderRain(gridData, maskData);
      } else {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);
      }
    }

    const now = performance.now();
    const dt = now - state.lastFrameTime;
    state.lastFrameTime = now;
    state.fpsAccum += dt;
    state.fpsFrames++;
    if (state.fpsAccum >= 500) {
      const fps = Math.round((state.fpsFrames * 1000) / state.fpsAccum);
      el.fps.textContent = fps + ' FPS';
      state.fpsAccum = 0;
      state.fpsFrames = 0;
    }

    state.rafId = requestAnimationFrame(loop);
  }

  // --- Event wiring ---

  el.startBtn.addEventListener('click', startCamera);
  el.stopBtn.addEventListener('click', stopCamera);
  el.calibrateBtn.addEventListener('click', calibrateBackground);

  el.modeButtons.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.mode = btn.dataset.mode;
    [...el.modeButtons.children].forEach((b) => b.classList.toggle('active', b === btn));
    updateSilhouetteHint();
  });

  el.colorTheme.addEventListener('change', () => {
    state.colorTheme = el.colorTheme.value;
  });

  el.highlightsToggle.addEventListener('change', () => {
    state.highlights = el.highlightsToggle.checked;
  });

  el.glowToggle.addEventListener('change', () => {
    state.glow = el.glowToggle.checked;
  });

  el.cellSizeInput.addEventListener('input', () => {
    state.cellSize = parseInt(el.cellSizeInput.value, 10);
    el.cellSizeValue.textContent = state.cellSize;
  });

  el.rainSpeedInput.addEventListener('input', () => {
    state.rainSpeed = parseFloat(el.rainSpeedInput.value);
    el.rainSpeedValue.textContent = state.rainSpeed.toFixed(1);
  });

  el.rainDensityInput.addEventListener('input', () => {
    state.rainDensity = parseInt(el.rainDensityInput.value, 10);
    el.rainDensityValue.textContent = state.rainDensity;
  });

  el.sensitivityInput.addEventListener('input', () => {
    state.sensitivity = parseInt(el.sensitivityInput.value, 10);
    el.sensitivityValue.textContent = state.sensitivity;
  });

  el.mirrorToggle.addEventListener('change', () => {
    state.mirror = el.mirrorToggle.checked;
  });

  el.cameraSelect.addEventListener('change', () => {
    switchCamera(el.cameraSelect.value);
  });

  el.captureBtn.addEventListener('click', capturePhoto);
  el.captureBtn2.addEventListener('click', capturePhoto);
  el.recordBtn.addEventListener('click', toggleRecording);
  el.recordBtn2.addEventListener('click', toggleRecording);
  el.fullscreenBtn.addEventListener('click', toggleFullscreen);
  el.fullscreenBtn2.addEventListener('click', toggleFullscreen);

  el.tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === btn.dataset.tab));
  });

  window.addEventListener('resize', () => {
    if (state.running) resizeCanvas();
  });

  window.addEventListener('beforeunload', () => {
    if (state.stream) state.stream.getTracks().forEach((t) => t.stop());
  });
})();
