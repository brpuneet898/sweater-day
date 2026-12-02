/* Welcome screen: a glowing heart of light drifting in a snowy night sky */
K.scenes = K.scenes || {};
K.scenes.welcome = function (eng) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a1c);
  scene.fog = new THREE.FogExp2(0x070a1c, 0.018);
  const camera = new THREE.PerspectiveCamera(55, eng.aspect, 0.1, 400);
  camera.position.set(0, 0.4, 11);

  scene.add(new THREE.AmbientLight(0x8890ff, 0.5));
  const key = new THREE.PointLight(0xff6fa0, 3, 40); key.position.set(3, 3, 8); scene.add(key);
  const key2 = new THREE.PointLight(0x7aa0ff, 2, 40); key2.position.set(-6, -2, 6); scene.add(key2);

  scene.add(K.makeStars(900, 150, 1.8));

  // solid heart
  const extr = new THREE.ExtrudeGeometry(K.heartShape(3.2), { depth: 1.1, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.3, bevelSegments: 6, curveSegments: 40 });
  extr.center();
  const heart = new THREE.Mesh(extr, new THREE.MeshStandardMaterial({ color: 0xff4f86, emissive: 0x6a1030, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.55 }));
  heart.position.y = 0.3;
  scene.add(heart);

  // sparkle shell around the heart
  const N = 2600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const [x, y] = K.heartXY(Math.random() * Math.PI * 2);
    const k = 1 + Math.random() * 0.35;
    pos[i * 3] = x * 3.2 * k; pos[i * 3 + 1] = y * 3.2 * k; pos[i * 3 + 2] = K.rand(-1.4, 1.4) * k;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparkle = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, map: K.glowTex('#ff9ec0'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparkle.position.y = 0.3; scene.add(sparkle);

  const snow = K.makeSnow({ count: 1400, w: 40, h: 22, d: 40, speed: 0.7, size: 0.22 });
  scene.add(snow);
  const flies = K.makeFireflies(60, [9, 6, 6], '#ffc4d8', 0.6); flies.position.y = -1; scene.add(flies);

  const mouse = K.mouse;
  return {
    scene, camera,
    update(t, dt) {
      heart.rotation.y = Math.sin(t * 0.35) * 0.7; heart.rotation.x = Math.sin(t * 0.5) * 0.08;
      const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.2)), 8) * 0.09;
      heart.scale.setScalar(beat); sparkle.scale.setScalar(beat);
      sparkle.rotation.y = heart.rotation.y * 0.9 + t * 0.05;
      camera.position.x += (mouse.x * 1.8 - camera.position.x) * 0.04;
      camera.position.y += (0.4 + mouse.y * 1.0 - camera.position.y) * 0.04;
      camera.lookAt(0, 0.2, 0);
      snow.userData.update(dt, t, 0, 0, 0, 0.1);
      flies.userData.update(t);
    }
  };
};
