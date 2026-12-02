/* Shared helpers.  Everything hangs off window.K */
window.K = window.K || {};

K.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
K.lerp = (a, b, t) => a + (b - a) * t;
K.rand = (a, b) => a + Math.random() * (b - a);
K.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
/** smooth 0..1 ramp of x between a and b */
K.ramp = (x, a, b) => { const t = K.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
K.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
K.$ = (id) => document.getElementById(id);

/* soft round glow used for snow, fireflies, lanterns, sparks */
const _glowCache = {};
K.glowTex = function (color) {
  color = color || '#ffffff';
  if (_glowCache[color]) return _glowCache[color];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, '#ffffff');
  grd.addColorStop(0.18, color);
  grd.addColorStop(0.55, color + '55');
  grd.addColorStop(1, color + '00');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  _glowCache[color] = tex;
  return tex;
};

/** Falling snow that follows a centre point (usually the camera). */
K.makeSnow = function (opts) {
  const o = Object.assign({ count: 1800, w: 60, h: 30, d: 60, speed: 1.2, size: 0.28, opacity: 0.9, color: '#ffffff' }, opts);
  const pos = new Float32Array(o.count * 3);
  const spd = new Float32Array(o.count);
  const ph = new Float32Array(o.count);
  for (let i = 0; i < o.count; i++) {
    pos[i * 3] = K.rand(-o.w / 2, o.w / 2);
    pos[i * 3 + 1] = K.rand(0, o.h);
    pos[i * 3 + 2] = K.rand(-o.d / 2, o.d / 2);
    spd[i] = K.rand(0.5, 1.2) * o.speed;
    ph[i] = Math.random() * 6.28;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: o.size, map: K.glowTex(o.color), transparent: true, opacity: o.opacity,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.update = function (dt, t, cx, cy, cz, wind) {
    wind = wind || 0.25;
    const p = geo.attributes.position.array;
    for (let i = 0; i < o.count; i++) {
      let x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      y -= spd[i] * dt;
      x += (Math.sin(t * 0.7 + ph[i]) * 0.35 + wind) * dt;
      z += Math.cos(t * 0.5 + ph[i]) * 0.2 * dt;
      if (y < 0) y += o.h;
      if (x > o.w / 2) x -= o.w; else if (x < -o.w / 2) x += o.w;
      if (z > o.d / 2) z -= o.d; else if (z < -o.d / 2) z += o.d;
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
    pts.position.set(cx || 0, (cy || 0) - 2, cz || 0);
  };
  return pts;
};

/** Stars on a big sphere */
K.makeStars = function (n, radius, size) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * 6.283;
    const r = Math.sqrt(1 - u * u);
    const y = Math.abs(u) * 0.9 + 0.1; // keep mostly above horizon
    pos[i * 3] = Math.cos(th) * r * radius;
    pos[i * 3 + 1] = y * radius;
    pos[i * 3 + 2] = Math.sin(th) * r * radius;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    size: size || 1.6, map: K.glowTex('#cfe3ff'), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: false, fog: false
  });
  const s = new THREE.Points(geo, m); s.frustumCulled = false;
  return s;
};

