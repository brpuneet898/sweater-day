/* Chapter II: a clearing with a campfire, aurora, a slow dance, and the sweater gift. */
K.scenes = K.scenes || {};

K.makeSweaterMesh = function () {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x1f5e56, emissive: 0x0d3a34, roughness: 1, flatShading: true });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.46, 10), mat);
  const slL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.42, 8), mat);
  slL.position.set(0.3, 0.1, 0); slL.rotation.z = -0.9;
  const slR = slL.clone(); slR.position.x = -0.3; slR.rotation.z = 0.9;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.045, 8, 14), mat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.25;
  g.add(body, slL, slR, collar);
  return g;
};

/** Crackling flames made of glowing particles */
K.makeFire = function () {
  const g = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x3b2619, roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.1, 6), logMat);
    l.rotation.z = Math.PI / 2 - 0.25; l.rotation.y = (i / 5) * Math.PI * 2; l.position.y = 0.12;
    const hold = new THREE.Group(); hold.rotation.y = (i / 5) * Math.PI * 2; l.rotation.y = 0; l.position.set(0.35, 0.14, 0);
    hold.add(l); g.add(hold);
  }
  const systems = [{ color: '#ff7a1c', size: 1.1, n: 90, h: 1.6 }, { color: '#ffd37a', size: 0.6, n: 70, h: 1.1 }, { color: '#ff9a40', size: 0.16, n: 40, h: 4.5 }].map((s) => {
    const pos = new Float32Array(s.n * 3), life = new Float32Array(s.n);
    for (let i = 0; i < s.n; i++) life[i] = Math.random();
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: s.size, map: K.glowTex(s.color), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; g.add(pts); return { s, pos, life, geo };
  });
  const light = new THREE.PointLight(0xff8a3a, 3, 26, 1.6); light.position.y = 0.9; g.add(light);
  g.userData.update = function (t, dt) {
    systems.forEach(({ s, pos, life, geo }) => {
      for (let i = 0; i < s.n; i++) {
        life[i] += dt * (0.5 + (i % 5) * 0.12);
        if (life[i] > 1) { life[i] = 0; }
        const k = life[i], a = (i * 2.399) % 6.28, r = (1 - k) * 0.38 * Math.random();
        pos[i * 3] = Math.cos(a) * r + Math.sin(t * 3 + i) * 0.04 * k;
        pos[i * 3 + 1] = 0.2 + k * s.h;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      geo.attributes.position.needsUpdate = true;
    });
    light.intensity = 3 + Math.sin(t * 13) * 0.4 + Math.sin(t * 29) * 0.3 + Math.random() * 0.3;
  };
  return g;
};

K.clearingH = (x, z) => K.noise2(x, z) * 0.5 * K.ramp(Math.hypot(x, z + 2), 9, 16);

