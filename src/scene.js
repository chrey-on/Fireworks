/**
 * Layered Filipino midnight kalye backdrop renderer.
 * Heavy geometry is rasterized once into an offscreen canvas on resize;
 * dynamic elements (twinkling stars, parol glow, blinking series lights,
 * swaying sampayan, and real-time yero roof reflections) draw cleanly at 60fps.
 */

export class KalyeScene {
  constructor() {
    this.width = 0;
    this.height = 0;
    this.trayHeight = 152;
    this.dpr = 1;
    this.backdrop = document.createElement('canvas');
    this.bctx = this.backdrop.getContext('2d');
    this.stars = [];
    this.roofEdges = [];
    this.seriesLights = [];
    this.parols = [];
    this.reactiveWindows = [];
    this.lampPos = { x: 0, y: 0 };
    this.sampayan = null;
    this.horizonY = 0;

    // Living neighborhood reactive state (zero UI clutter!)
    this.maritesTimer = 0;
    this.windowAlertTimer = 0;
    this.carAlarmTimer = 0;
    this.lampFlickerTimer = 0;
    this.laundryEnergy = 0;
    this.catTimer = 0;
    this.tanodTimer = 0;
    this.parolBoosts = [0, 0];
    this.houseScale = 1;
    this.h1W = 0;
    this.h1Top = 0;
    this.h2X = 0;
    this.h2W = 0;
    this.h2Top = 0;
    this.carPos = { x: 0, y: 0 };
  }

  resize(width, height, dpr, trayHeight = 152) {
    this.width = Math.max(320, width);
    this.height = Math.max(400, height);
    this.dpr = Math.min(2, Math.max(1, dpr || 1));
    this.trayHeight = Math.max(100, Math.min(height * 0.42, trayHeight));
    this.horizonY = this.height - this.trayHeight;

    this.backdrop.width = Math.floor(this.width * this.dpr);
    this.backdrop.height = Math.floor(this.height * this.dpr);
    this.bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._buildLayout();
    this._renderStaticBackdrop();
  }