/** Glowing drifting fireflies (or floating hearts-ish sparkles) */
K.makeFireflies = function (count, area, color, size) {
  const pos = new Float32Array(count * 3);
  const base = [];
  for (let i = 0; i < count; i++) {
    const x = K.rand(-area[0], area[0]), y = K.rand(0.3, area[1]), z = K.rand(-area[2], area[2]);
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    base.push([x, y, z, Math.random() * 6.28, K.rand(0.3, 1)]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: size || 0.5, map: K.glowTex(color || '#ffe27a'), transparent: true, opacity: 1,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.update = function (t) {
    const p = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const b = base[i];
      p[i * 3] = b[0] + Math.sin(t * 0.4 * b[4] + b[3]) * 1.3;
      p[i * 3 + 1] = b[1] + Math.sin(t * 0.6 * b[4] + b[3] * 2) * 0.5;
      p[i * 3 + 2] = b[2] + Math.cos(t * 0.35 * b[4] + b[3]) * 1.3;
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.65 + Math.sin(t * 2) * 0.25;
  };
  return pts;
};

/** Northern lights curtain */
K.makeAurora = function () {
  const geo = new THREE.PlaneGeometry(260, 60, 80, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { time: { value: 0 }, intensity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv; uniform float time;
      void main(){ vUv = uv; vec3 p = position;
        p.z += sin(p.x*0.045 + time*0.25)*18.0 + sin(p.x*0.11 - time*0.4)*5.0;
        p.y += sin(p.x*0.07 + time*0.5)*3.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float time; uniform float intensity;
      void main(){
        float band = sin(vUv.x*38.0 + time*0.7 + sin(vUv.x*9.0+time*0.3)*2.5)*0.5+0.5;
        band = 0.35 + 0.65*pow(band,1.6);
        float v = pow(vUv.y,1.2)*pow(1.0-vUv.y,2.2)*7.0;
        vec3 green = vec3(0.15,1.0,0.65), pink = vec3(1.0,0.35,0.75), gold = vec3(1.0,0.85,0.45);
        float m = clamp(vUv.x*0.6 + sin(time*0.15+vUv.y*2.0)*0.35 + 0.15, 0.0, 1.0);
        vec3 col = mix(green, pink, m); col = mix(col, gold, vUv.y*0.35);
        gl_FragColor = vec4(col, v*band*intensity*0.6);
      }`
  });
  const m = new THREE.Mesh(geo, mat);
  m.userData.update = (t, k) => { mat.uniforms.time.value = t; mat.uniforms.intensity.value = k; };
  m.frustumCulled = false;
  return m;
};

/** Text rendered onto a sprite */
K.textSprite = function (text, opts) {
  const o = Object.assign({ font: "140px 'Great Vibes', cursive", color: '#ffffff', glow: '#ff7aa8', w: 1024, h: 300, scale: 12 }, opts);
  const c = document.createElement('canvas'); c.width = o.w; c.height = o.h;
  const g = c.getContext('2d');
  g.font = o.font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = o.glow; g.shadowBlur = 40; g.fillStyle = o.color;
  g.fillText(text, o.w / 2, o.h / 2); g.fillText(text, o.w / 2, o.h / 2);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(o.scale, o.scale * o.h / o.w, 1);
  return sp;
};

/** Parametric heart, t in [0, 2PI]. Returns x,y roughly in [-1,1] */
K.heartXY = function (t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [x / 17, y / 17];
};

K.heartShape = function (s) {
  const sh = new THREE.Shape();
  for (let i = 0; i <= 80; i++) {
    const [x, y] = K.heartXY((i / 80) * Math.PI * 2);
    i === 0 ? sh.moveTo(x * s, y * s) : sh.lineTo(x * s, y * s);
  }
  return sh;
};

/** Small floating hearts that rise from a point. update(t,dt) in userData */
K.makeHeartBurst = function (count) {
  const shape = K.heartShape(0.5);
  const geo = new THREE.ShapeGeometry(shape);
  const group = new THREE.Group();
  const items = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(K.rand(0.93, 1.0), 0.9, K.rand(0.6, 0.78)), transparent: true, opacity: 0,
      side: THREE.DoubleSide, depthWrite: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(0);
    group.add(m);
    items.push({ m, life: -1, vx: 0, vy: 0, vz: 0, s: 1 });
  }
  group.userData.rate = 0; // hearts per second
  let acc = 0;
  group.userData.update = function (t, dt, cam) {
    acc += group.userData.rate * dt;
    while (acc >= 1) {
      acc -= 1;
      const it = items.find((x) => x.life < 0);
      if (!it) break;
      it.life = 0; it.dur = K.rand(3, 5.5); it.s = K.rand(0.15, 0.45);
      it.m.position.set(K.rand(-1.5, 1.5), K.rand(1.5, 2.2), K.rand(-1.2, 1.2));
      it.vx = K.rand(-0.15, 0.15); it.vy = K.rand(0.5, 1.1); it.vz = K.rand(-0.1, 0.1);
    }
    items.forEach((it) => {
      if (it.life < 0) return;
      it.life += dt;
      const k = it.life / it.dur;
      if (k >= 1) { it.life = -1; it.m.material.opacity = 0; it.m.scale.setScalar(0); return; }
      it.m.position.x += (it.vx + Math.sin(it.life * 2 + it.s * 9) * 0.2) * dt;
      it.m.position.y += it.vy * dt; it.m.position.z += it.vz * dt;
      it.m.scale.setScalar(it.s * Math.min(1, k * 6));
      it.m.material.opacity = Math.sin(Math.PI * Math.min(1, k)) * 0.9;
      if (cam) it.m.quaternion.copy(cam.quaternion);
    });
  };
  return group;
};

/** Cheap pseudo-noise for terrain */
K.noise2 = function (x, z) {
  return Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.5 + Math.sin(x * 0.07 + z * 0.11) * 0.8 + Math.sin(z * 0.43 + x * 0.31) * 0.15;
};
