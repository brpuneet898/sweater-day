/* Director: engine + the story timeline.
   Dev tip: open  http://127.0.0.1:8000/#romance  (or #forest, #reveal, #lake, #ask, #checkout, #finale)
   to jump straight to a chapter after pressing Enter. */
(function () {
  const $ = K.$;
  K.mouse = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => { K.mouse.x = e.clientX / innerWidth * 2 - 1; K.mouse.y = -(e.clientY / innerHeight * 2 - 1); });

  /* ---------------- engine ---------------- */
  const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const eng = { renderer, aspect: innerWidth / innerHeight };
  let current = null, curName = '', t = 0, onTick = null, paused = false;

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false); eng.aspect = innerWidth / innerHeight;
    if (current) { current.camera.aspect = eng.aspect; current.camera.updateProjectionMatrix(); }
  }
  window.addEventListener('resize', resize); resize();

  function disposeScene(s) {
    s.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
  }
  function setScene(name) {
    if (current) disposeScene(current);
    current = K.scenes[name](eng); curName = name; t = 0;
    current.camera.aspect = eng.aspect; current.camera.updateProjectionMatrix();
    current.update(0, 0.016);
  }

  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!current || paused) return;
    t += dt;
    current.update(t, dt);
    renderer.render(current.scene, current.camera);
    if (onTick) onTick(t);
  });

  /* ---------------- story helpers ---------------- */
  let story = null;
  const MOODS = { welcome: 'welcome', forest: 'forest', romance: 'romance', lake: 'lake', finale: 'finale' };

  /** a timed 3D chapter with subtitles */
  function playChapter(name, cfg, mood) {
    return new Promise(async (resolve) => {
      await K.ui.fade(true);
      setScene(name); K.audio.setMood(mood || name);
      if (K.seek) { t = K.seek; K.seek = 0; }   // dev: #romance@150 jumps 150s into the chapter
      K.ui.caption('');
      await K.ui.fade(false);
      K.ui.chapterTitle(cfg.title, 6500);
      let i = 0;
      onTick = async (tt) => {
        while (i < cfg.captions.length && tt >= cfg.captions[i].at) K.ui.caption(cfg.captions[i++].text);
        if (tt >= cfg.duration) {
          onTick = null; K.ui.caption('');
          resolve();
        }
      };
    });
  }
  async function backdrop(mood) { await K.ui.fade(true); setScene('welcome'); K.audio.setMood(mood); await K.ui.fade(false); }

  /* ---------------- the show ---------------- */
  const ORDER = ['forest', 'romance', 'reveal', 'lake', 'ask', 'checkout', 'finale'];

  async function run() {
    try { story = await (await fetch('/api/story')).json(); }
    catch (e) { document.querySelector('.welcome-box').insertAdjacentHTML('beforeend', '<p class="tiny">Please open this page through the server (see README).</p>'); return; }
    $('welcome-title').textContent = story.title; $('welcome-sub').textContent = story.subtitle;
    K.reveal.prepare();                       // build the pencil sketch in the background
    setScene('welcome'); K.audio.setMood('welcome');

    await new Promise((r) => { $('enter-btn').onclick = r; });
    K.audio.start();
    $('welcome').classList.add('out');
    await K.sleep(1000); $('welcome').classList.add('hidden');

    const hashParts = (location.hash || '').replace('#', '').split('@');
    const wanted = hashParts[0]; K.seek = parseFloat(hashParts[1]) || 0;
    let from = Math.max(0, ORDER.indexOf(wanted));
    const C = story.chapters;
    let orderRes = null;

    for (let i = from; i < ORDER.length; i++) {
      const ch = ORDER[i];
      if (ch === 'forest') await playChapter('forest', C.forest);
      else if (ch === 'romance') await playChapter('romance', C.romance);
      else if (ch === 'reveal') { await backdrop('reveal'); K.ui.chapterTitle(C.reveal.title, 5000); await K.reveal.run(C.reveal); }
      else if (ch === 'lake') await playChapter('lake', C.lake);
      else if (ch === 'ask') {
        await backdrop('reveal');
        await K.ui.ask(C.ask); await K.ui.great(C.great);
      }
      else if (ch === 'checkout') {
        if (curName !== 'welcome') await backdrop('reveal');
        orderRes = await K.ui.checkout(C.checkout, story.order);
        await K.ui.thanks(C.thanks, orderRes);
      }
      else if (ch === 'finale') await playChapter('finale', C.finale);
    }
    await K.ui.fade(true);
    $('end-card').classList.remove('hidden'); await K.ui.fade(false);
    $('fade').classList.remove('on');
    $('replay-btn').onclick = () => { location.hash = ''; location.reload(); };
  }

  /* ---------------- hud ---------------- */
  $('mute-btn').onclick = () => { K.audio.setMuted(!K.audio.muted); $('mute-btn').textContent = K.audio.muted ? '🔇' : '🔊'; };
  $('fs-btn').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { paused = document.hidden; });

  // wait for the web fonts so the 3D text sprites look right
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load("140px 'Great Vibes'"), document.fonts.load('500 16px Quicksand')]).catch(() => {}) : Promise.resolve()).then(run);
})();
