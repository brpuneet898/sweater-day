/* Chapter III activity:
   1) rub away a frosted white patch to uncover the sweater photo
   2) a pencil sketch of her smiling face draws itself (generated from her photo in the browser) */
K.reveal = (function () {
  /* ------------------ pencil sketch generator ------------------ */
  function boxBlur(src, W, H, r) {
    const tmp = new Float32Array(W * H), out = new Float32Array(W * H), w = 2 * r + 1;
    for (let y = 0; y < H; y++) {
      let acc = 0; const row = y * W;
      for (let x = -r; x <= r; x++) acc += src[row + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) {
        tmp[row + x] = acc / w;
        acc += src[row + Math.min(W - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) {
        out[y * W + x] = acc / w;
        acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x];
      }
    }
    return out;
  }

  function buildSketch(img) {
    const S = 2, W = img.naturalWidth * S, H = img.naturalHeight * S;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, n = W * H;
    let gray = new Float32Array(n), inv = new Float32Array(n);
    for (let i = 0; i < n; i++) { gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; inv[i] = 255 - gray[i]; }
    let bl = boxBlur(inv, W, H, 8); bl = boxBlur(bl, W, H, 8);
    const dark = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let v = Math.min(255, (gray[i] * 255) / (255 - bl[i] + 1)) / 255;     // colour-dodge = pencil lines
      v = Math.pow(v, 2.4);                                                  // deepen the lines
      // keep a whisper of the original shading so the face has soft volume
      const shade = (1 - gray[i] / 255) * 0.35;
      dark[i] = Math.min(255, Math.round(255 * Math.min(1, (1 - v) * 1.05 + shade * 0.5)));
    }
    return { W, H, dark };
  }

  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

  let sketchData = null;
  async function prepare() {
    if (sketchData) return sketchData;
    try { sketchData = buildSketch(await loadImg('/img/kamnaa.jpg')); } catch (e) { console.warn('sketch failed', e); }
    return sketchData;
  }

  /* ------------------ stage 1: frost ------------------ */
  function runFrost(stageEl, cfg, hintEl) {
    return new Promise((resolve) => {
      const cv = K.$('frost'), dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = stageEl.clientWidth, h = stageEl.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      const g = cv.getContext('2d'); g.scale(dpr, dpr);
      // frosted white patch
      const grd = g.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.5, '#eef4ff'); grd.addColorStop(1, '#fbfdff');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { // frost speckles
        g.fillStyle = `rgba(${170 + Math.random() * 60},${200 + Math.random() * 50},255,${Math.random() * 0.35})`;
        const s = Math.random() * 3 + 0.5; g.fillRect(Math.random() * w, Math.random() * h, s, s);
      }
      g.fillStyle = 'rgba(120,150,200,.55)'; g.textAlign = 'center';
      g.font = `600 ${Math.round(w / 17)}px Quicksand, sans-serif`; g.fillText('rub here  ❄', w / 2, h / 2);
      g.globalCompositeOperation = 'destination-out';

      const GX = 36, GY = 28, grid = new Uint8Array(GX * GY); let covered = 0, last = null, down = false, done = false, rubbed = 0;
      const radius = Math.max(26, w / 12);
      const mark = (x, y) => {
        const x0 = Math.floor((x - radius * 0.7) / w * GX), x1 = Math.floor((x + radius * 0.7) / w * GX);
        const y0 = Math.floor((y - radius * 0.7) / h * GY), y1 = Math.floor((y + radius * 0.7) / h * GY);
        for (let j = Math.max(0, y0); j <= Math.min(GY - 1, y1); j++) for (let i = Math.max(0, x0); i <= Math.min(GX - 1, x1); i++)
          if (!grid[j * GX + i]) { grid[j * GX + i] = 1; covered++; }
      };
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (w / r.width), (e.clientY - r.top) * (h / r.height)]; };
      const stroke = (x, y) => {
        g.lineCap = g.lineJoin = 'round'; g.lineWidth = radius * 2;
        g.beginPath(); if (last) g.moveTo(last[0], last[1]); else g.moveTo(x, y); g.lineTo(x + 0.01, y); g.stroke();
        const dx = last ? x - last[0] : 0, dy = last ? y - last[1] : 0; rubbed += Math.hypot(dx, dy);
        mark(x, y); last = [x, y];
        if (rubbed > 90) { K.audio.blip(); rubbed = 0; }
        if (!done && covered / (GX * GY) > 0.62) finish();
      };
      const finish = () => {
        done = true; cv.style.transition = 'opacity 1.6s'; cv.style.opacity = 0; cv.style.pointerEvents = 'none';
        K.audio.chime(); hintEl.textContent = '';
        cleanup(); setTimeout(resolve, 1700);
      };
      const onDown = (e) => { down = true; last = null; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); stroke(x, y); };
      const onMove = (e) => { if (!down) return; const [x, y] = pos(e); stroke(x, y); };
      const onUp = () => { down = false; last = null; };
      cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      const nudge = setTimeout(() => { if (!done) hintEl.textContent = cfg.keep; }, 25000);
      const auto = setTimeout(() => { if (!done) finish(); }, 120000);   // never leave her stuck
      function cleanup() { clearTimeout(nudge); clearTimeout(auto); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); }
    });
  }

  /* ------------------ stage 2: the sketch draws itself ------------------ */
  function runSketch(data, ms) {
    return new Promise((resolve) => {
      const cv = K.$('sketch'); cv.width = data.W; cv.height = data.H;
      const g = cv.getContext('2d'), W = data.W, H = data.H, n = W * H;
      const img = g.createImageData(W, H), u32 = new Uint32Array(img.data.buffer);
      // pencil colour (little-endian ABGR) – a soft graphite brown
      const ink = (46 << 0) | (36 << 8) | (52 << 16);
      // reveal order: starts at the face and spreads out in diagonal pencil sweeps
      const order = new Float32Array(n);
      const cx = W * 0.5, cy = H * 0.3, maxD = Math.hypot(W, H) * 0.7;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - cx) * 1.1, y - cy) / maxD;
        const hatch = 0.5 + 0.5 * Math.sin((x + y) * 0.09);
        order[y * W + x] = 0.55 * d + 0.28 * hatch + 0.17 * Math.random() * 0.6;
      }
      const t0 = performance.now();
      (function frame(now) {
        const p = K.clamp((now - t0) / ms, 0, 1.0), prog = p * 1.05;
        for (let i = 0; i < n; i++) {
          const a = K.clamp((prog - order[i] * 0.95) * 5, 0, 1);
          u32[i] = (Math.round(data.dark[i] * a) << 24) | ink;
        }
        g.putImageData(img, 0, 0);
        if (p < 1) return requestAnimationFrame(frame);
        // composite on paper for later use as a 3D texture
        const out = document.createElement('canvas'); out.width = W; out.height = H;
        const og = out.getContext('2d'); og.fillStyle = '#fbf3e6'; og.fillRect(0, 0, W, H); og.drawImage(cv, 0, 0);
        K.sketchCanvas = out;
        resolve();
      })(t0);
    });
  }

  /* ------------------ whole chapter ------------------ */
  async function run(cfg) {
    const root = K.$('reveal'), text = K.$('reveal-text'), hint = K.$('reveal-hint');
    const stage = K.$('reveal-stage'), sk = K.$('sketch-stage');
    const dataP = prepare();
    root.classList.remove('hidden', 'out'); stage.classList.remove('hidden'); sk.classList.add('hidden');
    stage.style.opacity = 1; text.style.opacity = 1; const fr = K.$('frost'); fr.style.opacity = 1; fr.style.pointerEvents = 'auto';
    text.textContent = cfg.intro; hint.textContent = '';
    await K.sleep(3500);
    hint.textContent = cfg.hint;
    await runFrost(stage, cfg, hint);
    text.textContent = cfg.done;
    await K.sleep(7500);
    // swap to sketch
    text.style.transition = 'opacity .8s'; text.style.opacity = 0; stage.style.transition = 'opacity .8s'; stage.style.opacity = 0;
    await K.sleep(900);
    stage.classList.add('hidden'); sk.classList.remove('hidden'); text.textContent = cfg.sketch_intro; text.style.opacity = 1;
    const data = await dataP;
    await K.sleep(2500);
    if (data) await runSketch(data, 16000); else { await K.sleep(4000); }
    text.textContent = cfg.sketch_done;
    K.audio.chime();
    await K.sleep(9000);
    root.classList.add('out'); await K.sleep(1000);
    root.classList.add('hidden');
  }

  return { run, prepare };
})();
