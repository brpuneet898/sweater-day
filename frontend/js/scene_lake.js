/* Chapter IV: a moonlit lake, a wooden pier, a thousand floating lanterns. */
K.scenes = K.scenes || {};

K.scenes.lake = function (eng) {
  const scene = new THREE.Scene();
  const HORIZON = 0x0d1a40;
  scene.background = new THREE.Color(0x060b24);
  scene.fog = new THREE.FogExp2(HORIZON, 0.012);
  const camera = new THREE.PerspectiveCamera(52, eng.aspect, 0.1, 700);

  scene.add(new THREE.HemisphereLight(0x7f9bff, 0x1a2244, 0.6));
  const rim = new THREE.DirectionalLight(0xa9c2ff, 0.9); rim.position.set(0, 20, -60); scene.add(rim);
  const warm = new THREE.PointLight(0xffb870, 1.6, 14, 2); warm.position.set(0, 2.2, -3); scene.add(warm);

  // sky
  scene.add(K.makeStars(1800, 400, 1.8));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 32), new THREE.MeshBasicMaterial({ color: 0xfdfbf0, fog: false }));
  moon.position.set(0, 52, -280);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex('#9db8ff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(260); halo.position.copy(moon.position);
  scene.add(moon, halo);

  // water with a shimmering moon path
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, cam: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `
      varying vec3 vP; uniform float time; uniform vec3 cam;
      void main(){
        float d = max(0.0, -vP.z + 10.0);
        vec3 deep = vec3(0.02,0.05,0.13), far = vec3(0.05,0.10,0.24);
        vec3 col = mix(deep, far, smoothstep(0.0, 260.0, length(vP.xz-cam.xz)));
        float w = 3.0 + d*0.055;
        float streak = exp(-pow(vP.x/w, 2.0));
        float sp = sin(vP.x*2.2 + sin(vP.z*0.9 + time*0.8)*2.0 + time*1.3) * sin(vP.z*1.1 - time*0.9 + vP.x*0.4);
        sp = pow(max(0.0, sp), 5.0);
        col += vec3(0.85,0.92,1.0) * streak * (0.10 + sp*0.9) * smoothstep(8.0, 60.0, d);
        float ripple = sin(vP.x*0.5+time*0.6)*sin(vP.z*0.45-time*0.5)*0.015;
        col += ripple;
        float f = smoothstep(60.0, 420.0, length(vP.xz-cam.xz));
        col = mix(col, vec3(0.05,0.10,0.25), f);
        gl_FragColor = vec4(col, 1.0);
      }`
  }));
  water.position.y = 0; scene.add(water);

  // far mountains
  const mtMat = new THREE.MeshBasicMaterial({ color: 0x0a1431 });
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(K.rand(40, 80), K.rand(40, 90), 5), mtMat);
    m.position.set(-300 + i * 55 + K.rand(-15, 15), 10, K.rand(-330, -300)); scene.add(m);
  }
  // shores left and right with pines
  const shoreMat = new THREE.MeshStandardMaterial({ color: 0xcfdcf5, roughness: 1 });
  [-1, 1].forEach((s) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(70, 1.2, 240), shoreMat); sh.position.set(s * 60, -0.2, -80); scene.add(sh);
  });
  scene.add(K.makeTrees({ count: 200, xr: [-95, 95], zr: [-190, 30], keep: (x) => Math.abs(x) > 29 && Math.abs(x) < 90, heightFn: () => 0.4 }));

  // pier
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3f2c, roughness: 1, flatShading: true });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 18), wood); pier.position.set(0, 0.02, 2); scene.add(pier);
  for (let i = 0; i < 9; i++) for (const sx of [-1.5, 1.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.2, 6), wood); p.position.set(sx, -0.3, -6 + i * 2); scene.add(p);
  }
  // pier lanterns
  [-1.5, 1.5].forEach((sx) => { const l = K.makeLantern(); l.position.set(sx, 1.0, -5); l.userData.light.intensity = 0.6; scene.add(l); });

  // floating lanterns (+ reflections)
  const N = 190, lp = new Float32Array(N * 3), rp = new Float32Array(N * 3), meta = [];
  for (let i = 0; i < N; i++) meta.push({ x: K.rand(-45, 45), z: K.rand(-120, 4) - Math.abs(K.rand(0, 30)), y: 0, v: K.rand(0.5, 1.5), ph: Math.random() * 6.28, born: i * 0.45 });
  const mkPts = (arr, op) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.2, map: K.glowTex('#ffb560'), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false; scene.add(p); return p;
  };
  const lPts = mkPts(lp, 1), rPts = mkPts(rp, 0.35);
  const flies = K.makeFireflies(60, [14, 3, 14], '#ffe9a0', 0.4); flies.position.set(0, 0.2, -4); scene.add(flies);
  const hearts = K.makeHeartBurst(30); hearts.position.set(0, 0.1, -6); scene.add(hearts);

  const name = K.textSprite('Kamnaa', { scale: 60 }); name.position.set(0, 42, -150); name.material.opacity = 0; scene.add(name);

  const girl = K.makePerson({ height: 0.95, coat: 0x1f5e56, pants: 0x14141c, longHair: true, scarf: 0x1f5e56, flare: true });
  girl.coatMat.emissive = new THREE.Color(0x0a2a26);
  const boy = K.makePerson({ height: 1.04, coat: 0x2c3e6b, pants: 0x1b2236, hat: 0xb83a4a, scarf: 0xb83a4a, hair: 0x2a1c14 });
  scene.add(girl.group, boy.group);
  const lerpAng = (a, b, k) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
  const camPos = new THREE.Vector3(), target = new THREE.Vector3();
  let boot = false;
  const Z = -5.5, Y = 0.12;

  return {
    scene, camera,
    update(t, dt) {
      // --- couple ---
      const near = K.ramp(t, 20, 60), touch = K.ramp(t, 80, 98);
      const sp = K.lerp(K.lerp(1.15, 0.7, near), 0.4, touch);
      const turn = K.ramp(t, 64, 80);
      boy.group.position.set(sp / 2, Y, Z); girl.group.position.set(-sp / 2, Y, Z);
      boy.group.rotation.y = lerpAng(Math.PI, -Math.PI / 2, turn);
      girl.group.rotation.y = lerpAng(Math.PI, Math.PI / 2, turn);
      boy.pose('idle', t); girl.pose('idle', t + 1);
      // arm around her
      const wrap = K.ramp(t, 28, 38) * (1 - turn);
      boy.armL.rotation.set(-0.35 * wrap, 0, 0.08 + 1.1 * wrap);
      girl.head.rotation.z = 0.28 * wrap * (1 - turn);
      girl.head.rotation.x = -0.1 * K.ramp(t, 42, 55);
      // caress her hair, then forehead touch & hug
      const care = K.ramp(t, 68, 76) * (1 - K.ramp(t, 88, 94));
      boy.armR.rotation.set(K.lerp(0, -1.9, care), 0, K.lerp(-0.08, -0.35, care));
      boy.head.rotation.x = 0.28 * touch; girl.head.rotation.x = 0.1 + 0.2 * touch;
      boy.head.rotation.z = 0; girl.head.rotation.z = 0;
      if (t > 98) { boy.pose('hug', t); girl.pose('hug', t + 1); boy.head.rotation.x = 0.28; girl.head.rotation.x = 0.3; }

      hearts.userData.rate = K.ramp(t, 70, 90) * 1.2 + K.ramp(t, 128, 140) * 3;
      hearts.userData.update(t, dt, camera);
      warm.intensity = 1.5 + Math.sin(t * 7) * 0.1;

      // --- lanterns ---
      const lpA = lPts.geometry.attributes.position.array, rpA = rPts.geometry.attributes.position.array;
      meta.forEach((m, i) => {
        const age = t - m.born;
        if (age < 0) { lpA[i * 3 + 1] = rpA[i * 3 + 1] = -200; return; }
        const y = 0.6 + age * m.v * 0.9;
        const x = m.x + Math.sin(t * 0.3 + m.ph) * 1.2, z = m.z + Math.cos(t * 0.2 + m.ph) * 1.0;
        lpA[i * 3] = rpA[i * 3] = x; lpA[i * 3 + 1] = y % 70; lpA[i * 3 + 2] = rpA[i * 3 + 2] = z;
        rpA[i * 3 + 1] = -(y % 70) * 0.9;
      });
      lPts.geometry.attributes.position.needsUpdate = rPts.geometry.attributes.position.needsUpdate = true;
      flies.userData.update(t);
      water.material.uniforms.time.value = t; water.material.uniforms.cam.value.copy(camera.position);
      name.material.opacity = K.ramp(t, 112, 128);
      name.position.y = 42 + Math.sin(t * 0.5) * 0.6;

      // --- camera ---
      const mid = new THREE.Vector3(0, 0, Z);
      let theta, r, h, ty = 1.3;
      if (t < 30) { const k = K.ramp(t, 0, 30); theta = K.lerp(0.25, 0.7, k); r = K.lerp(7.5, 5.8, k); h = K.lerp(1.2, 1.8, k); }
      else if (t < 64) { const k = K.ramp(t, 30, 64); theta = K.lerp(0.7, -0.6, k); r = K.lerp(5.8, 4.4, k); h = K.lerp(1.8, 1.5, k); }
      else if (t < 100) { const k = K.ramp(t, 64, 100); theta = K.lerp(-0.6, 0.15, k); r = K.lerp(4.4, 2.7, k); h = K.lerp(1.5, 1.45, k); ty = 1.4; }
      else { const k = K.ramp(t, 100, 150); theta = K.lerp(0.15, 0.35, k); r = K.lerp(2.7, 11, k); h = K.lerp(1.45, 4.2, k); ty = K.lerp(1.4, 9, k); }
      camPos.set(mid.x + Math.sin(theta) * r, h, mid.z + Math.cos(theta) * r);
      target.set(0, ty, Z - (t > 100 ? 12 * K.ramp(t, 100, 150) : 0));
      if (!boot) { camera.position.copy(camPos); boot = true; }
      camera.position.lerp(camPos, 1 - Math.pow(0.03, dt));
      camera.lookAt(target);
    }
  };
};
