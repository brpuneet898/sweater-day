/* All the 2D interface bits: captions, the "No" button that runs away, checkout, thank-you, confetti */
K.ui = (function () {
  const $ = K.$;
  const inr = (n) => '₹' + n.toLocaleString('en-IN');
  let capTimer = null;

  function caption(text) {
    const el = $('caption-text');
    el.classList.remove('show'); clearTimeout(capTimer);
    if (!text) return;
    capTimer = setTimeout(() => { el.textContent = text; el.classList.add('show'); }, 1300);
  }
  function chapterTitle(text, ms) {
    const el = $('chapter-title'); el.textContent = text; el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), ms || 6000);
  }
  async function fade(on) { $('fade').classList.toggle('on', on); await K.sleep(1700); }
  const show = (id) => { const e = $(id); e.classList.remove('hidden', 'out'); };
  const hide = async (id) => { const e = $(id); e.classList.add('out'); await K.sleep(1000); e.classList.add('hidden'); };

  /* ---------- the question, with a very shy "No" ---------- */
  function ask(cfg) {
    return new Promise(async (resolve) => {
      const l1 = $('ask-l1'), l2 = $('ask-l2'), yes = $('yes-btn'), no = $('no-btn'), taunt = $('taunt');
      l1.textContent = cfg.line1; l2.textContent = cfg.line2; yes.textContent = cfg.yes; no.textContent = cfg.no;
      l1.classList.remove('show'); l2.classList.remove('show'); yes.style.visibility = 'hidden'; taunt.textContent = '';
      no.classList.add('hidden');
      show('ask');
      await K.sleep(800); l1.classList.add('show');
      await K.sleep(3200); l2.classList.add('show');
      await K.sleep(3000); yes.style.visibility = 'visible'; no.classList.remove('hidden');

      // place "No" next to "Yes"
      const yr = yes.getBoundingClientRect();
      const nw = no.offsetWidth, nh = no.offsetHeight;
      let x = yr.right + 40, y = yr.top + (yr.height - nh) / 2, vx = 0, vy = 0;
      const mouse = { x: -9999, y: -9999 };
      let running = true, last = performance.now(), tauntAt = 0, tauntN = 0;
      const R = 190;
      const W = () => window.innerWidth, H = () => window.innerHeight;
      const saying = () => {
        const now = performance.now(); if (now - tauntAt < 1400) return; tauntAt = now;
        taunt.textContent = cfg.taunts[tauntN++ % cfg.taunts.length]; K.audio.blip();
      };
      const teleport = () => {   // jump somewhere far from the pointer
        let best = null, bd = -1;
        for (let i = 0; i < 24; i++) {
          const cx = K.rand(20, W() - nw - 20), cy = K.rand(20, H() - nh - 20), d = Math.hypot(cx - mouse.x, cy - mouse.y);
          if (d > bd) { bd = d; best = [cx, cy]; }
        }
        x = best[0]; y = best[1]; vx = vy = 0; saying();
      };
      const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerdown', onMove);
      no.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onMove(e); teleport(); });
      no.addEventListener('pointerenter', (e) => { onMove(e); teleport(); });
      no.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); teleport(); });
      no.addEventListener('keydown', (e) => { e.preventDefault(); teleport(); });
      no.addEventListener('focus', () => { no.blur(); teleport(); });

      (function loop(now) {
        if (!running) return;
        const dt = Math.min(0.04, (now - last) / 1000); last = now;
        const cx = x + nw / 2, cy = y + nh / 2, dx = cx - mouse.x, dy = cy - mouse.y, d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          const sp = 700 + 1100 * (1 - d / R);
          vx += (dx / d) * sp * dt * 9; vy += (dy / d) * sp * dt * 9;
          const m = Math.hypot(vx, vy); if (m > 1700) { vx *= 1700 / m; vy *= 1700 / m; }
          saying();
        } else { vx *= 0.94; vy *= 0.94; vx += Math.sin(now / 700) * 18 * dt; vy += Math.cos(now / 900) * 18 * dt; }
        x += vx * dt; y += vy * dt;
        // walls: if she corners it, it teleports away
        const pad = 8;
        if (x < pad || x > W() - nw - pad || y < pad || y > H() - nh - pad) {
          x = K.clamp(x, pad, W() - nw - pad); y = K.clamp(y, pad, H() - nh - pad);
          if (d < R * 1.3) teleport(); else { vx *= -0.6; vy *= -0.6; }
        }
        no.style.left = x + 'px'; no.style.top = y + 'px';
        no.style.transform = `rotate(${K.clamp(vx * 0.02, -25, 25)}deg)`;
        requestAnimationFrame(loop);
      })(performance.now());

      yes.onclick = async () => {
        running = false; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onMove);
        K.audio.chime(); no.classList.add('hidden'); resolve();
      };
    });
  }

  async function great(text) {
    $('great-text').textContent = text;
    await hide('ask'); show('great'); confetti(3500); await K.sleep(3800); await hide('great');
  }

  /* ---------- checkout ---------- */
  function checkout(cfg, order) {
    return new Promise(async (resolve) => {
      $('co-title').textContent = cfg.title; $('co-product').textContent = cfg.product; $('co-variant').textContent = cfg.variant;
      $('co-price').textContent = inr(cfg.price); $('co-price-now').textContent = inr(cfg.price);
      $('co-sub').textContent = inr(cfg.price); $('co-total').textContent = inr(cfg.price);
      $('co-address').textContent = cfg.address; $('co-payment').textContent = cfg.payment;
      const inp = $('coupon-input'), btn = $('coupon-btn'), place = $('place-btn');
      inp.value = ''; $('coupon-msg').textContent = ''; $('co-free').classList.add('hidden'); $('co-disc-row').classList.add('hidden');
      $('co-price').classList.remove('on'); place.disabled = true; btn.disabled = false;
      show('checkout');

      btn.onclick = async () => {
        btn.disabled = true;
        for (const ch of cfg.coupon_code) { inp.value += ch; K.audio.blip(); await K.sleep(75); }
        await K.sleep(500);
        $('coupon-msg').textContent = '✓ Coupon applied: 100% off';
        $('co-disc-row').classList.remove('hidden'); $('co-disc').textContent = '− ' + inr(cfg.price);
        $('co-price').classList.add('on');
        // count the total down to zero
        const t0 = performance.now();
        await new Promise((r) => (function tick(now) {
          const k = K.clamp((now - t0) / 1600, 0, 1), v = Math.round(cfg.price * (1 - k));
          $('co-total').textContent = inr(v); $('co-price-now').textContent = inr(v);
          k < 1 ? requestAnimationFrame(tick) : r();
        })(t0));
        K.audio.chime();
        const fb = $('co-free'); fb.textContent = cfg.free_text; fb.classList.remove('hidden');
        place.disabled = false; confetti(1800);
      };
      place.onclick = async () => {
        place.disabled = true; place.textContent = 'Placing order...';
        let res = null;
        try {
          const r = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Kamnaa', coupon: cfg.coupon_code }) });
          res = await r.json();
        } catch (e) { res = { id: 'KMN-000001', delivery: order.delivery_text }; }
        await K.sleep(900); K.audio.chime();
        await hide('checkout'); resolve(res);
      };
    });
  }

  async function thanks(cfg, res) {
    $('thanks-title').textContent = cfg.title; $('thanks-order').textContent = 'Order ' + res.id + ' confirmed';
    $('thanks-sub').textContent = res.delivery || cfg.sub; $('thanks-note').textContent = cfg.note;
    show('thanks'); confetti(7000); K.audio.chime();
    await K.sleep(14000); await hide('thanks');
  }

  /* ---------- confetti of hearts ---------- */
  function confetti(ms) {
    const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
    const g = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#ff7aa8', '#ffd9a0', '#ffffff', '#7fe3d0', '#ff5d8f'];
    const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * cv.width, y: -Math.random() * cv.height * 0.6, vy: K.rand(80, 240), vx: K.rand(-40, 40), s: K.rand(8, 20), c: K.pick(cols), r: Math.random() * 6, vr: K.rand(-3, 3), h: Math.random() < 0.5 }));
    const t0 = performance.now(); let last = t0;
    (function f(now) {
      const dt = (now - last) / 1000; last = now; g.clearRect(0, 0, cv.width, cv.height);
      const fadeOut = K.clamp(1 - (now - t0 - ms) / 1200, 0, 1);
      ps.forEach((p) => {
        p.y += p.vy * dt; p.x += p.vx * dt + Math.sin(now / 400 + p.r) * 0.6; p.r += p.vr * dt;
        if (p.y > cv.height + 30 && now - t0 < ms) { p.y = -20; p.x = Math.random() * cv.width; }
        g.save(); g.globalAlpha = fadeOut; g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
        if (p.h) { g.font = p.s * 1.6 + 'px serif'; g.fillText('♥', -p.s / 2, p.s / 2); } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        g.restore();
      });
      if (now - t0 < ms + 1200) requestAnimationFrame(f); else cv.remove();
    })(t0);
  }

  return { caption, chapterTitle, fade, ask, great, checkout, thanks, confetti, show, hide };
})();
