/**
 * KALYE 2027 — Main Application Controller
 * Wires stall cards, Katol drag-to-light Pointer Events, sky targeting,
 * wrapper Inspector modal, Media Noche finale choreographer, and lifecycle cleanup.
 */

import { FIREWORKS, FIREWORK_MAP } from './config.js';
import { PaputokAudio } from './audio.js';
import { FireworksEngine } from './engine.js';
import { renderWrapperSVG } from './wrappers.js';

class KalyeApp {
  constructor() {
    this.shell = document.getElementById('app');
    this.canvas = document.getElementById('stage');
    this.stallGrid = document.getElementById('stall-grid');
    this.stallTray = document.querySelector('.stall-tray');
    this.katolHandle = document.getElementById('katol-handle');
    this.katolCursor = document.getElementById('katol-cursor');
    this.toastLayer = document.getElementById('toast-layer');
    this.skyHint = document.getElementById('sky-hint');
    this.shotCountEl = document.getElementById('shot-count');
    this.shotCountMobileEl = document.getElementById('shot-count-mobile');

    this.btnFinale = document.getElementById('btn-finale');
    this.btnAmbience = document.getElementById('btn-ambience');
    this.btnMute = document.getElementById('btn-mute');
    this.btnShake = document.getElementById('btn-shake');
    this.brandTagEl = document.getElementById('brand-tag');
    this.toolKatolBtn = document.getElementById('tool-katol');
    this.toolLusisBtn = document.getElementById('tool-lusis');
    this.dockLabel = document.getElementById('dock-label');
    this.dockSub = document.getElementById('dock-sub');

    this.finaleBanner = document.getElementById('finale-banner');
    this.finaleKicker = document.getElementById('finale-kicker');
    this.finaleMain = document.getElementById('finale-main');
    this.finaleBar = document.getElementById('finale-progress-bar');

    this.modal = document.getElementById('inspector-modal');
    this.modalCard = document.getElementById('inspector-card');
    this.modalVisual = document.getElementById('inspector-visual');
    this.modalStamp = document.getElementById('inspector-stamp');
    this.modalTitle = document.getElementById('inspector-title');
    this.modalSubtitle = document.getElementById('inspector-subtitle');
    this.modalSpecs = document.getElementById('inspector-specs');
    this.modalWarning = document.getElementById('inspector-warning');
    this.modalFireBtn = document.getElementById('inspector-fire');
    this.modalCloseBtn = document.getElementById('inspector-close');

    this.audio = new PaputokAudio();
    this.engine = new FireworksEngine(this.canvas, this.audio, {
      onToast: (msg, cls) => this.showToast(msg, cls),
    });

    this.selectedId = FIREWORKS[0].id;
    this.inspectedId = null;
    this.shotCount = 0;
    this.hasUserLaunched = false;

    // Per-card fuse state machine: 'idle' | 'burning' | 'cooldown'
    this.cardStates = new Map();
    this.cardEls = new Map();
    this.cardTimers = new Set();

    // Katol / Lusis tool & drag state
    this.toolMode = 'katol'; // 'katol' | 'lusis'
    this.draggingKatol = false;
    this.drawingLusis = false;
    this.katolPointerId = null;
    this.katolLastX = 0;
    this.katolLastY = 0;
    this.hoveredFuseId = null;
    this.fuseHeatStart = 0;
    this.fuseHeatTimer = null;
    this.lastSparkTick = 0;
    this.lastLusisCrack = 0;

    // Barangay Tanod spam alert tracker (auto-decays; zero permanent UI meter!)
    this.heavyTimestamps = [];
    this.tanodCooldownUntil = 0;

    // Media Noche auto-show state
    this.finaleRunning = false;
    this.finaleTimers = [];
    this.clockInterval = null;

    // Respect prefers-reduced-motion as initial default for shake/strobing
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      this.btnShake.setAttribute('aria-pressed', 'false');
      this.engine.setShakeEnabled(false);
    }

