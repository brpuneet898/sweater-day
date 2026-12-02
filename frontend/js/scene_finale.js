/* Chapter V: a galaxy shaped like a heart, fireworks, and her portrait floating among the stars. */
K.scenes = K.scenes || {};

K.scenes.finale = function (eng) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07040f);
  const camera = new THREE.PerspectiveCamera(55, eng.aspect, 0.1, 800);
  scene.add(new THREE.AmbientLight(0xb8a8ff, 0.7));
  const l1 = new THREE.PointLight(0xff6fa0, 2.5, 80); l1.position.set(8, 6, 14); scene.add(l1);
  const l2 = new THREE.PointLight(0x78a0ff, 2, 80); l2.position.set(-10, -4, 12); scene.add(l2);
  scene.add(K.makeStars(1600, 350, 1.8));

  // ----- heart galaxy -----
  const HN = 11000, hp = new Float32Array(HN * 3), hc = new Float32Array(HN * 3), R = 7.2;
  const cA = new THREE.Color(0xff3d7f), cB = new THREE.Color(0xffd0e0), cC = new THREE.Color(0xffd98a), tmp = new THREE.Color();
  for (let i = 0; i < HN; i++) {
    const [x, y] = K.heartXY(Math.random() * Math.PI * 2);
    const s = i < HN * 0.22 ? K.rand(0.93, 1.0) : Math.pow(Math.random(), 0.45), th = 0.7 + 0.3 * s;
    hp[i * 3] = x * R * s * th; hp[i * 3 + 1] = y * R * s * th + 0.8;
    hp[i * 3 + 2] = (Math.random() - 0.5) * 3.6 * (1 - s * 0.5) * (0.4 + s);
    tmp.copy(cA).lerp(cB, Math.random() * s).lerp(cC, Math.random() < 0.08 ? 0.8 : 0);
    hc[i * 3] = tmp.r; hc[i * 3 + 1] = tmp.g; hc[i * 3 + 2] = tmp.b;
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  const heart = new THREE.Points(hg, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, map: K.glowTex('#ffffff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(heart);

  // ----- spiral galaxy behind -----
  const GN = 7000, gp = new Float32Array(GN * 3), gc = new Float32Array(GN * 3);
  for (let i = 0; i < GN; i++) {
    const r = Math.pow(Math.random(), 0.7) * 60, arm = (i % 3) * (Math.PI * 2 / 3), a = arm + r * 0.17 + Math.random() * 0.4;
    gp[i * 3] = Math.cos(a) * r + (Math.random() - 0.5) * 3; gp[i * 3 + 1] = (Math.random() - 0.5) * 2.5; gp[i * 3 + 2] = Math.sin(a) * r + (Math.random() - 0.5) * 3;
    tmp.setHSL(0.85 - r / 220 + Math.random() * 0.05, 0.8, 0.55 + Math.random() * 0.25);
    gc[i * 3] = tmp.r; gc[i * 3 + 1] = tmp.g; gc[i * 3 + 2] = tmp.b;
  }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const galaxy = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.45, vertexColors: true, map: K.glowTex('#ffffff'), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  galaxy.position.set(0, -14, -40); galaxy.rotation.x = 0.55; scene.add(galaxy);

  // ----- her portrait in a golden frame -----
  const frame = new THREE.Group();
  let tex;
  tex = new THREE.CanvasTexture(K.sketchCanvas || K.sketchFallback(() => { tex.needsUpdate = true; }));
  const pw = 3.0, ph = pw * 408 / 254;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex }));
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.35, ph + 0.35), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  edge.position.z = -0.02;
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex('#ffb3cc'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  aura.scale.set(pw * 3.4, ph * 2.6, 1); aura.position.z = -0.1;
  frame.add(aura, edge, pic); frame.position.set(0, 0.8, 0.6); frame.scale.setScalar(0.001); scene.add(frame);

  // ----- snow-globe couple at the bottom -----
  const globe = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 28), new THREE.MeshStandardMaterial({ color: 0xe9f0ff, roughness: 1 }));
  globe.add(disc);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4, tr = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 7), new THREE.MeshStandardMaterial({ color: 0x17382f, flatShading: true }));
    c1.position.y = 0.9; tr.add(c1); tr.position.set(Math.cos(a) * 1.9, 0.2, Math.sin(a) * 1.9); tr.scale.setScalar(0.8 + (i % 2) * 0.4); globe.add(tr);
  }
  const gGirl = K.makePerson({ height: 0.8, coat: 0x1f5e56, pants: 0x14141c, longHair: true, scarf: 0x1f5e56, flare: true });
  const gBoy = K.makePerson({ height: 0.88, coat: 0x2c3e6b, pants: 0x1b2236, hat: 0xb83a4a, scarf: 0xb83a4a, hair: 0x2a1c14 });
  gGirl.group.position.set(-0.25, 0.2, 0); gBoy.group.position.set(0.25, 0.2, 0);
  gGirl.group.rotation.y = Math.PI / 2; gBoy.group.rotation.y = -Math.PI / 2;
  gGirl.pose('hug', 0); gBoy.pose('hug', 0);
  globe.add(gGirl.group, gBoy.group);
  globe.scale.setScalar(0.9); globe.position.set(8.2, -3.4, 6); scene.add(globe);

  // ----- text -----
  const title = K.textSprite('Kamnaa', { scale: 30 }); title.position.set(0, 10.5, 0); title.material.opacity = 0; scene.add(title);
  const happy = K.textSprite('Happy Sweater Day, my love', { scale: 28, font: "110px 'Great Vibes', cursive", glow: '#ffd98a' });
  happy.position.set(0, -5.6, 6); happy.material.opacity = 0; scene.add(happy);

  // ----- fireworks -----
  const FW = [];
  for (let b = 0; b < 7; b++) {
    const n = 150, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: 0.9, map: K.glowTex('#ffffff'), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; scene.add(pts);
    FW.push({ n, pos, vel, g, mat, age: 99 });
  }
  let nextFW = 8;
  const launch = (fw) => {
    const cx = K.rand(-26, 26), cy = K.rand(6, 20), cz = K.rand(-28, -8);
    fw.age = 0; fw.mat.color.setHSL(Math.random(), 0.85, 0.65);
    for (let i = 0; i < fw.n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.28, s = Math.sqrt(1 - u * u), sp = K.rand(4, 9);
      fw.pos[i * 3] = cx; fw.pos[i * 3 + 1] = cy; fw.pos[i * 3 + 2] = cz;
      fw.vel[i * 3] = Math.cos(a) * s * sp; fw.vel[i * 3 + 1] = u * sp; fw.vel[i * 3 + 2] = Math.sin(a) * s * sp;
    }
  };

  const snow = K.makeSnow({ count: 900, w: 50, h: 28, d: 50, speed: 0.5, size: 0.25 }); scene.add(snow);
  const hearts = K.makeHeartBurst(40); hearts.position.set(8.2, -3.4, 6); scene.add(hearts);
  const camPos = new THREE.Vector3(); let boot = false;

  return {
    scene, camera,
    update(t, dt) {
      const appear = K.ramp(t, 2, 14);
      heart.scale.setScalar(appear * (1 + Math.pow(Math.max(0, Math.sin(t * 2.3)), 10) * 0.05));
      heart.rotation.y = Math.sin(t * 0.22) * 0.32;
      galaxy.rotation.y = t * 0.025;
      frame.scale.setScalar(K.ramp(t, 20, 36) * (1 + Math.sin(t * 1.1) * 0.015));
      frame.position.y = 0.8 + Math.sin(t * 0.7) * 0.15;
      frame.rotation.y = heart.rotation.y * 0.35;
      title.material.opacity = K.ramp(t, 8, 18) * (1 - K.ramp(t, 95, 108) * 0.35);
      title.position.y = 10.8 + Math.sin(t * 0.6) * 0.3;
      happy.material.opacity = K.ramp(t, 112, 124);
      globe.rotation.y = t * 0.35;
      globe.position.y = -3.4 + Math.sin(t * 0.8) * 0.15;
      gGirl.group.position.y = gBoy.group.position.y = 0.2;

      // fireworks
      if (t > nextFW) { const f = FW.find((x) => x.age > 3.2); if (f) launch(f); nextFW = t + K.rand(1.2, 3.2) * (t > 60 ? 0.6 : 1); }
      FW.forEach((fw) => {
        if (fw.age > 3.2) { fw.mat.opacity = 0; return; }
        fw.age += dt;
        for (let i = 0; i < fw.n; i++) {
          fw.pos[i * 3] += fw.vel[i * 3] * dt; fw.pos[i * 3 + 1] += fw.vel[i * 3 + 1] * dt; fw.pos[i * 3 + 2] += fw.vel[i * 3 + 2] * dt;
          fw.vel[i * 3] *= 0.985; fw.vel[i * 3 + 1] = fw.vel[i * 3 + 1] * 0.985 - 2.4 * dt; fw.vel[i * 3 + 2] *= 0.985;
        }
        fw.g.attributes.position.needsUpdate = true;
        fw.mat.opacity = Math.max(0, 1 - fw.age / 3.2);
      });

      hearts.userData.rate = K.ramp(t, 30, 50) * 2.5;
      hearts.userData.update(t, dt, camera);

      // camera: slow, gentle orbit that finishes close to her portrait
      const k = K.ramp(t, 0, 150);
      const theta = Math.sin(t * 0.08) * 0.6 + k * 0.3;
      const r = K.lerp(30, 17, K.ramp(t, 0, 45)) - K.ramp(t, 120, 150) * 4;
      camPos.set(Math.sin(theta) * r, K.lerp(5, 0.5, K.ramp(t, 0, 60)) + Math.sin(t * 0.2), Math.cos(theta) * r);
      if (!boot) { camera.position.copy(camPos); boot = true; }
      camera.position.lerp(camPos, 1 - Math.pow(0.05, dt));
      camera.lookAt(0, K.lerp(1, -1.5, K.ramp(t, 100, 130)), 0);
      snow.userData.update(dt, t, camera.position.x, camera.position.y, camera.position.z, 0.1);
    }
  };
};

/** if the sketch has not been generated, just use the photo */
K.sketchFallback = function (done) {
  const c = document.createElement('canvas'); c.width = 254; c.height = 408;
  const img = new Image(); img.src = '/img/kamnaa.jpg';
  img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, 254, 408); if (done) done(); };
  return c;
};