  _buildLayout() {
    const w = this.width;
    const base = this.horizonY;
    const isNarrow = w < 680;
    const houseScale = isNarrow ? 0.68 : 1;

    // Seeded pseudo-random so resize feels cohesive rather than noisy
    let seed = 2027;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Twinkling stars restricted above the hazy horizon band
    this.stars = [];
    const starCount = Math.min(120, Math.floor((w * base) / 9000));
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: rand() * w,
        y: rand() * (base * 0.72),
        r: 0.65 + rand() * 1.35,
        phase: rand() * Math.PI * 2,
        speed: 0.8 + rand() * 2.1,
        hue: rand() < 0.16 ? '#ffd8df' : rand() < 0.3 ? '#d8eaff' : '#fff8e8',
      });
    }

    this.roofEdges = [];
    this.seriesLights = [];
    this.parols = [];
    this.reactiveWindows = [];
    this.houseScale = houseScale;

    // Left hero house (sari-sari + second floor balcony + yero roof)
    const h1W = Math.min(w * 0.27, 250 * houseScale + 60);
    const h1Top = base - 104 * houseScale;
    this.h1W = h1W;
    this.h1Top = h1Top;
    this.roofEdges.push({ x1: -8, y1: h1Top + 18, x2: h1W * 0.56, y2: h1Top - 16 });
    this.roofEdges.push({ x1: h1W * 0.56, y1: h1Top - 16, x2: h1W + 10, y2: h1Top + 14 });
    this.reactiveWindows.push({ x: 18, y: h1Top + 28 * houseScale, w: 26 * houseScale, h: 22 * houseScale, isMarites: false });
    this.reactiveWindows.push({ x: 58 * houseScale, y: h1Top + 28 * houseScale, w: 26 * houseScale, h: 22 * houseScale, isMarites: true });

    // Right hero house (slanted corrugated yero overhang)
    const h2X = w - Math.min(w * 0.29, 270 * houseScale + 60);
    const h2W = w - h2X + 8;
    const h2Top = base - 94 * houseScale;
    this.h2X = h2X;
    this.h2W = h2W;
    this.h2Top = h2Top;
    this.roofEdges.push({ x1: h2X - 10, y1: h2Top + 18, x2: h2X + h2W * 0.45, y2: h2Top - 22 });
    this.roofEdges.push({ x1: h2X + h2W * 0.45, y1: h2Top - 22, x2: w + 8, y2: h2Top + 12 });
    this.reactiveWindows.push({ x: h2X + 24 * houseScale, y: h2Top + 26 * houseScale, w: 28 * houseScale, h: 20 * houseScale, isMarites: false });
    this.reactiveWindows.push({ x: h2X + h2W * 0.5, y: h2Top + 26 * houseScale, w: 30 * houseScale, h: 22 * houseScale, isMarites: false });

    // Parked curb car position (blinks hazard lights during car-alarm gag)
    this.carPos = { x: Math.min(w - 42, h2X + h2W * 0.34), y: base - 10 * houseScale };

    // Low center neighbor roofs (keeps wide center sky open for fireworks!)
    const mid1X = w * 0.26;
    const mid1W = w * 0.17;
    const mid1Top = base - 48 * houseScale;
    this.roofEdges.push({ x1: mid1X, y1: mid1Top + 6, x2: mid1X + mid1W, y2: mid1Top - 8 });

    const mid2X = w * 0.54;
    const mid2W = w * 0.19;
    const mid2Top = base - 52 * houseScale;
    this.roofEdges.push({ x1: mid2X, y1: mid2Top - 6, x2: mid2X + mid2W, y2: mid2Top + 9 });

    // Classic star parols hanging from left & right eaves
    this.parols.push({
      x: h1W - 22,
      y: h1Top + 26,
      r: isNarrow ? 15 : 22,
      phase: 0,
      accent: '#ffcf56',
      core: '#ff3b5c',
    });
    if (!isNarrow || w > 420) {
      this.parols.push({
        x: h2X + 22,
        y: h2Top + 26,
        r: isNarrow ? 13 : 19,
        phase: 1.9,
        accent: '#38e8ff',
        core: '#ffcf56',
      });
    }

    // Sodium streetlamp standing near right-of-center curb
    const poleX = w * (isNarrow ? 0.82 : 0.77);
    const poleTopY = base - 168 * houseScale;
    this.lampPos = {
      poleX,
      poleTopY,
      x: poleX - 24 * houseScale,
      y: poleTopY - 8 * houseScale,
    };

    // Sampayan clothesline draped between left house roof and center low post
    this.sampayan = {
      x1: h1W - 6,
      y1: base - 56 * houseScale,
      x2: h1W + (isNarrow ? 68 : 112),
      y2: base - 50 * houseScale,
      sag: 12 * houseScale,
    };

    // Draping Christmas series lights along house eaves & power wire
    const colors = ['#ff4d6d', '#ffd23f', '#38e8ff', '#6dff92', '#ff9b3d'];
    const addStrand = (x1, y1, x2, y2, sag, count) => {
      for (let i = 1; i < count; i++) {
        const t = i / count;
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
        this.seriesLights.push({
          x,
          y,
          color: colors[(i + Math.floor(rand() * 2)) % colors.length],
          phase: i * 0.7 + rand() * 3,
        });
      }
    };
    addStrand(8, h1Top + 14, h1W, h1Top + 12, 10, isNarrow ? 7 : 11);
    addStrand(h2X, h2Top + 16, w - 6, h2Top + 10, 10, isNarrow ? 7 : 11);
    addStrand(h1W + 4, h1Top + 10, poleX, poleTopY + 18, isNarrow ? 22 : 34, isNarrow ? 8 : 14);
  }

  _renderStaticBackdrop() {
    const ctx = this.bctx;
    const w = this.width;
    const h = this.height;
    const base = this.horizonY;
    const isNarrow = w < 680;
    const s = isNarrow ? 0.68 : 1;

    // 1. Deep twilight-to-midnight sky with warm Manila smog horizon
    const sky = ctx.createLinearGradient(0, 0, 0, base);
    sky.addColorStop(0, '#040614');
    sky.addColorStop(0.42, '#080e28');
    sky.addColorStop(0.76, '#141a3e');
    sky.addColorStop(0.94, '#251c3f');
    sky.addColorStop(1, '#312038');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle moon glow high upper-left
    const mx = w * 0.16;
    const my = Math.max(78, base * 0.22);
    const moonHalo = ctx.createRadialGradient(mx, my, 4, mx, my, 92);
    moonHalo.addColorStop(0, 'rgba(255, 246, 218, 0.34)');
    moonHalo.addColorStop(0.32, 'rgba(182, 206, 255, 0.11)');
    moonHalo.addColorStop(1, 'rgba(182, 206, 255, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(mx, my, 92, 0, Math.PI * 2);
    ctx.fill();

    // True transparent crescent moon (rendered via destination-out on offscreen mini canvas)
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 48;
    moonCanvas.height = 48;
    const mctx = moonCanvas.getContext('2d');
    mctx.fillStyle = '#fff3d1';
    mctx.beginPath();
    mctx.arc(24, 24, 15, 0, Math.PI * 2);
    mctx.fill();
    mctx.globalCompositeOperation = 'destination-out';
    mctx.beginPath();
    mctx.arc(30.5, 20.5, 13.5, 0, Math.PI * 2);
    mctx.fill();
    ctx.drawImage(moonCanvas, mx - 24, my - 24);

    // 2. Distant city blocks / water tower / church steeple silhouette
    ctx.fillStyle = '#0c1026';
    const blocks = [
      [0.02, 0.08, 66], [0.11, 0.07, 88], [0.21, 0.06, 54],
      [0.31, 0.08, 72], [0.43, 0.05, 62], [0.51, 0.07, 48],
      [0.61, 0.09, 82], [0.73, 0.07, 68], [0.84, 0.09, 96], [0.92, 0.09, 64],
    ];
    for (const [fx, fw, bh] of blocks) {
      const bx = fx * w;
      const bw = fw * w;
      const y = base - bh * s;
      ctx.fillRect(bx, y, bw, base - y);
      // Tiny distant apartment lit windows
      ctx.fillStyle = 'rgba(255, 212, 130, 0.24)';
      for (let wy = y + 8; wy < base - 16; wy += 12) {
        for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
          if (((wx * 13 + wy * 7) % 5) === 0) {
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
      ctx.fillStyle = '#0c1026';
    }

    // Subtle distant basketball backboard silhouette near center-right
    const hoopX = w * 0.49;
    const hoopTop = base - 64 * s;
    ctx.strokeStyle = '#191d38';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hoopX, base);
    ctx.lineTo(hoopX, hoopTop);
    ctx.stroke();
    ctx.fillStyle = '#1e2340';
    ctx.fillRect(hoopX - 10 * s, hoopTop - 6 * s, 20 * s, 14 * s);

    // 3. Tangled overhead Manila utility wires (thin background curves)
    ctx.strokeStyle = 'rgba(5, 7, 16, 0.72)';
    ctx.lineWidth = 1.4;
    const pX = this.lampPos.poleX;
    const pY = this.lampPos.poleTopY + 18;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-10, base - (132 - i * 9) * s);
      ctx.quadraticCurveTo(w * 0.42, base - (82 - i * 11) * s, pX, pY + i * 7);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pX, pY + i * 7);
      ctx.quadraticCurveTo(w * 0.89, base - (108 - i * 9) * s, w + 10, base - (136 - i * 10) * s);
      ctx.stroke();
    }

    // 4. Midground low neighbor shophouses (keeping sky clear in the middle!)
    const drawMidHouse = (x, width, topY, ridgeRight) => {
      ctx.fillStyle = '#111428';
      ctx.fillRect(x, topY, width, base - topY);
      // Warm capiz-style faint interior window glow
      ctx.fillStyle = 'rgba(255, 198, 108, 0.2)';
      const winW = Math.max(12, width * 0.22);
      ctx.fillRect(x + width * 0.2, topY + 16 * s, winW, 14 * s);
      ctx.fillRect(x + width * 0.56, topY + 16 * s, winW, 14 * s);
      // Slanted corrugated roof
      ctx.fillStyle = '#1b213b';
      ctx.beginPath();
      ctx.moveTo(x - 6, topY + (ridgeRight ? 6 : -6));
      ctx.lineTo(x + width + 6, topY + (ridgeRight ? -8 : 9));
      ctx.lineTo(x + width + 6, topY + (ridgeRight ? -1 : 16));
      ctx.lineTo(x - 6, topY + (ridgeRight ? 13 : 1));
      ctx.closePath();
      ctx.fill();
    };
    drawMidHouse(w * 0.26, w * 0.17, base - 48 * s, true);
    drawMidHouse(w * 0.54, w * 0.19, base - 52 * s, false);

    // 5. Left Hero House (2-story sari-sari corner house + corrugated yero)
    const h1W = Math.min(w * 0.27, 250 * s + 60);
    const h1Top = base - 104 * s;
    ctx.fillStyle = '#14172b';
    ctx.fillRect(-4, h1Top + 10, h1W + 4, base - h1Top);
    // Warm sari-sari ground window glow
    ctx.fillStyle = 'rgba(255, 178, 92, 0.28)';
    ctx.fillRect(14, base - 46 * s, Math.min(72 * s, h1W * 0.42), 28 * s);
    ctx.strokeStyle = '#2d1c14';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, base - 46 * s, Math.min(72 * s, h1W * 0.42), 28 * s);
    // Upper balcony windows
    ctx.fillStyle = 'rgba(255, 224, 158, 0.2)';
    ctx.fillRect(18, h1Top + 28 * s, 26 * s, 22 * s);
    ctx.fillRect(58 * s, h1Top + 28 * s, 26 * s, 22 * s);
    // Gabled corrugated yero roof
    ctx.fillStyle = '#1e243d';
    ctx.beginPath();
    ctx.moveTo(-10, h1Top + 18);
    ctx.lineTo(h1W * 0.56, h1Top - 16);
    ctx.lineTo(h1W + 10, h1Top + 14);
    ctx.lineTo(h1W + 6, h1Top + 23);
    ctx.lineTo(-10, h1Top + 26);
    ctx.closePath();
    ctx.fill();
    // Corrugation lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let rx = 8; rx < h1W; rx += 9) {
      ctx.beginPath();
      ctx.moveTo(rx, h1Top + (rx < h1W * 0.56 ? 4 : -4));
      ctx.lineTo(rx - 3, h1Top + 22);
      ctx.stroke();
    }

    // 6. Right Hero House (tall concrete corner with awning & yero)
    const h2X = w - Math.min(w * 0.29, 270 * s + 60);
    const h2W = w - h2X + 8;
    const h2Top = base - 94 * s;
    ctx.fillStyle = '#13162a';
    ctx.fillRect(h2X, h2Top + 8, h2W, base - h2Top);
    ctx.fillStyle = 'rgba(130, 212, 255, 0.16)';
    ctx.fillRect(h2X + 24 * s, h2Top + 26 * s, 28 * s, 20 * s);
    ctx.fillStyle = 'rgba(255, 206, 118, 0.24)';
    ctx.fillRect(h2X + h2W * 0.5, h2Top + 26 * s, 30 * s, 22 * s);
    ctx.fillStyle = '#1c223c';
    ctx.beginPath();
    ctx.moveTo(h2X - 10, h2Top + 18);
    ctx.lineTo(h2X + h2W * 0.45, h2Top - 22);
    ctx.lineTo(w + 10, h2Top + 12);
    ctx.lineTo(w + 10, h2Top + 24);
    ctx.lineTo(h2X - 6, h2Top + 26);
    ctx.closePath();
    ctx.fill();

    // 7. Concrete lamp post
    ctx.fillStyle = '#1d2236';
    ctx.fillRect(pX - 4, this.lampPos.poleTopY, 8, base - this.lampPos.poleTopY);
    ctx.strokeStyle = '#262d47';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pX, this.lampPos.poleTopY + 4);
    ctx.quadraticCurveTo(pX - 10 * s, this.lampPos.poleTopY - 12 * s, this.lampPos.x, this.lampPos.y);
    ctx.stroke();

    // Wooden post holding the sampayan line
    if (this.sampayan) {
      ctx.fillStyle = '#1b1d30';
      ctx.fillRect(this.sampayan.x2 - 2, this.sampayan.y2 - 2, 4, base - this.sampayan.y2 + 2);
    }

    // 8. Street asphalt horizon band right above the stall awning
    const roadGrad = ctx.createLinearGradient(0, base - 22, 0, base + 4);
    roadGrad.addColorStop(0, '#101222');
    roadGrad.addColorStop(1, '#090a14');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, base - 20, w, 24);

    // Subtle puddle reflection sheen beneath the streetlamp
    const puddle = ctx.createRadialGradient(this.lampPos.x, base - 6, 4, this.lampPos.x, base - 6, 95 * s);
    puddle.addColorStop(0, 'rgba(255, 198, 102, 0.2)');
    puddle.addColorStop(1, 'rgba(255, 198, 102, 0)');
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(this.lampPos.x, base - 6, 95 * s, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle parked neighbor car silhouette on right curb (for car-alarm gag)
    const cx = this.carPos.x;
    const cy = this.carPos.y;
    ctx.fillStyle = '#0c0f1e';
    ctx.beginPath();
    ctx.roundRect(cx - 26 * s, cy - 8 * s, 52 * s, 12 * s, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 16 * s, cy - 8 * s);
    ctx.lineTo(cx - 8 * s, cy - 17 * s);
    ctx.lineTo(cx + 12 * s, cy - 17 * s);
    ctx.lineTo(cx + 19 * s, cy - 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(130, 175, 225, 0.14)';
    ctx.fillRect(cx - 7 * s, cy - 14.5 * s, 17 * s, 5.5 * s);
  }

  /**
   * Advances reactive neighborhood timers (Marites, windows, sampayan whip, car alarm, Tanod).
   */
  update(dt) {
    if (this.maritesTimer > 0) this.maritesTimer = Math.max(0, this.maritesTimer - dt);
    if (this.windowAlertTimer > 0) this.windowAlertTimer = Math.max(0, this.windowAlertTimer - dt);
    if (this.carAlarmTimer > 0) this.carAlarmTimer = Math.max(0, this.carAlarmTimer - dt);
    if (this.lampFlickerTimer > 0) this.lampFlickerTimer = Math.max(0, this.lampFlickerTimer - dt);
    if (this.catTimer > 0) this.catTimer = Math.max(0, this.catTimer - dt);
    if (this.tanodTimer > 0) this.tanodTimer = Math.max(0, this.tanodTimer - dt);
    this.laundryEnergy *= Math.pow(0.16, dt);
    for (let i = 0; i < this.parolBoosts.length; i++) {
      this.parolBoosts[i] *= Math.pow(0.28, dt);
    }
  }

  triggerNeighborhoodChaos(intensity = 1, includeCarAlarm = false) {
    this.laundryEnergy = Math.min(1.8, this.laundryEnergy + 0.75 * intensity);
    this.windowAlertTimer = Math.max(this.windowAlertTimer, 2.8 + intensity * 1.4);
    if (intensity >= 0.9) {
      this.maritesTimer = Math.max(this.maritesTimer, 3.8);
      this.catTimer = Math.max(this.catTimer, 1.9);
    }
    if (includeCarAlarm) {
      this.carAlarmTimer = Math.max(this.carAlarmTimer, 2.4);
    }
  }

  triggerTanodPatrol() {
    this.tanodTimer = 5.4;
    this.windowAlertTimer = Math.max(this.windowAlertTimer, 5.0);
    this.maritesTimer = Math.max(this.maritesTimer, 5.2);
  }

  /**
   * Returns interactive easter-egg hit target ('parol' | 'lamp' | 'sampayan' | null).
   */
  hitTest(x, y) {
    for (let i = 0; i < this.parols.length; i++) {
      const p = this.parols[i];
      if (Math.hypot(x - p.x, y - p.y) <= p.r * 1.35) {
        this.parolBoosts[i] = Math.min(1.6, (this.parolBoosts[i] || 0) + 1.2);
        return { kind: 'parol', x: p.x, y: p.y };
      }
    }
    if (Math.hypot(x - this.lampPos.x, y - this.lampPos.y) <= 34) {
      this.lampFlickerTimer = 1.6;
      return { kind: 'lamp', x: this.lampPos.x, y: this.lampPos.y };
    }
    if (this.sampayan) {
      const sp = this.sampayan;
      if (x >= sp.x1 - 12 && x <= sp.x2 + 12 && y >= sp.y1 - 14 && y <= sp.y2 + 44) {
        this.laundryEnergy = Math.min(1.8, this.laundryEnergy + 1.35);
        return { kind: 'sampayan', x: (sp.x1 + sp.x2) * 0.5, y: sp.y1 + 10 };
      }
    }
    return null;
  }

  /**
   * Draws static cached backdrop + animated ambient details + dynamic yero lighting.
   */
  draw(ctx, timeSec, lightRGB, lightIntensity, sirenTint = null) {
    ctx.drawImage(this.backdrop, 0, 0, this.width, this.height);

    // Dynamic ambient sky glow when fireworks detonate
    if (lightIntensity > 0.015) {
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.horizonY * 0.42,
        10,
        this.width * 0.5,
        this.horizonY * 0.55,
        Math.max(this.width, this.horizonY) * 0.85
      );
      const a = Math.min(0.46, lightIntensity * 0.38);
      grad.addColorStop(0, `rgba(${lightRGB[0]}, ${lightRGB[1]}, ${lightRGB[2]}, ${a})`);
      grad.addColorStop(0.55, `rgba(${lightRGB[0]}, ${lightRGB[1]}, ${lightRGB[2]}, ${a * 0.38})`);
      grad.addColorStop(1, `rgba(${lightRGB[0]}, ${lightRGB[1]}, ${lightRGB[2]}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.horizonY);
    }

    // Playful red/blue Etivac siren haze flash
    if (sirenTint && sirenTint.alpha > 0.01) {
      ctx.fillStyle = `rgba(${sirenTint.r}, ${sirenTint.g}, ${sirenTint.b}, ${sirenTint.alpha})`;
      ctx.fillRect(0, 0, this.width, this.horizonY);
    }

    // Twinkling stars
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const twinkle = 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(timeSec * st.speed + st.phase));
      ctx.globalAlpha = twinkle * (lightIntensity > 0.5 ? 0.45 : 0.92);
      ctx.fillStyle = st.hue;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sodium streetlamp volumetric cone (supports Manila brownout click-flicker!)
    const lp = this.lampPos;
    const lampDim = this.lampFlickerTimer > 0
      ? (Math.sin(timeSec * 46) > 0.15 ? 0.18 : 0.92)
      : 1;
    const cone = ctx.createRadialGradient(lp.x, lp.y, 2, lp.x, lp.y + 42, 118);
    cone.addColorStop(0, `rgba(255, 240, 190, ${0.95 * lampDim})`);
    cone.addColorStop(0.14, `rgba(255, 192, 92, ${0.32 * lampDim})`);
    cone.addColorStop(1, 'rgba(255, 170, 70, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(lp.x, lp.y + 18, 118, 0, Math.PI * 2);
    ctx.fill();

    // Lamp bulb dot
    ctx.fillStyle = lampDim > 0.5 ? '#fff5cf' : '#5e4b2b';
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Reactive startled neighborhood windows + Marites peeking silhouette!
    if (this.windowAlertTimer > 0 || this.maritesTimer > 0) {
      const wFade = Math.min(1, Math.max(this.windowAlertTimer, this.maritesTimer) * 0.8);
      for (const win of this.reactiveWindows) {
        ctx.save();
        ctx.globalAlpha = wFade * 0.88;
        ctx.fillStyle = win.isMarites ? '#ffbe6b' : '#ffcf7d';
        ctx.fillRect(win.x, win.y, win.w, win.h);
        if (win.isMarites && this.maritesTimer > 0) {
          // Iconic Marites silhouette peeking with curler/bun + tiny glowing phone!
          const mx = win.x + win.w * 0.52;
          const my = win.y + win.h * 0.62;
          ctx.fillStyle = '#24140d';
          // Head & hair bun
          ctx.beginPath();
          ctx.arc(mx, my - 4, win.w * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(mx + win.w * 0.2, my - 9, win.w * 0.11, 0, Math.PI * 2);
          ctx.fill();
          // Shoulders
          ctx.beginPath();
          ctx.ellipse(mx, win.y + win.h + 2, win.w * 0.36, win.h * 0.36, 0, Math.PI, 0);
          ctx.fill();
          // Tiny phone screen glow
          ctx.fillStyle = '#dff6ff';
          ctx.fillRect(mx - win.w * 0.28, my + 1, 4, 5);
        }
        ctx.restore();
      }
    }

    // Startled roof cat darting across left yero ridge on heavy blasts!
    if (this.catTimer > 0) {
      const prog = 1 - this.catTimer / 1.9;
      const sx = this.h1W * (0.1 + prog * 0.72);
      const peakX = this.h1W * 0.56;
      const sy = sx < peakX
        ? this.h1Top + 14 - (sx / Math.max(1, peakX)) * 30
        : this.h1Top - 16 + ((sx - peakX) / Math.max(1, this.h1W - peakX)) * 28;
      const hop = Math.abs(Math.sin(prog * Math.PI * 5)) * 10;
      ctx.save();
      ctx.translate(sx, sy - hop - 4);
      ctx.fillStyle = '#090b16';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(7, -3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      // Pointy ears & arched tail
      ctx.beginPath();
      ctx.moveTo(5, -6); ctx.lineTo(6, -10); ctx.lineTo(8, -6);
      ctx.moveTo(8, -6); ctx.lineTo(10, -10); ctx.lineTo(10, -5);
      ctx.fill();
      ctx.strokeStyle = '#090b16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.quadraticCurveTo(-12, -10, -8, -13);
      ctx.stroke();
      ctx.restore();
    }

    // Distant parked car hazard blinkers during car alarm gag
    if (this.carAlarmTimer > 0 && Math.floor(timeSec * 6.5) % 2 === 0) {
      const s = this.houseScale;
      const cx = this.carPos.x;
      const cy = this.carPos.y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const ox of [-23 * s, 23 * s]) {
        const g = ctx.createRadialGradient(cx + ox, cy - 2 * s, 1, cx + ox, cy - 2 * s, 22 * s);
        g.addColorStop(0, 'rgba(255, 196, 48, 0.95)');
        g.addColorStop(1, 'rgba(255, 120, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + ox, cy - 2 * s, 22 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Low street Barangay Tanod patrol light wash (only on spam alert!)
    if (this.tanodTimer > 0) {
      const isBlue = Math.floor(timeSec * 8) % 2 === 0;
      const g = ctx.createLinearGradient(0, this.horizonY - 90, 0, this.horizonY);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, isBlue ? 'rgba(40, 150, 255, 0.24)' : 'rgba(255, 42, 72, 0.24)');
      ctx.fillStyle = g;
      ctx.fillRect(0, this.horizonY - 90, this.width, 90);
    }

    // Sampayan clothesline with shockwave-whipping laundry silhouettes
    if (this.sampayan) {
      const sp = this.sampayan;
      const whip = this.laundryEnergy;
      ctx.strokeStyle = 'rgba(210, 215, 230, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sp.x1, sp.y1);
      ctx.quadraticCurveTo(
        (sp.x1 + sp.x2) * 0.5,
        (sp.y1 + sp.y2) * 0.5 + sp.sag + Math.sin(timeSec * 14) * whip * 5,
        sp.x2,
        sp.y2
      );
      ctx.stroke();

      const items = [
        { t: 0.22, w: 14, h: 18, color: '#2b243f' },
        { t: 0.48, w: 18, h: 24, color: '#242c47' },
        { t: 0.74, w: 12, h: 15, color: '#3a2439' },
      ];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const x = sp.x1 + (sp.x2 - sp.x1) * it.t;
        const y = sp.y1 + (sp.y2 - sp.y1) * it.t + Math.sin(it.t * Math.PI) * sp.sag * 0.5;
        const sway = Math.sin(timeSec * (1.9 + whip * 7.5) + i * 1.4) * (0.14 + whip * 0.62);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(sway);
        ctx.fillStyle = it.color;
        ctx.fillRect(-it.w * 0.5, 0, it.w, it.h);
        ctx.restore();
      }
    }

    // Blinking Christmas series lights
    for (let i = 0; i < this.seriesLights.length; i++) {
      const bulb = this.seriesLights[i];
      const on = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 3.4 + bulb.phase));
      ctx.globalAlpha = on * 0.42;
      ctx.fillStyle = bulb.color;
      ctx.beginPath();
      ctx.arc(bulb.x, bulb.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = on;
      ctx.beginPath();
      ctx.arc(bulb.x, bulb.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Glowing Filipino star parols (spin faster with shimmer when clicked!)
    for (let i = 0; i < this.parols.length; i++) {
      const parol = this.parols[i];
      const boost = this.parolBoosts[i] || 0;
      const sway = Math.sin(timeSec * (1.3 + boost * 8) + parol.phase) * (0.08 + boost * 0.45);
      this._drawParol(ctx, parol.x, parol.y, parol.r * (1 + boost * 0.12), sway, parol.accent, parol.core, timeSec + parol.phase);
    }

    // Real-time colored specular rim-light reflections on corrugated yero roofs!
    if (lightIntensity > 0.03 || (sirenTint && sirenTint.alpha > 0.02)) {
      const rr = sirenTint && sirenTint.alpha > 0.05 ? sirenTint.r : lightRGB[0];
      const rg = sirenTint && sirenTint.alpha > 0.05 ? sirenTint.g : lightRGB[1];
      const rb = sirenTint && sirenTint.alpha > 0.05 ? sirenTint.b : lightRGB[2];
      const alpha = Math.min(0.85, lightIntensity * 0.9 + (sirenTint ? sirenTint.alpha * 1.8 : 0));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${alpha})`;
      ctx.lineWidth = 3.2;
      for (const edge of this.roofEdges) {
        ctx.beginPath();
        ctx.moveTo(edge.x1, edge.y1);
        ctx.lineTo(edge.x2, edge.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawParol(ctx, x, y, r, sway, accent, core, t) {
    const pulse = 0.72 + 0.28 * Math.sin(t * 2.6);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    // Outer halo
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
    halo.addColorStop(0, `rgba(255, 224, 130, ${0.42 * pulse})`);
    halo.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Tassels
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.72);
    ctx.lineTo(-r * 0.52, r * 1.32);
    ctx.moveTo(r * 0.45, r * 0.72);
    ctx.lineTo(r * 0.52, r * 1.32);
    ctx.stroke();

    // Outer bamboo ring
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();

    // 5-point Philippine parol star
    ctx.fillStyle = core;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing inner bulb
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24 * (0.9 + 0.14 * pulse), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