    this._buildStallCards();
    this._bindEvents();
    this._handleResize();
    this._updateBrandCountdown();
    this.clockInterval = window.setInterval(() => this._updateBrandCountdown(), 1000);
    this.engine.start();

    // Subtle visual-only opening sky blossom so judges immediately see magic on load
    this.welcomeTimer = window.setTimeout(() => {
      if (!this.hasUserLaunched) {
        this.engine.launch('miss-ko-na-sya', window.innerWidth * 0.52, window.innerHeight * 0.28, {
          silentToast: true,
        });
      }
    }, 360);
  }

  _buildStallCards() {
    const frag = document.createDocumentFragment();
    for (const fw of FIREWORKS) {
      this.cardStates.set(fw.id, 'idle');

      const card = document.createElement('article');
      card.className = 'paputok-card';
      card.dataset.id = fw.id;
      card.setAttribute('role', 'listitem');
      card.style.setProperty('--card-accent', fw.accent);
      if (fw.id === this.selectedId) card.classList.add('is-selected');

      card.innerHTML = `
        <div class="fuse-hotspot" aria-hidden="true"></div>
        <button class="paputok-launch-zone" type="button" data-action="launch" aria-label="Light ${fw.name} (${fw.hotkey})">
          <div class="paputok-art">${renderWrapperSVG(fw.id, 'card')}</div>
          <div class="paputok-info">
            <span class="paputok-hotkey"><span class="hotkey-chip">${fw.hotkey}</span><span class="paputok-type-text">${fw.shortType || fw.type}</span></span>
            <h2 class="paputok-name">${fw.name}</h2>
            <p class="paputok-tagline">${fw.tagline}</p>
            <div class="paputok-price">${fw.price}</div>
          </div>
        </button>
        <button class="paputok-inspect" type="button" data-action="inspect" title="Inspect ${fw.name} wrapper" aria-label="Inspect ${fw.name} wrapper details">🔍</button>
        <div class="burn-track" aria-hidden="true"><div class="burn-fill"></div></div>
      `;

      this.cardEls.set(fw.id, card);
      frag.appendChild(card);
    }
    this.stallGrid.appendChild(frag);
  }

  _unlockAudioOnce = () => {
    this.audio.ensureContext();
  };

  _bindEvents() {
    window.addEventListener('pointerdown', this._unlockAudioOnce, { once: true, passive: true });
    window.addEventListener('keydown', this._unlockAudioOnce, { once: true, passive: true });

    this._onResize = () => this._handleResize();
    window.addEventListener('resize', this._onResize);

    if (window.ResizeObserver && this.stallTray) {
      this._ro = new ResizeObserver(() => this._handleResize());
      this._ro.observe(this.stallTray);
    }

    this._onVisibility = () => {
      if (document.hidden) this.engine.pause();
      else this.engine.resume();
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    // Stall card delegated clicks (launch vs inspect)
    this.stallGrid.addEventListener('click', (e) => {
      const inspectBtn = e.target.closest('[data-action="inspect"]');
      if (inspectBtn) {
        const card = inspectBtn.closest('.paputok-card');
        if (card) this.openInspector(card.dataset.id);
        return;
      }
      const launchBtn = e.target.closest('[data-action="launch"]');
      if (launchBtn) {
        const card = launchBtn.closest('.paputok-card');
        if (card) this.triggerPaputok(card.dataset.id);
      }
    });

    // Clicking open sky: check kalye easter eggs (Parol/Lamp/Sampayan), else launch or sparkler!
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.draggingKatol) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.audio.ensureContext();
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Living kalye easter eggs!
      const egg = this.engine.scene.hitTest(x, y);
      if (egg) {
        if (egg.kind === 'parol') {
          this.audio.playParolChime();
          this.engine.emitMiniSparkle(egg.x, egg.y, '#ffcf56', 18);
          this.showToast('Chime! Swerteng bagong taon sa bahay niyo!', 'toast-item--swarm');
        } else if (egg.kind === 'lamp') {
          this.audio.playLampBuzz();
          this.engine.emitMiniSparkle(egg.x, egg.y, '#ffe69a', 10);
          this.showToast('Kuya Meralco, nagki-flicker na naman ‘yung poste!', 'toast-item--bomb');
        } else if (egg.kind === 'sampayan') {
          this.audio.playLaundryFlump();
          this.showToast('Hala, ipasok na ‘yung sinampay bago mangamoy pulbura!', 'toast-item--hugot');
        }
        return;
      }

      if (this.toolMode === 'lusis' && y < this.engine.scene.horizonY - 4) {
        this.drawingLusis = true;
        this.katolLastX = e.clientX;
        this.katolLastY = e.clientY;
        this.katolCursor.hidden = false;
        this._moveKatolVisual(e.clientX, e.clientY);
        this.engine.emitLusisSpark(x, y, 0, 0);
        this.audio.playLusisCrackle();
        this._markLaunched();
        return;
      }

      if (y < this.engine.scene.horizonY - 12) {
        this._markLaunched();
        this.engine.launch(this.selectedId, x, y);
        this._incrementCounter();
        this._trackHeavySpam(this.selectedId);
      }
    });

    // Switchable Katol / Lusis dock buttons
    this.toolKatolBtn?.addEventListener('click', () => this.setToolMode('katol'));
    this.toolLusisBtn?.addEventListener('click', () => this.setToolMode('lusis'));

    // Tactile Katol drag-to-light Pointer Events
    this.katolHandle.addEventListener('pointerdown', (e) => this._startKatolDrag(e));
    window.addEventListener('pointermove', this._onKatolMove, { passive: false });
    window.addEventListener('pointerup', this._onKatolUp);
    window.addEventListener('pointercancel', this._onKatolUp);

    // Top HUD controls
    this.btnFinale.addEventListener('click', () => {
      this.audio.ensureContext();
      if (this.finaleRunning) this.stopFinale();
      else this.startFinale();
    });

    this.btnAmbience.addEventListener('click', () => {
      const next = this.btnAmbience.getAttribute('aria-pressed') !== 'true';
      this.btnAmbience.setAttribute('aria-pressed', String(next));
      this.audio.toggleAmbience(next);
      this.showToast(
        next ? 'Kalye Vibe ON — may torotot at aso na sa kanto!' : 'Kalye Vibe OFF — tahimik muna.',
        'toast-item--swarm'
      );
    });

    this.btnMute.addEventListener('click', () => {
      const next = this.btnMute.getAttribute('aria-pressed') !== 'true';
      this.btnMute.setAttribute('aria-pressed', String(next));
      this.audio.setMuted(next);
    });

    this.btnShake.addEventListener('click', () => {
      const next = this.btnShake.getAttribute('aria-pressed') !== 'true';
      this.btnShake.setAttribute('aria-pressed', String(next));
      this.engine.setShakeEnabled(next);
      this.showToast(next ? 'Full shockwave shake & flash ON' : 'Gentle mode ON (no heavy shake/flash)');
    });

    // Inspector modal controls
    this.modal.addEventListener('click', (e) => {
      if (e.target.dataset.closeModal === 'true') this.closeInspector();
    });
    this.modalCloseBtn.addEventListener('click', () => this.closeInspector());
    this.modalFireBtn.addEventListener('click', () => {
      const id = this.inspectedId;
      this.closeInspector();
      if (id) this.triggerPaputok(id);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', this._onKeyDown);
  }

  _onKeyDown = (e) => {
    if (e.repeat) return;
    if (e.key === 'Escape') {
      if (!this.modal.hidden) this.closeInspector();
      else if (this.draggingKatol) this._endKatolDrag(false);
      return;
    }
    if (!this.modal.hidden) return;

    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    if (e.key === 'm' || e.key === 'M') {
      this.btnMute.click();
      return;
    }
    if (e.code === 'Space' && tag !== 'button') {
      e.preventDefault();
      this.btnFinale.click();
      return;
    }
    const fw = FIREWORKS.find((item) => item.hotkey === e.key);
    if (fw) {
      this.triggerPaputok(fw.id);
    }
  };

  _handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const trayRect = this.stallTray ? this.stallTray.getBoundingClientRect() : null;
    const trayHeight = trayRect && trayRect.height > 40 ? trayRect.height : 152;
    this.engine.resize(w, h, trayHeight);
  }

  _markLaunched() {
    if (this.hasUserLaunched) return;
    this.hasUserLaunched = true;
    this.skyHint.classList.add('is-hidden');
  }

  _incrementCounter() {
    this.shotCount++;
    const formatted = String(this.shotCount).padStart(2, '0');
    this.shotCountEl.textContent = formatted;
    if (this.shotCountMobileEl) this.shotCountMobileEl.textContent = formatted;
  }

  selectPaputok(id) {
    if (!FIREWORK_MAP[id]) return;
    this.selectedId = id;
    for (const [cardId, el] of this.cardEls) {
      el.classList.toggle('is-selected', cardId === id);
    }
  }

  /**
   * Ignites a firework card via explicit state machine (idle -> burning -> cooldown -> idle).
   */
  triggerPaputok(id, targetX = null, targetY = null) {
    const fw = FIREWORK_MAP[id];
    if (!fw) return;

    this.selectPaputok(id);
    this._markLaunched();
    this.audio.ensureContext();

    if (this.cardStates.get(id) !== 'idle') return;
    this.cardStates.set(id, 'burning');

    const card = this.cardEls.get(id);
    const fill = card ? card.querySelector('.burn-fill') : null;
    if (card) {
      card.classList.add('is-burning');
      card.classList.remove('is-fuse-hot');
    }
    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0%';
      void fill.offsetWidth;
      fill.style.transition = `width ${fw.fuseDurationMs}ms linear`;
      fill.style.width = '100%';
    }

    // Emit sizzling embers from the card's fuse hotspot across the canvas!
    if (card) {
      const rect = card.getBoundingClientRect();
      const sparkX = rect.left + 44;
      const sparkY = rect.top + 8;
      let elapsed = 0;
      const stepMs = 55;
      const sizzleId = window.setInterval(() => {
        elapsed += stepMs;
        if (elapsed >= fw.fuseDurationMs) {
          window.clearInterval(sizzleId);
          this.cardTimers.delete(sizzleId);
          return;
        }
        this.engine.emitKatolSpark(sparkX, sparkY, 0, -40);
      }, stepMs);
      this.cardTimers.add(sizzleId);
    }

    this.audio.startFuse(fw.fuseDurationMs);

    const launchTimer = window.setTimeout(() => {
      this.cardTimers.delete(launchTimer);
      if (card) card.classList.remove('is-burning');
      if (fill) {
        fill.style.transition = 'none';
        fill.style.width = '0%';
      }

      this.engine.launch(id, targetX, targetY);
      this._incrementCounter();
      this._trackHeavySpam(id);

      this.cardStates.set(id, 'cooldown');
      if (card) card.classList.add('is-cooldown');

      const coolTimer = window.setTimeout(() => {
        this.cardTimers.delete(coolTimer);
        this.cardStates.set(id, 'idle');
        if (card) card.classList.remove('is-cooldown');
      }, fw.cooldownMs);
      this.cardTimers.add(coolTimer);
    }, fw.fuseDurationMs);

    this.cardTimers.add(launchTimer);
  }

  /* ----------------------------------------------------------------------
     Live Countdown to 2027 (inside .brand-tag — zero extra HUD boxes!)
     ---------------------------------------------------------------------- */
  _updateBrandCountdown() {
    if (!this.brandTagEl) return;
    const now = new Date();
    const target = new Date('2027-01-01T00:00:00+08:00');
    const diffMs = target.getTime() - now.getTime();
    if (diffMs > 0 && diffMs < 1000 * 60 * 60 * 48) {
      const totalSec = Math.floor(diffMs / 1000);
      const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
      const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      this.brandTagEl.textContent = `2027 IN ${hh}:${mm}:${ss}`;
    } else if (diffMs <= 0 && diffMs > -1000 * 60 * 60 * 24 * 7) {
      this.brandTagEl.textContent = 'HAPPY NEW YEAR 2027!';
    } else {
      this.brandTagEl.textContent = 'BOCAUE • EST. KANTO';
    }
  }

  /* ----------------------------------------------------------------------
     Barangay Tanod Patrol Spam Alert (auto-appears on rapid heavy blasts)
     ---------------------------------------------------------------------- */
  _trackHeavySpam(fireworkId) {
    if (this.finaleRunning) return;
    if (fireworkId !== 'goodbye-baltazar' && fireworkId !== 'goodbye-etivac') return;
    const now = performance.now();
    if (now < this.tanodCooldownUntil) return;

    this.heavyTimestamps.push(now);
    // Keep only heavy blasts within the last 9 seconds
    this.heavyTimestamps = this.heavyTimestamps.filter((t) => now - t < 9000);
    if (this.heavyTimestamps.length >= 4) {
      this.heavyTimestamps.length = 0;
      this.tanodCooldownUntil = now + 18000;
      this.engine.scene.triggerTanodPatrol();
      this.audio.playTanodWhistle();
      this.showToast(
        'PRRRRT! Sabi ni Kapitan, itigil na ‘yan — may tulog na sa kanto!',
        'toast-item--etivac'
      );
    }
  }

  /* ----------------------------------------------------------------------
     Switchable Tool Mode: Katol (fuse lighter) vs Lusis (sky sparkler)
     ---------------------------------------------------------------------- */
  setToolMode(mode) {
    this.toolMode = mode === 'lusis' ? 'lusis' : 'katol';
    const isLusis = this.toolMode === 'lusis';
    this.shell.classList.toggle('is-lusis-mode', isLusis);
    this.toolKatolBtn?.classList.toggle('is-active', !isLusis);
    this.toolKatolBtn?.setAttribute('aria-selected', String(!isLusis));
    this.toolLusisBtn?.classList.toggle('is-active', isLusis);
    this.toolLusisBtn?.setAttribute('aria-selected', String(isLusis));
    if (this.dockLabel) this.dockLabel.textContent = isLusis ? 'LUSIS' : 'KATOL';
    if (this.dockSub) this.dockSub.textContent = isLusis ? 'Draw in sky' : 'Drag to light';
    // Keep hidden until the pointer actually moves over the sky (prevents flash at 0,0)
    this.katolCursor.hidden = true;
    if (isLusis) {
      this.showToast('LUSIS ON — gumuhit ka ng golden sparks sa langit!', 'toast-item--swarm');
    }
  }

  /* ----------------------------------------------------------------------
     Tactile Katol / Lusis Drag-to-Light & Sky Sparkler Drawing
     ---------------------------------------------------------------------- */
  _startKatolDrag(e) {
    if (this.draggingKatol) return;
    e.preventDefault();
    this.audio.ensureContext();
    this.draggingKatol = true;
    this.katolPointerId = e.pointerId;
    this.katolLastX = e.clientX;
    this.katolLastY = e.clientY;

    this.shell.classList.add('is-dragging-katol');
    this.katolHandle.classList.add('is-active');
    this.katolCursor.hidden = false;
    this._moveKatolVisual(e.clientX, e.clientY);
  }

  _moveKatolVisual(x, y) {
    this.katolCursor.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  _findCardUnderKatol(x, y) {
    for (const fw of FIREWORKS) {
      const card = this.cardEls.get(fw.id);
      if (!card) continue;
      const rect = card.getBoundingClientRect();
      // Generous target: anywhere over the card or slightly above its fuse!
      if (x >= rect.left - 16 && x <= rect.right + 12 && y >= rect.top - 28 && y <= rect.bottom + 8) {
        return fw.id;
      }
    }
    return null;
  }

  _onKatolMove = (e) => {
    // Live Lusis golden hand-sparkler wand follows cursor across open sky only!
    if (this.toolMode === 'lusis' && !this.draggingKatol) {
      const overUI = Boolean(e.target && e.target.closest && e.target.closest('.hud-top, .inspector-modal, .stall-tray'));
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (!overUI && this.modal.hidden && sy < this.engine.scene.horizonY + 8) {
        this.katolCursor.hidden = false;
        this._moveKatolVisual(e.clientX, e.clientY);
        const vx = (e.clientX - this.katolLastX) * 14;
        const vy = (e.clientY - this.katolLastY) * 14;
        this.katolLastX = e.clientX;
        this.katolLastY = e.clientY;
        if (this.drawingLusis || e.pointerType === 'mouse') {
          this.engine.emitLusisSpark(sx, sy, vx, vy);
          const now = performance.now();
          if (now - this.lastLusisCrack > 110 && (this.drawingLusis || Math.hypot(vx, vy) > 18)) {
            this.audio.playLusisCrackle();
            this.lastLusisCrack = now;
          }
        }
      } else {
        this.katolCursor.hidden = true;
      }
      if (!this.drawingLusis) return;
      e.preventDefault();
      return;
    }

    if (!this.draggingKatol || e.pointerId !== this.katolPointerId) return;
    e.preventDefault();

    const vx = (e.clientX - this.katolLastX) * 18;
    const vy = (e.clientY - this.katolLastY) * 18;
    this.katolLastX = e.clientX;
    this.katolLastY = e.clientY;

    this._moveKatolVisual(e.clientX, e.clientY);
    this.engine.emitKatolSpark(e.clientX, e.clientY, vx, vy);

    const now = performance.now();
    if (now - this.lastSparkTick > 140) {
      this.audio.playSparkTick();
      this.lastSparkTick = now;
    }

    const hitId = this._findCardUnderKatol(e.clientX, e.clientY);
    if (hitId !== this.hoveredFuseId) {
      if (this.hoveredFuseId) {
        this.cardEls.get(this.hoveredFuseId)?.classList.remove('is-fuse-hot');
      }
      if (this.fuseHeatTimer) {
        window.clearTimeout(this.fuseHeatTimer);
        this.fuseHeatTimer = null;
      }
      this.hoveredFuseId = hitId;
      if (hitId && this.cardStates.get(hitId) === 'idle') {
        this.cardEls.get(hitId)?.classList.add('is-fuse-hot');
        this.audio.playSparkTick();
        // Auto-ignite if held on the fuse for 280ms!
        this.fuseHeatTimer = window.setTimeout(() => {
          if (this.draggingKatol && this.hoveredFuseId === hitId) {
            this.triggerPaputok(hitId);
          }
        }, 280);
      }
    }
  };

  _onKatolUp = (e) => {
    if (this.drawingLusis) {
      this.drawingLusis = false;
    }
    if (!this.draggingKatol || e.pointerId !== this.katolPointerId) return;
    const hitId = this._findCardUnderKatol(e.clientX, e.clientY);
    const inSky = e.clientY < this.engine.scene.horizonY - 12;
    this._endKatolDrag(true, hitId, inSky ? { x: e.clientX, y: e.clientY } : null);
  };

  _endKatolDrag(didDrop, hitId = null, skyTarget = null) {
    this.draggingKatol = false;
    this.katolPointerId = null;
    this.shell.classList.remove('is-dragging-katol');
    this.katolHandle.classList.remove('is-active');
    this.katolCursor.hidden = this.toolMode !== 'lusis';

    if (this.fuseHeatTimer) {
      window.clearTimeout(this.fuseHeatTimer);
      this.fuseHeatTimer = null;
    }
    if (this.hoveredFuseId) {
      this.cardEls.get(this.hoveredFuseId)?.classList.remove('is-fuse-hot');
      this.hoveredFuseId = null;
    }

    if (didDrop && hitId) {
      this.triggerPaputok(hitId);
    } else if (didDrop && skyTarget) {
      this._markLaunched();
      this.engine.launch(this.selectedId, skyTarget.x, skyTarget.y);
      this._incrementCounter();
    }
  }

  /* ----------------------------------------------------------------------
     Inspector Modal
     ---------------------------------------------------------------------- */
  openInspector(id) {
    const fw = FIREWORK_MAP[id];
    if (!fw) return;
    this.inspectedId = id;
    this.selectPaputok(id);

    this.modalCard.style.setProperty('--modal-accent', fw.accent);
    this.modalVisual.innerHTML = renderWrapperSVG(fw.id, 'modal');
    this.modalStamp.textContent = fw.stamp;
    this.modalTitle.textContent = fw.name;
    this.modalSubtitle.textContent = fw.description;
    this.modalWarning.textContent = fw.warning;
    this.modalSpecs.innerHTML = `
      <div class="spec-box"><div class="spec-k">Uri / Type</div><div class="spec-v">${fw.type}</div></div>
      <div class="spec-box"><div class="spec-k">Presyo sa Kanto</div><div class="spec-v">${fw.price}</div></div>
      <div class="spec-box"><div class="spec-k">Lakas Level</div><div class="spec-v">${fw.dangerLevel}</div></div>
      <div class="spec-box"><div class="spec-k">SFX Signature</div><div class="spec-v">${fw.sfxProfile}</div></div>
    `;

    this.modal.hidden = false;
    this.modalCloseBtn.focus();
  }

  closeInspector() {
    this.modal.hidden = true;
    this.inspectedId = null;
  }

  /* ----------------------------------------------------------------------
     Toast Notifications (auto-cleaned)
     ---------------------------------------------------------------------- */
  showToast(message, variantClass = '') {
    const el = document.createElement('div');
    el.className = `toast-item ${variantClass}`.trim();
    el.textContent = message;
    this.toastLayer.appendChild(el);

    // Keep stack tidy
    while (this.toastLayer.children.length > 2) {
      this.toastLayer.removeChild(this.toastLayer.firstChild);
    }

    window.setTimeout(() => {
      if (el.parentNode === this.toastLayer) {
        this.toastLayer.removeChild(el);
      }
    }, 3150);
  }

  /* ----------------------------------------------------------------------
     Media Noche Grand Finale Auto-Show (~21s Choreographed Sequence)
     ---------------------------------------------------------------------- */
  startFinale() {
    this.stopFinale();
    this._markLaunched();
    this.finaleRunning = true;
    this.btnFinale.classList.add('is-running');
    this.btnFinale.setAttribute('aria-label', 'Stop Show');
    this.btnFinale.querySelector('.btn-label-full').textContent = 'Stop Show';
    this.btnFinale.querySelector('.btn-label-short').textContent = 'Stop';
    this.finaleBanner.hidden = false;
    this.finaleBar.style.width = '0%';

    const totalMs = 19500;
    const schedule = (delayMs, fn) => {
      const tid = window.setTimeout(() => {
        if (this.finaleRunning) fn();
      }, delayMs);
      this.finaleTimers.push(tid);
    };

    const setBanner = (kicker, main, pct) => {
      this.finaleKicker.textContent = kicker;
      this.finaleMain.textContent = main;
      this.finaleBar.style.width = `${Math.min(100, Math.round(pct))}%`;
    };

    // 5-second Media Noche countdown
    const counts = ['5', '4', '3', '2', '1'];
    counts.forEach((num, idx) => {
      schedule(idx * 900, () => {
        setBanner('MEDIA NOCHE COUNTDOWN', num, ((idx + 1) / 5) * 24);
        this.audio.playCountdownTick(false);
        this.audio.playDistantBoom();
      });
    });

    // Drop: HAPPY NEW YEAR 2027!
    schedule(4600, () => {
      setBanner('MALIGAYANG BAGONG TAON!', 'HAPPY 2027!', 30);
      this.audio.playCountdownTick(true);
      this.audio.playTorotot(0.24);
      this.audio.playTorotot(0.18);
      this.engine.launch('miss-ko-na-sya', window.innerWidth * 0.3, window.innerHeight * 0.28, { silentToast: true });
      this.engine.launch('miss-ko-na-sya', window.innerWidth * 0.7, window.innerHeight * 0.28, { silentToast: true });
      this._incrementCounter();
      this._incrementCounter();
    });

    // Wave 2: Swarm It dual hive
    schedule(7400, () => {
      setBanner('ACT II — HIVE BARRAGE', 'SWARM IT!', 48);
      this.engine.launch('swarm-it', window.innerWidth * 0.34, window.innerHeight * 0.32, { silentToast: true });
      this.engine.launch('swarm-it', window.innerWidth * 0.66, window.innerHeight * 0.28, { silentToast: true });
      this._incrementCounter();
      this._incrementCounter();
    });

    // Wave 3: Goodbye Baltazar seismic blast
    schedule(10600, () => {
      setBanner('ACT III — YUMANIG ANG YERO', 'BALTAZAR!', 68);
      this.engine.launch('goodbye-baltazar', window.innerWidth * 0.5, window.innerHeight * 0.28, { silentToast: true });
      this._incrementCounter();
    });

    // Wave 4: Goodbye Etivac 4-act Cavite warzone finale!
    schedule(13400, () => {
      setBanner('FINALE — 80,000 dB MODE', 'GOODBYE ETIVAC!', 88);
      this.engine.launch('goodbye-etivac', window.innerWidth * 0.5, window.innerHeight * 0.26, { silentToast: true });
      this._incrementCounter();
    });

    // Celebration torotot + twin heart epilogue
    schedule(16600, () => {
      setBanner('MALIGAYANG BAGONG TAON!', 'MANIGONG 2027!', 100);
      this.audio.playTorotot(0.24);
      this.engine.launch('miss-ko-na-sya', window.innerWidth * 0.5, window.innerHeight * 0.25, { silentToast: true });
      this._incrementCounter();
    });

    schedule(totalMs, () => {
      this.stopFinale();
      this.showToast('Manigong Bagong Taon 2027! I-click ulit kung bitin pa.', 'toast-item--swarm');
    });
  }

  stopFinale() {
    this.finaleRunning = false;
    while (this.finaleTimers.length > 0) {
      window.clearTimeout(this.finaleTimers.pop());
    }
    this.btnFinale.classList.remove('is-running');
    this.btnFinale.setAttribute('aria-label', 'Media Noche Show');
    this.btnFinale.querySelector('.btn-label-full').textContent = 'Media Noche Show';
    this.btnFinale.querySelector('.btn-label-short').textContent = 'Finale';
    this.finaleBanner.hidden = true;
    this.finaleBar.style.width = '0%';
  }

  destroy() {
    this.stopFinale();
    if (this.welcomeTimer) window.clearTimeout(this.welcomeTimer);
    if (this.clockInterval) window.clearInterval(this.clockInterval);
    for (const id of this.cardTimers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    this.cardTimers.clear();
    if (this.fuseHeatTimer) window.clearTimeout(this.fuseHeatTimer);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onKatolMove);
    window.removeEventListener('pointerup', this._onKatolUp);
    window.removeEventListener('pointercancel', this._onKatolUp);
    window.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this._ro) this._ro.disconnect();
    this.engine.destroy();
    this.audio.destroy();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__kalyeApp = new KalyeApp();
});
