/* Chapter I: a cold, snowy forest. A girl and a boy stroll along a winding path. */
K.scenes = K.scenes || {};

K.pathX = (z) => Math.sin(z * 0.06) * 5;
K.groundH = (x, z) => K.noise2(x, z) * 0.35 * K.ramp(Math.abs(x - K.pathX(z)), 1.5, 6);

/** Snowy ground with soft hills. heightFn(x,z) -> y */
K.makeGround = function (size, seg, heightFn, cx, cz) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (cx || 0), z = p.getZ(i) + (cz || 0);
    const y = heightFn(x, z); p.setY(i, y);
    const v = 0.88 + Math.sin(x * 0.8) * Math.cos(z * 0.9) * 0.05 + y * 0.12;
    col[i * 3] = 0.74 * v; col[i * 3 + 1] = 0.81 * v; col[i * 3 + 2] = 0.95 * v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false }));
  m.position.set(cx || 0, 0, cz || 0);
  return m;
};

/** Instanced snowy pines.  o: {count, xr:[a,b], zr:[a,b], keep(x,z), heightFn} */
K.makeTrees = function (o) {
  const pts = [];
  let guard = 0;
  while (pts.length < o.count && guard++ < o.count * 40) {
    const x = K.rand(o.xr[0], o.xr[1]), z = K.rand(o.zr[0], o.zr[1]), s = K.rand(0.6, 1.4);
    if (o.keep(x, z, s)) pts.push([x, z, s, Math.random() * 6.28]);
  }
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const layers = [{ y: 1.7, r: 2.1, h: 2.7 }, { y: 3.0, r: 1.65, h: 2.4 }, { y: 4.1, r: 1.15, h: 2.1 }];
  const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, pts.length); group.add(m); return m; };
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 2.2, 6); trunkGeo.translate(0, 1.1, 0);
  const trunk = mk(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 1 }));
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x17382f, roughness: 0.95, flatShading: true });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: 1, flatShading: true });
  const greens = layers.map((l) => mk(new THREE.ConeGeometry(l.r, l.h, 7), greenMat));
  const snows = layers.map((l) => mk(new THREE.ConeGeometry(l.r * 0.86, l.h * 0.8, 7), snowMat));
  pts.forEach((p, i) => {
    const [x, z, s, r] = p, y = o.heightFn(x, z);
    dummy.position.set(x, y, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
    layers.forEach((l, k) => {
      dummy.position.set(x, y + l.y * s, z); dummy.updateMatrix(); greens[k].setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + (l.y + l.h * 0.12) * s, z); dummy.updateMatrix(); snows[k].setMatrixAt(i, dummy.matrix);
    });
  });
  return group;
};

/** Sky dome pieces that follow the camera: stars + moon + halo */
K.makeSky = function () {
  const g = new THREE.Group();
  g.add(K.makeStars(1400, 300, 1.7));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 24), new THREE.MeshBasicMaterial({ color: 0xf3f6ff, fog: false }));
  moon.position.set(-80, 120, -200);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex('#a9c4ff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(130); halo.position.copy(moon.position);
  g.add(moon, halo);
  return g;
};

K.makeLantern = function () {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.1), new THREE.MeshBasicMaterial({ color: 0xffd08a }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.12), new THREE.MeshStandardMaterial({ color: 0x2a2018 }));
  top.position.y = 0.08;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex('#ffb347'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(1.1);
  const light = new THREE.PointLight(0xffa850, 1.0, 12, 2);
  g.add(body, top, glow, light);
  g.userData.light = light;
  return g;
};

