/**
 * High-performance Canvas 2D fireworks VFX simulation engine for KALYE 2027.
 * Implements 4 deeply distinct multi-stage Filipino paputok choreographies:
 *   1. Miss ko na sya    — Shattering parametric hugot heart + weeping rose rain + ghost text
 *   2. Goodbye Baltazar  — Implosion blink, triple Mach shockwave, sunburst, kraft debris & Sinturon belt
 *   3. Swarm It          — Honeycomb hatch + 22 autonomous zipping hornets + electric crackle web
 *   4. Goodbye Etivac    — 4-act Cavite warzone: fake-out + siren, 3-barrel salvo, crossette glitch, golden willow
 */

import { FIREWORK_MAP, LIMITS } from './config.js';
import { KalyeScene } from './scene.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function hexToRgb(hex) {
  const clean = String(hex || '#ffd23f').replace('#', '');
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 210, 63];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export class FireworksEngine {
  constructor(canvas, audio, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.audio = audio;
    this.onToast = typeof options.onToast === 'function' ? options.onToast : () => {};
    this.scene = new KalyeScene();

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.trayHeight = 152;
    this.shakeEnabled = true;

    // Simulation arrays (strictly capped by LIMITS)
    this.rockets = [];
    this.particles = [];
    this.smoke = [];
    this.shockwaves = [];
    this.sunbursts = [];
    this.debris = [];
    this.swarmAgents = [];
    this.arcs = [];
    this.flashTexts = [];
    this.scheduledTasks = [];

    // Screen-wide dynamic lighting & cinema FX state
    this.lightRGB = [255, 198, 120];
    this.lightIntensity = 0;
    this.screenFlash = 0;
    this.screenFlashColor = '#ffffff';
    this.shakeMag = 0;
    this.glitchTimer = 0;
    this.sirenTimer = 0;

    // Pre-rendered soft sprite caches (avoids expensive per-frame radial gradients)
    this.glowSprite = this._createGlowSprite(64);
    this.smokeSprite = this._createSmokeSprite(96);

    // Runtime loop bookkeeping
    this._rafId = null;
    this._lastTime = 0;
    this._elapsed = 0;
    this._destroyed = false;
  }

  _createGlowSprite(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d');
    const half = size / 2;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.65)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
    return c;
  }

  _createSmokeSprite(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const sctx = c.getContext('2d');
    const half = size / 2;
    const grad = sctx.createRadialGradient(half, half, size * 0.08, half, half, half);
    grad.addColorStop(0, 'rgba(180,185,205,0.38)');
    grad.addColorStop(0.45, 'rgba(120,126,152,0.19)');
    grad.addColorStop(1, 'rgba(80,85,112,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, size, size);
    return c;
  }

  resize(width, height, trayHeight = 152) {
    this.width = Math.max(320, width);
    this.height = Math.max(400, height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.trayHeight = trayHeight;

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.scene.resize(this.width, this.height, this.dpr, this.trayHeight);
  }

  setShakeEnabled(enabled) {
    this.shakeEnabled = Boolean(enabled);
    if (!this.shakeEnabled) {
      this.shakeMag = 0;
      this.glitchTimer = 0;
    }
  }

  start() {
    if (this._rafId !== null || this._destroyed) return;
    this._lastTime = performance.now();
    const tick = (now) => {
      if (this._destroyed) return;
      const rawDt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      const dt = clamp(rawDt, 0.001, LIMITS.FIXED_DT_CAP);
      this._elapsed += dt;
      this.update(dt);
      this.render();
      this._rafId = window.requestAnimationFrame(tick);
    };
    this._rafId = window.requestAnimationFrame(tick);
  }

  pause() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  resume() {
    this.start();
  }

  destroy() {
    this._destroyed = true;
    this.pause();
    this.scheduledTasks.length = 0;
    this.rockets.length = 0;
    this.particles.length = 0;
    this.smoke.length = 0;
    this.shockwaves.length = 0;
    this.sunbursts.length = 0;
    this.debris.length = 0;
    this.swarmAgents.length = 0;
    this.arcs.length = 0;
    this.flashTexts.length = 0;
  }

  _schedule(delaySec, fn) {
    this.scheduledTasks.push({ remaining: delaySec, fn });
  }

  _addLight(hex, strength) {
    const [r, g, b] = hexToRgb(hex);
    if (strength >= this.lightIntensity * 0.65) {
      this.lightRGB[0] = Math.round(this.lightRGB[0] * 0.3 + r * 0.7);
      this.lightRGB[1] = Math.round(this.lightRGB[1] * 0.3 + g * 0.7);
      this.lightRGB[2] = Math.round(this.lightRGB[2] * 0.3 + b * 0.7);
    }
    this.lightIntensity = Math.min(1.25, this.lightIntensity + strength);
  }

  /**
   * Emits katol ember sparks while the user drags the glowing coil across the screen.
   */
  emitKatolSpark(x, y, vx = 0, vy = 0) {
    if (this.particles.length >= LIMITS.MAX_PARTICLES) return;
    const count = 2 + (Math.random() < 0.45 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 4,
        vx: vx * 0.1 + (Math.random() - 0.5) * 75,
        vy: vy * 0.1 - 15 - Math.random() * 55,
        gravity: 220,
        drag: 0.96,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.28,
        size: 1.5 + Math.random() * 1.8,
        color: Math.random() < 0.5 ? '#ff9d2e' : '#fff0a8',
        kind: 'spark',
      });
    }
  }

  /**
   * Emits blazing golden Filipino Lusis hand-sparkler star needles around `(x, y)`.
   */
  emitLusisSpark(x, y, vx = 0, vy = 0) {
    if (this.particles.length >= LIMITS.MAX_PARTICLES) return;
    const count = 6;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 48 + Math.random() * 150;
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 3,
        y: y + (Math.random() - 0.5) * 3,
        vx: vx * 0.08 + Math.cos(ang) * spd,
        vy: vy * 0.08 + Math.sin(ang) * spd - 12,
        gravity: 190,
        drag: 0.93,
        life: 0,
        maxLife: 0.24 + Math.random() * 0.34,
        size: i % 3 === 0 ? 2.5 : 1.7,
        color: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? '#ffe896' : '#ffaa2c',
        kind: i % 3 === 0 ? 'glitter' : 'spark',
      });
    }
    this._addLight('#ffd978', 0.055);
  }

  /**
   * Public easter-egg sparkle burst (used when clicking Parol, Lamp, or Sampayan).
   */
  emitMiniSparkle(x, y, color = '#ffcf56', count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 95;
      this._pushParticle({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        gravity: 120,
        drag: 0.94,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 2.0,
        color: i % 2 === 0 ? '#fff9d6' : color,
        kind: 'glitter',
      });
    }
  }

  /**
   * Public launcher entry point. Handles optional user-clicked sky target `(tx, ty)`.
   */
  launch(fireworkId, targetX = null, targetY = null, options = {}) {
    const spec = FIREWORK_MAP[fireworkId];
    if (!spec) return;

    const silentToast = Boolean(options.silentToast);
    const skyTop = Math.max(76, this.scene.horizonY * 0.16);
    const skyBot = Math.max(skyTop + 60, this.scene.horizonY * 0.56);
    const marginX = Math.max(70, this.width * 0.14);

    const tx = targetX !== null
      ? clamp(targetX, marginX, this.width - marginX)
      : marginX + Math.random() * Math.max(60, this.width - marginX * 2);
    const ty = targetY !== null
      ? clamp(targetY, skyTop, skyBot)
      : skyTop + Math.random() * (skyBot - skyTop) * 0.72;

    if (!silentToast && spec.toasts?.length) {
      const msg = spec.toasts[Math.floor(Math.random() * spec.toasts.length)];
      this.onToast(msg, spec.toastClass);
    }

    if (fireworkId === 'miss-ko-na-sya') {
      this._launchMissKoNaSya(tx, ty, spec);
    } else if (fireworkId === 'goodbye-baltazar') {
      this._launchGoodbyeBaltazar(tx, ty, spec);
    } else if (fireworkId === 'swarm-it') {
      this._launchSwarmIt(tx, ty, spec);
    } else if (fireworkId === 'goodbye-etivac') {
      this._launchGoodbyeEtivac(tx, ty, spec);
    }
  }

  /* ----------------------------------------------------------------------
     1. MISS KO NA SYA — Slow sighing ascent → shattering heart + weeping rain
     ---------------------------------------------------------------------- */
  _launchMissKoNaSya(tx, ty, spec) {
    const sx = clamp(tx + (Math.random() - 0.5) * 90, 50, this.width - 50);
    const sy = this.scene.horizonY - 4;
    this.audio.playLaunch('miss-ko-na-sya', 0.95);
    this._spawnRocket({
      id: 'miss-ko-na-sya',
      x: sx,
      y: sy,
      sx,
      sy,
      tx,
      ty,
      duration: 0.92,
      curve: (Math.random() - 0.5) * 58,
      color: '#ff96bd',
      trailRate: 0.88,
      onArrive: () => {
        // Brief dramatic "unsent hesitation" pause before the heart bursts!
        this._pushParticle({
          x: tx, y: ty, vx: 0, vy: 0, gravity: 0, drag: 1,
          life: 0, maxLife: 0.24, size: 7, color: '#ffe4ef', kind: 'orb',
        });
        this._schedule(0.24, () => this._detonateHeart(tx, ty, spec));
      },
    });
  }

  _detonateHeart(x, y, spec) {
    this.audio.playBurst('miss-ko-na-sya', 1.0);
    this._addLight('#ff6fa5', 0.72);
    this._addSmoke(x, y, '#a8648b', 54, 4);
    this.screenFlash = Math.max(this.screenFlash, 0.22);
    this.screenFlashColor = '#ffd6e6';

    const scale = Math.min(this.width, this.scene.horizonY) * 0.01;
    const clampedScale = clamp(scale, 4.4, 8.6);
    const count = 104;

    // Parametric heart equation — 2-stage heartbreak: blooms whole, then splits!
    const crackDriftBase = 24;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const isLeft = Math.sin(t) < 0;
      const crackDriftX = isLeft ? -crackDriftBase - Math.random() * 10 : crackDriftBase + Math.random() * 10;
      const speedMul = clampedScale * 1.52;
      const col = i % 5 === 0 ? '#ffe6a8' : i % 3 === 0 ? '#c39bff' : '#ff6fa5';
      this._pushParticle({
        x,
        y,
        vx: hx * speedMul + crackDriftX,
        vy: hy * speedMul - 12,
        gravity: 34,
        drag: 0.968,
        life: 0,
        maxLife: 2.55 + Math.random() * 0.75,
        size: 3.1 + Math.random() * 1.8,
        color: col,
        kind: 'willow',
        trail: [],
      });
    }
    this.scene.triggerNeighborhoodChaos(0.35, false);

    // Inner shattering crack line down the middle
    for (let i = 0; i < 22; i++) {
      const f = i / 21;
      const cy = y - 38 + f * 82;
      const cx = x + (i % 2 === 0 ? -5 : 5);
      this._pushParticle({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 44,
        vy: 30 + Math.random() * 75,
        gravity: 52,
        drag: 0.975,
        life: 0,
        maxLife: 2.1 + Math.random() * 0.8,
        size: 2.6,
        color: '#fff2f7',
        kind: 'glitter',
      });
    }

    // Soft weeping blush-pink rain petals beneath the heart
    for (let i = 0; i < 42; i++) {
      const ang = Math.PI * 0.15 + Math.random() * Math.PI * 0.7;
      const spd = 45 + Math.random() * 115;
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 40,
        y: y + 10,
        vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1),
        vy: Math.abs(Math.sin(ang)) * spd * 0.65,
        gravity: 46,
        drag: 0.97,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.1,
        size: 2.1,
        color: i % 2 === 0 ? '#ffd6e6' : '#ff91b8',
        kind: 'spark',
      });
    }

    // Floating ghost-neon hugot text fading softly into the smoke
    // Floating chat-bubble notification pill offset cleanly below the heart
    const label = spec.ghostTexts[Math.floor(Math.random() * spec.ghostTexts.length)];
    this._pushFlashText({
      text: label,
      x,
      y: Math.min(this.scene.horizonY * 0.56, y + 64),
      vy: -9,
      color: '#ffd6e6',
      glow: '#ff4f93',
      size: clamp(this.width * 0.022, 13, 18),
      life: 0,
      maxLife: 2.75,
      font: '700',
      bubble: true,
    });
  }

  /* ----------------------------------------------------------------------
     2. GOODBYE BALTAZAR — Ground warning flare → implosion → Mach mega-bomba
     ---------------------------------------------------------------------- */
  _launchGoodbyeBaltazar(tx, ty, spec) {
    const sx = clamp(tx + (Math.random() - 0.5) * 50, 70, this.width - 70);
    const sy = this.scene.horizonY - 4;

    // Ground-level sizzling trompilyo spark flare warning!
    for (let i = 0; i < 22; i++) {
      this._pushParticle({
        x: sx,
        y: sy,
        vx: (Math.random() - 0.5) * 210,
        vy: -30 - Math.random() * 110,
        gravity: 240,
        drag: 0.95,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        size: 2.5,
        color: i % 2 === 0 ? '#ffe36b' : '#ff5e2b',
        kind: 'spark',
      });
    }
    this._addLight('#ff6a2b', 0.36);
    if (this.shakeEnabled) this.shakeMag = Math.max(this.shakeMag, 4.5);

    this.audio.playLaunch('goodbye-baltazar', 0.72);
    this._spawnRocket({
      id: 'goodbye-baltazar',
      x: sx,
      y: sy,
      sx,
      sy,
      tx,
      ty: clamp(ty, this.scene.horizonY * 0.24, this.scene.horizonY * 0.48),
      duration: 0.68,
      curve: (Math.random() - 0.5) * 18,
      color: '#ff9b1a',
      trailRate: 1.0,
      onArrive: () => {
        // Brief eerie implosion ring contraction before total devastation
        this.shockwaves.push({
          x: tx, y: ty, radius: 74, maxRadius: 8, speed: -460,
          lineWidth: 3.5, color: '#fff3d6', life: 0, maxLife: 0.14,
        });
        this._schedule(0.14, () => this._detonateBaltazar(tx, ty, spec));
      },
    });
  }

  _detonateBaltazar(x, y, spec) {
    this.audio.playBurst('goodbye-baltazar', 1.05);
    this._addLight('#ff5924', 0.92);
    this.screenFlash = this.shakeEnabled ? 0.36 : 0.16;
    this.screenFlashColor = '#ffe8b8';
    if (this.shakeEnabled) this.shakeMag = Math.max(this.shakeMag, 19);
    // Whips sampayan, wakes Marites, spooks roof cat, & triggers distant car alarm!
    this.scene.triggerNeighborhoodChaos(1.25, true);
    this._schedule(0.75, () => this.audio.playCarAlarm());

    // Vintage halftone comic sunburst flash
    this.sunbursts.push({
      x, y, radius: 18, maxRadius: clamp(this.width * 0.34, 180, 380),
      rays: 18, life: 0, maxLife: 0.32, color: '#ffe36b',
    });

    // Triple expanding Mach shockwave rings
    this.shockwaves.push({
      x, y, radius: 12, maxRadius: clamp(this.width * 0.42, 220, 440), speed: 980,
      lineWidth: 8, color: '#fff8e0', life: 0, maxLife: 0.48,
    });
    this.shockwaves.push({
      x, y, radius: 8, maxRadius: clamp(this.width * 0.3, 150, 320), speed: 700,
      lineWidth: 4.5, color: '#ff8a1f', life: 0, maxLife: 0.62,
    });
    this.shockwaves.push({
      x, y, radius: 4, maxRadius: clamp(this.width * 0.2, 110, 220), speed: 480,
      lineWidth: 2.5, color: '#ff2b2b', life: 0, maxLife: 0.72,
    });

    // Dense red/amber/gold incandescent fireball
    for (let i = 0; i < 150; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.pow(Math.random(), 0.7) * 420;
      const col = spec.palette[i % spec.palette.length];
      this._pushParticle({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 130,
        drag: 0.945,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.95,
        size: 2.8 + Math.random() * 3.1,
        color: col,
        kind: i % 3 === 0 ? 'willow' : 'spark',
        trail: i % 3 === 0 ? [] : null,
      });
    }

    // Thick billowing sulfurous smoke cloud lit crimson from inside
    this._addSmoke(x, y, '#c8603a', 84, 7);

    // Flying burnt kraft-paper & red wrapper scraps!
    for (let i = 0; i < 28; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 260;
      this.debris.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        w: 5 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: i % 3 === 0 ? '#b8161a' : i % 3 === 1 ? '#e2c28d' : '#ffcf40',
        life: 0,
        maxLife: 1.4 + Math.random() * 1.1,
      });
    }

    // Embossed stencil shoutout
    this._pushFlashText({
      text: 'GOODBYE BALTAZAR!',
      x,
      y: Math.max(this.scene.horizonY * 0.38, y + 2),
      vy: -16,
      color: '#ffe875',
      glow: '#ff2b2b',
      size: clamp(this.width * 0.044, 22, 42),
      life: 0,
      maxLife: 1.75,
      font: '900',
      stroke: '#2b0404',
    });

    // Delayed rolling "Sinturon ni Hudas" secondary crackle belt across the horizon!
    const beltCount = 7;
    for (let i = 0; i < beltCount; i++) {
      const delay = 0.28 + i * 0.12;
      const bx = clamp(x + (i - 3) * (this.width * 0.068), 60, this.width - 60);
      const by = clamp(y + (Math.random() - 0.5) * 76, 80, this.scene.horizonY * 0.68);
      this._schedule(delay, () => {
        this.audio.playMicroPop(0.14, 1800 + i * 260);
        this._addLight('#ff9b1a', 0.24);
        if (this.shakeEnabled) this.shakeMag = Math.max(this.shakeMag, 4.2);
        for (let k = 0; k < 20; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 65 + Math.random() * 165;
          this._pushParticle({
            x: bx, y: by,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            gravity: 165,
            drag: 0.94,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.35,
            size: 2.3,
            color: k % 2 === 0 ? '#fff6dc' : '#ff5e1a',
            kind: 'glitter',
          });
        }
      });
    }
  }

  /* ----------------------------------------------------------------------
     3. SWARM IT — Honeycomb hatch → autonomous zipping hornets → crackle web
     ---------------------------------------------------------------------- */
  _launchSwarmIt(tx, ty, spec) {
    const sx = clamp(tx + (Math.random() - 0.5) * 70, 60, this.width - 60);
    const sy = this.scene.horizonY - 4;

    // Rapid 3-tube cake box stagger before main hive bursts!
    const tubes = [
      { delay: 0, ox: -36, tyOff: 38, color: '#c8ff3d', isMain: false },
      { delay: 0.16, ox: 36, tyOff: 44, color: '#ffd23f', isMain: false },
      { delay: 0.3, ox: 0, tyOff: 0, color: '#ff9100', isMain: true },
    ];
    for (const tube of tubes) {
      this._schedule(tube.delay, () => {
        if (tube.isMain) this.audio.playLaunch('swarm-it', 0.65);
        else this.audio.playMicroPop(0.11, 2900);
        const tsx = clamp(sx + tube.ox, 60, this.width - 60);
        const ttx = clamp(tx + tube.ox * 1.6, 70, this.width - 70);
        const tty = clamp(ty + tube.tyOff, 80, this.scene.horizonY * 0.56);
        this._spawnRocket({
          id: 'swarm-it',
          x: tsx,
          y: sy,
          sx: tsx,
          sy,
          tx: ttx,
          ty: tty,
          duration: tube.isMain ? 0.64 : 0.48,
          curve: (Math.random() - 0.5) * 68,
          color: tube.color,
          trailRate: 0.95,
          wobble: 14,
          onArrive: () => {
            if (tube.isMain) {
              this._detonateSwarmHive(ttx, tty, spec);
            } else {
              this.audio.playMicroPop(0.12, 3900);
              for (let k = 0; k < 22; k++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 60 + Math.random() * 140;
                this._pushParticle({
                  x: ttx, y: tty,
                  vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                  gravity: 95, drag: 0.93, life: 0, maxLife: 0.55,
                  size: 2.2, color: k % 2 === 0 ? '#d9ff3b' : '#ffd23f', kind: 'glitter',
                });
              }
            }
          },
        });
      });
    }
  }

  _detonateSwarmHive(x, y, spec) {
    this.audio.playBurst('swarm-it', 1.0);
    this._addLight('#ffd23f', 0.85);
    this._addSmoke(x, y, '#c4a84b', 48, 4);
    this.screenFlash = Math.max(this.screenFlash, 0.24);
    this.screenFlashColor = '#fff4b0';

    this.scene.triggerNeighborhoodChaos(0.55, false);
    // Luminous hexagonal honeycomb burst ring
    const hexR = 64;
    for (let side = 0; side < 6; side++) {
      const a0 = (side / 6) * Math.PI * 2;
      const a1 = ((side + 1) / 6) * Math.PI * 2;
      for (let s = 0; s < 5; s++) {
        const f = s / 5;
        const px = Math.cos(a0) * (1 - f) + Math.cos(a1) * f;
        const py = Math.sin(a0) * (1 - f) + Math.sin(a1) * f;
        this._pushParticle({
          x, y,
          vx: px * hexR * 2.2,
          vy: py * hexR * 2.2,
          gravity: 24,
          drag: 0.94,
          life: 0,
          maxLife: 0.62,
          size: 2.8,
          color: side % 2 === 0 ? '#ffd23f' : '#c8ff3d',
          kind: 'spark',
        });
      }
    }

    // Spawn 22 autonomous zipping hornet agents
    const agentCount = 22;
    const newAgents = [];
    for (let i = 0; i < agentCount; i++) {
      if (this.swarmAgents.length >= LIMITS.MAX_SWARM_AGENTS) break;
      const ang = (i / agentCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 165 + Math.random() * 145;
      const agent = {
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        anchorX: x,
        anchorY: y,
        turnFreq: 5.5 + Math.random() * 5.2,
        turnPhase: Math.random() * Math.PI * 2,
        turnAmp: 320 + Math.random() * 240,
        color: spec.palette[i % 4],
        life: 0,
        maxLife: 0.92 + Math.random() * 0.68,
        trail: [{ x, y }],
        clusterId: this._elapsed,
      };
      this.swarmAgents.push(agent);
      newAgents.push(agent);
    }

    // Flash subtle "BZZZZT!" label
    this._pushFlashText({
      text: 'BZZZZT!',
      x,
      y: y - 10,
      vy: -20,
      color: '#d9ff3b',
      glow: '#ff9d00',
      size: clamp(this.width * 0.028, 16, 26),
      life: 0,
      maxLife: 0.85,
      font: '900',
    });

    // Save references so cascading electric crackle web connects nearby hornets as they burst
    void newAgents;
  }

  /* ----------------------------------------------------------------------
     4. GOODBYE ETIVAC — 4-Act Cavite Warzone Salvo (Siren → 3x Salvo → Crossette → Willow)
     ---------------------------------------------------------------------- */
  _launchGoodbyeEtivac(tx, ty, spec) {
    // Act 1: Jeepney horn ("pot-pot-POOOOT!") + siren sweep + red/blue strobing yero flash
    this.audio.playJeepneyHorn();
    this._schedule(0.62, () => this.audio.playEtivacSiren());
    this.sirenTimer = 2.8;
    this.scene.triggerNeighborhoodChaos(1.45, true);
    this._pushFlashText({
      text: '80,000 dB WARNING',
      x: this.width * 0.5,
      y: Math.max(150, this.scene.horizonY * 0.38),
      vy: -6,
      color: '#fff',
      glow: '#ff2d55',
      size: clamp(this.width * 0.036, 19, 32),
      life: 0,
      maxLife: 1.0,
      font: '900',
      stroke: '#0b142c',
    });

    // Tiny fake-out pop right away
    this._spawnRocket({
      id: 'fakeout',
      x: this.width * 0.5,
      y: this.scene.horizonY - 4,
      sx: this.width * 0.5,
      sy: this.scene.horizonY - 4,
      tx: clamp(tx, 100, this.width - 100),
      ty: this.scene.horizonY * 0.5,
      duration: 0.42,
      curve: 30,
      color: '#ffffff',
      trailRate: 0.6,
      onArrive: () => {
        this.audio.playMicroPop(0.14, 4200);
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI * 2;
          this._pushParticle({
            x: tx, y: this.scene.horizonY * 0.5,
            vx: Math.cos(a) * 110, vy: Math.sin(a) * 110,
            gravity: 120, drag: 0.94, life: 0, maxLife: 0.4,
            size: 2.2, color: '#38e8ff', kind: 'spark',
          });
        }
      },
    });

    // Act 2: Triple staggered artillery salvo (Left, Right, Center)
    const salvoPoints = [
      { delay: 0.45, x: this.width * 0.24, y: this.scene.horizonY * 0.34, color: '#ff2d55', label: 'SKRRT!' },
      { delay: 0.68, x: this.width * 0.76, y: this.scene.horizonY * 0.32, color: '#38e8ff', label: 'BOOM!' },
      { delay: 0.92, x: this.width * 0.5, y: this.scene.horizonY * 0.24, color: '#ffd60a', label: 'ETIVAC MODE' },
    ];

    salvoPoints.forEach((pt, idx) => {
      this._schedule(pt.delay, () => {
        this.audio.playLaunch('goodbye-etivac', 0.52);
        this._spawnRocket({
          id: 'etivac-salvo',
          x: pt.x + (idx === 0 ? -36 : idx === 1 ? 36 : 0),
          y: this.scene.horizonY - 4,
          sx: pt.x + (idx === 0 ? -36 : idx === 1 ? 36 : 0),
          sy: this.scene.horizonY - 4,
          tx: pt.x,
          ty: pt.y,
          duration: 0.48,
          curve: (idx - 1) * -28,
          color: pt.color,
          trailRate: 1.0,
          onArrive: () => {
            if (idx < 2) {
              this._detonateEtivacSalvo(pt.x, pt.y, pt.color, pt.label);
            } else {
              // Act 3: Center plasma crossette supernova + glitch flash!
              this._detonateEtivacSupernova(pt.x, pt.y, spec);
            }
          },
        });
      });
    });

    // Act 4: Massive golden willow curtain across the full sky
    this._schedule(1.95, () => {
      this.audio.playBurst('goodbye-etivac', 0.9);
      this._addLight('#ffd60a', 1.0);
      this._addSmoke(this.width * 0.5, this.scene.horizonY * 0.28, '#b49450', 76, 6);
      if (this.shakeEnabled) this.shakeMag = Math.max(this.shakeMag, 12);

      const cols = 5;
      for (let c = 0; c < cols; c++) {
        const wx = this.width * (0.14 + (c / (cols - 1)) * 0.72);
        const wy = this.scene.horizonY * (0.22 + (c % 2) * 0.08);
        for (let i = 0; i < 38; i++) {
          const ang = -Math.PI + Math.random() * Math.PI;
          const spd = 65 + Math.random() * 195;
          this._pushParticle({
            x: wx, y: wy,
            vx: Math.cos(ang) * spd * 1.15,
            vy: Math.sin(ang) * spd * 0.65,
            gravity: 78,
            drag: 0.972,
            life: 0,
            maxLife: 1.9 + Math.random() * 1.1,
            size: 2.3 + Math.random() * 1.4,
            color: i % 3 === 0 ? '#fff9d6' : i % 3 === 1 ? '#ffd23f' : '#38e8ff',
            kind: 'willow',
            trail: [],
          });
        }
      }
    });
  }

  _detonateEtivacSalvo(x, y, color, label) {
    this.audio.playBurst('goodbye-etivac', 0.75);
    this._addLight(color, 0.82);
    this.screenFlash = Math.max(this.screenFlash, this.shakeEnabled ? 0.34 : 0.14);
    this.screenFlashColor = color;
    if (this.shakeEnabled) this.shakeMag = Math.max(this.shakeMag, 10);

    this.shockwaves.push({
      x, y, radius: 10, maxRadius: 210, speed: 780,
      lineWidth: 5, color, life: 0, maxLife: 0.36,
    });
    this._addSmoke(x, y, color, 50, 4);

    for (let i = 0; i < 72; i++) {
      const ang = (i / 72) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const spd = 95 + Math.random() * 235;
      this._pushParticle({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 110,
        drag: 0.955,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.65,
        size: 2.6,
        color: i % 3 === 0 ? '#ffffff' : color,
        kind: i % 2 === 0 ? 'glitter' : 'spark',
      });
    }

    this._pushFlashText({
      text: label,
      x, y: y - 8, vy: -24,
      color: '#ffffff', glow: color,
      size: clamp(this.width * 0.03, 18, 28),
      life: 0, maxLife: 0.95, font: '900',
    });
  }

  _detonateEtivacSupernova(x, y, spec) {
    this.audio.playBurst('goodbye-etivac', 1.15);
    this._addLight('#38e8ff', 1.0);
    this.screenFlash = this.shakeEnabled ? 0.42 : 0.18;
    this.screenFlashColor = '#dffaff';
    if (this.shakeEnabled) {
      this.shakeMag = Math.max(this.shakeMag, 22);
      this.glitchTimer = 0.42;
    }

    this.sunbursts.push({
      x, y, radius: 14, maxRadius: clamp(this.width * 0.36, 200, 410),
      rays: 12, life: 0, maxLife: 0.38, color: '#38e8ff',
    });

    // Huge 4-way neon plasma crossette + secondary popping stars
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const dist = 115;
      const cx = clamp(x + Math.cos(ang) * dist, 70, this.width - 70);
      const cy = clamp(y + Math.sin(ang) * dist * 0.7, 65, this.scene.horizonY * 0.6);
      this.arcs.push({
        x1: x, y1: y, x2: cx, y2: cy,
        color: i % 2 === 0 ? '#38e8ff' : '#ff2d55',
        life: 0, maxLife: 0.32,
      });
      this._schedule(0.18 + i * 0.05, () => {
        this.audio.playMicroPop(0.12, 2600 + i * 400);
        for (let k = 0; k < 28; k++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 70 + Math.random() * 195;
          this._pushParticle({
            x: cx, y: cy,
            vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
            gravity: 95, drag: 0.95, life: 0,
            maxLife: 0.9 + Math.random() * 0.5,
            size: 2.6,
            color: spec.palette[k % spec.palette.length],
            kind: 'glitter',
          });
        }
      });
    }

    for (let i = 0; i < 120; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 380;
      this._pushParticle({
        x, y,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        gravity: 95, drag: 0.952, life: 0,
        maxLife: 1.2 + Math.random() * 0.8,
        size: 3,
        color: spec.palette[i % spec.palette.length],
        kind: i % 3 === 0 ? 'willow' : 'spark',
        trail: i % 3 === 0 ? [] : null,
      });
    }

    this._pushFlashText({
      text: 'GOODBYE ETIVAC!',
      x,
      y: Math.max(this.scene.horizonY * 0.4, y + 18),
      vy: -14,
      color: '#ffd60a',
      glow: '#38e8ff',
      size: clamp(this.width * 0.048, 24, 46),
      life: 0,
      maxLife: 1.85,
      font: '900',
      stroke: '#0a0f26',
    });
  }

  /* ----------------------------------------------------------------------
     Pooled Push Helpers (enforce strict memory/FPS caps)
     ---------------------------------------------------------------------- */
  _spawnRocket(rocket) {
    if (this.rockets.length >= LIMITS.MAX_ROCKETS) this.rockets.shift();
    this.rockets.push({ ...rocket, life: 0 });
  }

  _pushParticle(p) {
    if (this.particles.length >= LIMITS.MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  _addSmoke(x, y, hex, radius, count) {
    const [r, g, b] = hexToRgb(hex);
    for (let i = 0; i < count; i++) {
      if (this.smoke.length >= LIMITS.MAX_SMOKE) this.smoke.shift();
      this.smoke.push({
        x: x + (Math.random() - 0.5) * radius * 0.9,
        y: y + (Math.random() - 0.5) * radius * 0.65,
        vx: (Math.random() - 0.5) * 18 + 8,
        vy: -10 - Math.random() * 18,
        r: radius * (0.75 + Math.random() * 0.65),
        grow: 14 + Math.random() * 14,
        tint: [r, g, b],
        alpha: 0.34 + Math.random() * 0.16,
        life: 0,
        maxLife: 3.4 + Math.random() * 2.1,
      });
    }
  }

  _pushFlashText(item) {
    // Prevent overlapping duplicate callouts when spamming rapid clicks
    for (let i = this.flashTexts.length - 1; i >= 0; i--) {
      if (this.flashTexts[i].text === item.text && this.flashTexts[i].life < this.flashTexts[i].maxLife * 0.72) {
        this.flashTexts[i].life = this.flashTexts[i].maxLife * 0.72;
      }
    }
    if (this.flashTexts.length >= LIMITS.MAX_FLASH_TEXTS) this.flashTexts.shift();
    this.flashTexts.push(item);
  }

  /* ----------------------------------------------------------------------
     Frame Update
     ---------------------------------------------------------------------- */
  update(dt) {
    // Scheduled sub-events (salvo delays, crackle belts, implosions)
    for (let i = this.scheduledTasks.length - 1; i >= 0; i--) {
      const task = this.scheduledTasks[i];
      task.remaining -= dt;
      if (task.remaining <= 0) {
        this.scheduledTasks.splice(i, 1);
        task.fn();
      }
    }

    // Update reactive living kalye timers
    this.scene.update(dt);

    // Decay screen FX
    this.lightIntensity *= Math.pow(0.18, dt);
    this.screenFlash *= Math.pow(0.015, dt);
    this.shakeMag *= Math.pow(0.018, dt);
    if (this.glitchTimer > 0) this.glitchTimer = Math.max(0, this.glitchTimer - dt);
    if (this.sirenTimer > 0) this.sirenTimer = Math.max(0, this.sirenTimer - dt);

    // Update rockets along curved Bezier ascent
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life += dt;
      const t = clamp(r.life / r.duration, 0, 1);
      // Ease-out quadratic ascent
      const e = 1 - Math.pow(1 - t, 1.85);
      const midX = (r.sx + r.tx) * 0.5 + r.curve;
      const midY = (r.sy + r.ty) * 0.5;
      const inv = 1 - e;
      let nx = inv * inv * r.sx + 2 * inv * e * midX + e * e * r.tx;
      const ny = inv * inv * r.sy + 2 * inv * e * midY + e * e * r.ty;
      if (r.wobble) {
        nx += Math.sin(r.life * 44) * r.wobble * (1 - t);
      }
      r.x = nx;
      r.y = ny;

      if (Math.random() < r.trailRate) {
        this._pushParticle({
          x: r.x + (Math.random() - 0.5) * 3,
          y: r.y + (Math.random() - 0.5) * 3,
          vx: (Math.random() - 0.5) * 28,
          vy: 28 + Math.random() * 44,
          gravity: 90,
          drag: 0.94,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.22,
          size: 2.0 + Math.random() * 1.4,
          color: r.color,
          kind: 'spark',
        });
      }

      if (t >= 1) {
        this.rockets.splice(i, 1);
        if (typeof r.onArrive === 'function') r.onArrive();
      }
    }

    // Update Swarm It autonomous zipping hornets
    for (let i = this.swarmAgents.length - 1; i >= 0; i--) {
      const a = this.swarmAgents[i];
      a.life += dt;
      // Curl-like erratic steering so they weave like angry hornets
      const steerAng = Math.atan2(a.vy, a.vx) + Math.sin(a.life * a.turnFreq + a.turnPhase) * 3.8 * dt;
      const speed = Math.hypot(a.vx, a.vy);
      a.vx = Math.cos(steerAng) * speed + Math.cos(a.life * 11 + a.turnPhase) * a.turnAmp * 0.14 * dt;
      a.vy = Math.sin(steerAng) * speed + Math.sin(a.life * 9 + a.turnPhase) * a.turnAmp * 0.14 * dt;
      // Gentle leash inside visible sky
      if (a.x < 48) a.vx += 380 * dt;
      if (a.x > this.width - 48) a.vx -= 380 * dt;
      if (a.y < 54) a.vy += 380 * dt;
      if (a.y > this.scene.horizonY - 30) a.vy -= 420 * dt;

      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.trail.push({ x: a.x, y: a.y });
      if (a.trail.length > 10) a.trail.shift();

      if (Math.random() < 0.45) {
        this._pushParticle({
          x: a.x, y: a.y,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          gravity: 55, drag: 0.92,
          life: 0, maxLife: 0.2,
          size: 1.8, color: a.color, kind: 'spark',
        });
      }

      if (a.life >= a.maxLife) {
        this.swarmAgents.splice(i, 1);
        this.audio.playMicroPop(0.065, 3600);
        this._addLight('#ffd23f', 0.08);
        // Connect electric crackle web arcs to up to 2 nearby remaining agents
        let linked = 0;
        for (let j = 0; j < this.swarmAgents.length && linked < 2; j++) {
          const other = this.swarmAgents[j];
          const d = Math.hypot(other.x - a.x, other.y - a.y);
          if (d < 170) {
            this.arcs.push({
              x1: a.x, y1: a.y, x2: other.x, y2: other.y,
              color: linked === 0 ? '#fff6b8' : '#c8ff3d',
              life: 0, maxLife: 0.19,
            });
            linked++;
          }
        }
        // Final mini crackle pop
        for (let k = 0; k < 14; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 45 + Math.random() * 145;
          this._pushParticle({
            x: a.x, y: a.y,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            gravity: 110, drag: 0.92,
            life: 0, maxLife: 0.34 + Math.random() * 0.2,
            size: 2.0, color: k % 2 === 0 ? '#fff' : a.color, kind: 'glitter',
          });
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.trail) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 7) p.trail.shift();
      }
    }

    // Update billowing smoke
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const sm = this.smoke[i];
      sm.life += dt;
      if (sm.life >= sm.maxLife) {
        this.smoke.splice(i, 1);
        continue;
      }
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.r += sm.grow * dt;
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      sw.radius = Math.max(2, sw.radius + sw.speed * dt);
    }

    // Update sunbursts
    for (let i = this.sunbursts.length - 1; i >= 0; i--) {
      const sb = this.sunbursts[i];
      sb.life += dt;
      if (sb.life >= sb.maxLife) {
        this.sunbursts.splice(i, 1);
        continue;
      }
      const p = sb.life / sb.maxLife;
      sb.radius = sb.maxRadius * (1 - Math.pow(1 - p, 3));
    }

    // Update kraft paper debris
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.debris.splice(i, 1);
        continue;
      }
      d.vx *= Math.pow(0.96, dt * 60);
      d.vy = d.vy * Math.pow(0.97, dt * 60) + 175 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vrot * dt;
    }

    // Update crackle electric arcs
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const arc = this.arcs[i];
      arc.life += dt;
      if (arc.life >= arc.maxLife) this.arcs.splice(i, 1);
    }

    // Update floating flash text callouts
    for (let i = this.flashTexts.length - 1; i >= 0; i--) {
      const ft = this.flashTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.flashTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.92, dt * 60);
    }
  }

  /* ----------------------------------------------------------------------
     Frame Render
     ---------------------------------------------------------------------- */
  render() {
    const ctx = this.ctx;
    ctx.save();

    // Damped camera shake for heavyweights (Baltazar / Etivac)
    if (this.shakeEnabled && this.shakeMag > 0.35) {
      const sx = (Math.random() - 0.5) * this.shakeMag;
      const sy = (Math.random() - 0.5) * this.shakeMag;
      ctx.translate(sx, sy);
    }

    // Compute Etivac siren red/blue alternating tint
    let sirenTint = null;
    if (this.sirenTimer > 0 && this.shakeEnabled) {
      const isRed = Math.floor(this._elapsed * 9) % 2 === 0;
      sirenTint = {
        r: isRed ? 255 : 30,
        g: isRed ? 30 : 185,
        b: isRed ? 75 : 255,
        alpha: Math.min(0.22, this.sirenTimer * 0.1),
      };
    }

    // 1. Midnight kalye backdrop + dynamic yero roof reflections
    this.scene.draw(ctx, this._elapsed, this.lightRGB, this.lightIntensity, sirenTint);

    // 2. Billowing illuminated sulfur smoke clouds
    for (let i = 0; i < this.smoke.length; i++) {
      const sm = this.smoke[i];
      const p = sm.life / sm.maxLife;
      const fade = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p);
      ctx.globalAlpha = sm.alpha * fade;
      ctx.drawImage(this.smokeSprite, sm.x - sm.r, sm.y - sm.r, sm.r * 2, sm.r * 2);
      if (this.lightIntensity > 0.1) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fade * Math.min(0.28, this.lightIntensity * 0.25);
        ctx.fillStyle = `rgb(${this.lightRGB[0]},${this.lightRGB[1]},${this.lightRGB[2]})`;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.globalAlpha = 1;

    // 3. Sharp tapered radiant sunburst flashes (Baltazar / Etivac)
    for (const sb of this.sunbursts) {
      const p = sb.life / sb.maxLife;
      const alpha = (1 - p) * 0.56;
      ctx.save();
      ctx.translate(sb.x, sb.y);
      ctx.globalCompositeOperation = 'lighter';
      const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, sb.radius * 0.45);
      coreGlow.addColorStop(0, `rgba(255,250,224,${alpha * 1.15})`);
      coreGlow.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      for (let r = 0; r < sb.rays; r++) {
        const a = (r / sb.rays) * Math.PI * 2 + p * 0.22;
        const spread = 0.045 + (r % 2) * 0.02;
        const len = sb.radius * (r % 2 === 0 ? 1 : 0.68);
        const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
        grad.addColorStop(0, '#fff7dc');
        grad.addColorStop(0.38, sb.color);
        grad.addColorStop(1, 'rgba(255,120,20,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - spread * 2.5) * 8, Math.sin(a - spread * 2.5) * 8);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.lineTo(Math.cos(a + spread * 2.5) * 8, Math.sin(a + spread * 2.5) * 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Additive fireworks glow pass (rockets, particles, swarm ribbons, arcs)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Rockets heads
    for (const r of this.rockets) {
      ctx.globalAlpha = 0.9;
      ctx.drawImage(this.glowSprite, r.x - 16, r.y - 16, 32, 32);
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swarm hornet ribbons
    for (const a of this.swarmAgents) {
      if (a.trail.length > 1) {
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 2.1;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.moveTo(a.trail[0].x, a.trail[0].y);
        for (let k = 1; k < a.trail.length; k++) {
          ctx.lineTo(a.trail[k].x, a.trail[k].y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(this.glowSprite, a.x - 13, a.y - 13, 26, 26);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Electric crackle web arcs
    for (const arc of this.arcs) {
      const p = arc.life / arc.maxLife;
      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 2.1 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      const midX = (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 20;
      const midY = (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 20;
      ctx.lineTo(midX, midY);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
    }

    // Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const frac = p.life / p.maxLife;
      let alpha = 1 - Math.pow(frac, 1.55);
      if (p.kind === 'glitter') {
        alpha *= Math.random() < 0.35 ? 0.3 : 1.0;
      }
      if (alpha <= 0.02) continue;

      if (p.trail && p.trail.length > 1) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.72;
        ctx.globalAlpha = alpha * 0.65;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let k = 1; k < p.trail.length; k++) {
          ctx.lineTo(p.trail[k].x, p.trail[k].y);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const rad = p.kind === 'orb' ? p.size * (1 + frac * 1.4) : p.size * (1 - frac * 0.4);
      ctx.arc(p.x, p.y, Math.max(0.7, rad), 0, Math.PI * 2);
      ctx.fill();

      // Tiny bright core on larger sparks
      if (p.size >= 2.5 && alpha > 0.35) {
        const gs = p.size * 4.2;
        ctx.globalAlpha = alpha * 0.42;
        ctx.drawImage(this.glowSprite, p.x - gs, p.y - gs, gs * 2, gs * 2);
      }
    }

    // Shockwave rings
    for (const sw of this.shockwaves) {
      const p = sw.life / sw.maxLife;
      ctx.globalAlpha = (1 - p) * 0.88;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - p));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // 5. Flying burnt wrapper confetti/kraft debris
    for (const d of this.debris) {
      const alpha = 1 - d.life / d.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
      ctx.restore();
    }

    // 6. Floating ghost-hugot chat bubbles & meme callout typography
    for (const ft of this.flashTexts) {
      const p = ft.life / ft.maxLife;
      const fadeIn = Math.min(1, p * 6);
      const fadeOut = 1 - Math.pow(Math.max(0, (p - 0.35) / 0.65), 1.6);
      const scale = ft.bubble ? 0.96 + Math.min(0.06, p * 0.25) : 0.85 + Math.min(0.25, p * 1.4);
      ctx.save();
      ctx.globalAlpha = fadeIn * fadeOut;
      if (ft.bubble) {
        const fontStr = `${ft.font || '700'} ${Math.round(ft.size)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        ctx.font = fontStr;
        const tw = ctx.measureText(ft.text).width;
        const pw = tw + 24;
        const ph = ft.size + 14;
        const halfW = (pw * 0.5) * scale + 14;
        const drawX = clamp(ft.x, halfW, Math.max(halfW, this.width - halfW));
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.translate(drawX, ft.y);
        ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(28, 12, 40, 0.9)';
        ctx.strokeStyle = 'rgba(255, 138, 184, 0.92)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, ph * 0.5);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffe5f0';
        ctx.fillText(ft.text, 0, 0.5);
      } else {
        ctx.font = `${ft.font || '900'} ${Math.round(ft.size)}px Bungee, Impact, sans-serif`;
        const halfW = ctx.measureText(ft.text).width * 0.5 * scale + 18;
        const drawX = clamp(ft.x, halfW, Math.max(halfW, this.width - halfW));
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.translate(drawX, ft.y);
        ctx.scale(scale, scale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = ft.glow || '#ffcf56';
        ctx.shadowBlur = 18;
        if (ft.stroke) {
          ctx.strokeStyle = ft.stroke;
          ctx.lineWidth = 4.5;
          ctx.strokeText(ft.text, 0, 0);
        }
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
      }
      ctx.restore();
    }

    // 7. Etivac chromatic split edge bars (brief punchy meme glitch)
    if (this.shakeEnabled && this.glitchTimer > 0) {
      const ga = Math.min(0.42, this.glitchTimer * 1.1);
      ctx.fillStyle = `rgba(255, 45, 85, ${ga})`;
      ctx.fillRect(0, 0, 12, this.height);
      ctx.fillStyle = `rgba(56, 232, 255, ${ga})`;
      ctx.fillRect(this.width - 12, 0, 12, this.height);
      // Random horizontal VHS scan glitch bar
      const gy = Math.random() * this.scene.horizonY;
      ctx.fillStyle = `rgba(255,255,255,${ga * 0.45})`;
      ctx.fillRect(0, gy, this.width, 3 + Math.random() * 5);
    }

    // 8. Peak blast screen flash
    if (this.screenFlash > 0.015) {
      ctx.fillStyle = this.screenFlashColor;
      ctx.globalAlpha = this.screenFlash;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}