K.scenes.romance = function (eng) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1230);
  scene.fog = new THREE.FogExp2(0x101c40, 0.028);
  const camera = new THREE.PerspectiveCamera(52, eng.aspect, 0.1, 600);

  scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x1d2640, 0.55));
  scene.add(K.makeGround(200, 100, K.clearingH, 0, 0));
  scene.add(K.makeTrees({ count: 430, xr: [-60, 60], zr: [-70, 40], keep: (x, z) => Math.hypot(x, z + 1) > 11, heightFn: K.clearingH }));
  const sky = K.makeSky(); scene.add(sky);
  const aurora = K.makeAurora(); aurora.position.set(0, 52, -140); scene.add(aurora);
  const aurora2 = K.makeAurora(); aurora2.position.set(-120, 50, -40); aurora2.rotation.y = Math.PI / 2.4; aurora2.scale.set(0.8, 0.8, 1); scene.add(aurora2);

  const fire = K.makeFire(); fire.position.set(0, 0, -1.6); scene.add(fire);
  const snow = K.makeSnow({ count: 1800, w: 40, h: 20, d: 40, speed: 0.8, size: 0.26 }); scene.add(snow);
  const flies = K.makeFireflies(70, [8, 3.5, 8], '#ffe27a', 0.45); flies.position.set(0, 0, 0); flies.visible = false; scene.add(flies);
  const hearts = K.makeHeartBurst(40); scene.add(hearts);

  const girl = K.makePerson({ height: 0.95, coat: 0x16161c, pants: 0x14141c, longHair: true, scarf: 0xe8d9c4, flare: true });
  const boy = K.makePerson({ height: 1.04, coat: 0x2c3e6b, pants: 0x1b2236, hat: 0xb83a4a, scarf: 0xb83a4a, hair: 0x2a1c14 });
  scene.add(girl.group, boy.group);

  const box = K.makeGiftBox(); box.scale.setScalar(1.1); box.visible = false; scene.add(box);
  const sweater = K.makeSweaterMesh(); sweater.visible = false; scene.add(sweater);
  const gift = new THREE.PointLight(0xffe0a0, 0, 8, 2); scene.add(gift);
  const C = new THREE.Vector3(0, 0, 0.8);
  const camPos = new THREE.Vector3(), target = new THREE.Vector3();
  let boot = false, phiEnd = 0, wearing = false, burst = 0;
  const v = new THREE.Vector3();

  const handPos = (p, out, reach) => {
    const a = p.group.rotation.y;
    return out.set(p.group.position.x + Math.sin(a) * reach, p.group.position.y + 1.12 * p.inner.scale.y, p.group.position.z + Math.cos(a) * reach);
  };

  return {
    scene, camera,
    update(t, dt) {
      girl.inner.position.y = 0; boy.inner.position.y = 0;
      // ---------- blocking ----------
      let phi = 0, R = 0.6;
      if (t < 42) {
        const z = K.lerp(17, C.z, K.ramp(t, 0, 42));
        boy.group.position.set(-0.65, 0, z); girl.group.position.set(0.65, 0, z);
        boy.group.rotation.y = girl.group.rotation.y = Math.PI;
        boy.walk(t, 0.55); girl.walk(t + 1, 0.55);
        if (t < 40) girl.pose('cold', t);
        else { girl.armL.rotation.x = girl.armR.rotation.x = 0; }
        boy.armR.rotation.set(0, 0, -0.1);
      } else {
        // dance angle eases in at 60 and keeps its final value after 115
        const dk = K.ramp(t, 60, 70) * (t - 60) * 0.34;
        phi = t < 115 ? Math.max(0, dk) : 55 * 0.34;
        R = t < 60 ? 0.65 : (t < 115 ? K.lerp(0.65, 0.43, K.ramp(t, 60, 72)) : K.lerp(0.43, 0.75, K.ramp(t, 115, 125)));
        if (t >= 190) R = K.lerp(0.75, 0.3, K.ramp(t, 188, 196));
        const cp = Math.cos(phi), sp = Math.sin(phi);
        boy.group.position.set(C.x - R * cp, 0, C.z - R * sp);
        girl.group.position.set(C.x + R * cp, 0, C.z + R * sp);
        // turning to face each other from t=42..58
        const turn = K.ramp(t, 42, 58);
        const bFace = Math.atan2(cp, sp), gFace = Math.atan2(-cp, -sp);
        const lerpAng = (a, b, k) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
        boy.group.rotation.y = lerpAng(Math.PI, bFace, turn);
        girl.group.rotation.y = lerpAng(Math.PI, gFace, turn);
        if (t < 42 + 6) { boy.walk(t, 0.55 * (1 - turn)); girl.walk(t, 0.55 * (1 - turn)); }
        else { boy.pose('idle', t); girl.pose('idle', t + 1); }
        boy.armR.rotation.z = -0.08; boy.armL.rotation.z = 0.08;

        if (t < 60) { // warming by the fire
          if (t < 52) { girl.pose('cold', t); girl.inner.rotation.z *= 1 - K.ramp(t, 44, 52); }
          else { girl.armL.rotation.set(-1.2, 0, -0.1); girl.armR.rotation.set(-1.2, 0, 0.1); }
        } else if (t < 115) { // slow dance, holding hands
          const s = Math.sin(t * 1.6) * 0.04;
          [boy, girl].forEach((p) => { p.armL.rotation.set(-0.85, 0.15, 0); p.armR.rotation.set(-0.85, -0.15, 0); p.inner.rotation.z = s; p.inner.position.y = Math.abs(s) * 0.4; });
          boy.head.rotation.set(0.1, 0, 0); girl.head.rotation.set(-0.05, 0, 0);
        } else if (t < 130) { // boy hides something
          boy.armL.rotation.set(0.5, 0, 0.1); boy.armR.rotation.set(0.5, 0, -0.1);
          girl.armL.rotation.set(-1.0, 0, -0.5); girl.armR.rotation.set(-1.0, 0, 0.5);
        } else if (t < 176) { // the gift
          const give = K.ramp(t, 130, 138);
          boy.armL.rotation.set(K.lerp(0.5, -1.35, give), 0, 0.1 - 0.1 * give); boy.armR.rotation.set(K.lerp(0.5, -1.35, give), 0, -0.1 + 0.1 * give);
          const open = K.ramp(t, 150, 156);
          girl.armL.rotation.set(K.lerp(-1.0, -1.3, K.ramp(t, 140, 150)), 0, K.lerp(-0.5, -0.1, open));
          girl.armR.rotation.set(K.lerp(-1.0, -1.3, K.ramp(t, 140, 150)), 0, K.lerp(0.5, 0.1, open));
          if (t > 150 && t < 170) girl.head.rotation.x = 0.35 * K.ramp(t, 150, 156);
        } else if (t < 190) { // joy!
          const jump = Math.abs(Math.sin((t - 176) * 5)) * 0.22 * (1 - K.ramp(t, 184, 190));
          girl.pose('cheer', t); girl.inner.position.y = jump; girl.head.rotation.x = -0.1;
          boy.armL.rotation.set(-0.3, 0, 0.9 + Math.sin(t * 6) * 0.2); boy.armR.rotation.set(-0.3, 0, -0.9 - Math.sin(t * 6) * 0.2);
        } else { // hug
          girl.pose('hug', t); boy.pose('hug', t);
        }
      }
      [girl, boy].forEach((p) => { p.group.position.y = K.clearingH(p.group.position.x, p.group.position.z); });

      // ---------- gift / sweater props ----------
      box.visible = t > 128 && t < 172;
      if (box.visible) {
        const hb = handPos(boy, v.clone(), 0.42), hg = handPos(girl, new THREE.Vector3(), 0.3);
        const xfer = K.ramp(t, 140, 148);
        box.position.lerpVectors(hb, hg, xfer);
        box.position.y += 0.04 + Math.sin(t * 2) * 0.01;
        box.rotation.y = girl.group.rotation.y + Math.PI;
        const lift = K.ramp(t, 150, 154);
        box.userData.lid.position.y = 0.095 + lift * 0.35; box.userData.lid.rotation.z = lift * 0.9;
        box.scale.setScalar(1.1 * (1 - K.ramp(t, 168, 172)));
        gift.position.copy(box.position).y += 0.3; gift.intensity = K.ramp(t, 150, 156) * 3 * (1 - K.ramp(t, 168, 175));
      } else gift.intensity = 0;
      sweater.visible = t > 154 && t < 176;
      if (sweater.visible) {
        const hg = handPos(girl, v, 0.3), up = K.ramp(t, 154, 164), fly = K.ramp(t, 170, 176);
        const chest = new THREE.Vector3(girl.group.position.x, 1.2, girl.group.position.z);
        sweater.position.set(hg.x, hg.y + 0.1 + up * 0.55, hg.z).lerp(chest, fly);
        sweater.scale.setScalar(K.lerp(0.2, 1.5, up) * (1 - fly * 0.6));
        sweater.rotation.y = t * 1.5;
      }
      if (!wearing && t >= 176) { wearing = true; girl.setCoat(0x1f5e56, true); girl.scarf.material.color.setHex(0x1f5e56); K.audio.chime(); burst = 1; }
      if (wearing && t < 176) { wearing = false; girl.setCoat(0x16161c); burst = 0; } // (only relevant when debugging backwards)
      if (burst) { gift.position.set(girl.group.position.x, 1.6, girl.group.position.z); gift.intensity = Math.max(gift.intensity, 4 * (1 - K.ramp(t, 176, 184))); }

      // hearts follow the couple
      hearts.position.set((boy.group.position.x + girl.group.position.x) / 2, 0, (boy.group.position.z + girl.group.position.z) / 2);
      hearts.userData.rate = t < 60 ? 0 : t < 130 ? K.ramp(t, 70, 90) * 1.0 : t < 176 ? 0.6 : t < 190 ? 7 : 3.5;
      hearts.userData.update(t, dt, camera);

      // ---------- nature ----------
      aurora.userData.update(t, K.ramp(t, 38, 70)); aurora2.userData.update(t + 7, K.ramp(t, 55, 90) * 0.8);
      fire.userData.update(t, dt);
      flies.visible = t > 84; flies.userData.update(t);

      // ---------- camera ----------
      const mid = new THREE.Vector3((boy.group.position.x + girl.group.position.x) / 2, 0, (boy.group.position.z + girl.group.position.z) / 2);
      if (t < 42) {
        const k = K.ramp(t, 0, 42);
        camPos.set(mid.x + K.lerp(3.5, 5.5, k), K.lerp(2.6, 1.7, k), mid.z + K.lerp(8, 6, k));
        target.set(mid.x, 1.25, mid.z);
      } else {
        let theta, r, h;
        const base = -phi; // keep the camera on the side of the pair's axis
        if (t < 60) { theta = K.lerp(0.5, 0.1, K.ramp(t, 42, 60)); r = K.lerp(7.2, 5, K.ramp(t, 42, 60)); h = 1.7; }
        else if (t < 115) { theta = base + 0.1 + Math.sin((t - 60) * 0.05) * 0.5; r = K.lerp(5, 3.8, K.ramp(t, 60, 115)); h = K.lerp(1.7, 1.35, K.ramp(t, 60, 115)); }
        else if (t < 176) { theta = base; r = K.lerp(3.8, 2.3, K.ramp(t, 115, 150)); h = K.lerp(1.35, 1.5, K.ramp(t, 115, 150)); }
        else { const k = K.ramp(t, 176, 215); theta = base + k * 4.2; r = K.lerp(2.6, 6.5, k); h = K.lerp(1.5, 3.4, k); }
        camPos.set(mid.x + Math.sin(theta) * r, h, mid.z + Math.cos(theta) * r);
        target.set(mid.x, K.lerp(1.2, 1.35, K.ramp(t, 115, 160)), mid.z);
      }
      if (!boot) { camera.position.copy(camPos); boot = true; }
      camera.position.lerp(camPos, 1 - Math.pow(0.03, dt));
      camera.lookAt(target);

      sky.position.copy(camera.position);
      snow.userData.update(dt, t, camera.position.x, camera.position.y, camera.position.z, 0.15);
    }
  };
};
