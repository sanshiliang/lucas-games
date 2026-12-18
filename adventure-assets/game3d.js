/* 跟着卢修去冒险 · Three.js 沉浸式 3D 游戏引擎 (真 3D 骨骼动作 + 360° 车变机甲 + 彩虹泡泡救援) */
(function () {
  const T = window.THREE;
  const M = window.MODELS_3D;
  const SAVE_KEY = "lucas_adventure_s1_v2";
  const LEVELS = window.ADVENTURE_LEVELS || [];
  const CHAPTERS = (window.ADVENTURE_SEASONS && window.ADVENTURE_SEASONS[0].chapters) || [];

  const SPEAKERS = {
    lucas:   { name: "Lucas",   img: "adventure-assets/img/por-lucas-hero.webp",    color: "#facc15" },
    student: { name: "Lucas",   img: "adventure-assets/img/por-lucas-student.webp", color: "#facc15" },
    dad:     { name: "温柔爸爸", img: "adventure-assets/img/por-dad.webp",           color: "#38bdf8" },
    mom:     { name: "搞笑妈妈", img: "adventure-assets/img/por-mom.webp",           color: "#f472b6" },
    luxiu:   { name: "卢修队长", img: "adventure-assets/img/por-luxiu.webp",         color: "#ef4444" },
    kaila:   { name: "凯拉",    img: "adventure-assets/img/por-kaila.png",          color: "#fb923c" },
    bex:     { name: "司徒影",   img: "adventure-assets/img/por-bex.webp",           color: "#a855f7" },
    poacher: { name: "威老板",   img: "adventure-assets/img/por-poacher.webp",       color: "#c084fc" },
    hao:     { name: "倒霉豪仔", img: "adventure-assets/img/por-hao.webp",           color: "#a78bfa" },
  };

  let manifest = {};
  let save = loadSave();
  let currentChapter = 1;
  let currentLevel = null;
  let mode = "map"; // map | demo | act1 | act2_drive | act2_transform | act2_rescue | act3
  let audioCtx = null;
  let activeVoice = null;
  let themeAudio = null;
  let themePlaying = false;
  let currentZhKey = "ui_welcome";

  // Three.js Core
  let renderer, scene, camera, clock;
  let worldRoot = null;
  let sceneObjs = {};
  let shakeTime = 0;

  const $ = (id) => document.getElementById(id);

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return { unlocked: Math.max(1, d.unlocked || 1), stars: d.stars || {} };
      }
    } catch (e) {}
    return { unlocked: 1, stars: {} };
  }
  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  // ================= AUDIO & PROCEDURAL SFX =================
  function ensureAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }
  function playSfx(type) {
    ensureAudioCtx();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    if (type === "pop") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.11);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now); osc.stop(now + 0.15);
    } else if (type === "jump") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.18);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.start(now); osc.stop(now + 0.22);
    } else if (type === "transform") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.3);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.75);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.start(now); osc.stop(now + 0.88);
    } else if (type === "comedy") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.38);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now); osc.stop(now + 0.44);
    } else if (type === "alert") {
      osc.type = "square";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.setValueAtTime(1020, now + 0.12);
      osc.frequency.setValueAtTime(760, now + 0.24);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now); osc.stop(now + 0.38);
    }
  }

  function stopVoice() {
    if (activeVoice) {
      try { activeVoice.pause(); activeVoice.currentTime = 0; } catch (e) {}
      activeVoice = null;
    }
  }
  function playVoiceKey(key, onEnd) {
    stopVoice();
    const fn = manifest[key];
    if (!fn) { if (onEnd) onEnd(); return; }
    const a = new Audio("adventure-assets/audio/" + fn);
    activeVoice = a;
    if (onEnd) {
      a.onended = () => { if (activeVoice === a) activeVoice = null; onEnd(); };
      a.onerror = () => { if (activeVoice === a) activeVoice = null; onEnd(); };
    }
    a.play().catch(() => { if (onEnd) onEnd(); });
  }
  function playClip(filename, vol = 0.55) {
    if (themeAudio) { try { themeAudio.pause(); } catch (e) {} }
    themeAudio = new Audio("adventure-assets/audio/" + filename);
    themeAudio.volume = vol;
    themeAudio.play().catch(() => {});
  }
  function toggleThemeSong() {
    ensureAudioCtx();
    const btn = $("btn-theme");
    if (themePlaying && themeAudio) {
      themeAudio.pause(); themePlaying = false;
      if (btn) btn.textContent = "🎵 主题曲";
      return;
    }
    if (themeAudio) { try { themeAudio.pause(); } catch (e) {} }
    themeAudio = new Audio("adventure-assets/audio/theme-full.mp3");
    themeAudio.loop = true; themeAudio.volume = 0.5;
    themeAudio.play().catch(() => {});
    themePlaying = true;
    if (btn) btn.textContent = "⏸️ 暂停曲";
  }

  // ================= UI OVERLAY HELPERS =================
  function setSubtitle(speakerKey, en, zh, isStudent) {
    const box = $("subtitle-bar");
    if (!en && !zh) { box.classList.add("hidden"); return; }
    const sp = SPEAKERS[isStudent && speakerKey === "lucas" ? "student" : speakerKey] || SPEAKERS.lucas;
    $("sub-avatar").src = sp.img;
    $("sub-avatar").style.borderColor = sp.color;
    $("sub-name").textContent = sp.name;
    $("sub-name").style.color = sp.color;
    $("sub-en").textContent = en || "";
    $("sub-zh").textContent = zh || "";
    box.classList.remove("hidden");
  }

  function showActionPop(x, y, text) {
    const el = document.createElement("div");
    el.className = "action-pop";
    el.textContent = text;
    el.style.left = Math.max(80, Math.min(window.innerWidth - 80, x)) + "px";
    el.style.top = Math.max(90, Math.min(window.innerHeight - 100, y)) + "px";
    $("stage-overlays").appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  function clearOverlays() {
    $("stage-overlays").innerHTML = "";
  }

  // ================= THREE.JS SCENE SETUP =================
  function initThree() {
    const canvas = $("webgl-canvas");
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.84;

    scene = new T.Scene();
    scene.background = new T.Color(0x56ccf2);
    scene.fog = new T.Fog(0x7dd3fc, 48, 170);

    camera = new T.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 260);
    clock = new T.Clock();

    // Bright Quantum Heroes Cartoon Lighting
    const hemi = new T.HemisphereLight(0xfffbeb, 0x475569, 0.65);
    scene.add(hemi);
    const sun = new T.DirectionalLight(0xfffbeb, 0.95);
    sun.position.set(16, 28, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 22;
    sun.shadow.camera.bottom = -22;
    scene.add(sun);

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function resetWorld(bgHex, fogColor) {
    if (worldRoot) scene.remove(worldRoot);
    worldRoot = new T.Group();
    scene.add(worldRoot);
    sceneObjs = {};
    scene.background = new T.Color(bgHex);
    scene.fog = fogColor ? new T.Fog(fogColor, 42, 165) : null;
  }

  // ================= MAP & 3D TRANSFORM SHOWCASE =================
  function setupShowcaseWorld() {
    resetWorld(0x38bdf8, 0x7dd3fc);
    // Bright sci-fi hero garage floor
    const floor = new T.Mesh(new T.CylinderGeometry(7.5, 8.2, 0.5, 32), M.mat(0x1e293b, { metalness: 0.4 }));
    floor.position.y = -0.25; floor.receiveShadow = true;
    const glowRing = new T.Mesh(new T.TorusGeometry(6.8, 0.14, 10, 40), M.glowMat(0x38bdf8, 1.2));
    glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.06;
    worldRoot.add(floor, glowRing);

    const transformer = M.createThunderTransformer();
    transformer.position.set(0, 0, 0);
    worldRoot.add(transformer);

    const lucasHero = M.createCartoonHuman("hero");
    lucasHero.position.set(-2.9, 0, 1.2);
    lucasHero.rotation.y = 0.35;
    worldRoot.add(lucasHero);

    const luxiu = M.createCartoonHuman("luxiu");
    luxiu.position.set(2.9, 0, 1.2);
    luxiu.rotation.y = -0.35;
    worldRoot.add(luxiu);

    sceneObjs = { transformer, lucasHero, luxiu, angle: 0.35 };
    camera.position.set(0, 3.6, 8.8);
    camera.lookAt(0, 1.5, 0);
  }

  function totalStars() {
    return Object.values(save.stars).reduce((a, b) => a + (b || 0), 0);
  }

  function renderMap() {
    mode = "map";
    stopVoice();
    clearOverlays();
    setSubtitle(null, "", "");
    $("screen-map").classList.remove("hidden");
    $("screen-play").classList.add("hidden");
    $("demo-bar").classList.add("hidden");
    currentZhKey = "ui_welcome";
    $("star-count").textContent = totalStars() + " / " + (LEVELS.length * 3);

    setupShowcaseWorld();

    const tabs = $("chapter-tabs");
    tabs.innerHTML = "";
    CHAPTERS.forEach((ch) => {
      const b = document.createElement("button");
      b.className = "ch-tab" + (ch.id === currentChapter ? " active" : "");
      b.textContent = ch.name;
      b.onclick = () => { currentChapter = ch.id; renderMap(); };
      tabs.appendChild(b);
    });

    const grid = $("level-grid");
    grid.innerHTML = "";
    LEVELS.filter((l) => l.chapter === currentChapter).forEach((lv) => {
      const unlocked = lv.id <= save.unlocked;
      const st = save.stars[lv.id] || 0;
      const card = document.createElement("button");
      card.className = "lv-card" + (unlocked ? "" : " locked") + (lv.isTeamRace ? " race" : "");
      card.dataset.levelId = String(lv.id);
      card.innerHTML =
        '<div class="lv-top">' +
          '<span class="lv-num">' + (lv.isTeamRace ? "🏆 " : "") + "第 " + lv.id + " 关</span>" +
          '<span class="lv-stars">' + (unlocked ? ("⭐".repeat(st) + "☆".repeat(3 - st)) : "🔒") + "</span>" +
        "</div>" +
        '<div class="lv-title">' + lv.title + "</div>" +
        '<div class="lv-ef">' + lv.efUnit + "</div>";
      card.onclick = unlocked ? () => startLevel(lv.id) : () => playSfx("comedy");
      grid.appendChild(card);
    });
  }

  function enterTransformDemo() {
    ensureAudioCtx();
    mode = "demo";
    $("screen-map").classList.add("hidden");
    $("screen-play").classList.add("hidden");
    $("demo-bar").classList.remove("hidden");
    setupShowcaseWorld();
    // Auto-trigger transform to mecha right away!
    setTimeout(() => {
      if (mode === "demo" && sceneObjs.transformer) {
        sceneObjs.transformer.userData.state.targetMorph = 1;
        playSfx("transform");
        playVoiceKey("gesture_transform");
        setSubtitle("lucas", "Transform! Thunder Rex!", "3D 机械变形！黄金雷龙侠！", false);
      }
    }, 350);
  }

  // ================= LEVEL START & ACT 1: 3D LIVING ROOM =================
  function startLevel(id) {
    ensureAudioCtx();
    const lv = LEVELS.find((x) => x.id === id);
    if (!lv) return;
    currentLevel = lv;
    $("screen-map").classList.add("hidden");
    $("demo-bar").classList.add("hidden");
    $("screen-play").classList.remove("hidden");
    $("hud-lv").textContent = "第 " + lv.id + " 关 · " + lv.title;
    $("hud-ef").textContent = lv.efUnit;
    $("drive-progress").classList.add("hidden");
    enterAct1();
  }

  function enterAct1() {
    mode = "act1";
    clearOverlays();
    const lv = currentLevel;
    currentZhKey = "L" + lv.id + "_zh";
    $("hud-act").textContent = "第一幕 · 3D 家里日常";

    resetWorld(0xfef3c7, null);
    const home = M.buildHomeScene3D(worldRoot);
    const dad = M.createCartoonHuman("dad"); dad.position.set(-2.3, 0, -0.5); dad.rotation.y = 0.25;
    const mom = M.createCartoonHuman("mom"); mom.position.set(2.3, 0, -0.5); mom.rotation.y = -0.25;
    const lucas = M.createCartoonHuman("student"); lucas.position.set(0, 0, 0.2);
    worldRoot.add(dad, mom, lucas);

    camera.position.set(0, 3.2, 7.6);
    camera.lookAt(0, 1.2, 0);

    sceneObjs = {
      home, dad, mom, lucas,
      targetX: 0, targetZ: 0.2,
      jumpY: 0, jumpVy: 0,
      alertOn: false, itemDone: false
    };

    // Floating Rainbow Bubble for EF Daily Life Item (clicking makes Lucas run over & celebrate!)
    const it = lv.act1.item;
    const btn = document.createElement("button");
    btn.className = "rainbow-bubble scene-bubble";
    btn.id = "btn-life-item";
    btn.style.left = "50%";
    btn.style.top = "66%";
    btn.innerHTML =
      '<div class="rb-emoji">' + it.emoji + "</div>" +
      '<div class="rb-en">' + it.word + "</div>" +
      '<div class="rb-zh">' + it.zh + "</div>" +
      '<div class="rb-tap">👆</div>';
    btn.onclick = (e) => {
      e.stopPropagation();
      if (sceneObjs.itemDone) return;
      sceneObjs.itemDone = true;
      sceneObjs.targetX = 0; sceneObjs.targetZ = 1.65;
      sceneObjs.jumpVy = 6.5;
      playSfx("pop");
      btn.classList.add("popped");
      setTimeout(() => btn.remove(), 240);
      setSubtitle("lucas", it.word.toUpperCase() + "!", it.zh + "！太棒啦！", true);
      playVoiceKey("L" + lv.id + "_item", () => {
        if (mode === "act1") triggerQuantumAlert();
      });
      setTimeout(() => { if (mode === "act1" && !sceneObjs.alertOn) triggerQuantumAlert(); }, 1800);
    };
    $("stage-overlays").appendChild(btn);

    // Play Dad & Mom natural voice lines
    const lines = lv.act1.lines;
    function sayLine(i) {
      if (mode !== "act1" || i >= lines.length) return;
      const ln = lines[i];
      setSubtitle(ln.sp, ln.en, ln.zh, true);
      playVoiceKey("L" + lv.id + "_a1_" + i, () => setTimeout(() => sayLine(i + 1), 300));
    }
    sayLine(0);
  }

  function triggerQuantumAlert() {
    if (mode !== "act1" || sceneObjs.alertOn) return;
    sceneObjs.alertOn = true;
    playSfx("alert");
    const cta = document.createElement("button");
    cta.className = "transform-cta";
    cta.id = "btn-go-hero";
    cta.style.position = "absolute";
    cta.style.left = "50%";
    cta.style.top = "62%";
    cta.style.transform = "translate(-50%,-50%)";
    cta.innerHTML = "⚡ 量子腕表警报！出发救援！";
    cta.onclick = (e) => {
      e.stopPropagation();
      enterAct2Drive();
    };
    $("stage-overlays").appendChild(cta);
    setSubtitle("luxiu", "Lucas! Emergency! Quantum heroes, let's go!", "Lucas！紧急救援任务！量子战队出发！", false);
    playVoiceKey("alert_call");
  }

  // ================= ACT 2A: 3D DRIVING / TEAM RACE =================
  function enterAct2Drive() {
    mode = "act2_drive";
    clearOverlays();
    const lv = currentLevel;
    currentZhKey = "ui_act2_hint";
    $("hud-act").textContent = lv.isTeamRace ? "第二幕 · 3D 团建友谊赛" : "第二幕 · 3D 战车疾驰";
    $("drive-progress").classList.remove("hidden");
    $("prog-fill").style.width = "10%";

    const isVol = lv.bg === "volcano";
    resetWorld(isVol ? 0x3b82f6 : 0x38bdf8, isVol ? 0x93c5fd : 0xbae6fd);
    const track = M.buildAdventureTrack3D(worldRoot, lv.bg);

    const transformer = M.createThunderTransformer();
    transformer.position.set(0, 0, 2);
    worldRoot.add(transformer);

    const luxiuCar = M.createTeammateCar("luxiu");
    luxiuCar.position.set(3.2, 0, -2.5);
    worldRoot.add(luxiuCar);

    let kailaCar = null;
    if (lv.isTeamRace) {
      kailaCar = M.createTeammateCar("kaila");
      kailaCar.position.set(-3.2, 0, -3.5);
      worldRoot.add(kailaCar);
    }

    // Distant trapped 3D Dino + Purple Energy Cage + Hovering Villain Saucer waiting at end of track!
    const dinoColors = [0x22c55e, 0xf97316, 0x38bdf8, 0x10b981, 0xeab308];
    const dino = M.createDino3D(dinoColors[lv.id % dinoColors.length], lv.id % 2 === 1 ? "triceratops" : "trex");
    dino.position.set(0, 0, -14);
    dino.visible = false;
    const cage = M.createEnergyCage();
    cage.position.set(0, 0, -14);
    cage.visible = false;
    const villainCraft = M.createVillainCraft(lv.villain);
    villainCraft.position.set(3.5, 4.5, -13);
    villainCraft.visible = false;

    // Glowing 3D Rescue Rope (Cylinder dynamically stretched between Mecha & Dino!)
    const rope = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1, 10), M.glowMat(0x38bdf8, 1.4));
    rope.visible = false;

    worldRoot.add(dino, cage, villainCraft, rope);

    camera.position.set(0, 4.4, 10.6);
    camera.lookAt(0, 1.2, -8);

    sceneObjs = {
      track, transformer, luxiuCar, kailaCar, dino, cage, villainCraft, rope,
      lane: 0, // -1, 0, 1
      carX: 0,
      jumpY: 0, jumpVy: 0,
      speed: 22,
      distance: 0,
      targetDist: 175, // ~7s exciting driving (faster if Lucas taps GO!)
      bubbleIdx: 0,
      bubbleActive: false,
      orbitAngle: 0,
      villainFlyOut: false,
      dinoSafe: false,
      dinoZ: -12.5
    };

    playClip("theme-start.mp3", 0.45);
    setSubtitle(lv.act2.villainLine.sp, lv.act2.villainLine.en, lv.act2.villainLine.zh, false);
    playVoiceKey("L" + lv.id + "_v", () => {
      if (mode === "act2_drive") {
        setSubtitle(lv.act2.heroLine.sp, lv.act2.heroLine.en, lv.act2.heroLine.zh, false);
        playVoiceKey("L" + lv.id + "_h");
      }
    });
  }

  // ================= ACT 2B: 360° 3D CAR -> MECHA TRANSFORM + RAINBOW BUBBLE RESCUE =================
  function enterAct2TransformPhase() {
    if (mode !== "act2_drive") return;
    mode = "act2_transform";
    const s = sceneObjs;
    s.speed = 0;
    s.lane = 0;
    s.dino.visible = true;
    s.cage.visible = !currentLevel.isTeamRace;
    s.villainCraft.visible = true;
    s.dino.position.set(0, 0, -10.5);
    s.cage.position.set(0, 0, -10.5);
    s.villainCraft.position.set(3.2, 4.2, -9.5);
    $("hud-act").textContent = "高光时刻 · 3D 机甲变形！";
    $("prog-fill").style.width = "65%";

    // Show Golden TRANSFORM Rainbow Bubble!
    clearOverlays();
    const tBtn = document.createElement("button");
    tBtn.className = "rainbow-bubble scene-bubble";
    tBtn.id = "btn-transform-bubble";
    tBtn.style.left = "50%";
    tBtn.style.top = "36%";
    tBtn.innerHTML =
      '<div class="rb-en">TRANSFORM!</div>' +
      '<div class="rb-zh">3D 机甲变形</div>' +
      '<div class="rb-tap">👆</div>';
    tBtn.onclick = (e) => {
      e.stopPropagation();
      tBtn.classList.add("popped");
      setTimeout(() => tBtn.remove(), 220);
      playSfx("transform");
      playClip("theme-transform.mp3", 0.55);
      playVoiceKey("gesture_transform");
      setSubtitle("lucas", "Transform! Thunder Rex!", "3D 折叠变形！黄金雷龙侠出击！", false);
      s.transformer.userData.state.targetMorph = 1;
      shakeTime = 0.45;
      // After 1.9s 360° transformation, enter 3D Physical Bubble Rescue!
      setTimeout(() => {
        if (mode === "act2_transform") enterAct2Rescue();
      }, 1900);
    };
    $("stage-overlays").appendChild(tBtn);
  }

  function enterAct2Rescue() {
    mode = "act2_rescue";
    const lv = currentLevel;
    $("hud-act").textContent = lv.isTeamRace ? "第二幕 · 团建冲线合作" : "第二幕 · 3D 泡泡救援";
    sceneObjs.rope.visible = !lv.isTeamRace;
    spawnRescueBubble();
  }

  function spawnRescueBubble() {
    if (mode !== "act2_rescue") return;
    const lv = currentLevel;
    const s = sceneObjs;
    if (s.bubbleIdx >= lv.act2.bubbles.length) {
      completeRescue3D();
      return;
    }
    s.bubbleActive = true;
    const b = lv.act2.bubbles[s.bubbleIdx];
    clearOverlays();

    const el = document.createElement("button");
    el.className = "rainbow-bubble scene-bubble";
    el.id = "active-bubble";
    const isLeft = s.bubbleIdx % 2 === 0;
    el.style.left = isLeft ? "20%" : "78%";
    el.style.top = isLeft ? "36%" : "40%";
    el.innerHTML =
      '<div class="rb-en">' + b.word + "</div>" +
      '<div class="rb-zh">' + b.zh + "</div>" +
      '<div class="rb-tap">👆</div>';
    el.onclick = (ev) => {
      ev.stopPropagation();
      if (!s.bubbleActive) return;
      s.bubbleActive = false;
      playSfx("pop");
      // 3D Mecha Pull / Shield Slam Feedback!
      s.transformer.userData.state.pullSwing = 1.0;
      shakeTime = 0.35;
      s.dinoZ += 2.3; // Pull the 3D dinosaur physically closer!
      const pct = 65 + Math.round(((s.bubbleIdx + 1) / lv.act2.bubbles.length) * 35);
      $("prog-fill").style.width = pct + "%";

      el.classList.add("popped");
      setTimeout(() => el.remove(), 220);

      setSubtitle(b.sp, b.en, b.zhLine, false);
      const idx = s.bubbleIdx;
      s.bubbleIdx += 1;
      playVoiceKey("L" + lv.id + "_b" + idx + "_l", () => {
        if (mode !== "act2_rescue") return;
        if (s.bubbleIdx >= lv.act2.bubbles.length) setTimeout(completeRescue3D, 450);
        else setTimeout(spawnRescueBubble, 350);
      });
    };
    $("stage-overlays").appendChild(el);
    currentZhKey = "L" + lv.id + "_b" + s.bubbleIdx + "_zh";
  }

  function completeRescue3D() {
    if (mode !== "act2_rescue") return;
    const s = sceneObjs;
    s.cage.visible = false;
    s.rope.visible = false;
    s.dinoSafe = true;
    s.villainFlyOut = true; // Launch Dr. Bex / Hao spinning into the sky!
    playSfx("comedy");
    shakeTime = 0.4;
    $("prog-fill").style.width = "100%";
    setTimeout(() => {
      if (mode === "act2_rescue") enterAct3();
    }, 1350);
  }

  // ================= ACT 3: 3D HOME FUNNY TWIST ENDING =================
  function enterAct3() {
    mode = "act3";
    clearOverlays();
    const lv = currentLevel;
    save.stars[lv.id] = 3;
    if (lv.id < LEVELS.length && save.unlocked < lv.id + 1) save.unlocked = lv.id + 1;
    persistSave();

    playSfx("comedy");
    playClip("theme-win.mp3", 0.5);
    $("hud-act").textContent = "第三幕 · 3D 搞笑反转彩蛋";
    $("drive-progress").classList.add("hidden");

    resetWorld(0xfef3c7, null);
    const home = M.buildHomeScene3D(worldRoot);
    home.pedestal.visible = false;

    const dad = M.createCartoonHuman("dad"); dad.position.set(-1.7, 0, 0.2); dad.rotation.y = 0.45;
    const lucas = M.createCartoonHuman("student"); lucas.position.set(0, 0, 1.3);
    const mom = M.createCartoonHuman("mom"); mom.position.set(1.9, 0, 0.2); mom.rotation.y = -0.35;
    // Activate Mom's 3D Comedy Props (3D Pancake on head + spinning 3D dizzy stars!)
    mom.userData.pancake.visible = true;
    mom.userData.dizzyStars.visible = true;
    worldRoot.add(dad, lucas, mom);

    // 3 Spinning 3D Victory Gold Stars
    const vStars = [];
    for (let i = -1; i <= 1; i++) {
      const st = new T.Mesh(new T.OctahedronGeometry(0.42, 0), M.glowMat(0xfacc15, 1.2));
      st.position.set(i * 1.4, 3.1 + (i === 0 ? 0.35 : 0), 0.2);
      worldRoot.add(st);
      vStars.push(st);
    }

    camera.position.set(0, 2.7, 6.8);
    camera.lookAt(0, 1.4, 0.2);
    sceneObjs = { dad, lucas, mom, vStars };

    // Clean non-blocking bottom-top comedy card & Next Level buttons
    const nextExists = lv.id < LEVELS.length;
    const card = document.createElement("div");
    card.className = "twist-banner";
    card.innerHTML =
      '<div class="tb-desc">' + lv.act3.twistEmoji + " " + lv.act3.twistDesc + "</div>" +
      '<div class="tb-btns">' +
        '<button class="cta-next" id="btn-next-lv">' + (nextExists ? "下一关 ▶" : "✨ Season 2 敬请期待") + "</button>" +
        '<button class="cta-map" id="btn-back-map">🗺️ 返回地图</button>' +
      "</div>";
    $("stage-overlays").appendChild(card);

    $("btn-back-map").onclick = () => renderMap();
    $("btn-next-lv").onclick = () => nextExists ? startLevel(lv.id + 1) : renderMap();

    const lines = lv.act3.lines;
    function sayTwist(i) {
      if (mode !== "act3" || i >= lines.length) return;
      const ln = lines[i];
      setSubtitle(ln.sp, ln.en, ln.zh, true);
      playVoiceKey("L" + lv.id + "_a3_" + i, () => setTimeout(() => sayTwist(i + 1), 350));
    }
    sayTwist(0);
  }

  // ================= INTUITIVE POINTER / TOUCH GESTURES (ZERO FIXED 4 BUTTONS!) =================
  function bindGestures() {
    const canvas = $("webgl-canvas");
    let sx = 0, sy = 0, down = false;
    canvas.addEventListener("pointerdown", (e) => {
      ensureAudioCtx();
      down = true; sx = e.clientX; sy = e.clientY;
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!down) return;
      down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      const dist = Math.hypot(dx, dy);

      if (mode === "act1" && sceneObjs.lucas) {
        if (dist > 34 && dy < -28) {
          if (sceneObjs.jumpY === 0) {
            sceneObjs.jumpVy = 7.5;
            playSfx("jump");
            showActionPop(e.clientX, e.clientY, "JUMP!");
            playVoiceKey("gesture_jump");
          }
        } else {
          // Run Student Lucas in 3D toward tapped floor X!
          const nx = ((e.clientX / window.innerWidth) - 0.5) * 6.4;
          sceneObjs.targetX = Math.max(-3.0, Math.min(3.0, nx));
          showActionPop(e.clientX, e.clientY, "GO!");
          playVoiceKey("gesture_go");
        }
      } else if (mode === "act2_drive" && sceneObjs.transformer) {
        if (dist > 34) {
          if (dy < -28 && Math.abs(dy) >= Math.abs(dx)) {
            if (sceneObjs.jumpY === 0) {
              sceneObjs.jumpVy = 11.5;
              playSfx("jump");
              showActionPop(e.clientX, e.clientY, "JUMP! 飞跃！");
              playVoiceKey("gesture_jump");
            }
          } else if (dx < -32) {
            sceneObjs.lane = Math.max(-1, sceneObjs.lane - 1);
            showActionPop(e.clientX, e.clientY, "LEFT! 向左！");
            playVoiceKey("gesture_left");
          } else if (dx > 32) {
            sceneObjs.lane = Math.min(1, sceneObjs.lane + 1);
            showActionPop(e.clientX, e.clientY, "RIGHT! 向右！");
            playVoiceKey("gesture_right");
          }
        } else {
          // Tap upper/front half = Turbo Boost GO! Tap lower/back = Brake BACK!
          if (e.clientY < window.innerHeight * 0.72) {
            sceneObjs.speed = 38;
            sceneObjs.transformer.userData.state.boost = 1.0;
            sceneObjs.distance += 14;
            showActionPop(e.clientX, e.clientY, "GO! 涡轮加速！");
            playVoiceKey("gesture_go");
          } else {
            sceneObjs.speed = 12;
            showActionPop(e.clientX, e.clientY, "BACK! 减速！");
            playVoiceKey("gesture_back");
          }
        }
      }
    });
  }

  // ================= MAIN 60FPS THREE.JS ANIMATION LOOP =================
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (mode === "map" || mode === "demo") {
      const s = sceneObjs;
      if (s.transformer) {
        s.transformer.userData.update(dt, t, 8);
        s.angle += dt * (mode === "demo" ? 0.55 : 0.25);
        camera.position.set(Math.sin(s.angle) * 8.6, 3.6, Math.cos(s.angle) * 8.6);
        camera.lookAt(0, 1.5, 0);
      }
      if (s.lucasHero) s.lucasHero.userData.animate(t, "cheer");
      if (s.luxiu) s.luxiu.userData.animate(t, "idle");
    } else if (mode === "act1") {
      const s = sceneObjs;
      if (s.lucas) {
        const dx = s.targetX - s.lucas.position.x;
        const dz = s.targetZ - s.lucas.position.z;
        const moving = Math.hypot(dx, dz) > 0.08;
        if (moving) {
          s.lucas.position.x += dx * Math.min(1, dt * 6);
          s.lucas.position.z += dz * Math.min(1, dt * 6);
          s.lucas.rotation.y = Math.atan2(dx, dz);
        }
        if (s.jumpY > 0 || s.jumpVy !== 0) {
          s.jumpY += s.jumpVy * dt;
          s.jumpVy -= 22 * dt;
          if (s.jumpY <= 0) { s.jumpY = 0; s.jumpVy = 0; }
        }
        s.lucas.position.y = s.jumpY;
        s.lucas.userData.animate(t, moving ? "run" : "idle");
        s.dad.userData.animate(t, "idle");
        s.mom.userData.animate(t, "wave");
        if (s.home) {
          s.home.orb.rotation.y = t * 2.2;
          s.home.orb.position.y = 0.95 + Math.sin(t * 4) * 0.14;
          s.home.alertLight.intensity = s.alertOn ? (1.2 + Math.sin(t * 14) * 0.9) : 0;
        }
      }
    } else if (mode === "act2_drive") {
      const s = sceneObjs;
      s.speed += (24 - s.speed) * dt * 1.5;
      s.distance += s.speed * dt;
      const pct = Math.min(62, Math.round((s.distance / s.targetDist) * 62));
      $("prog-fill").style.width = Math.max(8, pct) + "%";

      // Smooth 3D lane steering + body roll
      const tx = s.lane * 3.1;
      const diffX = tx - s.carX;
      s.carX += diffX * Math.min(1, dt * 9);
      s.transformer.position.x = s.carX;
      s.transformer.rotation.z = -diffX * 0.08;
      s.transformer.rotation.y = Math.PI; // face forward (-Z)!

      // Jump physics
      if (s.jumpY > 0 || s.jumpVy !== 0) {
        s.jumpY += s.jumpVy * dt;
        s.jumpVy -= 28 * dt;
        if (s.jumpY <= 0) { s.jumpY = 0; s.jumpVy = 0; }
      }
      s.transformer.position.y = s.jumpY;
      s.transformer.userData.update(dt, t, s.speed);

      // Teammate cars racing alongside
      if (s.luxiuCar) {
        s.luxiuCar.rotation.y = Math.PI;
        s.luxiuCar.position.z = -2.2 + Math.sin(t * 1.8) * 1.6;
        s.luxiuCar.userData.update(dt, t);
      }
      if (s.kailaCar) {
        s.kailaCar.rotation.y = Math.PI;
        s.kailaCar.position.z = -3.4 + Math.cos(t * 1.5) * 1.5;
        s.kailaCar.userData.update(dt, t);
      }

      // Scroll track scenery, stars & purple villain obstacles toward player (+Z)
      const moveZ = s.speed * dt;
      s.track.scrollProps.forEach((p) => {
        p.position.z += moveZ;
        if (p.position.z > 16) p.position.z -= 240;
      });
      s.track.stars.forEach((st) => {
        st.rotation.y += dt * 3.5;
        st.position.z += moveZ;
        if (st.position.z > 12) st.position.z -= 115;
        if (Math.abs(st.position.z - 2) < 1.6 && Math.abs(st.position.x - s.carX) < 1.8) {
          playSfx("pop");
          st.position.z -= 115;
        }
      });
      s.track.obstacles.forEach((ob) => {
        ob.position.z += moveZ;
        if (ob.position.z > 12) ob.position.z -= 95;
        if (Math.abs(ob.position.z - 2) < 1.2 && Math.abs(ob.position.x - s.carX) < 1.7 && s.jumpY < 0.7) {
          shakeTime = 0.25;
          ob.position.z -= 95;
        }
      });

      // Dynamic chase camera with boost FOV kick
      const targetFov = s.speed > 30 ? 60 : 52;
      camera.fov += (targetFov - camera.fov) * dt * 6;
      camera.updateProjectionMatrix();
      camera.position.set(s.carX * 0.45, 4.3 + s.jumpY * 0.25, 10.2);
      camera.lookAt(s.carX * 0.3, 1.4, -10);

      if (s.distance >= s.targetDist) enterAct2TransformPhase();
    } else if (mode === "act2_transform" || mode === "act2_rescue") {
      const s = sceneObjs;
      s.transformer.position.x += (0 - s.transformer.position.x) * dt * 5;
      s.transformer.position.z += (1.2 - s.transformer.position.z) * dt * 5;
      s.transformer.rotation.z *= 0.85;
      s.transformer.rotation.y = Math.PI;
      s.transformer.userData.update(dt, t, 0);

      if (s.dino) {
        s.dino.position.z += (s.dinoZ - s.dino.position.z) * dt * 4;
        s.dino.userData.update(t, s.dinoSafe);
      }
      if (s.cage && s.cage.visible) {
        s.cage.position.z = s.dino.position.z;
        s.cage.rotation.y = t * 1.2;
      }
      if (s.villainCraft && s.villainCraft.visible) {
        if (s.villainFlyOut) {
          s.villainCraft.position.y += dt * 16;
          s.villainCraft.position.x += dt * 6;
          s.villainCraft.rotation.y += dt * 18;
          s.villainCraft.rotation.z += dt * 9;
        } else {
          s.villainCraft.position.y = 4.2 + Math.sin(t * 3.2) * 0.45;
          s.villainCraft.rotation.y = Math.sin(t * 1.5) * 0.3;
        }
      }
      // Update 3D Glowing Rescue Rope between Golden Thunder Rex & Trapped Dino!
      if (s.rope && s.rope.visible) {
        const p1 = new T.Vector3(s.transformer.position.x, 2.2, s.transformer.position.z - 0.8);
        const p2 = new T.Vector3(s.dino.position.x, 1.1, s.dino.position.z + 0.6);
        const dist = p1.distanceTo(p2);
        s.rope.position.copy(p1).add(p2).multiplyScalar(0.5);
        if (s.bubbleActive) s.rope.position.x += Math.sin(t * 28) * 0.08;
        s.rope.scale.set(1, dist, 1);
        s.rope.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
      }

      // Dramatic 360° camera orbit during transformation, heroic side-angle during rescue!
      if (mode === "act2_transform") {
        s.orbitAngle += dt * 1.45;
        camera.position.set(Math.sin(s.orbitAngle) * 8.2, 3.8, 1.2 + Math.cos(s.orbitAngle) * 8.2);
        camera.lookAt(0, 2.0, -1.5);
      } else {
        camera.position.lerp(new T.Vector3(6.8, 4.0, 4.2), dt * 3.5);
        camera.lookAt(0, 1.7, -4.5);
      }
    } else if (mode === "act3") {
      const s = sceneObjs;
      if (s.mom) s.mom.userData.animate(t, "comedy");
      if (s.dad) s.dad.userData.animate(t, "wave");
      if (s.lucas) s.lucas.userData.animate(t, "cheer");
      if (s.vStars) s.vStars.forEach((st, i) => { st.rotation.y = t * 3 + i; st.position.y = 3.1 + Math.sin(t * 4 + i) * 0.2; });
    }

    // Camera Shake Juice
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      camera.position.x += (Math.random() - 0.5) * 0.35;
      camera.position.y += (Math.random() - 0.5) * 0.25;
    }

    renderer.render(scene, camera);
  }

  // ================= PARENT UNLOCK & INIT =================
  function bindUI() {
    $("btn-theme").onclick = toggleThemeSong;
    $("btn-map-speaker").onclick = () => { ensureAudioCtx(); playVoiceKey("ui_welcome"); };
    $("btn-play-speaker").onclick = () => { ensureAudioCtx(); playVoiceKey(currentZhKey); };
    $("btn-hud-map").onclick = () => renderMap();

    $("btn-demo-3d").onclick = () => enterTransformDemo();
    $("btn-demo-toggle").onclick = () => {
      if (!sceneObjs.transformer) return;
      const st = sceneObjs.transformer.userData.state;
      st.targetMorph = st.targetMorph > 0.5 ? 0 : 1;
      playSfx("transform");
      if (st.targetMorph > 0.5) {
        playVoiceKey("gesture_transform");
        setSubtitle("lucas", "Transform! Thunder Rex!", "3D 折叠变形！黄金雷龙侠！", false);
      } else {
        playVoiceKey("gesture_go");
        setSubtitle("lucas", "Thunder Rover! Let's roll!", "雷霆暴龙越野战车形态！", false);
      }
    };
    $("btn-demo-back").onclick = () => renderMap();

    $("btn-parent").onclick = () => $("modal-parent").classList.remove("hidden");
    $("btn-parent-close").onclick = () => $("modal-parent").classList.add("hidden");
    $("btn-unlock-all").onclick = () => { save.unlocked = LEVELS.length; persistSave(); $("modal-parent").classList.add("hidden"); renderMap(); };
    $("btn-unlock-num").onclick = () => {
      const n = Math.max(1, Math.min(LEVELS.length, parseInt($("parent-lv-input").value, 10) || 1));
      save.unlocked = Math.max(save.unlocked, n); persistSave(); $("modal-parent").classList.add("hidden"); renderMap();
    };
    $("btn-reset-save").onclick = () => { save = { unlocked: 1, stars: {} }; persistSave(); $("modal-parent").classList.add("hidden"); renderMap(); };
  }

  async function init() {
    try {
      const r = await fetch("adventure-assets/audio-manifest.json");
      manifest = await r.json();
    } catch (e) {}
    initThree();
    bindGestures();
    bindUI();
    renderMap();
    animate();
  }

  window.addEventListener("DOMContentLoaded", init);
})();