K.scenes.forest = function (eng) {
  const scene = new THREE.Scene();
  const FOG = 0x142347;
  scene.background = new THREE.Color(0x0c1730);
  scene.fog = new THREE.FogExp2(FOG, 0.032);
  const camera = new THREE.PerspectiveCamera(55, eng.aspect, 0.1, 500);

  scene.add(new THREE.HemisphereLight(0x9bb6ff, 0x1d2a4a, 0.85));
  const moonL = new THREE.DirectionalLight(0xc4d6ff, 0.9); moonL.position.set(-30, 50, -40); scene.add(moonL);

  const ground = K.makeGround(260, 130, K.groundH, 0, -35);
  scene.add(ground);
  scene.add(K.makeTrees({
    count: 700, xr: [-70, 70], zr: [-110, 40],
    keep: (x, z, s) => Math.abs(x - K.pathX(z)) > 5.6 + 1.3 * s, heightFn: K.groundH
  }));
  const sky = K.makeSky(); scene.add(sky);
  const snow = K.makeSnow({ count: 2400, w: 50, h: 24, d: 50, speed: 1.1, size: 0.3 });
  scene.add(snow);

  // characters
  const girl = K.makePerson({ height: 0.95, coat: 0x16161c, pants: 0x14141c, longHair: true, scarf: 0xe8d9c4, flare: true });
  const boy = K.makePerson({ height: 1.04, coat: 0x2c3e6b, pants: 0x1b2236, hat: 0xb83a4a, scarf: 0xb83a4a, hair: 0x2a1c14 });
  scene.add(girl.group, boy.group);
  const lantern = K.makeLantern(); lantern.position.y = -0.62; boy.armR.add(lantern);

  // distant warm glow = the clearing with the campfire
  const END_Z = -78;
  const fireGlow = new THREE.PointLight(0xff9b45, 0, 60, 1.6); fireGlow.position.set(K.pathX(END_Z), 2.5, END_Z); scene.add(fireGlow);
  const fireSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex('#ff9b45'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  fireSprite.scale.setScalar(16); fireSprite.position.set(K.pathX(END_Z), 2.5, END_Z); scene.add(fireSprite);

  const flies = K.makeFireflies(40, [10, 3, 10], '#bfe0ff', 0.35); scene.add(flies);

  const target = new THREE.Vector3(), camPos = new THREE.Vector3();
  let bootstrapped = false;
  const SPEED = 0.43;   // world units / second the couple walks

  return {
    scene, camera,
    update(t, dt) {
      // --- couple movement ---
      const z = 12 - t * SPEED;
      const spacing = K.lerp(1.45, 1.08, K.ramp(t, 60, 130));
      const cx = K.pathX(z) + Math.sin(t * 0.3) * 0.15;
      // travel direction along the path, and the perpendicular used to place them side by side
      let dx = K.pathX(z - 1) - K.pathX(z + 1), dz = -2; const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
      const ang = Math.atan2(dx, dz);            // facing direction
      const px = -dz, pz = dx;                   // perpendicular (boy on +, girl on -)
      boy.group.position.set(cx + px * 0.5 * spacing, 0, z + pz * 0.5 * spacing);
      girl.group.position.set(cx - px * 0.5 * spacing, 0, z - pz * 0.5 * spacing);
      [girl, boy].forEach((p) => { p.group.rotation.y = ang; p.group.position.y = K.groundH(p.group.position.x, p.group.position.z); });

      // --- animation ---
      const stride = 0.55;
      girl.walk(t + 1.1, stride); boy.walk(t, stride);
      const holding = K.ramp(t, 128, 142);
      if (t < 125) {
        const shiver = 1 - K.ramp(t, 100, 125);
        girl.pose('cold', t);
        girl.inner.rotation.z *= shiver;
      } else {
        girl.armL.rotation.x = -0.1; girl.armR.rotation.x = -0.15;
        girl.armR.rotation.z = K.lerp(-0.08, -0.5, holding); girl.armL.rotation.z = 0.08;
        girl.inner.rotation.z = 0;
      }
      boy.armR.rotation.set(-0.5, 0, -0.1);               // lantern arm
      boy.armL.rotation.z = K.lerp(0.08, 0.5, holding); boy.armL.rotation.x = K.lerp(boy.armL.rotation.x, -0.15, holding);
      // glance at each other
      const glance = K.ramp(t, 62, 70) * 0.55;
      boy.head.rotation.y = Math.sin(t * 0.4) * 0.1 + glance;      // boy's partner is on his left (+x local)
      girl.head.rotation.y = Math.sin(t * 0.5) * 0.1 - K.ramp(t, 78, 88) * 0.5;
      girl.head.rotation.x = Math.sin(t * 0.2) * 0.05;
      boy.group.position.y += 0; lantern.userData.light.intensity = 1.0 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.06;

      // distant glow fades in near the end
      const glow = K.ramp(t, 135, 195);
      fireGlow.intensity = glow * 3.2 * (0.9 + Math.sin(t * 11) * 0.08);
      fireSprite.material.opacity = glow * 0.9;

      // --- camera choreography around the couple ---
      const mx = (boy.group.position.x + girl.group.position.x) / 2, mz = z;
      const cy = K.groundH(mx, mz);
      let theta, r, h;
      if (t < 35) { const k = K.ramp(t, 0, 35); theta = K.lerp(0.55, 0.4, k); r = K.lerp(15, 7.5, k); h = K.lerp(9, 2.4, k); }
      else if (t < 100) { const k = K.ramp(t, 35, 100); theta = K.lerp(0.4, 1.75, k); r = K.lerp(7.5, 4.2, k); h = K.lerp(2.4, 1.6, k); }
      else if (t < 150) { const k = K.ramp(t, 100, 150); theta = K.lerp(1.75, 3.0, k); r = K.lerp(4.2, 3.7, k); h = K.lerp(1.6, 1.45, k); }
      else { const k = K.ramp(t, 150, 200); theta = K.lerp(3.0, 0.5, k); r = K.lerp(3.7, 7.5, k); h = K.lerp(1.45, 4.5, k); }
      // theta is measured from "directly behind the couple" (couple walks toward -z)
      camPos.set(mx + Math.sin(theta) * r, cy + h, mz + Math.cos(theta) * r);
      target.set(mx, cy + 1.25, mz - (t > 150 ? 3 : 0));
      if (!bootstrapped) { camera.position.copy(camPos); bootstrapped = true; }
      camera.position.lerp(camPos, 1 - Math.pow(0.02, dt));
      camera.lookAt(target);

      sky.position.copy(camera.position);
      snow.userData.update(dt, t, camera.position.x, camera.position.y, camera.position.z, 0.3);
      flies.position.set(mx, cy, mz - 4); flies.userData.update(t);
      moonL.position.set(mx - 30, 50, mz - 40); moonL.target.position.set(mx, 0, mz); moonL.target.updateMatrixWorld();
    }
  };
};
