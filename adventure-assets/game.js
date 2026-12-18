/* 跟着卢修去冒险 · iPad 沉浸式英文闯关游戏引擎 (V2) */
(function () {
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
  let act = "map"; // map | act1 | transform | act2 | act3
  let audioCtx = null;
  let activeVoice = null;
  let themeAudio = null;
  let themePlaying = false;
  let currentZhKey = "ui_welcome";

  // Preloaded sprites for Canvas
  const imgs = {};
  function getImg(src) {
    if (!imgs[src]) {
      const im = new Image();
      im.src = src;
      imgs[src] = im;
    }
    return imgs[src];
  }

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

  // WebAudio procedural SFX (bubble pop, jump, transform, comedy boing)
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
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (type === "pop") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now); osc.stop(now + 0.14);
    } else if (type === "jump") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now); osc.stop(now + 0.21);
    } else if (type === "transform") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.45);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.start(now); osc.stop(now + 0.54);
    } else if (type === "comedy") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.36);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now); osc.stop(now + 0.42);
    } else if (type === "alert") {
      osc.type = "square";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.setValueAtTime(980, now + 0.1);
      osc.frequency.setValueAtTime(740, now + 0.2);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now); osc.stop(now + 0.34);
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
  function playClip(filename, vol = 0.65) {
    if (themeAudio) { try { themeAudio.pause(); } catch (e) {} }
    themeAudio = new Audio("adventure-assets/audio/" + filename);
    themeAudio.volume = vol;
    themeAudio.play().catch(() => {});
  }
  function toggleThemeSong() {
    ensureAudioCtx();
    const btn = document.getElementById("btn-theme");
    if (themePlaying && themeAudio) {
      themeAudio.pause();
      themePlaying = false;
      if (btn) btn.textContent = "🎵 主题曲";
      return;
    }
    if (themeAudio) { try { themeAudio.pause(); } catch (e) {} }
    themeAudio = new Audio("adventure-assets/audio/theme-full.mp3");
    themeAudio.loop = true;
    themeAudio.volume = 0.55;
    themeAudio.play().catch(() => {});
    themePlaying = true;
    if (btn) btn.textContent = "⏸️ 暂停曲";
  }

  // DOM helpers
  const $ = (id) => document.getElementById(id);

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

  function showToastAction(x, y, text) {
    const el = document.createElement("div");
    el.className = "action-pop";
    el.textContent = text;
    el.style.left = Math.max(70, Math.min(window.innerWidth - 70, x)) + "px";
    el.style.top = Math.max(90, Math.min(window.innerHeight - 100, y)) + "px";
    $("stage-overlays").appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  // ================= MAP SCREEN =================
  function totalStars() {
    return Object.values(save.stars).reduce((a, b) => a + (b || 0), 0);
  }
  function renderMap() {
    act = "map";
    stopVoice();
    cancelAnimationFrame(rafId);
    $("screen-map").classList.remove("hidden");
    $("screen-play").classList.add("hidden");
    currentZhKey = "ui_welcome";
    $("star-count").textContent = totalStars() + " / " + (LEVELS.length * 3);

    // Chapter tabs
    const tabs = $("chapter-tabs");
    tabs.innerHTML = "";
    CHAPTERS.forEach((ch) => {
      const b = document.createElement("button");
      b.className = "ch-tab" + (ch.id === currentChapter ? " active" : "");
      b.textContent = ch.name;
      b.onclick = () => { currentChapter = ch.id; renderMap(); };
      tabs.appendChild(b);
    });

    // Level cards for selected chapter
    const grid = $("level-grid");
    grid.innerHTML = "";
    const chLevels = LEVELS.filter((l) => l.chapter === currentChapter);
    chLevels.forEach((lv) => {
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
      if (unlocked) {
        card.onclick = () => startLevel(lv.id);
      } else {
        card.onclick = () => playSfx("comedy");
      }
      grid.appendChild(card);
    });
  }

  // ================= LEVEL START & ACT 1 (HOME DAILY LIFE) =================
  function startLevel(id) {
    ensureAudioCtx();
    const lv = LEVELS.find((x) => x.id === id);
    if (!lv) return;
    currentLevel = lv;
    $("screen-map").classList.add("hidden");
    $("screen-play").classList.remove("hidden");
    $("hud-lv").textContent = "第 " + lv.id + " 关 · " + lv.title;
    $("hud-ef").textContent = lv.efUnit;
    enterAct1();
  }

  function enterAct1() {
    act = "act1";
    cancelAnimationFrame(rafId);
    const lv = currentLevel;
    currentZhKey = "L" + lv.id + "_zh";
    $("hud-act").textContent = "第一幕 · 家里日常";
    $("act2-canvas-wrap").classList.add("hidden");
    $("act-story-wrap").classList.remove("hidden");
    $("story-bg").style.backgroundImage = "url(adventure-assets/img/bg-home.webp)";
    $("stage-overlays").innerHTML = "";

    // Build 3-person family stage (Dad left, Student Lucas center, Mom right)
    const stage = $("story-stage");
    stage.innerHTML =
      '<div class="fam-cast">' +
        '<div class="char-card" id="cc-dad"><img src="adventure-assets/img/por-dad.webp" alt="爸爸"><span>温柔爸爸</span></div>' +
        '<div class="char-card center" id="cc-lucas"><img src="adventure-assets/img/por-lucas-student.webp" alt="Lucas"><span>学生 Lucas</span></div>' +
        '<div class="char-card" id="cc-mom"><img src="adventure-assets/img/por-mom.webp" alt="妈妈"><span>搞笑妈妈</span></div>' +
      "</div>" +
      '<div class="life-action-area" id="life-action-area"></div>';

    // Show interactive EF life item bubble immediately so Lucas can also tap anytime
    const it = lv.act1.item;
    const area = $("life-action-area");
    const itemBtn = document.createElement("button");
    itemBtn.className = "rainbow-bubble life-bubble";
    itemBtn.id = "btn-life-item";
    itemBtn.innerHTML =
      '<div class="rb-emoji">' + it.emoji + "</div>" +
      '<div class="rb-en">' + it.word + "</div>" +
      '<div class="rb-zh">' + it.zh + "</div>";
    itemBtn.onclick = () => {
      playSfx("pop");
      itemBtn.classList.add("done");
      setSubtitle("lucas", it.word.toUpperCase() + "!", it.zh + "！太棒啦！", true);
      playVoiceKey("L" + lv.id + "_item", () => {
        showWristAlert();
      });
    };
    area.appendChild(itemBtn);

    // Sequence Act 1 dialogue (Dad -> Mom)
    const lines = lv.act1.lines;
    function playLine(i) {
      if (act !== "act1") return;
      if (i >= lines.length) {
        // Gentle Chinese hint to tap the life item
        playVoiceKey("L" + lv.id + "_item_zh");
        return;
      }
      const ln = lines[i];
      document.querySelectorAll(".char-card").forEach((c) => c.classList.remove("speaking"));
      const cc = $("cc-" + (ln.sp === "dad" ? "dad" : ln.sp === "mom" ? "mom" : "lucas"));
      if (cc) cc.classList.add("speaking");
      setSubtitle(ln.sp, ln.en, ln.zh, true);
      playVoiceKey("L" + lv.id + "_a1_" + i, () => {
        setTimeout(() => playLine(i + 1), 350);
      });
    }
    playLine(0);
  }

  function showWristAlert() {
    if (act !== "act1") return;
    playSfx("alert");
    const area = $("life-action-area");
    area.innerHTML = "";
    const btn = document.createElement("button");
    btn.className = "transform-cta";
    btn.id = "btn-go-hero";
    btn.innerHTML = "⚡ 腕表警报！变身英雄出发！";
    btn.onclick = () => enterTransform();
    area.appendChild(btn);
    setSubtitle("luxiu", "Lucas! Emergency! Quantum heroes, let's go!", "Lucas！紧急救援任务！量子战队出发！", false);
    playVoiceKey("alert_call");
  }

  // ================= TRANSFORM FLASH =================
  function enterTransform() {
    act = "transform";
    stopVoice();
    playSfx("transform");
    playClip("theme-transform.mp3", 0.55);
    $("hud-act").textContent = "量子变身！";
    const stage = $("story-stage");
    stage.innerHTML =
      '<div class="transform-splash">' +
        '<img src="adventure-assets/img/lucas-hero.webp" alt="Lucas英雄变身" class="ts-img">' +
        '<div class="ts-badge">⚡ 黄金雷霆战甲 · 变身完成！</div>' +
      "</div>";
    setSubtitle("lucas", "Transform! Thunder Rex!", "变身！黄金雷龙侠！", false);
    playVoiceKey("gesture_transform");
    setTimeout(() => {
      if (act === "transform") enterAct2();
    }, 1700);
  }

  // ================= ACT 2 (INTUITIVE GESTURE + RAINBOW BUBBLES + VILLAINS) =================
  let rafId = 0;
  let gState = null;

  function enterAct2() {
    act = "act2";
    const lv = currentLevel;
    currentZhKey = "ui_act2_hint";
    $("hud-act").textContent = lv.isTeamRace ? "第二幕 · 团建友谊赛" : "第二幕 · 英雄救援";
    $("act-story-wrap").classList.add("hidden");
    $("act2-canvas-wrap").classList.remove("hidden");
    $("stage-overlays").innerHTML = "";

    const canvas = $("game-canvas");
    const wrap = $("act2-canvas-wrap");
    canvas.width = wrap.clientWidth || 1180;
    canvas.height = wrap.clientHeight || 820;

    gState = {
      w: canvas.width,
      h: canvas.height,
      scrollX: 0,
      heroX: 0.24,      // normalized 0.12 .. 0.62
      targetHeroX: 0.24,
      laneY: 0,         // -1, 0, 1
      jumpY: 0,
      jumpVy: 0,
      progress: 0.12,   // 0..1
      bubbleIdx: 0,
      bubbleActive: false,
      ropeTension: 0,
      mechMode: lv.id >= 7,
      villainY: 0,
      t: 0,
      particles: [],
      obstacles: [
        { x: 0.68, lane: 0, cleared: false },
        { x: 0.92, lane: 0, cleared: false }
      ],
      completed: false
    };

    // Villain taunt -> Hero callout -> First rainbow bubble ready!
    setSubtitle(lv.act2.villainLine.sp, lv.act2.villainLine.en, lv.act2.villainLine.zh, false);
    playVoiceKey("L" + lv.id + "_v", () => {
      if (act !== "act2") return;
      setSubtitle(lv.act2.heroLine.sp, lv.act2.heroLine.en, lv.act2.heroLine.zh, false);
      playVoiceKey("L" + lv.id + "_h", () => {
        if (act !== "act2") return;
        spawnCurrentBubble();
      });
    });

    // Also spawn bubble automatically after 3.2s even if audio autoplay was blocked
    setTimeout(() => {
      if (act === "act2" && gState && !gState.bubbleActive && !gState.completed) {
        spawnCurrentBubble();
      }
    }, 3200);

    // Intuitive pointer/touch gestures (NO fixed 4 buttons!)
    bindCanvasGestures(canvas);

    function loop() {
      if (act !== "act2") return;
      updateAct2();
      drawAct2(canvas);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  function spawnParticles(x, y, color, count = 18) {
    if (!gState) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.5 + Math.random() * 5.5;
      gState.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.5,
        r: 4 + Math.random() * 5, life: 1.0, color
      });
    }
  }

  function spawnCurrentBubble() {
    if (!gState || gState.completed) return;
    const lv = currentLevel;
    if (gState.bubbleIdx >= lv.act2.bubbles.length) {
      finishAct2();
      return;
    }
    gState.bubbleActive = true;
    const b = lv.act2.bubbles[gState.bubbleIdx];
    const overlay = $("stage-overlays");
    overlay.querySelectorAll(".scene-bubble").forEach((n) => n.remove());

    const el = document.createElement("button");
    el.className = "rainbow-bubble scene-bubble";
    el.id = "active-bubble";
    // Alternate left / right cinematic positioning like reference Image 2
    const isLeft = gState.bubbleIdx % 2 === 0;
    el.style.left = isLeft ? "18%" : "76%";
    el.style.top = isLeft ? "34%" : "38%";
    el.innerHTML =
      '<div class="rb-en">' + b.word + "</div>" +
      '<div class="rb-zh">' + b.zh + "</div>" +
      '<div class="rb-tap">👆</div>';
    el.onclick = (ev) => {
      ev.stopPropagation();
      if (!gState || !gState.bubbleActive) return;
      gState.bubbleActive = false;
      playSfx("pop");
      if (b.word.toLowerCase() === "transform") {
        gState.mechMode = true;
        playSfx("transform");
      }
      gState.targetHeroX = Math.min(0.56, gState.targetHeroX + 0.12);
      gState.progress = Math.min(1, gState.progress + (0.88 / lv.act2.bubbles.length));
      gState.ropeTension = 1.0;
      const rect = el.getBoundingClientRect();
      spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, "#38bdf8", 24);
      el.classList.add("popped");
      setTimeout(() => el.remove(), 260);

      // Show cinematic bilingual subtitle and speak the heroic line!
      setSubtitle(b.sp, b.en, b.zhLine, false);
      const curIdx = gState.bubbleIdx;
      gState.bubbleIdx += 1;
      playVoiceKey("L" + lv.id + "_b" + curIdx + "_l", () => {
        if (act !== "act2") return;
        if (gState.bubbleIdx >= lv.act2.bubbles.length) {
          setTimeout(finishAct2, 550);
        } else {
          setTimeout(spawnCurrentBubble, 450);
        }
      });
    };
    overlay.appendChild(el);
    // Speak Chinese hint gently for the bubble
    currentZhKey = "L" + lv.id + "_b" + gState.bubbleIdx + "_zh";
  }

  function finishAct2() {
    if (!gState || gState.completed) return;
    gState.completed = true;
    gState.progress = 1.0;
    spawnParticles(gState.w * 0.65, gState.h * 0.55, "#facc15", 36);
    setTimeout(() => {
      if (act === "act2") enterAct3();
    }, 900);
  }

  let gestureBound = false;
  function bindCanvasGestures(canvas) {
    if (gestureBound) return;
    gestureBound = true;
    let sx = 0, sy = 0, down = false;
    canvas.addEventListener("pointerdown", (e) => {
      if (act !== "act2" || !gState) return;
      ensureAudioCtx();
      down = true;
      sx = e.clientX;
      sy = e.clientY;
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!down || act !== "act2" || !gState) return;
      down = false;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      const dist = Math.hypot(dx, dy);
      if (dist > 36) {
        if (dy < -30 && Math.abs(dy) >= Math.abs(dx)) {
          // Swipe UP -> JUMP!
          if (gState.jumpY === 0) {
            gState.jumpVy = -18;
            playSfx("jump");
            showToastAction(e.clientX, e.clientY, "JUMP! 跳起来！");
            playVoiceKey("gesture_jump");
          }
        } else if (dx < -35) {
          gState.laneY = Math.max(-1, gState.laneY - 1);
          showToastAction(e.clientX, e.clientY, "LEFT! 向左！");
          playVoiceKey("gesture_left");
        } else if (dx > 35) {
          gState.laneY = Math.min(1, gState.laneY + 1);
          showToastAction(e.clientX, e.clientY, "RIGHT! 向右！");
          playVoiceKey("gesture_right");
        }
      } else {
        // Tap ahead of hero -> GO forward! Tap behind -> BACK!
        const heroScreenX = gState.w * gState.heroX;
        if (e.clientX >= heroScreenX) {
          gState.targetHeroX = Math.min(0.58, gState.targetHeroX + 0.08);
          gState.progress = Math.min(0.95, gState.progress + 0.06);
          showToastAction(e.clientX, e.clientY, "GO! 前进！");
          playVoiceKey("gesture_go");
          spawnParticles(heroScreenX + 50, gState.h * 0.68, "#facc15", 8);
        } else {
          gState.targetHeroX = Math.max(0.14, gState.targetHeroX - 0.07);
          showToastAction(e.clientX, e.clientY, "BACK! 后退！");
          playVoiceKey("gesture_back");
        }
      }
    });
  }

  function updateAct2() {
    if (!gState) return;
    gState.t += 0.016;
    gState.scrollX = (gState.scrollX + 3.2) % gState.w;
    gState.heroX += (gState.targetHeroX - gState.heroX) * 0.09;
    gState.villainY = Math.sin(gState.t * 3.2) * 10;
    if (gState.ropeTension > 0) gState.ropeTension = Math.max(0, gState.ropeTension - 0.015);
    if (gState.jumpY < 0 || gState.jumpVy !== 0) {
      gState.jumpY += gState.jumpVy;
      gState.jumpVy += 1.05;
      if (gState.jumpY >= 0) { gState.jumpY = 0; gState.jumpVy = 0; }
    }
    gState.particles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.14; p.life -= 0.025;
    });
    gState.particles = gState.particles.filter((p) => p.life > 0);
  }

  function drawAct2(canvas) {
    const ctx = canvas.getContext("2d");
    const lv = currentLevel;
    const w = canvas.width, h = canvas.height;

    // Background image
    const bgSrc = lv.bg === "volcano" ? "adventure-assets/img/bg-volcano-jungle.webp" : "adventure-assets/img/bg-grassland.webp";
    const bgIm = getImg(bgSrc);
    if (bgIm.complete && bgIm.naturalWidth) {
      ctx.drawImage(bgIm, 0, 0, w, h);
    } else {
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle track motion lines
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const lx = w - ((gState.scrollX * 1.8 + i * 240) % (w + 200));
      const ly = h * 0.62 + i * 32;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 90, ly); ctx.stroke();
    }
    ctx.restore();

    // Top-center compact racing/rescue progress bar
    const pw = Math.min(380, w * 0.36), px = (w - pw) / 2, py = 64;
    ctx.save();
    ctx.fillStyle = "rgba(15,23,42,0.68)";
    roundRect(ctx, px, py, pw, 22, 11); ctx.fill();
    ctx.fillStyle = "#facc15";
    roundRect(ctx, px + 3, py + 3, Math.max(18, (pw - 6) * gState.progress), 16, 8); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(lv.isTeamRace ? "🏁 团建终点" : "🦖 救援进度", px + pw - 10, py + 15);
    ctx.restore();

    // Teammate Lucio (and Kaila in team races) racing alongside Lucas!
    const luxiuIm = getImg("adventure-assets/img/car-luxiu.png");
    const luxX = w * (gState.heroX + 0.13);
    const luxY = h * 0.56 + Math.sin(gState.t * 4) * 5;
    if (luxiuIm.complete && luxiuIm.naturalWidth) {
      ctx.drawImage(luxiuIm, luxX - 85, luxY - 55, 170, 110);
    }
    if (lv.isTeamRace) {
      const kailaIm = getImg("adventure-assets/img/car-kaila.png");
      if (kailaIm.complete && kailaIm.naturalWidth) {
        ctx.drawImage(kailaIm, luxX - 165, luxY - 95, 165, 108);
      }
    }

    // Target Dinosaur + Purple Villain Trap (or Trophy on Team Race)
    const dinoX = w * 0.78;
    const dinoY = h * 0.62 + Math.sin(gState.t * 3) * 6;
    const dinoIm = getImg("adventure-assets/img/" + lv.dino);
    if (dinoIm.complete && dinoIm.naturalWidth) {
      ctx.drawImage(dinoIm, dinoX - 85, dinoY - 85, 170, 170);
    }
    // Purple mechanical energy ring around trapped dino until completed
    if (!gState.completed && !lv.isTeamRace) {
      ctx.save();
      ctx.strokeStyle = "rgba(192,132,252,0.88)";
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(dinoX, dinoY, 92 + Math.sin(gState.t * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Villain floating drone portrait at upper right
    const vilSp = SPEAKERS[lv.villain] || SPEAKERS.bex;
    const vilIm = getImg(vilSp.img);
    const vx = w * 0.80, vy = h * 0.24 + gState.villainY;
    ctx.save();
    ctx.fillStyle = "rgba(147,51,234,0.35)";
    ctx.beginPath(); ctx.arc(vx, vy, 54, 0, Math.PI * 2); ctx.fill();
    if (vilIm.complete && vilIm.naturalWidth) {
      ctx.beginPath(); ctx.arc(vx, vy, 46, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(vilIm, vx - 46, vy - 46, 92, 92);
    }
    ctx.restore();

    // Glowing Blue Adventure Rope between Lucas and Dinosaur (cinematic pull effect!)
    const heroX = w * gState.heroX;
    const heroY = h * 0.66 + gState.laneY * 34 + gState.jumpY;
    if (!lv.isTeamRace && gState.progress > 0.15) {
      ctx.save();
      const shake = gState.bubbleActive ? Math.sin(gState.t * 22) * 8 : 0;
      ctx.strokeStyle = "#38bdf8";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(heroX + 70, heroY - 10);
      ctx.quadraticCurveTo((heroX + dinoX) / 2, heroY + 25 + shake, dinoX - 60, dinoY);
      ctx.stroke();
      ctx.restore();
    }

    // Hero Lucas (Yellow Thunder Rover OR Golden Thunder Rex Mecha)
    const heroImg = getImg(gState.mechMode ? "adventure-assets/img/mech-lucas.webp" : "adventure-assets/img/car-lucas.webp");
    if (heroImg.complete && heroImg.naturalWidth) {
      ctx.save();
      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath();
      ctx.ellipse(heroX, h * 0.74 + gState.laneY * 34, 82, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crisp rounded hero vehicle/mech card with cyan glow
      const hw = gState.mechMode ? 175 : 220;
      const hh = gState.mechMode ? 210 : 162;
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 18;
      roundRect(ctx, heroX - hw / 2, heroY - hh / 2, hw, hh, 22);
      ctx.clip();
      ctx.drawImage(heroImg, heroX - hw / 2, heroY - hh / 2, hw, hh);
      ctx.restore();
    }

    // Particles
    gState.particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ================= ACT 3 (RETURN HOME + FUNNY TWIST ENDING) =================
  function enterAct3() {
    act = "act3";
    cancelAnimationFrame(rafId);
    const lv = currentLevel;
    // Save stars & unlock next level
    save.stars[lv.id] = 3;
    if (lv.id < LEVELS.length && save.unlocked < lv.id + 1) {
      save.unlocked = lv.id + 1;
    }
    persistSave();

    playSfx("comedy");
    playClip("theme-win.mp3", 0.5);
    $("hud-act").textContent = "第三幕 · 搞笑反转彩蛋";
    $("act2-canvas-wrap").classList.add("hidden");
    $("act-story-wrap").classList.remove("hidden");
    $("story-bg").style.backgroundImage = "url(adventure-assets/img/bg-home.webp)";
    $("stage-overlays").innerHTML = "";

    const stage = $("story-stage");
    const nextExists = lv.id < LEVELS.length;
    stage.innerHTML =
      '<div class="twist-card">' +
        '<div class="twist-stars">⭐⭐⭐ 闯关成功！</div>' +
        '<div class="twist-emoji">' + lv.act3.twistEmoji + "</div>" +
        '<div class="twist-desc">' + lv.act3.twistDesc + "</div>" +
        '<div class="twist-btns">' +
          (nextExists ? '<button class="cta-next" id="btn-next-lv">下一关 ▶</button>' : '<button class="cta-next" id="btn-next-lv">✨ 第一季全通关 · 敬请期待第二季</button>') +
          '<button class="cta-map" id="btn-back-map">🗺️ 返回地图</button>' +
        "</div>" +
      "</div>";

    $("btn-back-map").onclick = () => renderMap();
    $("btn-next-lv").onclick = () => {
      if (nextExists) startLevel(lv.id + 1);
      else renderMap();
    };

    const lines = lv.act3.lines;
    function playTwistLine(i) {
      if (act !== "act3" || i >= lines.length) return;
      const ln = lines[i];
      setSubtitle(ln.sp, ln.en, ln.zh, true);
      playVoiceKey("L" + lv.id + "_a3_" + i, () => {
        setTimeout(() => playTwistLine(i + 1), 350);
      });
    }
    playTwistLine(0);
  }

  // ================= PARENT UNLOCK MODAL =================
  function bindParentModal() {
    $("btn-parent").onclick = () => { $("modal-parent").classList.remove("hidden"); };
    $("btn-parent-close").onclick = () => { $("modal-parent").classList.add("hidden"); };
    $("btn-unlock-all").onclick = () => {
      save.unlocked = LEVELS.length;
      persistSave();
      $("modal-parent").classList.add("hidden");
      renderMap();
    };
    $("btn-unlock-num").onclick = () => {
      const n = Math.max(1, Math.min(LEVELS.length, parseInt($("parent-lv-input").value, 10) || 1));
      save.unlocked = Math.max(save.unlocked, n);
      persistSave();
      $("modal-parent").classList.add("hidden");
      renderMap();
    };
    $("btn-reset-save").onclick = () => {
      save = { unlocked: 1, stars: {} };
      persistSave();
      $("modal-parent").classList.add("hidden");
      renderMap();
    };
  }

  // ================= INIT =================
  async function init() {
    try {
      const r = await fetch("adventure-assets/audio-manifest.json");
      manifest = await r.json();
    } catch (e) {
      console.warn("manifest load failed", e);
    }

    $("btn-theme").onclick = toggleThemeSong;
    $("btn-map-speaker").onclick = () => { ensureAudioCtx(); playVoiceKey("ui_welcome"); };
    $("btn-play-speaker").onclick = () => { ensureAudioCtx(); playVoiceKey(currentZhKey); };
    $("btn-hud-map").onclick = () => renderMap();
    bindParentModal();

    // Handle orientation/resize smoothly
    window.addEventListener("resize", () => {
      if (act === "act2" && gState) {
        const c = $("game-canvas"), w = $("act2-canvas-wrap");
        c.width = w.clientWidth || 1180;
        c.height = w.clientHeight || 820;
        gState.w = c.width; gState.h = c.height;
      }
    });

    renderMap();
  }

  window.addEventListener("DOMContentLoaded", init);
})();
