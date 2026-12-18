/* Three.js 3D Cartoon Models: Articulated Humans, Transforming Thunder Rover <-> Thunder Rex Mecha, Dinosaurs, Villains & Worlds */
(function () {
  const T = window.THREE;
  if (!T) return;

  function mat(color, opts = {}) {
    return new T.MeshStandardMaterial(Object.assign({
      color,
      roughness: 0.42,
      metalness: 0.12
    }, opts));
  }
  function glowMat(color, intensity = 0.85) {
    return new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      roughness: 0.25,
      metalness: 0.2
    });
  }

  // ================= 1. ARTICULATED 3D CARTOON HUMAN =================
  function createCartoonHuman(role) {
    const root = new T.Group();
    const cfg = {
      student: { h: 0.86, shirt: 0xfacc15, pants: 0xcbd5e1, hair: 0x1e293b, skin: 0xf5bd93, hairStyle: "spiky", glasses: false, crest: true },
      hero:    { h: 0.88, shirt: 0xfacc15, pants: 0x1e293b, hair: 0x1e293b, skin: 0xf5bd93, hairStyle: "spiky", armor: 0x38bdf8 },
      dad:     { h: 1.24, shirt: 0xf8fafc, sleeve: 0x475569, pants: 0x334155, hair: 0x1e293b, skin: 0xf2b88c, hairStyle: "short", glasses: true },
      mom:     { h: 1.14, shirt: 0xffffff, pants: 0x3b82f6, hair: 0x111827, skin: 0xf7c9a6, hairStyle: "long", glasses: false, stripes: true },
      luxiu:   { h: 1.02, shirt: 0xef4444, pants: 0x1e293b, hair: 0x78350f, skin: 0xf5bd93, hairStyle: "spiky", armor: 0x38bdf8 },
      bex:     { h: 1.22, shirt: 0x6b21a8, pants: 0x1e1b4b, hair: 0x0f172a, skin: 0xf5d0b5, hairStyle: "slick", visor: 0xc084fc },
      hao:     { h: 1.06, shirt: 0x57534e, pants: 0x292524, hair: 0x451a03, skin: 0xf5cca8, hairStyle: "messy" }
    }[role] || { h: 1, shirt: 0xfacc15, pants: 0x334155, hair: 0x1e293b, skin: 0xf5bd93, hairStyle: "short" };

    const bodyPivot = new T.Group();
    root.add(bodyPivot);

    // Legs
    const legGeo = new T.CylinderGeometry(0.11, 0.095, 0.56, 12);
    const shoeGeo = new T.BoxGeometry(0.22, 0.14, 0.34);
    const lLeg = new T.Group(); lLeg.position.set(-0.15, 0.56, 0);
    const rLeg = new T.Group(); rLeg.position.set(0.15, 0.56, 0);
    const pantsMat = mat(cfg.pants);
    const lLegM = new T.Mesh(legGeo, pantsMat); lLegM.position.y = -0.26; lLegM.castShadow = true; lLeg.add(lLegM);
    const rLegM = new T.Mesh(legGeo, pantsMat); rLegM.position.y = -0.26; rLegM.castShadow = true; rLeg.add(rLegM);
    const lShoe = new T.Mesh(shoeGeo, mat(role === "mom" ? 0xef4444 : 0x1e293b)); lShoe.position.set(0, -0.52, 0.05); lLeg.add(lShoe);
    const rShoe = new T.Mesh(shoeGeo, mat(role === "mom" ? 0x3b82f6 : 0x1e293b)); rShoe.position.set(0, -0.52, 0.05); rLeg.add(rShoe);
    bodyPivot.add(lLeg, rLeg);

    // Torso
    const torso = new T.Mesh(new T.CylinderGeometry(0.24, 0.21, 0.62, 14), mat(cfg.shirt));
    torso.position.y = 0.88; torso.castShadow = true;
    bodyPivot.add(torso);

    if (cfg.crest) {
      const crest = new T.Mesh(new T.CircleGeometry(0.06, 12), mat(0x2563eb));
      crest.position.set(0.11, 0.98, 0.225);
      bodyPivot.add(crest);
    }
    if (cfg.armor) {
      const core = new T.Mesh(new T.OctahedronGeometry(0.09, 0), glowMat(cfg.armor, 1.1));
      core.position.set(0, 0.96, 0.23);
      bodyPivot.add(core);
    }

    // Arms
    const armGeo = new T.CylinderGeometry(0.085, 0.075, 0.50, 10);
    const armMat = mat(cfg.sleeve || cfg.shirt);
    const skinMat = mat(cfg.skin);
    const lArm = new T.Group(); lArm.position.set(-0.31, 1.12, 0);
    const rArm = new T.Group(); rArm.position.set(0.31, 1.12, 0);
    const lArmM = new T.Mesh(armGeo, armMat); lArmM.position.y = -0.22; lArmM.castShadow = true; lArm.add(lArmM);
    const rArmM = new T.Mesh(armGeo, armMat); rArmM.position.y = -0.22; rArmM.castShadow = true; rArm.add(rArmM);
    const handGeo = new T.SphereGeometry(0.08, 10, 10);
    const lHand = new T.Mesh(handGeo, skinMat); lHand.position.y = -0.48; lArm.add(lHand);
    const rHand = new T.Mesh(handGeo, skinMat); rHand.position.y = -0.48; rArm.add(rHand);
    bodyPivot.add(lArm, rArm);

    // Head
    const head = new T.Group();
    head.position.set(0, 1.44, 0);
    const headMesh = new T.Mesh(new T.SphereGeometry(0.28, 18, 16), skinMat);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Eyes & Smile
    const eyeMat = mat(0x0f172a, { roughness: 0.1 });
    const eyeWhite = mat(0xffffff, { roughness: 0.1 });
    [-0.10, 0.10].forEach((ex) => {
      const ew = new T.Mesh(new T.SphereGeometry(0.052, 10, 10), eyeWhite);
      ew.position.set(ex, 0.03, 0.24);
      const ep = new T.Mesh(new T.SphereGeometry(0.033, 10, 10), eyeMat);
      ep.position.set(ex, 0.03, 0.275);
      head.add(ew, ep);
    });
    const smile = new T.Mesh(new T.TorusGeometry(0.065, 0.016, 8, 12, Math.PI), mat(0xe11d48));
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.07, 0.25);
    head.add(smile);

    // Hair
    const hairMat = mat(cfg.hair, { roughness: 0.7 });
    const hairCap = new T.Mesh(new T.SphereGeometry(0.292, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
    hairCap.position.set(0, 0.06, -0.02);
    [-0.15, 0.15].forEach((cx) => { const ck = new T.Mesh(new T.SphereGeometry(0.042, 8, 8), mat(0xfda4af, { roughness: 0.7 })); ck.position.set(cx, -0.04, 0.245); head.add(ck); });
    head.add(hairCap);
    if (cfg.hairStyle === "spiky") {
      for (let i = -2; i <= 2; i++) {
        const sp = new T.Mesh(new T.ConeGeometry(0.065, 0.16, 6), hairMat);
        sp.position.set(i * 0.08, 0.29, 0.03 - Math.abs(i) * 0.02);
        sp.rotation.z = -i * 0.22;
        head.add(sp);
      }
    } else if (cfg.hairStyle === "long") {
      const backHair = new T.Mesh(new T.BoxGeometry(0.56, 0.62, 0.22), hairMat);
      backHair.position.set(0, -0.18, -0.16);
      head.add(backHair);
    }

    // Dad glasses / Villain visor
    if (cfg.glasses) {
      const gMat = mat(0x111827, { metalness: 0.6 });
      [-0.10, 0.10].forEach((gx) => {
        const rim = new T.Mesh(new T.TorusGeometry(0.07, 0.012, 8, 16), gMat);
        rim.position.set(gx, 0.03, 0.285);
        head.add(rim);
      });
    }
    if (cfg.visor) {
      const vis = new T.Mesh(new T.BoxGeometry(0.42, 0.12, 0.14), glowMat(cfg.visor, 1.0));
      vis.position.set(0, 0.04, 0.24);
      head.add(vis);
    }

    // Mom comedy props (initially hidden, activated during Act 3 3D comedy twist!)
    const comedyGroup = new T.Group();
    const pancake = new T.Mesh(new T.CylinderGeometry(0.32, 0.34, 0.06, 16), mat(0xd97706, { roughness: 0.6 }));
    pancake.position.set(0, 0.33, 0.02);
    pancake.visible = false;
    comedyGroup.add(pancake);

    const dizzyStars = new T.Group();
    dizzyStars.position.set(0, 0.44, 0);
    for (let i = 0; i < 4; i++) {
      const st = new T.Mesh(new T.OctahedronGeometry(0.065, 0), glowMat(0xfacc15, 1.2));
      const a = (i / 4) * Math.PI * 2;
      st.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      dizzyStars.add(st);
    }
    dizzyStars.visible = false;
    comedyGroup.add(dizzyStars);
    head.add(comedyGroup);

    bodyPivot.add(head);
    root.scale.setScalar(cfg.h);

    root.userData = {
      bodyPivot, torso, head, lArm, rArm, lLeg, rLeg, lShoe, rShoe,
      pancake, dizzyStars, role,
      animate(t, mode) {
        if (mode === "run" || mode === "walk") {
          const spd = mode === "run" ? 13 : 6.5;
          const amp = mode === "run" ? 0.85 : 0.42;
          lLeg.rotation.x = Math.sin(t * spd) * amp;
          rLeg.rotation.x = -Math.sin(t * spd) * amp;
          lArm.rotation.x = -Math.sin(t * spd) * amp;
          rArm.rotation.x = Math.sin(t * spd) * amp;
          bodyPivot.position.y = Math.abs(Math.sin(t * spd)) * (mode === "run" ? 0.12 : 0.04);
        } else if (mode === "wave" || mode === "cheer") {
          lLeg.rotation.x = 0; rLeg.rotation.x = 0;
          lArm.rotation.z = -2.4 + Math.sin(t * 10) * 0.25;
          rArm.rotation.z = 2.4 - Math.sin(t * 10) * 0.25;
          bodyPivot.position.y = Math.abs(Math.sin(t * 8)) * 0.22;
        } else if (mode === "comedy") {
          lArm.rotation.z = -1.6 + Math.sin(t * 14) * 0.5;
          rArm.rotation.z = 1.6 - Math.sin(t * 14) * 0.5;
          head.rotation.z = Math.sin(t * 10) * 0.18;
          bodyPivot.rotation.y = Math.sin(t * 3.5) * 0.55;
          dizzyStars.rotation.y = t * 5;
        } else {
          lLeg.rotation.x *= 0.85; rLeg.rotation.x *= 0.85;
          lArm.rotation.x *= 0.85; rArm.rotation.x *= 0.85;
          lArm.rotation.z *= 0.85; rArm.rotation.z *= 0.85;
          head.rotation.z = Math.sin(t * 2) * 0.05;
          bodyPivot.position.y = Math.sin(t * 3) * 0.025;
        }
      }
    };
    return root;
  }

  // ================= 2. TRUE 3D TRANSFORMING THUNDER ROVER <-> GOLDEN THUNDER REX MECHA =================
  function createThunderTransformer() {
    const root = new T.Group();
    const rig = new T.Group();
    root.add(rig);

    const goldM = mat(0xfacc15, { metalness: 0.35, roughness: 0.28 });
    const darkM = mat(0x1e293b, { metalness: 0.45, roughness: 0.35 });
    const cyanG = glowMat(0x38bdf8, 1.3);
    const orangeG = glowMat(0xf97316, 1.1);

    // Core Chassis (becomes Mecha Torso!)
    const chassis = new T.Group();
    chassis.position.set(0, 0.95, 0);
    rig.add(chassis);

    const mainBody = new T.Mesh(new T.BoxGeometry(1.75, 0.72, 3.0), goldM);
    mainBody.castShadow = true;
    chassis.add(mainBody);

    // Cabin / Chest Core
    const cabin = new T.Mesh(new T.BoxGeometry(1.42, 0.58, 1.38), darkM);
    cabin.position.set(0, 0.52, -0.1);
    cabin.castShadow = true;
    chassis.add(cabin);

    const chestCore = new T.Mesh(new T.OctahedronGeometry(0.28, 0), cyanG);
    chestCore.position.set(0, 0.42, 0.65);
    chassis.add(chestCore);

    // Aggressive Front Grille & Glowing Cyan Headlights
    const bullbar = new T.Mesh(new T.BoxGeometry(1.86, 0.35, 0.32), darkM);
    bullbar.position.set(0, -0.08, 1.56);
    chassis.add(bullbar);
    [-0.58, 0.58].forEach((hx) => {
      const hl = new T.Mesh(new T.BoxGeometry(0.42, 0.16, 0.12), cyanG);
      hl.position.set(hx, 0.12, 1.52);
      chassis.add(hl);
    });

    // Twin Rear Turbo Thrusters (become Mecha Jetpack!)
    const thrusters = [];
    [-0.48, 0.48].forEach((tx) => {
      const th = new T.Group();
      th.position.set(tx, 0.42, -1.45);
      const barrel = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 0.68, 12), darkM);
      barrel.rotation.x = Math.PI / 2;
      const flame = new T.Mesh(new T.ConeGeometry(0.19, 0.75, 10), cyanG);
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -0.62;
      th.add(barrel, flame);
      chassis.add(th);
      thrusters.push({ th, flame });
    });

    // 4 Giant Glowing Electric-Cyan Off-Road Wheels
    const wheelGeo = new T.CylinderGeometry(0.56, 0.56, 0.46, 18);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new T.TorusGeometry(0.42, 0.08, 8, 16);
    rimGeo.rotateY(Math.PI / 2);

    function makeWheel(x, y, z) {
      const wg = new T.Group();
      wg.position.set(x, y, z);
      const tire = new T.Mesh(wheelGeo, darkM); tire.castShadow = true;
      const rim = new T.Mesh(rimGeo, cyanG); rim.position.x = x > 0 ? 0.22 : -0.22;
      wg.add(tire, rim);
      chassis.add(wg);
      return wg;
    }
    const wFL = makeWheel(-1.08, -0.32, 1.05);
    const wFR = makeWheel(1.08, -0.32, 1.05);
    const wRL = makeWheel(-1.08, -0.32, -1.05);
    const wRR = makeWheel(1.08, -0.32, -1.05);

    // Foldable Mecha Shoulders + Arms + Dual Electric-Cyan Thunder Energy Shields!
    function makeMechaArm(side) {
      const armPivot = new T.Group();
      armPivot.position.set(side * 1.15, 0.15, 0.4);
      const shoulder = new T.Mesh(new T.BoxGeometry(0.68, 0.62, 0.72), goldM);
      shoulder.castShadow = true;
      armPivot.add(shoulder);
      const forearm = new T.Mesh(new T.BoxGeometry(0.46, 1.15, 0.46), darkM);
      forearm.position.set(0, -0.78, 0.1);
      forearm.castShadow = true;
      armPivot.add(forearm);
      const shield = new T.Mesh(new T.CylinderGeometry(0.62, 0.52, 0.12, 6), cyanG);
      shield.rotation.z = Math.PI / 2;
      shield.position.set(side * 0.34, -0.82, 0.22);
      armPivot.add(shield);
      armPivot.scale.setScalar(0.01); // hidden inside chassis in car mode!
      chassis.add(armPivot);
      return { armPivot, shield };
    }
    const leftArmObj = makeMechaArm(-1);
    const rightArmObj = makeMechaArm(1);

    // Foldable Mecha Legs (tucked inside rear chassis in car mode, extend downward in mech mode!)
    function makeMechaLeg(side) {
      const legPivot = new T.Group();
      legPivot.position.set(side * 0.55, -0.15, -1.15);
      const thigh = new T.Mesh(new T.BoxGeometry(0.56, 1.25, 0.62), goldM);
      thigh.position.set(0, -0.62, 0);
      thigh.castShadow = true;
      const foot = new T.Mesh(new T.BoxGeometry(0.64, 0.34, 0.92), darkM);
      foot.position.set(0, -1.28, 0.18);
      legPivot.add(thigh, foot);
      legPivot.scale.setScalar(0.01);
      chassis.add(legPivot);
      return legPivot;
    }
    const leftLeg = makeMechaLeg(-1);
    const rightLeg = makeMechaLeg(1);

    // Pop-up Golden T-Rex Mecha Helmet
    const mechHead = new T.Group();
    mechHead.position.set(0, 0.25, 1.48);
    const helm = new T.Mesh(new T.BoxGeometry(0.76, 0.68, 0.72), goldM);
    const visor = new T.Mesh(new T.BoxGeometry(0.64, 0.22, 0.20), cyanG);
    visor.position.set(0, 0.04, 0.34);
    const crest = new T.Mesh(new T.ConeGeometry(0.18, 0.42, 4), orangeG);
    crest.position.set(0, 0.46, 0);
    mechHead.add(helm, visor, crest);
    mechHead.scale.setScalar(0.01);
    chassis.add(mechHead);

    // Expanding Quantum Transform Ring
    const qRing = new T.Mesh(new T.TorusGeometry(1.8, 0.14, 10, 28), cyanG);
    qRing.rotation.x = Math.PI / 2;
    qRing.visible = false;
    root.add(qRing);

    const state = { morph: 0, targetMorph: 0, spin: 0, boost: 0, pullSwing: 0 };

    function setMorph(m) {
      m = Math.max(0, Math.min(1, m));
      state.morph = m;
      // Smooth cubic ease
      const e = m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2;
      // Stage 1: Leap & pitch chassis upright (-90 deg around X so front faces UP/forward as torso!)
      const leap = Math.sin(e * Math.PI) * 1.45;
      chassis.position.y = 0.92 + e * 1.55 + leap;
      chassis.rotation.x = -e * (Math.PI / 2);

      // Stage 2: Front wheels fold inward into shoulder armor, rear wheels fold to backpack
      wFL.position.set(-1.08 + e * 0.22, -0.32 - e * 0.1, 1.05 - e * 0.35);
      wFR.position.set(1.08 - e * 0.22, -0.32 - e * 0.1, 1.05 - e * 0.35);
      wRL.position.set(-1.08 + e * 0.55, -0.32 + e * 0.55, -1.05 + e * 0.65);
      wRR.position.set(1.08 - e * 0.55, -0.32 + e * 0.55, -1.05 + e * 0.65);
      const wScale = 1 - e * 0.35;
      [wFL, wFR, wRL, wRR].forEach((w) => w.scale.setScalar(wScale));

      // Stage 3: Arms & Legs pop out & lock into mecha posture!
      const limbE = Math.max(0, Math.min(1, (e - 0.25) / 0.65));
      const ls = Math.max(0.01, limbE);
      leftArmObj.armPivot.scale.setScalar(ls);
      rightArmObj.armPivot.scale.setScalar(ls);
      leftArmObj.armPivot.rotation.x = Math.PI / 2; // align upright relative to rotated chassis
      rightArmObj.armPivot.rotation.x = Math.PI / 2;
      leftArmObj.armPivot.position.set(-1.18 * limbE, 0.05, 0.95);
      rightArmObj.armPivot.position.set(1.18 * limbE, 0.05, 0.95);

      leftLeg.scale.setScalar(ls);
      rightLeg.scale.setScalar(ls);
      leftLeg.rotation.x = Math.PI / 2;
      rightLeg.rotation.x = Math.PI / 2;
      leftLeg.position.set(-0.56, -0.05, -1.15);
      rightLeg.position.set(0.56, -0.05, -1.15);

      // Stage 4: Golden T-Rex Helmet locks on top!
      const headE = Math.max(0, Math.min(1, (e - 0.55) / 0.45));
      mechHead.scale.setScalar(Math.max(0.01, headE));
      mechHead.rotation.x = Math.PI / 2;
      mechHead.position.set(0, 0.08, 1.55 + headE * 0.32);

      // Quantum Ring FX during transition
      if (m > 0.03 && m < 0.97) {
        qRing.visible = true;
        qRing.position.y = 0.6 + e * 2.4;
        const rs = 0.8 + Math.sin(e * Math.PI) * 1.9;
        qRing.scale.set(rs, rs, 1);
      } else {
        qRing.visible = false;
      }
    }

    root.userData = {
      state,
      setMorph,
      update(dt, t, speed) {
        if (Math.abs(state.targetMorph - state.morph) > 0.002) {
          const dir = state.targetMorph > state.morph ? 1 : -1;
          setMorph(state.morph + dir * dt * 0.62); // ~1.6s dramatic transformation!
        }
        // Wheel rotation in car mode
        if (state.morph < 0.5) {
          state.spin += dt * (8 + speed * 0.6);
          [wFL, wFR, wRL, wRR].forEach((w) => { w.rotation.x = state.spin; });
          // Suspension bounce
          rig.position.y = Math.sin(t * 14) * 0.04;
        } else {
          // Mecha idle / heroic pull or shield swing
          const p = state.pullSwing;
          leftArmObj.armPivot.rotation.x = Math.PI / 2 - 0.45 - Math.sin(t * 6) * 0.12 - p * 0.65;
          rightArmObj.armPivot.rotation.x = Math.PI / 2 - 0.45 + Math.sin(t * 6) * 0.12 - p * 0.65;
          leftLeg.rotation.x = Math.PI / 2 + Math.sin(t * 7) * (speed > 2 ? 0.35 : 0.05);
          rightLeg.rotation.x = Math.PI / 2 - Math.sin(t * 7) * (speed > 2 ? 0.35 : 0.05);
          rig.position.y = Math.sin(t * 4) * 0.06;
          if (state.pullSwing > 0) state.pullSwing = Math.max(0, state.pullSwing - dt * 2.5);
        }
        // Turbo exhaust flicker
        const fScale = 0.7 + Math.sin(t * 35) * 0.25 + state.boost * 1.1;
        thrusters.forEach(({ flame }) => {
          flame.scale.set(1, fScale, 1);
        });
        if (state.boost > 0) state.boost = Math.max(0, state.boost - dt * 2.0);
      }
    };
    setMorph(0);
    return root;
  }

  // ================= 3. TEAMMATE 3D CARS (LUCIO RED RACER & KAILA 6-WHEEL TRUCK) =================
  function createTeammateCar(who) {
    const g = new T.Group();
    const isKaila = who === "kaila";
    const bodyCol = isKaila ? 0xf59e0b : 0xef4444;
    const body = new T.Mesh(
      new T.BoxGeometry(isKaila ? 1.85 : 1.55, isKaila ? 0.95 : 0.56, isKaila ? 3.2 : 2.9),
      mat(bodyCol, { metalness: 0.35, roughness: 0.3 })
    );
    body.position.y = isKaila ? 0.95 : 0.68;
    body.castShadow = true;
    g.add(body);

    const cab = new T.Mesh(
      new T.BoxGeometry(isKaila ? 1.65 : 1.22, 0.48, 1.25),
      mat(0x1e293b, { metalness: 0.5 })
    );
    cab.position.set(0, isKaila ? 1.52 : 1.08, isKaila ? 0.4 : -0.15);
    g.add(cab);

    const wheelGeo = new T.CylinderGeometry(0.44, 0.44, 0.36, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const zPos = isKaila ? [-1.15, 0, 1.15] : [-0.98, 0.98];
    const wheels = [];
    zPos.forEach((z) => {
      [-0.95, 0.95].forEach((x) => {
        const w = new T.Mesh(wheelGeo, mat(0x0f172a));
        w.position.set(x, 0.46, z);
        g.add(w);
        wheels.push(w);
      });
    });
    g.userData = {
      update(dt, t) {
        wheels.forEach((w) => { w.rotation.x += dt * 14; });
        g.position.y = Math.sin(t * 10 + (isKaila ? 1 : 0)) * 0.04;
      }
    };
    return g;
  }

  // ================= 4. CUTE 3D ANIMATED DINOSAUR =================
  function createDino3D(colorHex, species) {
    const g = new T.Group();
    const dMat = mat(colorHex || 0x22c55e, { roughness: 0.45 });
    const bellyMat = mat(0xfef08a, { roughness: 0.5 });

    const body = new T.Mesh(new T.SphereGeometry(0.75, 16, 14), dMat);
    body.scale.set(0.9, 0.85, 1.25);
    body.position.set(0, 0.95, 0);
    body.castShadow = true;
    g.add(body);

    const head = new T.Group();
    head.position.set(0, 1.55, 0.72);
    const skull = new T.Mesh(new T.BoxGeometry(0.68, 0.56, 0.78), dMat);
    skull.castShadow = true;
    head.add(skull);
    [-0.22, 0.22].forEach((ex) => {
      const ew = new T.Mesh(new T.SphereGeometry(0.11, 10, 10), mat(0xffffff));
      ew.position.set(ex, 0.10, 0.34);
      const ep = new T.Mesh(new T.SphereGeometry(0.065, 10, 10), mat(0x0f172a));
      ep.position.set(ex, 0.10, 0.41);
      head.add(ew, ep);
    });
    if (species === "triceratops") {
      const frill = new T.Mesh(new T.CylinderGeometry(0.55, 0.45, 0.12, 12), mat(0x16a34a));
      frill.rotation.x = Math.PI / 2.2;
      frill.position.set(0, 0.22, -0.22);
      head.add(frill);
      [-0.22, 0.22].forEach((hx) => {
        const horn = new T.Mesh(new T.ConeGeometry(0.07, 0.38, 8), bellyMat);
        horn.rotation.x = Math.PI / 3;
        horn.position.set(hx, 0.22, 0.42);
        head.add(horn);
      });
    }
    g.add(head);

    const tail = new T.Mesh(new T.ConeGeometry(0.32, 1.25, 10), dMat);
    tail.rotation.x = -Math.PI / 2.3;
    tail.position.set(0, 0.88, -1.15);
    g.add(tail);

    const legs = [];
    [[-0.36, 0.35], [0.36, 0.35], [-0.36, -0.35], [0.36, -0.35]].forEach(([lx, lz]) => {
      const lg = new T.Mesh(new T.CylinderGeometry(0.16, 0.14, 0.65, 10), dMat);
      lg.position.set(lx, 0.35, lz);
      g.add(lg);
      legs.push(lg);
    });

    g.userData = {
      update(t, happy) {
        tail.rotation.z = Math.sin(t * (happy ? 14 : 6)) * 0.28;
        head.rotation.y = Math.sin(t * 3) * 0.22;
        g.position.y = happy ? Math.abs(Math.sin(t * 9)) * 0.65 : Math.abs(Math.sin(t * 5)) * 0.12;
      }
    };
    return g;
  }

  // ================= 5. VILLAIN DR. BEX HOVER SAUCER + PURPLE ENERGY CAGE =================
  function createVillainCraft(villainKey) {
    const g = new T.Group();
    const saucer = new T.Mesh(new T.CylinderGeometry(1.15, 1.45, 0.45, 16), mat(0x3b0764, { metalness: 0.6 }));
    const ring = new T.Mesh(new T.TorusGeometry(1.42, 0.11, 8, 20), glowMat(0xc084fc, 1.3));
    ring.rotation.x = Math.PI / 2;
    g.add(saucer, ring);
    const pilot = createCartoonHuman(villainKey === "hao" ? "hao" : "bex");
    pilot.position.set(0, 0.15, 0);
    pilot.scale.setScalar(0.85);
    g.add(pilot);
    g.userData = { pilot };
    return g;
  }

  function createEnergyCage() {
    const g = new T.Group();
    const barMat = glowMat(0xa855f7, 1.2);
    const topR = new T.Mesh(new T.TorusGeometry(1.45, 0.08, 8, 20), barMat);
    topR.rotation.x = Math.PI / 2; topR.position.y = 2.25;
    const botR = new T.Mesh(new T.TorusGeometry(1.45, 0.08, 8, 20), barMat);
    botR.rotation.x = Math.PI / 2; botR.position.y = 0.12;
    g.add(topR, botR);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bar = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 2.2, 8), barMat);
      bar.position.set(Math.cos(a) * 1.42, 1.18, Math.sin(a) * 1.42);
      g.add(bar);
    }
    return g;
  }

  // ================= 6. 3D HOME LIVING ROOM SCENE =================
  function buildHomeScene3D(scene) {
    const grp = new T.Group();
    // Warm sunlit wood floor
    const floor = new T.Mesh(new T.PlaneGeometry(24, 18), mat(0xb87b44, { roughness: 0.65 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    grp.add(floor);

    // Cozy rug
    const rug = new T.Mesh(new T.BoxGeometry(7.2, 0.04, 4.4), mat(0xf3d59b, { roughness: 0.9 }));
    rug.position.set(0, 0.02, 0.8);
    rug.receiveShadow = true;
    grp.add(rug);

    // Back & Side Pastel Walls
    const wallMat = mat(0xeec8a8, { roughness: 0.85 });
    const backWall = new T.Mesh(new T.BoxGeometry(24, 8, 0.4), wallMat);
    backWall.position.set(0, 4, -5.2);
    grp.add(backWall);

    // Big Sunny Window showing bright blue sky
    const winFrame = new T.Mesh(new T.BoxGeometry(5.6, 3.2, 0.2), mat(0x92400e));
    winFrame.position.set(-3.2, 3.6, -4.95);
    const winSky = new T.Mesh(new T.PlaneGeometry(5.1, 2.7), glowMat(0x7dd3fc, 0.6));
    winSky.position.set(-3.2, 3.6, -4.82);
    grp.add(winFrame, winSky);

    // Cozy Sofa
    const sofaBase = new T.Mesh(new T.BoxGeometry(4.2, 0.72, 1.45), mat(0xfef9c3));
    sofaBase.position.set(-3.2, 0.42, -3.2); sofaBase.castShadow = true;
    const sofaBack = new T.Mesh(new T.BoxGeometry(4.2, 0.95, 0.35), mat(0xfef08a));
    sofaBack.position.set(-3.2, 1.05, -3.8);
    grp.add(sofaBase, sofaBack);

    // Wooden Dining Table + Colorful Fruit Bowl
    const tableTop = new T.Mesh(new T.BoxGeometry(3.4, 0.16, 1.9), mat(0xb45309));
    tableTop.position.set(3.4, 1.15, -2.5); tableTop.castShadow = true;
    grp.add(tableTop);
    [[-1.4, -0.75], [1.4, -0.75], [-1.4, 0.75], [1.4, 0.75]].forEach(([lx, lz]) => {
      const leg = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 1.15, 8), mat(0x92400e));
      leg.position.set(3.4 + lx, 0.57, -2.5 + lz);
      grp.add(leg);
    });
    const bowl = new T.Mesh(new T.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xf8fafc));
    bowl.position.set(3.4, 1.45, -2.5);
    const apple = new T.Mesh(new T.SphereGeometry(0.16, 10, 10), mat(0xef4444));
    apple.position.set(3.25, 1.38, -2.45);
    const orange = new T.Mesh(new T.SphereGeometry(0.15, 10, 10), mat(0xf97316));
    orange.position.set(3.55, 1.38, -2.55);
    grp.add(bowl, apple, orange);

    // Glowing Interactive Life Item Pedestal in foreground
    const pedestal = new T.Group();
    pedestal.position.set(0, 0, 2.2);
    const pRing = new T.Mesh(new T.TorusGeometry(0.72, 0.07, 8, 24), glowMat(0x38bdf8, 1.2));
    pRing.rotation.x = Math.PI / 2; pRing.position.y = 0.08;
    const orb = new T.Mesh(new T.OctahedronGeometry(0.42, 1), glowMat(0xfacc15, 0.9));
    orb.position.y = 0.95;
    pedestal.add(pRing, orb);
    grp.add(pedestal);

    // Quantum Alert Cyan Light (hidden until alert fires)
    const alertLight = new T.PointLight(0x38bdf8, 0, 18);
    alertLight.position.set(0, 4.5, 0);
    grp.add(alertLight);

    scene.add(grp);
    return { group: grp, pedestal, orb, alertLight };
  }

  // ================= 7. 3D ADVENTURE TRACK WORLD (GRASSLAND / VOLCANO / JUNGLE) =================
  function buildAdventureTrack3D(scene, theme) {
    const grp = new T.Group();
    const isVolcano = theme === "volcano";

    // Ground plane
    const ground = new T.Mesh(
      new T.PlaneGeometry(160, 260),
      mat(isVolcano ? 0x4a2e22 : 0x22a854, { roughness: 0.85 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -70;
    ground.receiveShadow = true;
    grp.add(ground);

    // Wide Golden-Stone Adventure Track
    const road = new T.Mesh(
      new T.PlaneGeometry(11.5, 260),
      mat(isVolcano ? 0x6b4730 : 0xb57c3c, { roughness: 0.78 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.03, -70);
    road.receiveShadow = true;
    grp.add(road);

    // Glowing Track Edges & Moving Scenery Props
    const scrollProps = [];
    const stripeMat = glowMat(0xfef08a, 0.6);
    for (let i = 0; i < 24; i++) {
      const z = 10 - i * 10;
      const stripe = new T.Mesh(new T.BoxGeometry(0.28, 0.04, 3.6), stripeMat);
      stripe.position.set(0, 0.05, z);
      grp.add(stripe);
      scrollProps.push(stripe);

      // Left & Right scenery (Trees, Crystals, Volcano Rocks)
      [-8.5 - (i % 3) * 2.2, 8.5 + ((i + 1) % 3) * 2.2].forEach((sx) => {
        const prop = new T.Group();
        prop.position.set(sx, 0, z);
        if (isVolcano && i % 2 === 0) {
          const crys = new T.Mesh(new T.ConeGeometry(0.85, 3.4, 6), glowMat(0xa855f7, 0.85));
          crys.position.y = 1.7;
          prop.add(crys);
        } else {
          const trunk = new T.Mesh(new T.CylinderGeometry(0.28, 0.42, 2.4, 8), mat(0x78350f));
          trunk.position.y = 1.2;
          const crown = new T.Mesh(new T.SphereGeometry(1.45, 10, 10), mat(isVolcano ? 0x15803d : 0x16a34a));
          crown.position.y = 3.0;
          prop.add(trunk, crown);
        }
        grp.add(prop);
        scrollProps.push(prop);
      });
    }

    // Distant Mountains / Volcano Peak
    for (let m = -2; m <= 2; m++) {
      const mh = m === 0 ? 28 : 18 + Math.abs(m) * 2;
      const peak = new T.Mesh(
        new T.ConeGeometry(14, mh, 7),
        mat(isVolcano ? 0x3f2e26 : 0x22c55e, { roughness: 0.9 })
      );
      peak.position.set(m * 22, mh / 2 - 1, -135);
      grp.add(peak);
      if (isVolcano && m === 0) {
        const lava = new T.Mesh(new T.ConeGeometry(4.5, 6, 7), glowMat(0xf97316, 1.4));
        lava.position.set(0, mh - 2, -135);
        grp.add(lava);
      }
    }

    // Fluffy Cartoon Clouds
    const cloudMat = mat(0xffffff, { roughness: 0.9 });
    for (let c = 0; c < 6; c++) {
      const cl = new T.Group();
      cl.position.set(-38 + c * 15, 18 + (c % 2) * 4, -80 - (c % 3) * 18);
      for (let b = 0; b < 3; b++) {
        const puff = new T.Mesh(new T.SphereGeometry(2.4 - b * 0.4, 10, 10), cloudMat);
        puff.position.set((b - 1) * 2.1, b === 1 ? 0.8 : 0, 0);
        cl.add(puff);
      }
      grp.add(cl);
    }

    // Collectible Spinning 3D Gold Stars + Purple Villain Laser Obstacles
    const stars = [];
    const obstacles = [];
    for (let i = 0; i < 6; i++) {
      const st = new T.Mesh(new T.OctahedronGeometry(0.55, 0), glowMat(0xfacc15, 1.1));
      st.position.set(((i % 3) - 1) * 3.0, 1.25, -24 - i * 18);
      grp.add(st);
      stars.push(st);
    }
    for (let i = 0; i < 3; i++) {
      const ob = new T.Group();
      const bar = new T.Mesh(new T.BoxGeometry(2.8, 0.85, 0.55), glowMat(0xa855f7, 1.1));
      bar.position.y = 0.5;
      ob.add(bar);
      ob.position.set((((i + 1) % 3) - 1) * 3.0, 0, -34 - i * 28);
      grp.add(ob);
      obstacles.push(ob);
    }

    scene.add(grp);
    return { group: grp, scrollProps, stars, obstacles };
  }

  window.MODELS_3D = {
    createCartoonHuman,
    createThunderTransformer,
    createTeammateCar,
    createDino3D,
    createVillainCraft,
    createEnergyCage,
    buildHomeScene3D,
    buildAdventureTrack3D,
    glowMat,
    mat
  };
})();
