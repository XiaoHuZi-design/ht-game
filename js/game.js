(function () {
  'use strict';

  const { ITEM_CATALOG, getTodayKey, getTodayDisplay, createItemGenerator, getTitleAndRank } = window.LibraItems;
  const audio = window.LibraAudio;
  const poster = window.LibraPoster;

  // DOM Elements
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const stageWrap = document.getElementById('stage-wrap');

  const elDailyTag = document.getElementById('daily-tag');
  const elStartDailyNote = document.getElementById('start-daily-note');
  const elHudCount = document.getElementById('hud-count');
  const elHudScore = document.getElementById('hud-score');
  const elHudBest = document.getElementById('hud-best');
  const elHudAngle = document.getElementById('hud-angle');
  const elGaugeFill = document.getElementById('gauge-fill');
  const elCurEmoji = document.getElementById('cur-emoji');
  const elCurName = document.getElementById('cur-name');
  const elCurWeight = document.getElementById('cur-weight');
  const elNextEmoji = document.getElementById('next-emoji');
  const elNextWeight = document.getElementById('next-weight');

  const elStartOverlay = document.getElementById('start-overlay');
  const elBtnStart = document.getElementById('btn-start');
  const elHintPill = document.getElementById('hint-pill');
  const elEventBanner = document.getElementById('event-banner');
  const elEventText = document.getElementById('event-text');

  const elTabDaily = document.getElementById('tab-daily');
  const elTabEndless = document.getElementById('tab-endless');
  const elBtnSound = document.getElementById('btn-sound');
  const elSoundIcon = document.getElementById('sound-icon');
  const elBtnDex = document.getElementById('btn-dex');
  const elDexCount = document.getElementById('dex-count');

  const elGameoverModal = document.getElementById('gameover-modal');
  const elBtnCloseGo = document.getElementById('btn-close-go');
  const elPosterImg = document.getElementById('poster-img');
  const elBtnSavePoster = document.getElementById('btn-save-poster');
  const elBtnCopyText = document.getElementById('btn-copy-text');
  const elBtnRestart = document.getElementById('btn-restart');

  const elDexModal = document.getElementById('dex-modal');
  const elBtnCloseDex = document.getElementById('btn-close-dex');
  const elDexDailyBest = document.getElementById('dex-daily-best');
  const elDexEndlessBest = document.getElementById('dex-endless-best');
  const elDexPlays = document.getElementById('dex-plays');
  const elDexGrid = document.getElementById('dex-grid');
  const elToast = document.getElementById('toast');

  // Physics constants
  const MAX_ANGLE_DEG = 34;
  const MAX_ANGLE_RAD = (MAX_ANGLE_DEG * Math.PI) / 180;
  const DANGER_ANGLE_DEG = 22;
  const RESTORE_K = 5.35;
  const DAMPING = 3.2;
  const GRAVITY = 1480;

  // Game State
  let W = 400;
  let H = 560;
  let dpr = 1;
  let pivotX = 200;
  let pivotY = 400;
  let halfBeam = 155;
  let itemScale = 1;

  let mode = 'daily'; // 'daily' | 'endless'
  let phase = 'menu'; // 'menu' | 'aiming' | 'dropping' | 'crashed'
  let generator = null;

  let angle = 0;
  let angVel = 0;
  let count = 0;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let maxAngleDeg = 0;
  let dropsDone = 0;

  let currentItem = null;
  let nextItem = null;
  let aimX = 200; // canvas CSS X
  let isTouching = false;
  let fallingItem = null;
  let landedItems = [];
  let debrisItems = [];
  let particles = [];
  let floatingTexts = [];

  // Wind & Shake
  let windForce = 0;
  let windTarget = 0;
  let windTimer = 0;
  let windStreaks = [];
  let shakeTime = 0;
  let shakeMag = 0;
  let wasInDangerBeforeDrop = false;
  let pendingReport = null;
  let crashModalTimer = null;

  // Storage helpers
  const todayKey = getTodayKey();
  const todayDisplay = getTodayDisplay();

  function loadStorage() {
    let unlocked = [];
    try {
      unlocked = JSON.parse(localStorage.getItem('libra_unlocked') || '[]');
    } catch (_) {
      unlocked = [];
    }
    return {
      unlocked: new Set(unlocked),
      dailyBest: Number(localStorage.getItem('libra_daily_best_' + todayKey) || 0),
      dailyBestCount: Number(localStorage.getItem('libra_daily_cnt_' + todayKey) || 0),
      endlessBest: Number(localStorage.getItem('libra_endless_best') || 0),
      endlessBestCount: Number(localStorage.getItem('libra_endless_cnt') || 0),
      plays: Number(localStorage.getItem('libra_plays') || 0),
    };
  }

  const stats = loadStorage();

  function saveUnlocked(itemId) {
    if (!itemId || stats.unlocked.has(itemId)) return;
    stats.unlocked.add(itemId);
    localStorage.setItem('libra_unlocked', JSON.stringify(Array.from(stats.unlocked)));
    updateDexBadge();
  }

  function saveRunStats(finalCount, finalScore) {
    stats.plays += 1;
    localStorage.setItem('libra_plays', String(stats.plays));
    if (mode === 'daily') {
      if (finalScore > stats.dailyBest) {
        stats.dailyBest = finalScore;
        localStorage.setItem('libra_daily_best_' + todayKey, String(finalScore));
      }
      if (finalCount > stats.dailyBestCount) {
        stats.dailyBestCount = finalCount;
        localStorage.setItem('libra_daily_cnt_' + todayKey, String(finalCount));
      }
    } else {
      if (finalScore > stats.endlessBest) {
        stats.endlessBest = finalScore;
        localStorage.setItem('libra_endless_best', String(finalScore));
      }
      if (finalCount > stats.endlessBestCount) {
        stats.endlessBestCount = finalCount;
        localStorage.setItem('libra_endless_cnt', String(finalCount));
      }
    }
    updateHud();
  }

  function updateDexBadge() {
    elDexCount.textContent = `${stats.unlocked.size}/${ITEM_CATALOG.length}`;
  }

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      elToast.classList.add('hidden');
    }, 2000);
  }

  // Resize canvas crisply
  function resizeCanvas() {
    const rect = stageWrap.getBoundingClientRect();
    W = Math.max(280, Math.floor(rect.width));
    H = Math.max(300, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    pivotX = W * 0.5;
    pivotY = H * 0.75;
    halfBeam = Math.min(W * 0.42, 182);
    itemScale = Math.max(0.76, Math.min(1.04, W / 410));

    aimX = Math.max(pivotX - halfBeam * 0.9, Math.min(pivotX + halfBeam * 0.9, aimX || pivotX));
  }

  // Helpers
  function roundRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function spawnParticles(x, y, color, countNum) {
    for (let i = 0; i < countNum; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3 + Math.random() * 4.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function spawnFloatingText(x, y, text, color) {
    floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function triggerShake(mag, dur) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  function updateHud() {
    elHudCount.textContent = String(count);
    elHudScore.textContent = String(score);
    elHudBest.textContent = String(mode === 'daily' ? stats.dailyBest : stats.endlessBest);

    if (currentItem) {
      elCurEmoji.textContent = currentItem.emoji;
      elCurName.textContent = currentItem.name;
      elCurWeight.classList.remove('is-buoyant', 'is-heavy');
      if (currentItem.weight < 0) {
        elCurWeight.textContent = `↑ 浮力 ${currentItem.weight}`;
        elCurWeight.classList.add('is-buoyant');
      } else if (currentItem.weight >= 5) {
        elCurWeight.textContent = `🔥 沉重 ${currentItem.weight}`;
        elCurWeight.classList.add('is-heavy');
      } else {
        elCurWeight.textContent = `重量 ${currentItem.weight}${currentItem.tag ? ' · ' + currentItem.tag : ''}`;
      }
    }

    if (nextItem) {
      elNextEmoji.textContent = nextItem.emoji;
      elNextWeight.textContent = nextItem.weight < 0 ? `↑${Math.abs(nextItem.weight)}` : `${nextItem.weight}`;
    }

    // Angle gauge
    const deg = (angle * 180) / Math.PI;
    const absDeg = Math.abs(deg);
    elHudAngle.textContent = `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`;
    elHudAngle.classList.remove('warn', 'danger');

    const ratio = Math.min(1, absDeg / MAX_ANGLE_DEG);
    const pct = ratio * 50;
    if (deg >= 0) {
      elGaugeFill.style.left = '50%';
      elGaugeFill.style.width = `${pct}%`;
    } else {
      elGaugeFill.style.left = `${50 - pct}%`;
      elGaugeFill.style.width = `${pct}%`;
    }

    if (absDeg >= DANGER_ANGLE_DEG) {
      elHudAngle.classList.add('danger');
      elGaugeFill.style.backgroundColor = '#E04A38';
    } else if (absDeg >= 12) {
      elHudAngle.classList.add('warn');
      elGaugeFill.style.backgroundColor = '#D98A2B';
    } else {
      elGaugeFill.style.backgroundColor = '#2B9E70';
    }
  }

  function resetGame(autoStart) {
    clearTimeout(crashModalTimer);
    elGameoverModal.classList.add('hidden');
    elEventBanner.classList.add('hidden');

    generator = createItemGenerator(mode);
    angle = 0;
    angVel = 0;
    count = 0;
    score = 0;
    combo = 0;
    maxCombo = 0;
    maxAngleDeg = 0;
    dropsDone = 0;

    landedItems = [];
    debrisItems = [];
    particles = [];
    floatingTexts = [];
    fallingItem = null;
    windForce = 0;
    windTarget = 0;
    windTimer = 0;
    windStreaks = [];
    pendingReport = null;

    currentItem = generator.next();
    nextItem = generator.next();
    saveUnlocked(currentItem.id);
    aimX = pivotX;

    if (autoStart) {
      phase = 'aiming';
      elStartOverlay.classList.add('hidden');
      elHintPill.classList.remove('fade-out');
    } else {
      phase = 'menu';
      elStartOverlay.classList.remove('hidden');
    }

    elDailyTag.textContent = mode === 'daily' ? `${todayDisplay} 今日同款` : '无尽端水模式';
    elBtnStart.textContent = mode === 'daily' ? '开始今日挑战 🚀' : '开始无尽模式 ♾️';
    elStartDailyNote.textContent = mode === 'daily'
      ? `今日日期 ${todayDisplay} · 全网题目一致 · 翻车生成专属诊断书`
      : '随机无限筹码 · 挑战你的端水极限记录';

    updateHud();
  }

  function switchMode(newMode) {
    if (mode === newMode && phase !== 'crashed') return;
    audio.playClick();
    mode = newMode;
    elTabDaily.classList.toggle('active', mode === 'daily');
    elTabEndless.classList.toggle('active', mode === 'endless');
    elTabDaily.setAttribute('aria-selected', mode === 'daily' ? 'true' : 'false');
    elTabEndless.setAttribute('aria-selected', mode === 'endless' ? 'true' : 'false');
    resetGame(phase !== 'menu');
  }

  // Drop current item
  function releaseCurrentItem() {
    if (phase !== 'aiming' || !currentItem) return;
    audio.ensureContext();
    audio.playDrop(currentItem.weight < 0);

    const dropY = 76;
    wasInDangerBeforeDrop = Math.abs((angle * 180) / Math.PI) >= 19;

    fallingItem = {
      ...currentItem,
      w: currentItem.w * itemScale,
      h: currentItem.h * itemScale,
      x: aimX,
      y: dropY,
      vy: 140,
      rot: 0,
    };

    phase = 'dropping';
    dropsDone += 1;
    if (dropsDone >= 2) {
      elHintPill.classList.add('fade-out');
    }
  }

  // Compute local stack height at armPos
  function computeStackY(armPos, w) {
    let maxY = 0;
    const halfNew = w * 0.42;
    for (let i = 0; i < landedItems.length; i++) {
      const it = landedItems[i];
      if (it.weight < 0) continue; // balloons float above on a string, don't block solid blocks
      const halfOld = it.w * 0.42;
      if (Math.abs(armPos - it.armPos) < halfNew + halfOld) {
        maxY = Math.max(maxY, it.stackY + it.h);
      }
    }
    return maxY;
  }

  function handleItemLand(item) {
    // Convert world drop X into beam local coordinate
    const dx = item.x - pivotX;
    const dy = item.y - pivotY;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const armPos = dx * cosA + dy * sinA;

    // Missed the beam completely!
    if (Math.abs(armPos) > halfBeam + item.w * 0.28) {
      triggerCrash(item, '手滑放偏了');
      return;
    }

    const clampedArm = Math.max(-halfBeam + 8, Math.min(halfBeam - 8, armPos));
    const stackY = item.weight < 0
      ? computeStackY(clampedArm, item.w) + 22
      : computeStackY(clampedArm, item.w);

    const placed = {
      ...item,
      armPos: clampedArm,
      normX: clampedArm / halfBeam,
      stackY,
      squash: 1,
      bobPhase: Math.random() * Math.PI * 2,
    };

    landedItems.push(placed);
    count += 1;
    saveUnlocked(item.id);

    // Impact impulse into angular velocity
    const normX = clampedArm / halfBeam;
    angVel += (item.weight * normX) * 0.38;

    // Score calculation
    const basePts = 100 + Math.round(Math.abs(item.weight) * 20);
    score += basePts;

    // Check balance quality right after placing
    const netTorque = computeNetTorque();
    const absDeg = Math.abs((angle * 180) / Math.PI);
    const isClutch = wasInDangerBeforeDrop && Math.abs(netTorque) < 1.35;
    const isPerfect = count >= 2 && Math.abs(netTorque) < 0.42 && absDeg < 6.5;

    const landWorld = beamToWorld(clampedArm, -(10 + stackY + item.h * 0.5));
    spawnParticles(landWorld.x, landWorld.y, item.accent || '#D98A2B', item.weight >= 5 ? 16 : 10);

    if (item.weight >= 5) {
      triggerShake(6, 0.16);
    }

    if (isClutch) {
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const bonus = 180;
      score += bonus;
      audio.playPerfect(combo + 1);
      spawnFloatingText(landWorld.x, landWorld.y - 24, `🛟 极限救场 +${bonus}`, '#2B9E70');
    } else if (isPerfect) {
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const bonus = 120 * combo;
      score += bonus;
      audio.playPerfect(combo);
      spawnParticles(pivotX, pivotY - 20, '#F5B84B', 14);
      spawnFloatingText(landWorld.x, landWorld.y - 24, `✨ 端水大师 x${combo} +${bonus}`, '#D98A2B');
    } else {
      combo = 0;
      audio.playLand(item.weight, combo);
      spawnFloatingText(landWorld.x, landWorld.y - 18, `+${basePts}`, '#1F1A17');
    }

    // Wind gust event every 4 items starting from item 8
    if (count >= 8 && count % 4 === 0) {
      triggerWindEvent();
    }

    // Prepare next item
    fallingItem = null;
    currentItem = nextItem;
    nextItem = generator.next();
    saveUnlocked(currentItem.id);
    phase = 'aiming';
    updateHud();
  }

  function triggerWindEvent() {
    const dir = (count / 4) % 2 === 0 ? 1 : -1;
    windTarget = dir * (0.42 + Math.min(0.45, (count - 8) * 0.04));
    windTimer = 6.5;
    const events = dir > 0
      ? ['💨 老板路过工位，右侧微风扰动！', '💨 空调直吹右边，注意稳住！']
      : ['💨 周五下班风刮向左边！', '💨 左侧气流来袭，别慌！'];
    elEventText.textContent = events[count % events.length];
    elEventBanner.classList.remove('hidden');
  }

  function computeNetTorque() {
    let torque = windForce;
    const sinA = Math.sin(angle);
    for (let i = 0; i < landedItems.length; i++) {
      const it = landedItems[i];
      const normX = it.armPos / halfBeam;
      torque += it.weight * normX;
      // Tall stacked towers shift CoM slightly when tilted
      if (it.weight > 0 && it.stackY > 0) {
        torque += it.weight * (it.stackY / halfBeam) * sinA * 0.45;
      }
    }
    return torque;
  }

  function beamToWorld(localX, localY) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return {
      x: pivotX + localX * c - localY * s,
      y: pivotY + localX * s + localY * c,
    };
  }

  function triggerCrash(killerItem, reasonText) {
    if (phase === 'crashed') return;
    phase = 'crashed';
    audio.playCrash();
    triggerShake(12, 0.35);
    elEventBanner.classList.add('hidden');

    const finalDeg = Math.max(maxAngleDeg, Math.abs((angle * 180) / Math.PI));
    const lastKiller = killerItem || landedItems[landedItems.length - 1] || currentItem;

    // Snapshot for Diagnosis Poster before scattering items
    const snapshot = landedItems.map((it) => ({
      emoji: it.emoji,
      color: it.color,
      w: it.w,
      h: it.h,
      normX: it.armPos / halfBeam,
      stackOffset: it.stackY,
    }));

    // Convert landed items into flying physics debris!
    debrisItems = landedItems.map((it) => {
      const pos = beamToWorld(it.armPos, -(10 + it.stackY + it.h * 0.5));
      const side = angle >= 0 ? 1 : -1;
      return {
        ...it,
        x: pos.x,
        y: pos.y,
        vx: side * (110 + Math.random() * 190) + (Math.random() - 0.5) * 80,
        vy: -140 - Math.random() * 180,
        rot: angle,
        vr: side * (2.5 + Math.random() * 5),
      };
    });

    if (fallingItem) {
      debrisItems.push({
        ...fallingItem,
        vx: (fallingItem.x > pivotX ? 1 : -1) * 90,
        vy: Math.max(120, fallingItem.vy),
        rot: 0,
        vr: (Math.random() > 0.5 ? 1 : -1) * 4,
      });
      fallingItem = null;
    }

    landedItems = [];
    spawnParticles(pivotX, pivotY, '#E04A38', 24);
    saveRunStats(count, score);

    const rankInfo = getTitleAndRank(count, score);
    pendingReport = {
      mode,
      dateDisplay: todayDisplay,
      count,
      score,
      maxCombo,
      maxAngleDeg: finalDeg,
      killerItem: lastKiller,
      reasonText,
      itemsSnapshot: snapshot,
      finalAngle: angle,
      rankInfo,
    };

    const dataUrl = poster.generatePosterDataUrl(pendingReport);
    elPosterImg.src = dataUrl;

    crashModalTimer = setTimeout(() => {
      elGameoverModal.classList.remove('hidden');
    }, 820);
  }

  // Main Physics Step
  function step(dt) {
    // Shake decay
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }

    // Wind decay
    if (windTimer > 0) {
      windTimer -= dt;
      windForce += (windTarget - windForce) * Math.min(1, dt * 2.5);
      if (Math.random() < 0.35) {
        windStreaks.push({
          x: windForce > 0 ? -40 : W + 40,
          y: 90 + Math.random() * (pivotY - 120),
          len: 36 + Math.random() * 44,
          spd: (windForce > 0 ? 1 : -1) * (240 + Math.random() * 160),
          alpha: 0.45,
        });
      }
      if (windTimer <= 0) {
        windTarget = 0;
        elEventBanner.classList.add('hidden');
      }
    } else if (Math.abs(windForce) > 0.01) {
      windForce *= Math.exp(-3 * dt);
    }

    // Update wind streaks
    for (let i = windStreaks.length - 1; i >= 0; i--) {
      const ws = windStreaks[i];
      ws.x += ws.spd * dt;
      ws.alpha -= dt * 0.45;
      if (ws.alpha <= 0 || ws.x < -100 || ws.x > W + 100) {
        windStreaks.splice(i, 1);
      }
    }

    // Beam Physics
    if (phase === 'aiming' || phase === 'dropping') {
      const netTorque = computeNetTorque();
      const angAcc = (netTorque - RESTORE_K * angle) * 2.15;
      angVel += angAcc * dt;
      angVel *= Math.exp(-DAMPING * dt);
      angle += angVel * dt;

      const absDeg = Math.abs((angle * 180) / Math.PI);
      if (absDeg > maxAngleDeg) maxAngleDeg = absDeg;

      // Danger warning & slow downhill slide when past 22°
      if (absDeg >= DANGER_ANGLE_DEG) {
        audio.playWarningTick();
        const slideSpeed = Math.sin(angle) * 46;
        for (let i = 0; i < landedItems.length; i++) {
          const it = landedItems[i];
          if (it.weight > 0) {
            it.armPos += slideSpeed * dt;
            it.normX = it.armPos / halfBeam;
            if (Math.abs(it.armPos) > halfBeam + it.w * 0.25) {
              triggerCrash(it, '筹码滑落翻车');
              return;
            }
          }
        }
      }

      // Animate squash & balloon bob
      for (let i = 0; i < landedItems.length; i++) {
        const it = landedItems[i];
        if (it.squash > 0) {
          it.squash = Math.max(0, it.squash - dt * 5.2);
        }
        it.bobPhase += dt * 3.2;
      }

      // Check fatal tilt
      if (Math.abs(angle) >= MAX_ANGLE_RAD) {
        const heavySide = landedItems[landedItems.length - 1];
        triggerCrash(heavySide, '倾角爆表侧翻');
        return;
      }

      // Falling item physics
      if (phase === 'dropping' && fallingItem) {
        fallingItem.vy += GRAVITY * dt;
        fallingItem.y += fallingItem.vy * dt;

        // Calculate beam surface Y at fallingItem.x
        const dx = fallingItem.x - pivotX;
        const beamYAtX = pivotY + Math.tan(angle) * dx;
        const approxArm = dx / Math.max(0.5, Math.cos(angle));
        const stackH = Math.abs(approxArm) <= halfBeam + fallingItem.w * 0.28
          ? computeStackY(approxArm, fallingItem.w)
          : 0;
        const targetY = beamYAtX - 10 - stackH - fallingItem.h * 0.5;

        if (fallingItem.y >= targetY) {
          fallingItem.y = targetY;
          handleItemLand(fallingItem);
        } else if (fallingItem.y > H + 60) {
          triggerCrash(fallingItem, '手滑放偏了');
          return;
        }
      }

      updateHud();
    } else if (phase === 'menu') {
      // Gentle inviting idle sway on menu
      angle = Math.sin(performance.now() * 0.0016) * 0.07;
    } else if (phase === 'crashed') {
      // Dramatic collapse of beam
      const dir = angle >= 0 ? 1 : -1;
      angle += (dir * 0.72 - angle) * Math.min(1, dt * 6);
    }

    // Update flying debris
    for (let i = debrisItems.length - 1; i >= 0; i--) {
      const d = debrisItems[i];
      d.vy += GRAVITY * 0.85 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vr * dt;
      if (d.y > H + 140) {
        debrisItems.splice(i, 1);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 460 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Update floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  // Draw a tactile comic/editorial item block centered at (0, 0)
  function drawItemBlock(it, w, h, squashVal, bobOffset) {
    const sx = 1 + (squashVal || 0) * 0.16;
    const sy = 1 - (squashVal || 0) * 0.14;
    const isFloat = it.weight < 0;

    ctx.save();
    if (bobOffset) ctx.translate(0, bobOffset);
    ctx.scale(sx, sy);

    if (isFloat) {
      // Cute string hanging down to beam
      ctx.beginPath();
      ctx.moveTo(0, h * 0.45);
      ctx.quadraticCurveTo(5, h * 0.8, 0, h * 0.45 + 22);
      ctx.strokeStyle = '#1F1A17';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Buoyant pill/circle balloon card
      roundRect(ctx, -w / 2, -h / 2, w, h, h * 0.42);
      ctx.fillStyle = it.color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1E78C8';
      ctx.stroke();
    } else {
      // Solid tactile block with bottom lip shadow
      roundRect(ctx, -w / 2, -h / 2 + 3, w, h, 10);
      ctx.fillStyle = 'rgba(31, 26, 23, 0.22)';
      ctx.fill();

      roundRect(ctx, -w / 2, -h / 2, w, h, 10);
      ctx.fillStyle = it.color;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1F1A17';
      ctx.stroke();

      // Accent top bar
      roundRect(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, 5, 3);
      ctx.fillStyle = it.accent;
      ctx.globalAlpha = 0.82;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Emoji
    const emojiSize = Math.round(Math.min(w, h) * 0.48);
    ctx.font = `${emojiSize}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.emoji, 0, -4);

    // Weight pill at bottom of block
    const weightText = isFloat ? `↑${Math.abs(it.weight)}` : `${it.weight}`;
    ctx.font = `800 ${Math.max(10, Math.round(11 * itemScale))}px "PingFang SC", sans-serif`;
    ctx.fillStyle = it.dark ? '#F5B84B' : (isFloat ? '#1862A8' : '#1F1A17');
    ctx.fillText(weightText, 0, h * 0.31);

    ctx.restore();
  }

  // Main Render Loop
  function render() {
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakeMag;
      const sy = (Math.random() - 0.5) * shakeMag;
      ctx.translate(sx, sy);
    }

    const absDeg = Math.abs((angle * 180) / Math.PI);

    // 1. Danger red vignette when angle > 22°
    if (phase !== 'menu' && absDeg >= DANGER_ANGLE_DEG) {
      const intensity = Math.min(1, (absDeg - DANGER_ANGLE_DEG) / (MAX_ANGLE_DEG - DANGER_ANGLE_DEG));
      const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.015);
      const grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.78);
      grad.addColorStop(0, 'rgba(224, 74, 56, 0)');
      grad.addColorStop(1, `rgba(224, 74, 56, ${(0.22 + 0.22 * intensity) * pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Decorative Libra watermark arc behind scale
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.beginPath();
    ctx.arc(0, 0, halfBeam * 0.92, Math.PI * 1.12, Math.PI * 1.88);
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(31, 26, 23, 0.14)';
    ctx.stroke();
    ctx.setLineDash([]);

    // Danger boundary tick marks at ±34°
    [-MAX_ANGLE_RAD, MAX_ANGLE_RAD].forEach((rad) => {
      const rx = Math.cos(rad) * (halfBeam + 12);
      const ry = Math.sin(rad) * (halfBeam + 12);
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * (halfBeam - 8), Math.sin(rad) * (halfBeam - 8));
      ctx.lineTo(rx, ry);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(224, 74, 56, 0.42)';
      ctx.stroke();
    });
    ctx.restore();

    // 3. Wind streaks
    windStreaks.forEach((ws) => {
      ctx.save();
      ctx.strokeStyle = `rgba(58, 134, 200, ${ws.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ws.x, ws.y);
      ctx.lineTo(ws.x + ws.len, ws.y);
      ctx.stroke();
      ctx.restore();
    });

    // 4. Floor line & Brass Pedestal Base
    const floorY = pivotY + 84;
    ctx.beginPath();
    ctx.moveTo(20, floorY);
    ctx.lineTo(W - 20, floorY);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(31, 26, 23, 0.16)';
    ctx.stroke();

    // Pedestal base block
    roundRect(ctx, pivotX - 58, floorY - 14, 116, 16, 8);
    ctx.fillStyle = '#1F1A17';
    ctx.fill();

    // Triangular brass stand
    ctx.beginPath();
    ctx.moveTo(pivotX - 30, floorY - 12);
    ctx.lineTo(pivotX + 30, floorY - 12);
    ctx.lineTo(pivotX + 9, pivotY + 6);
    ctx.lineTo(pivotX - 9, pivotY + 6);
    ctx.closePath();
    ctx.fillStyle = '#332B26';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();

    // Center level needle
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY + 14);
    ctx.lineTo(pivotX, floorY - 26);
    ctx.strokeStyle = 'rgba(229, 154, 56, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5. Aiming Crane & Drop Guide (when aiming)
    if (phase === 'aiming' && currentItem) {
      const cw = currentItem.w * itemScale;
      const ch = currentItem.h * itemScale;
      const holdY = 76;

      // Top rail bar
      ctx.beginPath();
      ctx.moveTo(pivotX - halfBeam, 22);
      ctx.lineTo(pivotX + halfBeam, 22);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(31, 26, 23, 0.18)';
      ctx.stroke();

      // Crane carriage
      roundRect(ctx, aimX - 16, 14, 32, 16, 6);
      ctx.fillStyle = '#1F1A17';
      ctx.fill();

      // Crane wire
      ctx.beginPath();
      ctx.moveTo(aimX, 30);
      ctx.lineTo(aimX, holdY - ch * 0.5);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1F1A17';
      ctx.stroke();

      // Vertical alignment dashed laser down to beam
      const dx = aimX - pivotX;
      const beamY = pivotY + Math.tan(angle) * dx;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(aimX, holdY + ch * 0.5 + 4);
      ctx.lineTo(aimX, Math.min(floorY - 18, beamY - 12));
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.8;
      const outOfBounds = Math.abs(dx / Math.max(0.5, Math.cos(angle))) > halfBeam;
      ctx.strokeStyle = outOfBounds ? 'rgba(224, 74, 56, 0.7)' : 'rgba(217, 138, 43, 0.65)';
      ctx.stroke();
      ctx.restore();

      // First 3 drops gentle torque hint
      if (count < 3 && Math.abs(dx) > 16) {
        const leverage = Math.min(1, Math.abs(dx) / halfBeam);
        const sideLabel = dx < 0 ? '← 压左' : '压右 →';
        ctx.font = '700 11px "PingFang SC", sans-serif';
        ctx.fillStyle = 'rgba(106, 93, 84, 0.85)';
        ctx.textAlign = 'center';
        ctx.fillText(`${sideLabel} 杠杆 ${(leverage * 100).toFixed(0)}%`, aimX, holdY + ch * 0.5 + 18);
      }

      // Hovering item
      ctx.save();
      ctx.translate(aimX, holdY);
      drawItemBlock(currentItem, cw, ch, 0, Math.sin(performance.now() * 0.006) * 2.5);
      ctx.restore();
    }

    // 6. Tilted Balance Beam + Landed Items
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    // Beam shadow
    roundRect(ctx, -halfBeam, -6, halfBeam * 2, 18, 9);
    ctx.fillStyle = 'rgba(31, 26, 23, 0.14)';
    ctx.fill();

    // Beam body (burnished brass gradient)
    const beamGrad = ctx.createLinearGradient(0, -10, 0, 10);
    beamGrad.addColorStop(0, '#F1B65B');
    beamGrad.addColorStop(0.55, '#D98A2B');
    beamGrad.addColorStop(1, '#B36916');
    roundRect(ctx, -halfBeam, -10, halfBeam * 2, 20, 10);
    ctx.fillStyle = beamGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();

    // Scale ruler tick marks along beam
    ctx.strokeStyle = 'rgba(31, 26, 23, 0.32)';
    ctx.lineWidth = 1.5;
    for (let t = -4; t <= 4; t++) {
      if (t === 0) continue;
      const tx = (t / 4.5) * halfBeam;
      ctx.beginPath();
      ctx.moveTo(tx, -9);
      ctx.lineTo(tx, -2);
      ctx.stroke();
    }

    // End bumpers
    [-halfBeam + 4, halfBeam - 4].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#1F1A17';
      ctx.fill();
    });

    // Draw all landed items
    for (let i = 0; i < landedItems.length; i++) {
      const it = landedItems[i];
      const bob = it.weight < 0 ? Math.sin(it.bobPhase) * 3.5 : 0;
      ctx.save();
      ctx.translate(it.armPos, -(10 + it.stackY + it.h * 0.5));
      drawItemBlock(it, it.w, it.h, it.squash, bob);
      ctx.restore();
    }

    // Center fulcrum medallion
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1F1A17';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = absDeg >= DANGER_ANGLE_DEG ? '#E04A38' : '#D98A2B';
    ctx.fill();

    ctx.restore();

    // 7. Falling Item
    if (fallingItem) {
      ctx.save();
      ctx.translate(fallingItem.x, fallingItem.y);
      drawItemBlock(fallingItem, fallingItem.w, fallingItem.h, 0, 0);
      ctx.restore();
    }

    // 8. Flying Debris (after crash)
    for (let i = 0; i < debrisItems.length; i++) {
      const d = debrisItems[i];
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      drawItemBlock(d, d.w, d.h, 0, 0);
      ctx.restore();
    }

    // 9. Particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Floating Score / Combo Texts
    for (let i = 0; i < floatingTexts.length; i++) {
      const ft = floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '900 16px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFDF8';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // Input Handling (Touch drag-release + Mouse hover-click + Keyboard)
  function getCanvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    const raw = clientX - rect.left;
    const margin = 22;
    return Math.max(margin, Math.min(W - margin, raw));
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'aiming') return;
    e.preventDefault();
    audio.ensureContext();
    aimX = getCanvasX(e.clientX);
    if (e.pointerType === 'mouse') {
      releaseCurrentItem();
    } else {
      isTouching = true;
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (phase !== 'aiming') return;
    if (e.pointerType === 'mouse' || isTouching) {
      aimX = getCanvasX(e.clientX);
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (phase !== 'aiming') return;
    if (isTouching) {
      isTouching = false;
      aimX = getCanvasX(e.clientX);
      releaseCurrentItem();
    }
  });

  canvas.addEventListener('pointercancel', () => {
    isTouching = false;
  });

  window.addEventListener('keydown', (e) => {
    if (phase !== 'aiming') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      aimX = Math.max(22, aimX - 18);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      aimX = Math.min(W - 22, aimX + 18);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      releaseCurrentItem();
    }
  });

  // UI Button Listeners
  elBtnStart.addEventListener('click', () => {
    audio.ensureContext();
    audio.playClick();
    phase = 'aiming';
    elStartOverlay.classList.add('hidden');
  });

  elTabDaily.addEventListener('click', () => switchMode('daily'));
  elTabEndless.addEventListener('click', () => switchMode('endless'));

  elBtnSound.addEventListener('click', () => {
    const muted = audio.toggleMute();
    elSoundIcon.textContent = muted ? '🔇' : '🔊';
  });

  elBtnRestart.addEventListener('click', () => {
    audio.playClick();
    resetGame(true);
  });

  elBtnCloseGo.addEventListener('click', () => {
    audio.playClick();
    resetGame(true);
  });

  elBtnSavePoster.addEventListener('click', () => {
    audio.playClick();
    if (!elPosterImg.src) return;
    const link = document.createElement('a');
    link.download = `libra-balance-${todayKey}-${count}.png`;
    link.href = elPosterImg.src;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('海报已保存，快去发小红书晒战绩！');
  });

  elBtnCopyText.addEventListener('click', async () => {
    audio.playClick();
    if (!pendingReport) return;
    const text = poster.buildShareCopyText(pendingReport);
    try {
      await navigator.clipboard.writeText(text);
      showToast('战绩文案已复制！去粘贴炫耀吧');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('战绩文案已复制！');
    }
  });

  // Dex Modal
  function openDexModal() {
    audio.playClick();
    elDexDailyBest.textContent = `${stats.dailyBestCount} 件`;
    elDexEndlessBest.textContent = `${stats.endlessBestCount} 件`;
    elDexPlays.textContent = `${stats.plays} 次`;

    elDexGrid.innerHTML = '';
    ITEM_CATALOG.forEach((it) => {
      const unlocked = stats.unlocked.has(it.id);
      const card = document.createElement('div');
      card.className = 'dex-item' + (unlocked ? '' : ' locked');
      const wLabel = it.weight < 0 ? `浮力 ${it.weight}` : `重量 ${it.weight}`;
      card.innerHTML = `
        <span class="dex-emoji">${unlocked ? it.emoji : '❓'}</span>
        <div class="dex-info">
          <div class="dex-name">${unlocked ? it.name : '未解锁筹码'}</div>
          <div class="dex-sub">${unlocked ? wLabel : '多玩几局解锁'}</div>
        </div>
      `;
      elDexGrid.appendChild(card);
    });

    elDexModal.classList.remove('hidden');
  }

  elBtnDex.addEventListener('click', openDexModal);
  elBtnCloseDex.addEventListener('click', () => {
    audio.playClick();
    elDexModal.classList.add('hidden');
  });
  elDexModal.addEventListener('click', (e) => {
    if (e.target === elDexModal) elDexModal.classList.add('hidden');
  });

  // Animation loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Init
  elSoundIcon.textContent = audio.muted ? '🔇' : '🔊';
  updateDexBadge();
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  resetGame(false);
  requestAnimationFrame(loop);
})();
