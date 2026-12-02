/* Stylised low-poly characters: a girl and a boy built from primitives. Face looks toward +Z. */
K.makePerson = function (o) {
  o = Object.assign({
    height: 1.0, skin: 0xf1c3a5, coat: 0x222233, pants: 0x1a1a26, hair: 0x15100e, longHair: false,
    scarf: null, hat: null, flare: false, shoes: 0x2a2020
  }, o);
  const std = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, flatShading: true }, extra));
  const g = new THREE.Group();
  const P = { group: g };
  const inner = new THREE.Group(); inner.scale.setScalar(o.height); g.add(inner);
  P.inner = inner;

  P.coatMat = std(o.coat);
  P.skinMat = std(o.skin, { flatShading: false, roughness: 0.6 });
  const pantsMat = std(o.pants);

  // legs
  function leg(x) {
    const l = new THREE.Group(); l.position.set(x, 0.86, 0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.8, 8), pantsMat); m.position.y = -0.4; m.castShadow = true;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.2), std(o.shoes)); f.position.set(0, -0.82, 0.04);
    l.add(m, f); inner.add(l); return l;
  }
  P.legL = leg(0.1); P.legR = leg(-0.1);

  // torso
  const torsoGeo = o.flare ? new THREE.CylinderGeometry(0.17, 0.3, 0.74, 10) : new THREE.CylinderGeometry(0.2, 0.23, 0.7, 10);
  P.torso = new THREE.Mesh(torsoGeo, P.coatMat); P.torso.position.y = 1.2; P.torso.castShadow = true;
  inner.add(P.torso);

  // head
  P.head = new THREE.Group(); P.head.position.y = 1.7; inner.add(P.head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), P.skinMat); P.head.add(skull);
  const hairMat = std(o.hair, { flatShading: false, roughness: 0.4 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.162, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  cap.position.set(0, 0.012, -0.015); P.head.add(cap);
  if (o.longHair) {
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), hairMat);
    back.scale.set(1.0, 2.0, 0.75); back.position.set(0, -0.18, -0.07); P.head.add(back);
    const side1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 8), hairMat); side1.position.set(0.14, -0.15, 0.0);
    const side2 = side1.clone(); side2.position.x = -0.14; P.head.add(side1, side2);
    P.hairBack = back;
  }
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1210 });
  const eyeGeo = new THREE.SphereGeometry(0.014, 8, 8);
  const e1 = new THREE.Mesh(eyeGeo, eyeMat); e1.position.set(0.05, 0.015, 0.142);
  const e2 = e1.clone(); e2.position.x = -0.05; P.head.add(e1, e2);
  P.eyes = [e1, e2];
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0xb04050 }));
  smile.position.set(0, -0.045, 0.142); smile.rotation.z = Math.PI; P.head.add(smile);
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fa0, transparent: true, opacity: 0.45 });
  const b1 = new THREE.Mesh(new THREE.CircleGeometry(0.022, 10), blushMat); b1.position.set(0.085, -0.02, 0.13); b1.lookAt(0.3, -0.02, 0.5);
  const b2 = b1.clone(); b2.position.x = -0.085; b2.lookAt(-0.3, -0.02, 0.5); P.head.add(b1, b2);
  if (o.hat) {
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), std(o.hat));
    hat.position.set(0, 0.025, -0.005); P.head.add(hat);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), std(0xffffff)); pom.position.set(0, 0.185, 0); P.head.add(pom);
  }
  if (o.scarf) {
    P.scarf = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 8, 14), std(o.scarf)); P.scarf.rotation.x = Math.PI / 2;
    P.scarf.position.y = 1.56; inner.add(P.scarf);
  }

  // arms (pivot at shoulder; hang down along -Y)
  function arm(x) {
    const a = new THREE.Group(); a.position.set(x, 1.5, 0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.56, 8), P.coatMat); m.position.y = -0.28;
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), P.skinMat); h.position.y = -0.58;
    a.add(m, h); inner.add(a); return a;
  }
  P.armL = arm(0.27); P.armR = arm(-0.27);

  /* ---------- poses / animation helpers ---------- */
  P.setCoat = function (hex, fluffy) {
    P.coatMat.color.setHex(hex);
    if (fluffy) { P.coatMat.roughness = 1; P.coatMat.emissive = new THREE.Color(0x0a2a26); }
  };
  P.pose = function (name, t) {
    t = t || 0;
    const breath = Math.sin(t * 1.8) * 0.01;
    P.torso.scale.set(1 + breath, 1, 1 + breath);
    switch (name) {
      case 'idle':
        P.armL.rotation.set(0, 0, 0.08); P.armR.rotation.set(0, 0, -0.08);
        P.legL.rotation.x = P.legR.rotation.x = 0; break;
      case 'cold': // arms hugged across chest & shivering
        P.armL.rotation.set(-1.0, 0, -0.9); P.armR.rotation.set(-1.0, 0, 0.9);
        P.inner.rotation.z = Math.sin(t * 38) * 0.018; P.head.position.x = Math.sin(t * 41) * 0.006; return;
      case 'cheer':
        P.armL.rotation.set(0, 0, 2.7 + Math.sin(t * 8) * 0.15); P.armR.rotation.set(0, 0, -2.7 - Math.sin(t * 8) * 0.15); break;
      case 'give': // boy holds a box out in front
        P.armL.rotation.set(-1.35, 0, -0.15); P.armR.rotation.set(-1.35, 0, 0.15); break;
      case 'hug':
        P.armL.rotation.set(-0.9, 0.9, -1.0); P.armR.rotation.set(-0.9, -0.9, 1.0); break;
      case 'hold': // holding hands towards partner on the +x / -x side set by caller
        break;
    }
    P.inner.rotation.z = 0; P.head.position.x = 0;
  };
  P.walk = function (t, speed) {
    const s = Math.sin(t * 5.2) * 0.55 * speed;
    P.legL.rotation.x = s; P.legR.rotation.x = -s;
    P.armL.rotation.x = -s * 0.8; P.armR.rotation.x = s * 0.8;
    P.armL.rotation.z = 0.08; P.armR.rotation.z = -0.08;
    P.inner.position.y = Math.abs(Math.sin(t * 5.2)) * 0.03 * speed;
    P.inner.rotation.z = 0;
  };
  P.lookAt = function (x, z) { P.group.rotation.y = Math.atan2(x - P.group.position.x, z - P.group.position.z); };
  return P;
};

/** Gift box with ribbon */
K.makeGiftBox = function () {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.26), new THREE.MeshStandardMaterial({ color: 0xc23a56, roughness: 0.5 }));
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0xd9485f, roughness: 0.5 }));
  lid.position.y = 0.095;
  const rib = new THREE.MeshStandardMaterial({ color: 0xffe3a3, emissive: 0x6a5320, roughness: 0.3 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.28), rib); r1.position.y = 0.04;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.05), rib); r2.position.y = 0.04;
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.04, 0.012, 40, 6), rib); bow.position.y = 0.15; bow.scale.setScalar(1.1);
  g.add(box, lid, r1, r2, bow);
  g.userData.lid = lid;
  return g;
};
