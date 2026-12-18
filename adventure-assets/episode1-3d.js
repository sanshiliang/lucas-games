/* 跟着卢修去冒险 · 第 1 关《早餐大乌龙 & 小三角龙回家》6 幕 10 分钟完整 3D 灰盒引擎 */
(function () {
  const T = window.THREE;
  const M = window.MODELS_3D;

  let host = null;
  let active = false;
  let actNum = 1;
  let subPhase = "";
  let stepId = 0; // incremented on every act/step change to invalidate old callbacks
  let idleTimer = null;
  let timers = [];
  let objs = {};
  let keysDown = {};
  let touchStart = null;

  const $ = (id) => document.getElementById(id);

  function addTimer(fn, ms) {
    const myStep = stepId;
    const id = setTimeout(() => {
      if (!active || myStep !== stepId) return;
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
  }

  function setIdleHint(hintKey, sp, zh, targetSelector) {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    const myStep = stepId;
    idleTimer = setTimeout(() => {
      if (!active || myStep !== stepId) return;
      const el = targetSelector ? document.querySelector(targetSelector) : document.querySelector(".ep1-primary-btn");
      if (el) el.classList.add("ep1-hint-glow");
      if (hintKey && !host.DialogueQueue.isBusy()) {
        host.sayStory(hintKey, sp || "kaila", "", zh || "点一下发光按钮试试吧！", false, null, { gapAfter: 900, tag: "ep1_hint", replaceSameTag: true });
      }
      // Repeat gently every 11s if still stuck
      setIdleHint(hintKey, sp, zh, targetSelector);
    }, 8500);
  }

  function clearIdleHint() {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    document.querySelectorAll(".ep1-hint-glow").forEach((el) => el.classList.remove("ep1-hint-glow"));
  }

  function say(key, sp, en, zh, opts) {
    opts = opts || {};
    const isStudent = sp === "student";
    const gap = opts.gapAfter != null ? opts.gapAfter : 950;
    return host.sayStory(key, isStudent ? "lucas" : sp, en, zh, isStudent, opts.onEnd || null, {
      gapAfter: gap,
      onStart: opts.onStart,
      chain: opts.chain !== false,
      tag: opts.tag,
      replaceSameTag: opts.replaceSameTag
    });
  }

  function saySeq(lines, onAllDone) {
    const myStep = stepId;
    if (!lines || !lines.length) {
      if (onAllDone && active && myStep === stepId) onAllDone();
      return;
    }
    lines.forEach((ln, idx) => {
      const isLast = idx === lines.length - 1;
      say(ln.key, ln.sp, ln.en || "", ln.zh || "", {
        gapAfter: ln.gap != null ? ln.gap : 950,
        chain: !isLast,
        onStart: ln.onStart,
        onEnd: () => {
          if (!active || myStep !== stepId) return;
          if (ln.onEnd) ln.onEnd();
          if (isLast && onAllDone) onAllDone();
        }
      });
    });
  }

  // ================= 3D GREYBOX PROP HELPERS =================
  function createPlate3D(glowing) {
    const g = new T.Group();
    const rim = new T.Mesh(new T.CylinderGeometry(0.46, 0.36, 0.08, 18), M.mat(0xffffff, { roughness: 0.3 }));
    g.add(rim);
    const inner = new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 0.09, 18), glowing ? M.glowMat(0xfacc15, 0.7) : M.mat(0xbae6fd));
    inner.position.y = 0.01;
    g.add(inner);
    return g;
  }

  function createJar3D(color, isSalt) {
    const g = new T.Group();
    const body = new T.Mesh(new T.CylinderGeometry(0.18, 0.2, 0.44, 14), M.mat(color, { roughness: 0.25 }));
    body.position.y = 0.22;
    g.add(body);
    const cap = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.1, 14), M.mat(isSalt ? 0x38bdf8 : 0xf472b6, { metalness: 0.3 }));
    cap.position.y = 0.47;
    g.add(cap);
    const badge = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.04), M.glowMat(isSalt ? 0xe0f2fe : 0xfde047, 0.6));
    badge.position.set(0, 0.24, 0.19);
    g.add(badge);
    return g;
  }

  function createPancake3D(scale) {
    const g = new T.Group();
    const s = scale || 1;
    const cake = new T.Mesh(new T.CylinderGeometry(0.42 * s, 0.44 * s, 0.1 * s, 18), M.mat(0xf59e0b, { roughness: 0.65 }));
    g.add(cake);
    const butter = new T.Mesh(new T.BoxGeometry(0.16 * s, 0.06 * s, 0.16 * s), M.mat(0xfef08a));
    butter.position.y = 0.07 * s;
    g.add(butter);
    return g;
  }

  function createFernBush3D() {
    const g = new T.Group();
    for (let i = 0; i < 7; i++) {
      const leaf = new T.Mesh(new T.ConeGeometry(0.42, 1.5, 5), M.mat(i % 2 ? 0x16a34a : 0x22c55e, { roughness: 0.8 }));
      const a = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.4, 0.65, Math.sin(a) * 0.4);
      leaf.rotation.z = Math.cos(a) * 0.55;
      leaf.rotation.x = Math.sin(a) * 0.55;
      g.add(leaf);
    }
    const glow = new T.Mesh(new T.SphereGeometry(0.35, 10, 10), M.glowMat(0x4ade80, 0.8));
    glow.position.y = 0.85;
    g.add(glow);
    return g;
  }

  function createMechHunterDino3D() {
    const g = new T.Group();
    const darkMetal = M.mat(0x312e81, { metalness: 0.65, roughness: 0.3 });
    const purpleGlow = M.glowMat(0xc084fc, 1.1);
    const greenEye = M.glowMat(0x4ade80, 1.6);

    const torso = new T.Mesh(new T.BoxGeometry(2.2, 1.6, 3.2), darkMetal);
    torso.position.set(0, 2.3, 0);
    g.add(torso);

    const chestCore = new T.Mesh(new T.OctahedronGeometry(0.55, 0), purpleGlow);
    chestCore.position.set(0, 2.3, 1.65);
    g.add(chestCore);

    const head = new T.Group();
    head.position.set(0, 3.5, 1.9);
    const skull = new T.Mesh(new T.BoxGeometry(1.4, 1.0, 1.8), darkMetal);
    head.add(skull);
    [-0.4, 0.4].forEach((x) => {
      const eye = new T.Mesh(new T.SphereGeometry(0.18, 10, 10), greenEye);
      eye.position.set(x, 0.15, 0.88);
      head.add(eye);
    });
    const jaw = new T.Mesh(new T.BoxGeometry(1.2, 0.32, 1.4), M.mat(0x64748b, { metalness: 0.7 }));
    jaw.position.set(0, -0.58, 0.15);
    head.add(jaw);
    g.add(head);

    const tail = new T.Group();
    tail.position.set(0, 2.0, -1.6);
    for (let i = 0; i < 4; i++) {
      const seg = new T.Mesh(new T.BoxGeometry(0.9 - i * 0.16, 0.8 - i * 0.14, 1.0), i === 3 ? purpleGlow : darkMetal);
      seg.position.set(0, -i * 0.12, -0.5 - i * 0.9);
      tail.add(seg);
    }
    g.add(tail);

    [-0.85, 0.85].forEach((x) => {
      const leg = new T.Mesh(new T.BoxGeometry(0.65, 1.9, 0.9), M.mat(0x1e1b4b, { metalness: 0.6 }));
      leg.position.set(x, 0.95, 0);
      g.add(leg);
    });

    g.userData = { head, tail, chestCore };
    return g;
  }

  function createZongziHao3D() {
    const g = new T.Group();
    const wrap = new T.Mesh(new T.SphereGeometry(0.95, 14, 12), M.glowMat(0xa855f7, 0.55));
    wrap.scale.set(0.95, 1.15, 0.95);
    g.add(wrap);
    for (let i = 0; i < 3; i++) {
      const band = new T.Mesh(new T.TorusGeometry(0.92, 0.06, 8, 18), M.glowMat(0xe879f9, 1.1));
      band.rotation.x = Math.PI / 2 + (i - 1) * 0.4;
      g.add(band);
    }
    const head = new T.Mesh(new T.SphereGeometry(0.36, 12, 12), M.mat(0xffdbb5));
    head.position.set(0, 1.1, 0);
    g.add(head);
    return g;
  }

  // ================= OVERLAY UI HELPERS =================
  function getOverlay() { return $("stage-overlays"); }

  function renderActPicker() {
    let picker = $("ep1-act-picker");
    if (picker) return;
    const hud = document.querySelector("#screen-play .play-hud");
    if (!hud) return;
    const rightGroup = document.createElement("div");
    rightGroup.id = "ep1-act-picker";
    rightGroup.className = "ep1-picker-wrap";
    rightGroup.innerHTML =
      '<button class="pill ep1-picker-btn" id="btn-ep1-acts">📑 选幕 ▾</button>' +
      '<div class="ep1-picker-menu hidden" id="ep1-picker-menu">' +
      [
        [1, "第 1 幕 · 早餐大乌龙"],
        [2, "第 2 幕 · 警报与变身"],
        [3, "第 3 幕 · 峡谷追线索"],
        [4, "第 4 幕 · 破解陷阱门"],
        [5, "第 5 幕 · 机甲BOSS战"],
        [6, "第 6 幕 · 煎饼盖头上"]
      ].map(([n, label]) => '<button class="ep1-picker-item" data-act="' + n + '">' + label + "</button>").join("") +
      "</div>";
    const spk = $("btn-play-speaker");
    hud.insertBefore(rightGroup, spk);

    const btn = $("btn-ep1-acts");
    const menu = $("ep1-picker-menu");
    btn.onclick = (e) => {
      e.stopPropagation();
      menu.classList.toggle("hidden");
    };
    menu.querySelectorAll(".ep1-picker-item").forEach((it) => {
      it.onclick = (e) => {
        e.stopPropagation();
        menu.classList.add("hidden");
        const targetAct = parseInt(it.dataset.act, 10);
        jumpToAct(targetAct);
      };
    });
  }

  function removeActPicker() {
    const picker = $("ep1-act-picker");
    if (picker) picker.remove();
  }

  function updateActPickerActive(n) {
    document.querySelectorAll("#ep1-picker-menu .ep1-picker-item").forEach((it) => {
      it.classList.toggle("active", parseInt(it.dataset.act, 10) === n);
    });
  }

  function addBubble(opts) {
    const ov = getOverlay();
    const b = document.createElement("button");
    b.className = "ep1-bubble ep1-primary-btn " + (opts.cls || "");
    b.style.left = (opts.left || 50) + "%";
    b.style.top = (opts.top || 48) + "%";
    if (opts.id) b.id = opts.id;
    b.innerHTML =
      '<span class="ep1-b-emoji">' + (opts.emoji || "✨") + "</span>" +
      '<span class="ep1-b-en">' + (opts.en || "") + "</span>" +
      (opts.zh ? '<span class="ep1-b-zh">' + opts.zh + "</span>" : "");
    b.onclick = () => {
      clearIdleHint();
      host.playSfx(opts.sfx || "pop");
      if (!opts.keep) {
        b.classList.add("popped");
        b.disabled = true;
        setTimeout(() => b.remove(), 220);
      }
      if (opts.onClick) opts.onClick(b);
    };
    ov.appendChild(b);
    return b;
  }

  function showCommBanner(spName, imgPath, text) {
    let box = $("ep1-comm-banner");
    if (!box) {
      box = document.createElement("div");
      box.id = "ep1-comm-banner";
      box.className = "ep1-comm-card";
      getOverlay().appendChild(box);
    }
    box.innerHTML =
      '<img src="' + imgPath + '" alt="">' +
      '<div><div class="ep1-comm-title">📡 量子视频通讯 · ' + spName + '</div><div class="ep1-comm-text">' + text + "</div></div>";
  }

  function hideCommBanner() {
    const box = $("ep1-comm-banner");
    if (box) box.remove();
  }

  function setCluesBar(states) {
    let bar = $("ep1-clues-bar");
    if (!states) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ep1-clues-bar";
      bar.className = "ep1-clues-bar";
      getOverlay().appendChild(bar);
    }
    const items = [
      { icon: "🐾", label: "脚印", on: !!states[0] },
      { icon: "🌿", label: "蕨叶", on: !!states[1] },
      { icon: "🥨", label: "零食网线", on: !!states[2] }
    ];
    bar.innerHTML = items.map((it) =>
      '<span class="ep1-clue-slot ' + (it.on ? "found" : "") + '">' + it.icon + " " + it.label + (it.on ? " ✓" : "") + "</span>"
    ).join("");
  }

  // ================= ACT 1: 搞笑家庭日常开场 =================
  function enterAct1() {
    stepId++;
    actNum = 1;
    subPhase = "intro";
    clearTimers();
    host.clearOverlays();
    updateActPickerActive(1);
    host.setHudAct("第 1 幕 · 搞笑家庭日常");
    $("drive-progress").classList.add("hidden");

    host.resetWorld(0xfef3c7, null);
    const root = host.getWorldRoot();
    const home = M.buildHomeScene3D(root);

    const dad = M.createCartoonHuman("dad");
    dad.position.set(-2.3, 0, -1.2); dad.rotation.y = 0.25;
    const mom = M.createCartoonHuman("mom");
    mom.position.set(2.3, 0, -1.2); mom.rotation.y = -0.25;
    const lucas = M.createCartoonHuman("student");
    lucas.position.set(0, 0, 1.5); lucas.rotation.y = Math.PI;
    root.add(dad, mom, lucas);

    // Table props: batter bowl, salt & sugar jars side-by-side, photo frame, pancakes, 3 glowing plate slots
    const bowl = new T.Mesh(new T.CylinderGeometry(0.45, 0.3, 0.28, 16), M.mat(0xfde68a));
    bowl.position.set(1.2, 1.05, -0.3);
    root.add(bowl);

    const saltJar = createJar3D(0xf8fafc, true);
    saltJar.position.set(1.9, 0.92, -0.25);
    const sugarJar = createJar3D(0xfef08a, false);
    sugarJar.position.set(2.4, 0.92, -0.25);
    root.add(saltJar, sugarJar);

    const pancakeStack = createPancake3D(1.05);
    pancakeStack.position.set(0, 0.98, -0.35);
    root.add(pancakeStack);

    // Family photo frame on table
    const frame = new T.Mesh(new T.BoxGeometry(0.55, 0.45, 0.08), M.glowMat(0xf59e0b, 0.35));
    frame.position.set(-1.3, 1.15, -0.5);
    frame.rotation.y = 0.35;
    root.add(frame);

    // 3 plate slots on the table
    const platePositions = [[-1.5, 0.95, 0.15], [0, 0.95, 0.35], [1.5, 0.95, 0.15]];
    const placedPlates = [];
    const slotRings = platePositions.map(([x, y, z]) => {
      const ring = new T.Mesh(new T.TorusGeometry(0.45, 0.05, 8, 22), M.glowMat(0x38bdf8, 0.9));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, y, z);
      ring.visible = false;
      root.add(ring);
      return ring;
    });

    // Salt particles group (hidden until Mom pours salt)
    const saltParticles = new T.Group();
    saltParticles.visible = false;
    for (let i = 0; i < 24; i++) {
      const p = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.06), M.mat(0xffffff));
      p.position.set((Math.random() - 0.5) * 0.35, Math.random() * 0.9, (Math.random() - 0.5) * 0.35);
      saltParticles.add(p);
    }
    saltParticles.position.set(1.2, 1.25, -0.3);
    root.add(saltParticles);

    objs = { home, dad, mom, lucas, saltJar, sugarJar, bowl, pancakeStack, slotRings, placedPlates, saltParticles, saltPouring: false, lucasJump: false };
    host.camera.position.set(0, 4.4, 7.2);
    host.camera.lookAt(0, 1.3, -0.4);

    // Opening dialogue
    saySeq([
      { key: "ep1_a1_01", sp: "dad", en: "Good morning, Lucas!", zh: "早上好，Lucas！" },
      { key: "ep1_a1_02", sp: "dad", en: "It's Saturday! Breakfast time!", zh: "今天是星期六，我们一起吃早餐吧。" },
      { key: "ep1_a1_03", sp: "mom", en: "Super sweet pancakes!", zh: "早安！妈妈今天要做——超级无敌甜煎饼！" }
    ], () => {
      subPhase = "greet";
      addBubble({
        id: "ep1-btn-gm",
        emoji: "☀️",
        en: "Good morning!",
        zh: "向爸爸妈妈打招呼",
        left: 50, top: 44,
        onClick: () => {
          say("ep1_a1_04", "student", "Good morning, Mom! Good morning, Dad!", "早上好妈妈！早上好爸爸！", {
            onEnd: () => startAct1ExploreAndPlates()
          });
        }
      });
      setIdleHint("ep1_a1_h1", "dad", "点一下发光的 Good morning 气泡，跟爸爸妈妈打招呼吧！", "#ep1-btn-gm");
    });
  }

  function startAct1ExploreAndPlates() {
    subPhase = "explore_plates";
    host.clearOverlays();
    objs.slotRings.forEach((r) => { r.visible = true; });

    // Top-row table exploration hotspots (Dad, Mom, Family photo, Pancakes)
    const exploreBar = document.createElement("div");
    exploreBar.className = "ep1-explore-row";
    exploreBar.innerHTML = '<div class="ep1-tip-pill">👆 可以点桌上的家人和早餐学英文，再点亮 3 个盘子帮爸爸摆餐具！</div>';
    getOverlay().appendChild(exploreBar);

    const pins = [
      { id: "pin-dad",    emoji: "👨", en: "Dad",       left: 22, top: 28, key: "ep1_a1_05", sp: "dad",     subEn: "I'm Dad.",          subZh: "我是温柔爸爸。" },
      { id: "pin-family", emoji: "🖼️", en: "My family", left: 38, top: 32, key: "ep1_a1_07", sp: "student", subEn: "My family!",        subZh: "我的家人！" },
      { id: "pin-cake",   emoji: "🥞", en: "Breakfast", left: 60, top: 32, key: "ep1_a1_08", sp: "mom",     subEn: "Breakfast! Yummy!", subZh: "美味的早餐！" },
      { id: "pin-mom",    emoji: "👩", en: "Mom",       left: 78, top: 28, key: "ep1_a1_06", sp: "mom",     subEn: "I'm Mom!",          subZh: "我是搞笑妈妈！" }
    ];
    pins.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "ep1-mini-pin";
      btn.id = p.id;
      btn.style.left = p.left + "%";
      btn.style.top = p.top + "%";
      btn.innerHTML = "<span>" + p.emoji + "</span><b>" + p.en + "</b>";
      btn.onclick = () => {
        btn.classList.add("visited");
        host.playSfx("pop");
        say(p.key, p.sp, p.subEn, p.subZh, { gapAfter: 800, tag: "a1_pin", replaceSameTag: true });
      };
      getOverlay().appendChild(btn);
    });

    // 3 Glowing Plates to place on table seats
    let platesPlaced = 0;
    const plateCoords = [[32, 60], [50, 62], [68, 60]];
    const platePos3D = [[-1.5, 0.96, 0.15], [0, 0.96, 0.35], [1.5, 0.96, 0.15]];

    say("ep1_a1_09", "dad", "Lucas, can you help me?", "Lucas，帮爸爸把三个发光盘子摆到座位上吧！", { gapAfter: 900 });

    plateCoords.forEach(([lx, ty], idx) => {
      addBubble({
        id: "ep1-plate-" + idx,
        cls: "ep1-plate-btn",
        emoji: "🍽️",
        en: "Plate " + (idx + 1),
        zh: "摆到座位上",
        left: lx, top: ty,
        onClick: () => {
          const pl = createPlate3D(true);
          pl.position.set(platePos3D[idx][0], platePos3D[idx][1], platePos3D[idx][2]);
          host.getWorldRoot().add(pl);
          objs.placedPlates.push(pl);
          objs.slotRings[idx].visible = false;
          platesPlaced++;
          host.showActionPop(window.innerWidth * (lx / 100), window.innerHeight * 0.45, "叮！摆好第 " + platesPlaced + " 个盘子！");
          if (platesPlaced >= 3) {
            clearIdleHint();
            host.clearOverlays();
            say("ep1_a1_10", "dad", "Thank you, Lucas. Well done!", "谢谢你 Lucas，做得太棒了！", {
              onEnd: () => runAct1SaltComedy()
            });
          } else {
            setIdleHint("ep1_a1_h2", "dad", "继续点发光的盘子，把剩下的摆到座位上吧！", ".ep1-plate-btn");
          }
        }
      });
    });
    setIdleHint("ep1_a1_h2", "dad", "点一下发光的盘子，把它放到餐桌的座位上吧！", ".ep1-plate-btn");
  }

  function runAct1SaltComedy() {
    subPhase = "salt_comedy";
    objs.saltPouring = true;
    objs.saltParticles.visible = true;
    host.playSfx("comedy");
    saySeq([
      {
        key: "ep1_a1_11", sp: "mom", en: "More sugar! So sweet!", zh: "嘿嘿，多放点糖，甜甜的！", gap: 1150,
        onStart: () => { objs.saltJar.position.set(1.25, 2.05, -0.3); objs.saltJar.rotation.z = 2.2; }
      },
      {
        key: "ep1_a1_12", sp: "dad", en: "Honey... that's salt.", zh: "亲爱的……你拿的好像是盐。",
        onStart: () => { objs.saltPouring = false; objs.saltParticles.visible = false; }
      },
      {
        key: "ep1_a1_13", sp: "mom", en: "SALT?! Oh no!", zh: "盐？！啊——我的甜煎饼变成咸煎饼啦！",
        onStart: () => { host.playSfx("comedy"); host.setShake(0.25); }
      },
      {
        key: "ep1_a1_14", sp: "student", en: "Salty! Water, please!", zh: "好咸呀！我要喝水！",
        onStart: () => { objs.lucasJump = true; host.playSfx("jump"); }
      },
      {
        key: "ep1_a1_15", sp: "dad", en: "It's okay, I'll make a sweet one.", zh: "没关系，爸爸再调一份甜的。",
        onStart: () => { objs.lucasJump = false; }
      },
      {
        key: "ep1_a1_16", sp: "mom", en: "Sweet celebration pancakes later!", zh: "等你回来，妈妈一定做一盘真正甜的庆功煎饼！",
        onStart: () => { objs.saltJar.position.set(1.9, 0.92, -0.25); objs.saltJar.rotation.z = 0; }
      }
    ], () => {
      enterAct2();
    });
  }

  // ================= ACT 2: 量子危机警报 & 英雄变身 =================
  function enterAct2() {
    stepId++;
    actNum = 2;
    subPhase = "alert";
    clearTimers();
    host.clearOverlays();
    updateActPickerActive(2);
    host.setHudAct("第 2 幕 · 警报与英雄变身");

    host.resetWorld(0x0f172a, null);
    const root = host.getWorldRoot();

    // Glowing holographic floor & quantum watch ring
    const floor = new T.Mesh(new T.CylinderGeometry(8, 8, 0.2, 32), M.mat(0x1e293b));
    floor.position.y = -0.1;
    root.add(floor);
    const watchRing = new T.Mesh(new T.TorusGeometry(2.6, 0.1, 10, 36), M.glowMat(0xfacc15, 1.4));
    watchRing.rotation.x = Math.PI / 2;
    watchRing.position.y = 0.08;
    root.add(watchRing);

    const student = M.createCartoonHuman("student");
    const hero = M.createCartoonHuman("hero");
    hero.visible = false;
    root.add(student, hero);

    // Floating holographic armor pieces
    const armorGroup = new T.Group();
    armorGroup.visible = false;
    for (let i = 0; i < 4; i++) {
      const p = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.25), M.glowMat(i % 2 ? 0xfacc15 : 0x38bdf8, 1.2));
      const a = (i / 4) * Math.PI * 2;
      p.position.set(Math.cos(a) * 3.2, 1.6 + (i % 2) * 0.5, Math.sin(a) * 3.2);
      armorGroup.add(p);
    }
    root.add(armorGroup);

    // Ludi mini raptor hopping on hologram side
    const ludi = M.createDino3D("xunmeng");
    ludi.scale.set(0.42, 0.42, 0.42);
    ludi.position.set(2.3, 0.1, -1.0);
    ludi.rotation.y = -0.6;
    root.add(ludi);

    // Quantum tunnel rings (hidden until summon)
    const tunnelGroup = new T.Group();
    tunnelGroup.visible = false;
    for (let i = 0; i < 12; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(4.2, 0.16, 10, 28), M.glowMat(i % 2 ? 0x38bdf8 : 0xfacc15, 1.3));
      ring.position.set(0, 1.8, -i * 5);
      tunnelGroup.add(ring);
    }
    root.add(tunnelGroup);

    objs = { watchRing, student, hero, armorGroup, ludi, tunnelGroup, orbitAngle: 0, orbitSpeed: 0.3, transformer: null, inTunnel: false, armorFly: 0 };
    host.camera.position.set(0, 3.0, 6.6);
    host.camera.lookAt(0, 1.5, 0);

    host.playSfx("alert");
    showCommBanner("卢修 & 凯拉", "adventure-assets/img/por-luxiu.webp", "恐龙峡谷紧急求救！小三角龙不见了！");

    saySeq([
      { key: "ep1_a2_01", sp: "luxiu", en: "Lucas! Emergency!", zh: "Lucas！紧急情况！" },
      { key: "ep1_a2_02", sp: "ludi",  en: "Ludi! Ludi!", zh: "路迪！路迪！（着急地跳）", gap: 800 },
      { key: "ep1_a2_03", sp: "luxiu", en: "A baby dinosaur is missing!", zh: "恐龙峡谷出事了！一只小恐龙不见了！" },
      { key: "ep1_a2_04", sp: "kaila", en: "Poachers set traps in the canyon!", zh: "是小三角龙。威烈团队在峡谷里布了捕捉网。" },
      { key: "ep1_a2_05", sp: "luxiu", en: "It's scared and hungry! We need you!", zh: "它一定很害怕，也很饿。Lucas，我们需要你！" }
    ], () => {
      subPhase = "accept";
      addBubble({
        id: "ep1-btn-letsgo",
        emoji: "🚨",
        en: "Let's go!",
        zh: "接受救援任务",
        left: 50, top: 54,
        onClick: () => {
          hideCommBanner();
          say("ep1_a2_06", "student", "Let's go! I'll help!", "出发！我来帮忙！", {
            onEnd: () => runAct2TransformSteps()
          });
        }
      });
      setIdleHint("ep1_a2_h1", "luxiu", "快点一下发光的 Let's go 按钮，一起出发吧！", "#ep1-btn-letsgo");
    });
  }

  function runAct2TransformSteps() {
    subPhase = "transform";
    objs.ludi.visible = false;
    objs.orbitSpeed = 1.6;
    const steps = [
      { id: "ep1-tr-1", emoji: "⭐", en: "Hero!",      zh: "步骤 1/3 · 激活英雄", left: 32, top: 44, key: "ep1_a2_07", subEn: "Hero Lucas!",             subZh: "英雄 Lucas！",           fx: () => { objs.armorGroup.visible = true; } },
      { id: "ep1-tr-2", emoji: "🛡️", en: "Armor on!",  zh: "步骤 2/3 · 穿上战甲", left: 68, top: 44, key: "ep1_a2_08", subEn: "Armor on!",               subZh: "黄金雷霆战甲合体！",      fx: () => { objs.armorFly = 1; objs.student.visible = false; objs.hero.visible = true; host.playSfx("transform"); } },
      { id: "ep1-tr-3", emoji: "⚡", en: "Transform!", zh: "步骤 3/3 · 变身完成", left: 50, top: 48, key: "ep1_a2_09", subEn: "Transform! Thunder Rex!", subZh: "变身！黄金雷龙侠！",      fx: () => { objs.armorGroup.visible = false; host.playSfx("transform"); host.setShake(0.3); } }
    ];

    function showStep(i) {
      if (i >= steps.length) {
        runAct2SummonRover();
        return;
      }
      const st = steps[i];
      addBubble({
        id: st.id, emoji: st.emoji, en: st.en, zh: st.zh, left: st.left, top: st.top, sfx: "transform",
        onClick: () => {
          st.fx();
          say(st.key, "lucas", st.subEn, st.subZh, {
            gapAfter: 850,
            onEnd: () => showStep(i + 1)
          });
        }
      });
      setIdleHint("ep1_a2_h2", "kaila", "点一下发光的变身节点，穿上英雄战甲！", "#" + st.id);
    }
    showStep(0);
  }

  function runAct2SummonRover() {
    subPhase = "summon";
    objs.hero.visible = false;
    const car = M.createThunderTransformer();
    car.position.set(0, 0, 0);
    car.rotation.y = Math.PI;
    host.getWorldRoot().add(car);
    objs.transformer = car;
    objs.orbitSpeed = 0.8;

    addBubble({
      id: "ep1-btn-rover",
      emoji: "🚙",
      en: "Thunder Rover!",
      zh: "召唤雷霆暴龙战车",
      left: 50, top: 48, sfx: "transform",
      onClick: () => {
        objs.inTunnel = true;
        objs.tunnelGroup.visible = true;
        objs.orbitSpeed = 0;
        host.camera.position.set(0, 3.2, 6.8);
        host.camera.lookAt(0, 1.4, -6);
        say("ep1_a2_10", "lucas", "Thunder Rover, go!", "雷霆暴龙战车，冲进量子隧道！", {
          onEnd: () => {
            // Arrive at Canyon with Luxiu & Kaila
            objs.inTunnel = false;
            objs.tunnelGroup.visible = false;
            const luxiuCar = M.createTeammateCar("luxiu");
            luxiuCar.position.set(-3.2, 0, -1.5); luxiuCar.rotation.y = Math.PI;
            const kailaCar = M.createTeammateCar("kaila");
            kailaCar.position.set(3.2, 0, -1.5); kailaCar.rotation.y = Math.PI;
            host.getWorldRoot().add(luxiuCar, kailaCar);
            host.scene.background = new T.Color(0xfdba74);
            saySeq([
              { key: "ep1_a2_11", sp: "luxiu", en: "Welcome, Lucas!", zh: "欢迎来到恐龙峡谷，Lucas！", gap: 900 },
              { key: "ep1_a2_12", sp: "kaila", en: "Stay with the team!", zh: "跟上队伍，别乱跑哦。", gap: 1000 }
            ], () => enterAct3());
          }
        });
      }
    });
    setIdleHint("ep1_a2_h3", "luxiu", "点一下 Thunder Rover，召唤你的雷霆暴龙战车！", "#ep1-btn-rover");
  }

  // ================= ACT 3: 恐龙峡谷 3D 追踪与线索搜集 =================
  function enterAct3() {
    stepId++;
    actNum = 3;
    subPhase = "intro";
    clearTimers();
    host.clearOverlays();
    updateActPickerActive(3);
    host.setHudAct("第 3 幕 · 恐龙峡谷追踪");

    host.resetWorld(0xfdba74, { color: 0xfdba74, near: 26, far: 130 });
    const root = host.getWorldRoot();
    const track = M.buildAdventureTrack3D(root, "volcano");

    const car = M.createThunderTransformer();
    car.position.set(0, 0, 2);
    car.rotation.y = Math.PI;
    const luxiuCar = M.createTeammateCar("luxiu");
    luxiuCar.position.set(-3.1, 0, -2.5); luxiuCar.rotation.y = Math.PI;
    const kailaCar = M.createTeammateCar("kaila");
    kailaCar.position.set(3.1, 0, -2.0); kailaCar.rotation.y = Math.PI;
    root.add(car, luxiuCar, kailaCar);

    // Canyon falling boulders for Driving Segment A
    const boulders = [];
    for (let i = 0; i < 4; i++) {
      const b = new T.Group();
      const rock = new T.Mesh(new T.DodecahedronGeometry(0.95, 0), M.mat(0x9a3412, { roughness: 0.9 }));
      rock.position.y = 0.95;
      const shadow = new T.Mesh(new T.CircleGeometry(1.1, 14), M.glowMat(0xef4444, 0.7));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.05;
      b.add(rock, shadow);
      b.position.set(((i % 3) - 1) * 3.0, 0, -28 - i * 24);
      b.visible = false;
      root.add(b);
      boulders.push(b);
    }

    // Purple sensor net for Driving Segment B
    const sensorNet = new T.Group();
    const netPanel = new T.Mesh(new T.BoxGeometry(5.6, 2.2, 0.3), M.glowMat(0xa855f7, 0.9));
    netPanel.position.set(-1.5, 1.1, 0);
    sensorNet.add(netPanel);
    sensorNet.position.set(0, 0, -45);
    sensorNet.visible = false;
    root.add(sensorNet);

    objs = {
      track, car, luxiuCar, kailaCar, boulders, sensorNet,
      lane: 0, carX: 0, jumpY: 0, jumpVy: 0, speed: 0, dist: 0,
      driving: false, seg: "", clues: [false, false, false],
      jumpedCount: 0, safeSide: 1, propGroup: null
    };
    setCluesBar(objs.clues);
    host.camera.position.set(0, 5.2, 9.6);
    host.camera.lookAt(0, 1.4, -10);

    saySeq([
      { key: "ep1_a3_01", sp: "kaila", en: "Let's search the canyon!", zh: "峡谷很大，我们分头找线索。" },
      {
        key: "ep1_a3_02", sp: "luxiu", en: "I'll check over there first!", zh: "我先去那边看看！", gap: 900,
        onStart: () => { objs.luxiuCar.position.z = -9; }
      },
      { key: "ep1_a3_03", sp: "kaila", en: "Luxiu, wait! Lucas, follow me!", zh: "卢修！等一下！Lucas，跟着我！" }
    ], () => {
      addBubble({
        id: "ep1-btn-follow",
        emoji: "🚙",
        en: "Follow me!",
        zh: "跟着凯拉出发追踪",
        left: 50, top: 48,
        onClick: () => {
          say("ep1_a3_04", "lucas", "Follow me!", "跟着我！出发！", {
            gapAfter: 800,
            onEnd: () => startAct3DriveA()
          });
        }
      });
      setIdleHint("ep1_a3_h1", "kaila", "点一下发光的 Follow me 按钮，开始追踪吧！", "#ep1-btn-follow");
    });
  }

  function showDrivePad(showJump) {
    let pad = $("ep1-drive-pad");
    if (pad) pad.remove();
    pad = document.createElement("div");
    pad.id = "ep1-drive-pad";
    pad.className = "ep1-drive-pad";
    pad.innerHTML =
      '<button class="ep1-pad-btn" id="ep1-pad-left">⬅️ Left</button>' +
      (showJump ? '<button class="ep1-pad-btn jump" id="ep1-pad-jump">⬆️ Jump over!</button>' : "") +
      '<button class="ep1-pad-btn" id="ep1-pad-right">➡️ Right</button>';
    getOverlay().appendChild(pad);

    $("ep1-pad-left").onclick = () => steerAct3(-1);
    $("ep1-pad-right").onclick = () => steerAct3(1);
    if (showJump) $("ep1-pad-jump").onclick = () => jumpAct3();
  }

  function hideDrivePad() {
    const pad = $("ep1-drive-pad");
    if (pad) pad.remove();
  }

  function steerAct3(dir) {
    if (!objs.driving) return;
    objs.lane = Math.max(-1, Math.min(1, objs.lane + dir));
    host.playSfx("pop");
    host.showActionPop(window.innerWidth * (dir < 0 ? 0.28 : 0.72), window.innerHeight * 0.42, dir < 0 ? "LEFT!" : "RIGHT!");
  }

  function jumpAct3() {
    if (!objs.driving || objs.jumpY > 0.1) return;
    objs.jumpVy = 14.5;
    objs.jumpedCount++;
    host.playSfx("jump");
    host.showActionPop(window.innerWidth * 0.5, window.innerHeight * 0.36, "Jump over!");
    if (objs.jumpedCount === 1) {
      say("ep1_a3_06", "lucas", "Jump over!", "跳过去啦！", { gapAfter: 800, tag: "a3_jump", replaceSameTag: true });
    }
  }

  function startAct3DriveA() {
    subPhase = "driveA";
    objs.driving = true;
    objs.seg = "A";
    objs.dist = 0;
    objs.speed = 19;
    objs.boulders.forEach((b, i) => { b.visible = true; b.position.z = -26 - i * 24; });
    $("drive-progress").classList.remove("hidden");
    $("prog-fill").style.width = "15%";
    showDrivePad(true);
    say("ep1_a3_05", "kaila", "Watch out! Rocks!", "小心前方落石！点跳起或左右躲开！", { gapAfter: 850 });
  }

  function startAct3Clue1() {
    subPhase = "clue1";
    objs.driving = false;
    objs.speed = 0;
    objs.boulders.forEach((b) => { b.visible = false; });
    hideDrivePad();
    $("prog-fill").style.width = "38%";

    // Add 3D big & small footprint rings on ground
    const g = new T.Group();
    const bigPrint = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.08, 12), M.glowMat(0xf59e0b, 0.8));
    bigPrint.position.set(-1.6, 0.06, -4.5);
    const smallPrint = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.08, 12), M.glowMat(0x38bdf8, 0.9));
    smallPrint.position.set(1.6, 0.06, -4.5);
    g.add(bigPrint, smallPrint);
    host.getWorldRoot().add(g);
    objs.propGroup = g;

    say("ep1_a3_08", "luxiu", "Look! Footprints!", "快看！泥地上有脚印！", {
      gapAfter: 900,
      onEnd: () => {
        addBubble({
          id: "ep1-btn-big", emoji: "🦖", en: "Big!", zh: "点大脚印看看", left: 36, top: 50,
          onClick: () => {
            say("ep1_a3_09", "luxiu", "Big foot! This is the dino mom.", "大脚印！这是三角龙妈妈的！", {
              gapAfter: 900,
              onEnd: () => {
                addBubble({
                  id: "ep1-btn-small", emoji: "🐾", en: "Small!", zh: "再点小脚印", left: 64, top: 50,
                  onClick: () => {
                    objs.clues[0] = true;
                    setCluesBar(objs.clues);
                    saySeq([
                      { key: "ep1_a3_10", sp: "lucas", en: "Small foot! The baby!", zh: "小脚印！是小三角龙宝宝！", gap: 900 },
                      { key: "ep1_a3_11", sp: "kaila", en: "The prints go to the stream.", zh: "小脚印往溪边去了。", gap: 950 }
                    ], () => {
                      if (objs.propGroup) { host.getWorldRoot().remove(objs.propGroup); objs.propGroup = null; }
                      startAct3DriveB();
                    });
                  }
                });
                setIdleHint("ep1_a3_h2", "luxiu", "再点一下发光的 Small 小脚印吧！", "#ep1-btn-small");
              }
            });
          }
        });
        setIdleHint("ep1_a3_h2", "luxiu", "先点一下发光的 Big 大脚印看看！", "#ep1-btn-big");
      }
    });
  }

  function startAct3DriveB() {
    subPhase = "driveB";
    objs.driving = true;
    objs.seg = "B";
    objs.dist = 0;
    objs.speed = 18;
    objs.lane = 0;
    objs.sensorNet.visible = true;
    objs.sensorNet.position.z = -55;
    showDrivePad(false);

    say("ep1_a3_12", "luxiu", "Watch out! A trap!", "小心！桥头有紫色感应网！往右边安全通道开！", {
      gapAfter: 850,
      onEnd: () => {
        if (subPhase !== "driveB") return;
        addBubble({
          id: "ep1-btn-turnr", emoji: "➡️", en: "Turn right!", zh: "向右绕开感应网", left: 68, top: 44,
          onClick: () => {
            objs.lane = 1;
            say("ep1_a3_14", "lucas", "Turn right!", "向右转！绕开紫色陷阱！", { gapAfter: 800 });
          }
        });
      }
    });
  }

  function startAct3Clue2() {
    subPhase = "clue2";
    objs.driving = false;
    objs.speed = 0;
    objs.sensorNet.visible = false;
    hideDrivePad();
    host.clearOverlays();
    setCluesBar(objs.clues);
    $("prog-fill").style.width = "68%";

    const fern = createFernBush3D();
    fern.position.set(0, 0, -4.5);
    host.getWorldRoot().add(fern);
    objs.propGroup = fern;

    addBubble({
      id: "ep1-btn-fern", emoji: "🌿", en: "Look inside!", zh: "拨开发光的蕨叶丛", left: 50, top: 46,
      onClick: () => {
        saySeq([
          { key: "ep1_a3_15", sp: "baby",  en: "Wooo...", zh: "呜——呜呜！（小三角龙的哭声）", gap: 900 },
          { key: "ep1_a3_16", sp: "lucas", en: "Listen! The baby is scared.", zh: "听！小宝宝很害怕。", gap: 950 },
          { key: "ep1_a3_17", sp: "kaila", en: "Don't worry, we're coming!", zh: "别怕，我们来救你了。", gap: 900 }
        ], () => {
          addBubble({
            id: "ep1-btn-thisway", emoji: "👉", en: "This way!", zh: "顺着方向去山洞", left: 56, top: 48,
            onClick: () => {
              objs.clues[1] = true;
              setCluesBar(objs.clues);
              say("ep1_a3_18", "lucas", "This way!", "这边走！", {
                gapAfter: 900,
                onEnd: () => {
                  if (objs.propGroup) { host.getWorldRoot().remove(objs.propGroup); objs.propGroup = null; }
                  startAct3Clue3();
                }
              });
            }
          });
        });
      }
    });
    setIdleHint("ep1_a3_h3", "kaila", "点一下晃动的发光蕨叶，听听里面的声音！", "#ep1-btn-fern");
  }

  function startAct3Clue3() {
    subPhase = "clue3";
    $("prog-fill").style.width = "90%";

    const g = new T.Group();
    const bag = new T.Mesh(new T.BoxGeometry(0.9, 1.1, 0.4), M.glowMat(0xa855f7, 0.7));
    bag.position.set(-0.6, 0.55, -4.2);
    const wire = new T.Mesh(new T.TorusGeometry(0.65, 0.08, 8, 18), M.glowMat(0xc084fc, 1.1));
    wire.rotation.x = Math.PI / 2;
    wire.position.set(0.6, 0.15, -4.2);
    g.add(bag, wire);
    host.getWorldRoot().add(g);
    objs.propGroup = g;

    addBubble({
      id: "ep1-btn-magnify", emoji: "🔎", en: "Check clues!", zh: "用放大镜检查零食袋和网线", left: 50, top: 46,
      onClick: () => {
        showCommBanner("杰名 & 欧泽", "adventure-assets/img/por-dad.webp", "分析完成：紫色电磁网 + 嫩蕨叶诱饵！");
        saySeq([
          { key: "ep1_a3_19", sp: "luxiu",   en: "Poachers' snack bag!", zh: "看！威烈团队的零食袋！", gap: 900 },
          { key: "ep1_a3_20", sp: "jieming", en: "It's an electric capture net!", zh: "我、我分析过了……紫色网线是他们的电磁捕捉网。", gap: 1000 },
          { key: "ep1_a3_21", sp: "ouze",    en: "Baby triceratops loves tender ferns!", zh: "还有，小三角龙最喜欢吃嫩蕨叶。它可能是被好吃的引走的。", gap: 1000 }
        ], () => {
          hideCommBanner();
          addBubble({
            id: "ep1-btn-hungry", emoji: "🌿", en: "Hungry!", zh: "小恐龙一定饿了", left: 50, top: 48,
            onClick: () => {
              objs.clues[2] = true;
              setCluesBar(objs.clues);
              $("prog-fill").style.width = "100%";
              saySeq([
                { key: "ep1_a3_22", sp: "lucas", en: "The baby is hungry!", zh: "小宝宝肚子饿啦！", gap: 950 },
                { key: "ep1_a3_23", sp: "kaila", en: "All clues found! The baby is behind the gate!", zh: "线索齐了！小三角龙就在门后面。", gap: 1000 }
              ], () => enterAct4());
            }
          });
        });
      }
    });
    setIdleHint("ep1_a3_h4", "luxiu", "点一下放大镜，检查零食袋和紫色网线！", "#ep1-btn-magnify");
  }

  // ================= ACT 4: 威烈团队陷阱大破解（4 步解谜 + 豪仔翻车） =================
  function enterAct4() {
    stepId++;
    actNum = 4;
    subPhase = "intro";
    clearTimers();
    host.clearOverlays();
    updateActPickerActive(4);
    host.setHudAct("第 4 幕 · 威烈团队陷阱破解");
    $("drive-progress").classList.add("hidden");

    host.resetWorld(0x312e81, null);
    const root = host.getWorldRoot();

    // Ground
    const ground = new T.Mesh(new T.PlaneGeometry(40, 40), M.mat(0x7c2d12, { roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    root.add(ground);

    // Big Purple Metal Gate (left & right doors)
    const gateGroup = new T.Group();
    const doorL = new T.Mesh(new T.BoxGeometry(3.2, 5.2, 0.5), M.mat(0x581c87, { metalness: 0.6 }));
    doorL.position.set(-1.65, 2.6, -5.5);
    const doorR = new T.Mesh(new T.BoxGeometry(3.2, 5.2, 0.5), M.mat(0x581c87, { metalness: 0.6 }));
    doorR.position.set(1.65, 2.6, -5.5);
    const gateWheel = new T.Mesh(new T.TorusGeometry(0.9, 0.14, 10, 20), M.glowMat(0xfacc15, 1.0));
    gateWheel.position.set(0, 2.6, -5.1);
    gateGroup.add(doorL, doorR, gateWheel);
    root.add(gateGroup);

    // Crackling Purple Electromagnetic Net in front of gate
    const emNet = new T.Group();
    for (let i = -2; i <= 2; i++) {
      const bar = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4.4, 8), M.glowMat(0xc084fc, 1.3));
      bar.position.set(i * 1.2, 2.2, -3.6);
      emNet.add(bar);
    }
    for (let j = 1; j <= 3; j++) {
      const hbar = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 5.6, 8), M.glowMat(0xa855f7, 1.3));
      hbar.rotation.z = Math.PI / 2;
      hbar.position.set(0, j * 1.1, -3.6);
      emNet.add(hbar);
    }
    root.add(emNet);

    // Bush on left for luring Hao
    const bush = createFernBush3D();
    bush.position.set(-4.2, 0, -1.5);
    root.add(bush);

    // 3 Crates on right (hidden until Hao leaves)
    const crates = [];
    const crateColors = [0x92400e, 0x7e22ce, 0x0f766e]; // middle index 1 is lightning energy box!
    for (let i = 0; i < 3; i++) {
      const c = new T.Mesh(new T.BoxGeometry(1.1, 1.1, 1.1), M.mat(crateColors[i], { roughness: 0.5 }));
      c.position.set(2.0 + (i - 1) * 1.5, 0.55, -1.8);
      root.add(c);
      crates.push(c);
    }

    // Characters: Hao dozing, Peina on high crate, Kaila car ready
    const hao = M.createCartoonHuman("hao");
    hao.position.set(0.4, 0, -2.1);
    const zongziHao = createZongziHao3D();
    zongziHao.position.set(-2.5, 0.9, -1.6);
    zongziHao.visible = false;

    const peinaCrate = new T.Mesh(new T.BoxGeometry(1.6, 2.2, 1.6), M.mat(0x4c1d95));
    peinaCrate.position.set(-4.6, 1.1, -4.6);
    const peina = M.createCartoonHuman("bex");
    peina.position.set(-4.6, 2.2, -4.6);
    peina.scale.set(0.9, 0.9, 0.9);

    const kailaCar = M.createTeammateCar("kaila");
    kailaCar.position.set(-3.2, 0, 2.2);
    kailaCar.rotation.y = 2.6;

    root.add(hao, zongziHao, peinaCrate, peina, kailaCar);

    objs = { doorL, doorR, gateWheel, emNet, bush, crates, hao, zongziHao, peina, kailaCar, haoFallen: false, zongziRoll: false, gateOpen: 0 };
    host.camera.position.set(0, 4.6, 7.6);
    host.camera.lookAt(0, 1.8, -3.5);

    saySeq([
      { key: "ep1_a4_01", sp: "peina", en: "Hehe, the baby dino is crying inside!", zh: "嘿嘿，小恐龙在里面哭鼻子呢。" },
      { key: "ep1_a4_02", sp: "hao",   en: "Who's there?! I wasn't sleeping!", zh: "谁？谁来了？我才没有睡着！" }
    ], () => startAct4Step1());
  }

  function startAct4Step1() {
    subPhase = "step1";
    addBubble({
      id: "ep1-a4-snacks", emoji: "🥨", en: "Look! Snacks!", zh: "第 1 步 · 把零食放灌木丛摇一摇", left: 26, top: 52,
      onClick: () => {
        say("ep1_a4_03", "lucas", "Look! Snacks!", "快看！这儿有零食！", {
          gapAfter: 850,
          onEnd: () => {
            objs.hao.position.set(-3.5, 0, -1.4);
            saySeq([
              { key: "ep1_a4_04", sp: "hao", en: "Snacks?! My snacks!", zh: "零食？！我的零食！", gap: 900 },
              {
                key: "ep1_a4_05", sp: "peina", en: "Hao! You clumsy fool!", zh: "豪仔！你这个倒霉蛋！", gap: 950,
                onStart: () => {
                  objs.haoFallen = true;
                  objs.hao.rotation.x = Math.PI / 2;
                  objs.hao.position.y = 0.35;
                  host.playSfx("comedy");
                  host.showActionPop(window.innerWidth * 0.3, window.innerHeight * 0.45, "啪叽！摔进零食堆！");
                }
              }
            ], () => startAct4Step2());
          }
        });
      }
    });
    setIdleHint("ep1_a4_h1", "luxiu", "点一下零食袋放到灌木丛后面，把豪仔引过来！", "#ep1-a4-snacks");
  }

  function startAct4Step2() {
    subPhase = "step2";
    host.clearOverlays();
    showCommBanner("杰名通讯支援", "adventure-assets/img/por-luxiu.webp", "找到贴着紫色闪电图标的能量箱！");
    say("ep1_a4_06", "jieming", "Find the box with the lightning icon!", "能量箱上有闪电图标，找到它！", {
      gapAfter: 900,
      onEnd: () => {
        const boxSpecs = [
          { id: "ep1-box-0", emoji: "🍎", en: "Box A", zh: "苹果箱", left: 32, ok: false },
          { id: "ep1-box-1", emoji: "⚡", en: "Find the switch!", zh: "闪电能量箱", left: 50, ok: true },
          { id: "ep1-box-2", emoji: "⭐", en: "Box C", zh: "星星箱", left: 68, ok: false }
        ];
        boxSpecs.forEach((bx) => {
          addBubble({
            id: bx.id, emoji: bx.emoji, en: bx.en, zh: bx.zh, left: bx.left, top: 50, keep: !bx.ok,
            onClick: (btnEl) => {
              if (!bx.ok) {
                host.playSfx("comedy");
                host.showActionPop(window.innerWidth * (bx.left / 100), window.innerHeight * 0.36, "🥊 弹簧拳套！哈哈点错啦！");
                btnEl.style.opacity = "0.45";
                say("ep1_a4_07", "peina", "Haha! Boxing glove!", "哈哈，点错啦，弹簧拳套！再找找吧！", { gapAfter: 850, tag: "a4_wrong", replaceSameTag: true });
                return;
              }
              host.clearOverlays();
              hideCommBanner();
              say("ep1_a4_08", "lucas", "I found it!", "我找到能量箱啦！", {
                gapAfter: 900,
                onEnd: () => startAct4Step3()
              });
            }
          });
        });
        setIdleHint("ep1_a4_h2", "jieming", "仔细看三个箱子，点有紫色闪电图标的那一个！", "#ep1-box-1");
      }
    });
  }

  function startAct4Step3() {
    subPhase = "step3";
    say("ep1_a4_09", "jieming", "Tap switches 1, 2, 3 in order!", "太好了！现在按亮起来的顺序，依次点一、二、三三个开关！", {
      gapAfter: 900,
      onEnd: () => {
        let nextIdx = 0;
        const nums = [
          { id: "ep1-sw-0", cn: "一", en: "One", left: 34 },
          { id: "ep1-sw-1", cn: "二", en: "Two", left: 50 },
          { id: "ep1-sw-2", cn: "三", en: "Three", left: 66 }
        ];
        const btns = [];
        nums.forEach((n, i) => {
          const b = addBubble({
            id: n.id, emoji: i === 0 ? "💡" : "🔘", en: n.cn + " · " + n.en, zh: "开关 " + (i + 1),
            left: n.left, top: 50, keep: true, cls: i === 0 ? "ep1-switch-lit" : "ep1-switch-dim",
            onClick: () => {
              if (i !== nextIdx) {
                host.playSfx("comedy");
                say("ep1_a4_10", "jieming", "Tap the glowing one first!", "先点亮着的开关哦，不着急！", { gapAfter: 800, tag: "a4_sw", replaceSameTag: true });
                return;
              }
              host.playSfx("pop");
              b.classList.remove("ep1-switch-lit");
              b.classList.add("ep1-switch-done");
              b.disabled = true;
              nextIdx++;
              if (nextIdx < 3) {
                btns[nextIdx].classList.remove("ep1-switch-dim");
                btns[nextIdx].classList.add("ep1-switch-lit");
                btns[nextIdx].querySelector(".ep1-b-emoji").textContent = "💡";
              } else {
                // Grid OFF!
                objs.emNet.visible = false;
                host.clearOverlays();
                say("ep1_a4_11", "kaila", "Grid is off! Watch my Ankylosaurus tail!", "电网关了！看我的甲龙尾巴！", {
                  gapAfter: 900,
                  onEnd: () => {
                    addBubble({
                      id: "ep1-btn-break", emoji: "💥", en: "Break the lock!", zh: "凯拉甲龙甩尾砸锁", left: 50, top: 48, sfx: "transform",
                      onClick: () => {
                        host.setShake(0.35);
                        objs.kailaCar.position.set(-0.5, 0, -2.5);
                        objs.hao.visible = false;
                        objs.zongziHao.visible = true;
                        objs.zongziRoll = true;
                        saySeq([
                          { key: "ep1_a4_12", sp: "lucas", en: "Break the lock!", zh: "砸开锁链！", gap: 850 },
                          { key: "ep1_a4_13", sp: "hao",   en: "Help! I'm wrapped in my own net!", zh: "救命啊——我被自己的网抓住啦！", gap: 1000 }
                        ], () => startAct4Step4());
                      }
                    });
                  }
                });
              }
            }
          });
          btns.push(b);
        });
      }
    });
  }

  function startAct4Step4() {
    subPhase = "step4";
    host.clearOverlays();
    let progress = 0; // 0..100
    const wrap = document.createElement("div");
    wrap.className = "ep1-dial-wrap";
    wrap.innerHTML =
      '<div class="ep1-dial-title">🌀 顺时针转动大转盘（或连点转盘）打开机关门！</div>' +
      '<button class="ep1-dial-wheel ep1-primary-btn" id="ep1-gate-dial">' +
      '<span class="ep1-dial-icon">⚙️</span>' +
      '<span class="ep1-dial-en">Open the gate!</span>' +
      '<span class="ep1-dial-pct" id="ep1-dial-pct">0%</span>' +
      "</button>";
    getOverlay().appendChild(wrap);

    const dial = $("ep1-gate-dial");
    const pctEl = $("ep1-dial-pct");
    let dragging = false;
    let lastAngle = null;
    let done = false;

    function advance(delta) {
      if (done) return;
      clearIdleHint();
      progress = Math.min(100, progress + delta);
      pctEl.textContent = Math.round(progress) + "%";
      dial.style.transform = "rotate(" + (progress * 3.6) + "deg)";
      objs.gateWheel.rotation.z = -(progress / 100) * Math.PI * 2;
      objs.gateOpen = progress / 100;
      if (progress >= 100) {
        done = true;
        host.playSfx("transform");
        wrap.remove();
        saySeq([
          { key: "ep1_a4_15", sp: "lucas",   en: "Open the gate!", zh: "机关门打开啦！", gap: 900 },
          { key: "ep1_a4_16", sp: "poacher", en: "What are you two doing?!", zh: "（威老板通讯）你们两个干什么吃的！", gap: 950 },
          { key: "ep1_a4_17", sp: "peina",   en: "Run away...", zh: "快跑……", gap: 950, onStart: () => { objs.peina.visible = false; } }
        ], () => enterAct5());
      }
    }

    dial.onclick = () => { host.playSfx("pop"); advance(34); };
    dial.onpointerdown = (e) => {
      dragging = true;
      const r = dial.getBoundingClientRect();
      lastAngle = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    };
    window.addEventListener("pointermove", function onMove(e) {
      if (!active || subPhase !== "step4") { window.removeEventListener("pointermove", onMove); return; }
      if (!dragging) return;
      const r = dial.getBoundingClientRect();
      const ang = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
      let d = ang - lastAngle;
      if (d < -Math.PI) d += Math.PI * 2;
      if (d > Math.PI) d -= Math.PI * 2;
      if (Math.abs(d) > 0.08) {
        advance(Math.abs(d) * 18);
        lastAngle = ang;
      }
    });
    window.addEventListener("pointerup", () => { dragging = false; });

    say("ep1_a4_14", "luxiu", "Pull tight! Turn, turn, turn!", "用力转！转起来，打开机关门！", { gapAfter: 900 });
    setIdleHint("ep1_a4_h3", "luxiu", "按住发光的大转盘顺时针转一圈，或者连点把它转满！", "#ep1-gate-dial");
  }

  // ================= ACT 5: 司徒影反击 & 黄金雷龙侠 BOSS 战 =================
  function enterAct5() {
    stepId++;
    actNum = 5;
    subPhase = "intro";
    clearTimers();
    host.clearOverlays();
    updateActPickerActive(5);
    host.setHudAct("第 5 幕 · 黄金雷龙侠 BOSS 战");

    host.resetWorld(0x1e1b4b, { color: 0x1e1b4b, near: 18, far: 95 });
    const root = host.getWorldRoot();

    // Cave floor
    const floor = new T.Mesh(new T.CylinderGeometry(16, 16, 0.3, 32), M.mat(0x334155, { roughness: 0.9 }));
    floor.position.y = -0.15;
    root.add(floor);

    // Suspended purple Energy Cage + Baby Triceratops inside
    const cage = M.createEnergyCage();
    cage.position.set(0, 3.6, -7.5);
    const babyDino = M.createDino3D("sanjiao");
    babyDino.scale.set(0.45, 0.45, 0.45);
    babyDino.position.set(0, 3.6, -7.5);
    root.add(cage, babyDino);

    // Mom Triceratops pacing near cave entrance on left
    const momDino = M.createDino3D("sanjiao");
    momDino.scale.set(0.95, 0.95, 0.95);
    momDino.position.set(-6.2, 0, -5.5);
    momDino.rotation.y = 0.7;
    root.add(momDino);

    // Bex Hunter on hovering platform
    const bexGroup = new T.Group();
    const plat = new T.Mesh(new T.CylinderGeometry(1.5, 1.2, 0.35, 16), M.glowMat(0x7e22ce, 0.7));
    const bex = M.createCartoonHuman("bex");
    bex.position.y = 0.2;
    bexGroup.add(plat, bex);
    bexGroup.position.set(4.5, 4.2, -6.5);
    root.add(bexGroup);

    // Giant Mechanical Hunter Dino (rises from floor!)
    const boss = createMechHunterDino3D();
    boss.position.set(0, -5.0, -5.0);
    root.add(boss);

    // Lucas Thunder Transformer (starts in car mode, transforms in 4 steps!)
    const transformer = M.createThunderTransformer();
    transformer.position.set(0, 0, 2.5);
    transformer.rotation.y = Math.PI;
    root.add(transformer);

    // Glowing safe zone plane for Round 2 dodge
    const safeZone = new T.Mesh(new T.PlaneGeometry(3.8, 3.8), M.glowMat(0x22c55e, 0.85));
    safeZone.rotation.x = -Math.PI / 2;
    safeZone.position.set(-3.2, 0.06, 2.5);
    safeZone.visible = false;
    root.add(safeZone);

    // Incoming purple net orb for Round 1
    const netOrb = new T.Mesh(new T.SphereGeometry(0.65, 14, 14), M.glowMat(0xc084fc, 1.4));
    netOrb.visible = false;
    root.add(netOrb);

    // Combo beam for Round 3
    const beam = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 11, 12), M.glowMat(0x38bdf8, 1.6));
    beam.rotation.x = Math.PI / 2;
    beam.position.set(0, 2.8, -2.5);
    beam.visible = false;
    root.add(beam);

    // Zongzi Hao cameo for Round 2 gag!
    const zongzi = createZongziHao3D();
    zongzi.position.set(-9, 0.9, -4.5);
    zongzi.visible = false;
    root.add(zongzi);

    objs = {
      cage, babyDino, momDino, bexGroup, boss, transformer, safeZone, netOrb, beam, zongzi,
      bossRise: false, bossRetreat: false, bossStuck: false,
      mechX: 0, mechTargetX: 0, orbT: 0, orbActive: false, zongziCameo: false, babySaved: false
    };
    host.camera.position.set(0, 5.2, 9.8);
    host.camera.lookAt(0, 2.2, -4.5);

    saySeq([
      { key: "ep1_a5_01", sp: "bex",   en: "Quantum Team, you're too late!", zh: "量子战队，你们来得太慢了。" },
      {
        key: "ep1_a5_02", sp: "bex", en: "Meet my Mechanical Hunter Dino!", zh: "看看我的新发明——机械捕猎龙！",
        onStart: () => { objs.bossRise = true; host.playSfx("alert"); host.setShake(0.35); }
      },
      { key: "ep1_a5_03", sp: "luxiu", en: "The baby is scared! Let's fight!", zh: "小恐龙很害怕！Lucas，我们一起上！" }
    ], () => startAct5Transform4Steps());
  }

  function startAct5Transform4Steps() {
    subPhase = "transform4";
    const steps = [
      { id: "ep1-m-1", emoji: "🛞", en: "Wheels up!",  zh: "变形 1/4 · 车轮翻起", morph: 0.25, left: 32, key: "ep1_a5_04", subEn: "Wheels up!",              subZh: "四个大轮翻起变手臂！" },
      { id: "ep1-m-2", emoji: "🟡", en: "Chest open!", zh: "变形 2/4 · 金色胸甲", morph: 0.55, left: 68, key: "ep1_a5_05", subEn: "Chest open!",             subZh: "金色雷龙胸甲展开！" },
      { id: "ep1-m-3", emoji: "🛡️", en: "Shield on!",  zh: "变形 3/4 · 雷霆蓝盾", morph: 0.80, left: 36, key: "ep1_a5_06", subEn: "Shield on!",              subZh: "电光蓝雷霆盾展开！" },
      { id: "ep1-m-4", emoji: "⚡", en: "Transform!",  zh: "变形 4/4 · 黄金雷龙侠", morph: 1.00, left: 50, key: "ep1_a5_07", subEn: "Transform! Thunder Rex!", subZh: "变身！黄金雷龙侠！" }
    ];

    function nextStep(i) {
      if (i >= steps.length) {
        say("ep1_a5_08", "kaila", "Awesome! Get ready to fight!", "好帅！准备战斗！", {
          gapAfter: 900,
          onEnd: () => startAct5Round1Shield()
        });
        return;
      }
      const st = steps[i];
      addBubble({
        id: st.id, emoji: st.emoji, en: st.en, zh: st.zh, left: st.left, top: 48, sfx: "transform",
        onClick: () => {
          objs.transformer.userData.state.targetMorph = st.morph;
          if (i === 3) host.setShake(0.3);
          say(st.key, "lucas", st.subEn, st.subZh, {
            gapAfter: 700,
            onEnd: () => nextStep(i + 1)
          });
        }
      });
    }
    nextStep(0);
  }

  function startAct5Round1Shield() {
    subPhase = "boss_r1";
    let blocked = 0;

    say("ep1_a5_09", "luxiu", "Shield up! Block!", "第 1 轮：电磁网弹飞来了，点 Shield up 举盾格挡！", {
      gapAfter: 850,
      onEnd: () => launchOrb()
    });

    function launchOrb() {
      if (blocked >= 3) {
        objs.boss.position.z = -6.5;
        say("ep1_a5_12", "kaila", "Awesome! It stepped back! Watch the tail!", "太棒了！机械龙后退了！小心它的尾巴！", {
          gapAfter: 900,
          onEnd: () => startAct5Round2Dodge()
        });
        return;
      }
      objs.orbActive = true;
      objs.orbT = 0;
      objs.netOrb.visible = true;
      addBubble({
        id: "ep1-btn-shield-" + (blocked + 1),
        emoji: "🛡️",
        en: "Shield up!",
        zh: "举盾反弹 (" + (blocked + 1) + "/3)",
        left: 50, top: 46, sfx: "transform",
        onClick: () => {
          objs.orbActive = false;
          objs.netOrb.visible = false;
          blocked++;
          host.setShake(0.2);
          host.showActionPop(window.innerWidth * 0.5, window.innerHeight * 0.35, "铛！雷霆盾弹回第 " + blocked + " 发！");
          say("ep1_a5_10", "lucas", "Shield up!", "雷霆盾挡住啦！", {
            gapAfter: 750,
            onEnd: () => launchOrb()
          });
        }
      });
      setIdleHint("ep1_a5_h1", "kaila", "预警圈亮起来啦，快点 Shield up 举盾挡住！", "#ep1-btn-shield-" + (blocked + 1));
    }
  }

  function startAct5Round2Dodge() {
    subPhase = "boss_r2";
    const dirs = [-1, 1, -1]; // left, right, left
    let idx = 0;

    function nextSweep() {
      if (idx >= dirs.length) {
        objs.safeZone.visible = false;
        objs.bossStuck = true;
        objs.zongzi.visible = true;
        objs.zongziCameo = true;
        host.playSfx("comedy");
        saySeq([
          { key: "ep1_a5_15", sp: "hao",   en: "Whoa! Can't stop—BONK!", zh: "哎呀！停不下来啦——咚！（粽子豪仔撞上机械龙！）", gap: 950 },
          { key: "ep1_a5_16", sp: "kaila", en: "Haha! Its tail is stuck! Now!", zh: "哈哈，机械龙的尾巴卡住了！趁现在！", gap: 950 }
        ], () => startAct5Round3Combo());
        return;
      }
      const d = dirs[idx];
      objs.safeZone.visible = true;
      objs.safeZone.position.x = d * 3.2;
      say(d < 0 ? "ep1_a5_13" : "ep1_a5_14", "kaila", d < 0 ? "Dodge left!" : "Dodge right!", d < 0 ? "向左躲避尾巴！" : "向右躲避尾巴！", {
        gapAfter: 700,
        onEnd: () => {
          addBubble({
            id: "ep1-btn-dodge-" + (idx + 1),
            emoji: d < 0 ? "⬅️" : "➡️",
            en: d < 0 ? "Left!" : "Right!",
            zh: "躲到安全区 (" + (idx + 1) + "/3)",
            left: d < 0 ? 32 : 68, top: 48, sfx: "jump",
            onClick: () => {
              objs.mechTargetX = d * 3.2;
              idx++;
              host.showActionPop(window.innerWidth * (d < 0 ? 0.3 : 0.7), window.innerHeight * 0.36, "漂亮闪避！");
              addTimer(() => nextSweep(), 550);
            }
          });
          setIdleHint("ep1_a5_h2", "kaila", "看地面亮起的安全区，快点左边或右边躲开尾巴！", "#ep1-btn-dodge-" + (idx + 1));
        }
      });
    }
    nextSweep();
  }

  function startAct5Round3Combo() {
    subPhase = "boss_r3";
    objs.mechTargetX = 0;
    say("ep1_a5_17", "luxiu", "Together! Three, two, one!", "一起上！Three, two, one!", {
      gapAfter: 850,
      onEnd: () => {
        let power = 0;
        let fired = false;
        let holding = false;
        let holdInterval = null;

        const wrap = document.createElement("div");
        wrap.className = "ep1-charge-wrap";
        wrap.innerHTML =
          '<button class="ep1-charge-btn ep1-primary-btn" id="ep1-btn-charge">' +
          '<span class="ep1-b-emoji">⚡</span>' +
          '<span class="ep1-b-en">Save the baby!</span>' +
          '<span class="ep1-b-zh" id="ep1-charge-pct">按住蓄力 / 连点充能 0%</span>' +
          "</button>";
        getOverlay().appendChild(wrap);

        const btn = $("ep1-btn-charge");
        const pct = $("ep1-charge-pct");

        function fireCombo() {
          if (fired) return;
          fired = true;
          if (holdInterval) { clearInterval(holdInterval); holdInterval = null; }
          clearIdleHint();
          wrap.remove();
          objs.beam.visible = true;
          host.playSfx("transform");
          host.setShake(0.45);
          addTimer(() => {
            objs.cage.visible = false;
            objs.beam.visible = false;
            objs.bossRetreat = true;
            objs.babyDino.position.set(0, 0, -4.5);
          }, 800);
          saySeq([
            { key: "ep1_a5_18", sp: "lucas", en: "Save the baby!", zh: "双光束合击！救出小三角龙！", gap: 950 },
            { key: "ep1_a5_19", sp: "bex",   en: "Hmph, lucky this time!", zh: "哼，这次算你们走运。", gap: 950 }
          ], () => startAct5SendHome());
        }

        function addPower(dp) {
          if (fired) return;
          power = Math.min(100, power + dp);
          pct.textContent = "能量蓄力 " + Math.round(power) + "%";
          btn.style.boxShadow = "0 0 " + (20 + power * 0.5) + "px rgba(56,189,248,.95)";
          if (power >= 100) fireCombo();
        }

        btn.onpointerdown = () => {
          holding = true;
          addPower(35);
          if (!holdInterval) {
            holdInterval = setInterval(() => {
              if (!holding || fired) return;
              addPower(16);
            }, 140);
          }
        };
        const stopHold = () => { holding = false; };
        btn.onpointerup = stopHold;
        btn.onpointerleave = stopHold;
        btn.onclick = () => addPower(35);

        setIdleHint("ep1_a5_h3", "luxiu", "按住发光蓄力按钮充能，蓄满松手合击救小恐龙！", "#ep1-btn-charge");
      }
    });
  }

  function startAct5SendHome() {
    subPhase = "send_home";
    addBubble({
      id: "ep1-btn-gohome", emoji: "🦕", en: "Go home!", zh: "送小三角龙回到妈妈身边", left: 50, top: 48,
      onClick: () => {
        objs.babySaved = true;
        saySeq([
          { key: "ep1_a5_20", sp: "lucas", en: "Go home!", zh: "回家吧，小三角龙！", gap: 900 },
          { key: "ep1_a5_21", sp: "luxiu", en: "The baby is safe! Thank you, Lucas!", zh: "小宝宝安全啦！谢谢你，Lucas！", gap: 950 },
          { key: "ep1_a5_22", sp: "kaila", en: "Well done, team!", zh: "干得漂亮，小队！", gap: 900 },
          { key: "ep1_a5_23", sp: "lucas", en: "Hooray!", zh: "耶——太棒啦！", gap: 1000 }
        ], () => enterAct6());
      }
    });
    setIdleHint("ep1_a5_h4", "luxiu", "点一下小三角龙，送它回到妈妈身边吧！", "#ep1-btn-gohome");
  }

  // ================= ACT 6: 凯旋回家爆笑反转 & 英文成就回顾 =================
  function enterAct6() {
    stepId++;
    actNum = 6;
    subPhase = "intro";
    clearTimers();
    host.clearOverlays();
    updateActPickerActive(6);
    host.setHudAct("第 6 幕 · 煎饼盖头上 & 英文回顾");

    host.resetWorld(0xfef3c7, null);
    const root = host.getWorldRoot();
    const home = M.buildHomeScene3D(root);

    const dad = M.createCartoonHuman("dad");
    dad.position.set(-2.2, 0, -1.0); dad.rotation.y = 0.25;
    const mom = M.createCartoonHuman("mom");
    mom.position.set(2.0, 0, -1.0); mom.rotation.y = -0.25;
    const lucas = M.createCartoonHuman("student");
    lucas.position.set(0, 0, 1.4); lucas.rotation.y = Math.PI;
    root.add(dad, mom, lucas);

    const flyingPancake = createPancake3D(1.25);
    flyingPancake.position.set(1.5, 1.25, -0.5);
    root.add(flyingPancake);

    objs = { home, dad, mom, lucas, flyingPancake, pancakePhase: "table", pancakeT: 0 };
    host.camera.position.set(0, 4.3, 7.0);
    host.camera.lookAt(0, 1.5, -0.4);

    saySeq([
      { key: "ep1_a6_01", sp: "mom", en: "Celebration pancakes! Sugar this time!", zh: "庆功煎饼来啦！这次我放的是——糖！" },
      {
        key: "ep1_a6_02", sp: "dad", en: "Welcome home, little hero.", zh: "欢迎回家，小英雄。",
        onEnd: () => {
          objs.pancakePhase = "flip";
          objs.pancakeT = 0;
          host.playSfx("comedy");
        }
      },
      { key: "ep1_a6_03", sp: "mom",     en: "Huh? Where's my pancake?", zh: "咦？我的煎饼呢？（正顶在头上！）" },
      { key: "ep1_a6_04", sp: "student", en: "Mom! The pancake is on your head!", zh: "妈妈！煎饼扣在你头上啦！" },
      {
        key: "ep1_a6_05", sp: "dad", en: "Mmm... it's sweet this time!", zh: "嗯……这次是甜的。",
        onStart: () => { objs.pancakePhase = "dad"; }
      },
      { key: "ep1_a6_06", sp: "mom", en: "Yay! Not salt!", zh: "太好了！不是盐！" }
    ], () => startAct6ReviewStickers());
  }

  function startAct6ReviewStickers() {
    subPhase = "stickers";
    let tapped = 0;
    const stickers = [
      { id: "ep1-st-1", emoji: "👨‍👩‍👦", en: "My family",      zh: "全家福贴纸",   left: 26, key: "ep1_a6_07", subEn: "I love my family!",  subZh: "我爱我的家人！" },
      { id: "ep1-st-2", emoji: "🐾", en: "Follow me!",     zh: "峡谷脚印贴纸", left: 50, key: "ep1_a6_08", subEn: "Follow me!",         subZh: "跟着我！" },
      { id: "ep1-st-3", emoji: "🦕", en: "Save the baby!", zh: "小三角龙贴纸", left: 74, key: "ep1_a6_09", subEn: "We saved the baby!", subZh: "我们救出了小恐龙！" }
    ];

    stickers.forEach((st) => {
      addBubble({
        id: st.id, cls: "ep1-sticker-btn", emoji: st.emoji, en: st.en, zh: st.zh, left: st.left, top: 48,
        onClick: () => {
          tapped++;
          host.showActionPop(window.innerWidth * (st.left / 100), window.innerHeight * 0.34, "🎆 " + st.en);
          say(st.key, "student", st.subEn, st.subZh, {
            gapAfter: 900,
            onEnd: () => {
              if (tapped >= 3) {
                finishEpisode1();
              }
            }
          });
        }
      });
    });
    setIdleHint("ep1_a6_h1", "dad", "点一下桌上三张发光的英文贴纸，一起回顾今天的冒险吧！", ".ep1-sticker-btn");
  }

  function finishEpisode1() {
    subPhase = "done";
    clearIdleHint();
    host.saveComplete(3);
    say("ep1_a6_10", "dad", "Well done, Lucas!", "干得漂亮，Lucas！三颗金星送给你！", {
      gapAfter: 950,
      onEnd: () => {
        host.playClip("theme-chorus.mp3", 0.5);
      }
    });

    const banner = document.createElement("div");
    banner.className = "twist-banner";
    banner.id = "ep1-finish-banner";
    banner.innerHTML =
      '<div class="tb-desc">⭐⭐⭐ 第 1 关《早餐大乌龙 & 小三角龙回家》通关啦！<br><span style="font-size:13px;color:#7dd3fc">📡 卢修通讯闪动：下一次冒险即将开始……</span></div>' +
      '<div class="tb-btns">' +
      '<button class="cta-next" id="ep1-btn-replay">🔄 重玩第 1 关</button>' +
      '<button class="cta-map" id="ep1-btn-backmap">🗺️ 返回地图</button>' +
      "</div>";
    getOverlay().appendChild(banner);
    $("ep1-btn-replay").onclick = () => jumpToAct(1);
    $("ep1-btn-backmap").onclick = () => host.returnToMap();
  }

  // ================= 60FPS ANIMATION UPDATE =================
  function update(dt, t) {
    if (!active) return;

    if (actNum === 1) {
      if (objs.dad) objs.dad.userData.animate(t, "idle");
      if (objs.mom) objs.mom.userData.animate(t, objs.saltPouring ? "cheer" : "wave");
      if (objs.lucas) {
        objs.lucas.position.y = objs.lucasJump ? Math.abs(Math.sin(t * 11)) * 0.65 : 0;
        objs.lucas.userData.animate(t, objs.lucasJump ? "cheer" : "idle");
      }
      if (objs.saltPouring && objs.saltParticles) {
        objs.saltParticles.children.forEach((p) => {
          p.position.y -= dt * 1.9;
          if (p.position.y < -0.1) p.position.y = 0.85;
        });
      }
    } else if (actNum === 2) {
      if (objs.watchRing) objs.watchRing.rotation.z = t * 1.8;
      if (objs.ludi && objs.ludi.visible) objs.ludi.position.y = 0.1 + Math.abs(Math.sin(t * 6)) * 0.45;
      if (objs.student && objs.student.visible) objs.student.userData.animate(t, "idle");
      if (objs.hero && objs.hero.visible) objs.hero.userData.animate(t, "cheer");
      if (objs.armorGroup && objs.armorGroup.visible) {
        objs.armorGroup.rotation.y = t * 3.5;
        if (objs.armorFly > 0) {
          objs.armorGroup.scale.setScalar(Math.max(0.1, objs.armorGroup.scale.x - dt * 2.2));
        }
      }
      if (objs.orbitSpeed > 0) {
        objs.orbitAngle += dt * objs.orbitSpeed;
        host.camera.position.set(Math.sin(objs.orbitAngle) * 6.4, 2.9, Math.cos(objs.orbitAngle) * 6.4);
        host.camera.lookAt(0, 1.5, 0);
      }
      if (objs.inTunnel && objs.tunnelGroup) {
        objs.tunnelGroup.children.forEach((r) => {
          r.position.z += dt * 36;
          if (r.position.z > 8) r.position.z -= 60;
        });
      }
      if (objs.transformer) objs.transformer.userData.update(dt, t, objs.inTunnel ? 30 : 8);
    } else if (actNum === 3) {
      if (objs.car) {
        const tx = objs.lane * 3.0;
        objs.carX += (tx - objs.carX) * Math.min(1, dt * 8);
        objs.car.position.x = objs.carX;
        objs.car.rotation.z = -(tx - objs.carX) * 0.08;
        if (objs.jumpY > 0 || objs.jumpVy !== 0) {
          objs.jumpY += objs.jumpVy * dt;
          objs.jumpVy -= 28 * dt;
          if (objs.jumpY <= 0) { objs.jumpY = 0; objs.jumpVy = 0; }
        }
        objs.car.position.y = objs.jumpY;
        objs.car.userData.update(dt, t, objs.speed);
      }
      if (objs.luxiuCar) objs.luxiuCar.userData.update(dt, t);
      if (objs.kailaCar) objs.kailaCar.userData.update(dt, t);
      if (objs.propGroup && subPhase === "clue2") {
        objs.propGroup.rotation.z = Math.sin(t * 7) * 0.12;
      }

      if (objs.driving) {
        const moveZ = objs.speed * dt;
        objs.dist += moveZ;
        objs.track.scrollProps.forEach((p) => {
          p.position.z += moveZ;
          if (p.position.z > 16) p.position.z -= 240;
        });
        if (objs.seg === "A") {
          objs.boulders.forEach((b) => {
            b.position.z += moveZ * 1.15;
            b.children[0].rotation.x += dt * 4;
            if (b.position.z > 12) b.position.z -= 96;
            if (Math.abs(b.position.z - 2) < 1.3 && Math.abs(b.position.x - objs.carX) < 1.5 && objs.jumpY < 0.8) {
              b.position.z -= 96;
              host.playSfx("comedy");
              host.setShake(0.2);
              say("ep1_a3_07", "kaila", "It's okay, try again!", "没关系，石头碎成星星啦，再来一次！", { gapAfter: 800, tag: "a3_bump", replaceSameTag: true });
            }
          });
          if (objs.dist >= 165) startAct3Clue1();
        } else if (objs.seg === "B") {
          objs.sensorNet.position.z += moveZ;
          if (objs.sensorNet.position.z > 10) {
            startAct3Clue2();
          }
        }
      }
    } else if (actNum === 4) {
      if (objs.peina && objs.peina.visible) objs.peina.userData.animate(t, "wave");
      if (objs.hao && objs.hao.visible && !objs.haoFallen) objs.hao.userData.animate(t, "idle");
      if (objs.zongziRoll && objs.zongziHao) {
        objs.zongziHao.rotation.z -= dt * 4;
        objs.zongziHao.position.x = -2.5 + Math.sin(t * 2.5) * 1.4;
      }
      if (objs.doorL && objs.doorR) {
        objs.doorL.position.x = -1.65 - objs.gateOpen * 2.4;
        objs.doorR.position.x = 1.65 + objs.gateOpen * 2.4;
      }
    } else if (actNum === 5) {
      if (objs.transformer) {
        objs.mechX += (objs.mechTargetX - objs.mechX) * Math.min(1, dt * 8);
        objs.transformer.position.x = objs.mechX;
        objs.transformer.userData.update(dt, t, 4);
      }
      if (objs.cage && objs.cage.visible) {
        objs.cage.position.y = 3.6 + Math.sin(t * 2.5) * 0.25;
        objs.babyDino.position.y = objs.cage.position.y - 0.5;
      }
      if (objs.bossRise && objs.boss.position.y < 0) {
        objs.boss.position.y = Math.min(0, objs.boss.position.y + dt * 5.5);
      }
      if (objs.boss && objs.boss.userData.tail) {
        objs.boss.userData.tail.rotation.y = objs.bossStuck ? 0.55 : Math.sin(t * 3.2) * 0.5;
      }
      if (objs.orbActive && objs.netOrb) {
        objs.orbT += dt * 0.45;
        const p = objs.orbT % 1;
        objs.netOrb.position.set(0, 2.2 - p * 0.6, -4.5 + p * 6.5);
      }
      if (objs.zongziCameo && objs.zongzi) {
        objs.zongzi.rotation.z -= dt * 7;
        objs.zongzi.position.x = Math.min(-0.8, objs.zongzi.position.x + dt * 9);
      }
      if (objs.bossRetreat) {
        objs.boss.position.y += dt * 4.5;
        objs.bexGroup.position.y += dt * 4.5;
      }
      if (objs.babySaved && objs.babyDino) {
        objs.babyDino.position.x += (-4.6 - objs.babyDino.position.x) * Math.min(1, dt * 3);
        objs.babyDino.position.z += (-5.0 - objs.babyDino.position.z) * Math.min(1, dt * 3);
      }
    } else if (actNum === 6) {
      if (objs.dad) objs.dad.userData.animate(t, "idle");
      if (objs.mom) objs.mom.userData.animate(t, "wave");
      if (objs.lucas) objs.lucas.userData.animate(t, "cheer");
      if (objs.flyingPancake) {
        if (objs.pancakePhase === "flip") {
          objs.pancakeT = Math.min(1, objs.pancakeT + dt * 1.15);
          const p = objs.pancakeT;
          objs.flyingPancake.position.set(1.5 + p * 0.5, 1.25 + Math.sin(p * Math.PI) * 3.4 + p * 1.65, -0.5 - p * 0.5);
          objs.flyingPancake.rotation.x = p * Math.PI * 4;
          if (p >= 1) {
            objs.pancakePhase = "head";
            objs.flyingPancake.rotation.x = 0;
            objs.flyingPancake.position.set(2.0, 2.95, -1.0);
          }
        } else if (objs.pancakePhase === "dad") {
          objs.flyingPancake.position.set(-1.3, 1.6, -0.7);
        }
      }
    }
  }

  // Keyboard & swipe listeners for Act 3 driving
  function onKeyDown(e) {
    if (!active || actNum !== 3 || !objs.driving) return;
    if (e.key === "ArrowLeft" || e.key === "a") steerAct3(-1);
    else if (e.key === "ArrowRight" || e.key === "d") steerAct3(1);
    else if (e.key === " " || e.key === "ArrowUp" || e.key === "w") jumpAct3();
  }

  function jumpToAct(n) {
    host.DialogueQueue.reset();
    hideCommBanner();
    setCluesBar(null);
    hideDrivePad();
    if (n === 1) enterAct1();
    else if (n === 2) enterAct2();
    else if (n === 3) enterAct3();
    else if (n === 4) enterAct4();
    else if (n === 5) enterAct5();
    else if (n === 6) enterAct6();
  }

  function start(h) {
    host = h;
    active = true;
    renderActPicker();
    window.addEventListener("keydown", onKeyDown);
    jumpToAct(1);
  }

  function stop() {
    active = false;
    stepId++;
    clearTimers();
    hideCommBanner();
    setCluesBar(null);
    hideDrivePad();
    removeActPicker();
    window.removeEventListener("keydown", onKeyDown);
  }

  window.EPISODE1_3D = {
    start,
    stop,
    update,
    jumpToAct,
    getState: () => ({ active, actNum, subPhase, clues: objs.clues || null })
  };
})();
