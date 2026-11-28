/* =====================================================================
   MAIN · datos de la invitación, tarjetas, cuenta regresiva, música y fondo
   ===================================================================== */

/* ====== DATOS FÁCILES DE CAMBIAR ====== */
// Número de WhatsApp para confirmar: código de país + número, sin "+", espacios ni guiones.
const WHATSAPP_NUMERO = '573006208975';
const WHATSAPP_MENSAJE = 'Hola, confirmo mi asistencia a los XV de Anny Sofía';
// Fecha y hora de la fiesta (-05:00 = hora de Colombia). Cambia también los textos del HTML.
const FECHA_EVENTO = '2026-12-29T20:00:00-05:00';
// La canción está en index.html: <audio id="audio" src="assets/cancion.mp3">

/* ====== TARJETA ACUARELA ======
   Un solo contenedor con toda la invitación: nubes arriba, enredaderas con flores a los
   lados y la escena (colinas, torre y suelo) abajo. Cambia la semilla para otro marco. */
TarjetaAcuarela.crearTarjeta(document.querySelector('.tarjeta'), { escena: true, semilla: 1515 });

/* ====== CONFIRMAR POR WHATSAPP ====== */
document.getElementById('btnWhatsapp').href =
  'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(WHATSAPP_MENSAJE);

/* ====== CUENTA REGRESIVA ======
   Solo cambia el texto: el lienzo de la tarjeta no se toca. */
(function () {
  const evento = new Date(FECHA_EVENTO).getTime();
  const pad = n => String(n).padStart(2, '0');
  const [d, h, m, s] = ['d', 'h', 'm', 's'].map(id => document.getElementById(id));
  function tick() {
    const t = Math.max(0, evento - Date.now());
    d.textContent = pad(Math.floor(t / 864e5));
    h.textContent = pad(Math.floor(t / 36e5) % 24);
    m.textContent = pad(Math.floor(t / 6e4) % 60);
    s.textContent = pad(Math.floor(t / 1e3) % 60);
  }
  tick(); setInterval(tick, 1000);
})();

/* ====== AGREGAR AL CALENDARIO ======
   En iPhone, iPad y Mac abre el .ics (Calendario de Apple); en los demás, Google Calendar. */
(function () {
  const inicio = new Date(FECHA_EVENTO);
  const fin = new Date(inicio.getTime() + 6 * 36e5);                  // 6 horas de fiesta
  const utc = f => f.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const gcal = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Mis XV años · Anny Sofía',
    dates: utc(inicio) + '/' + utc(fin),
    ctz: 'America/Bogota',
    location: 'Centro Recreacional Oasis Park, barrio El Recreo, María La Baja',
    details: 'Detrás del estadio de béisbol.\nVestimenta: formal elegante.\nRegalos: lluvia de sobres.'
  });
  const esApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const btnCal = document.getElementById('btnCalendario');
  if (!esApple) {
    btnCal.href = 'https://calendar.google.com/calendar/render?' + gcal;
    btnCal.target = '_blank';
    btnCal.rel = 'noopener';
  }
})();

/* ====== MÚSICA ======
   Se intenta de inmediato; si el navegador lo bloquea (Chrome/Safari exigen un toque),
   empieza con el primer toque en cualquier parte. */
(function () {
  const audio = document.getElementById('audio');
  const musicaBtn = document.getElementById('musica');
  audio.volume = 0.7;
  audio.play().then(() => musicaBtn.classList.add('visible')).catch(() => {
    const arrancar = () => { audio.play().catch(() => {}); };
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
      document.addEventListener(ev, arrancar, { once: true, capture: true }));
  });
  musicaBtn.addEventListener('click', () => {
    audio.paused ? audio.play().catch(() => {}) : audio.pause();
  });
  audio.addEventListener('play', () => musicaBtn.setAttribute('aria-pressed', 'true'));
  audio.addEventListener('pause', () => musicaBtn.setAttribute('aria-pressed', 'false'));
})();

// ====== FONDO: noche de linternas sobre el lago, castillo y la barca ======
// La barca cruza de izquierda a derecha sincronizada con la canción:
// entra cuando empieza y sale por la derecha cuando termina (3:37).
(function () {
  const caja = document.getElementById('cielo');
  const canvas = document.getElementById('lienzoCielo');
  const ctx = canvas.getContext('2d');
  const cancion = document.getElementById('audio');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    width: 0, height: 0, dpr: 1, time: 0,
    mouse: { x: 0, y: 0, targetX: 0, targetY: 0 },
    horizonY: 0, lanterns: [], stars: [], tamLinterna: 1
  };
  const PALETTE = {
    skyTop: '#1b1d45', skyMid: '#31326f', skyHorizon: '#635c9c',
    waterTop: '#3e3d75', waterMid: '#242552', waterDeep: '#121330',
    castleSilhouette: '#1f2047',
    woodDark: '#2c131b', woodMid: '#4a212a', woodHighlight: '#7a3b42'
  };
  const rrect = (x, y, w, h, r) => {
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  };

  class Lantern {
    constructor(x, y, z) {
      this.z = z;
      this.x = x; this.y = y;
      this.baseWidth = (6 + this.z * 22) * state.tamLinterna;   // más pequeñas en celular
      this.baseHeight = this.baseWidth * 1.38;
      this.vy = -(0.12 + this.z * 0.45);
      this.vx = (Math.random() - 0.5) * 0.15 * this.z;
      this.swayPhase = Math.random() * Math.PI * 2;
      this.swaySpeed = 0.008 + Math.random() * 0.012;
      this.tilt = (Math.random() - 0.5) * 0.18;
      this.flickerPhase = Math.random() * Math.PI * 2;
      this.flickerSpeed = 0.05 + Math.random() * 0.08;
      this.hue = 24 + Math.random() * 16;
      this.alpha = Math.min(1, 0.35 + this.z * 0.75);
    }
    update(k) {
      this.swayPhase += this.swaySpeed * k;
      this.flickerPhase += this.flickerSpeed * k;
      this.y += this.vy * k;
      this.x += (this.vx + Math.sin(this.swayPhase) * 0.15 * this.z) * k;
      if (this.y < -60) {                                  // se recicla desde el horizonte
        this.y = state.horizonY - Math.random() * 40;
        this.x = Math.random() * state.width;
      }
    }
    draw(px, py, isReflection) {
      const x = this.x + px * this.z * 35;
      let y = this.y + py * this.z * 20;
      if (isReflection) {
        const d = state.horizonY - y;
        if (d < 0) return;
        y = state.horizonY + d * 0.85;
        if (y > state.height + 40) return;
        const wave = Math.sin(y * 0.08 + state.time * 2.5 + this.swayPhase) * (3 + d * 0.03);
        this.body(x + wave, y, true);
      } else {
        this.body(x, y, false);
      }
    }
    body(x, y, isReflection) {
      const flicker = 0.92 + Math.sin(this.flickerPhase) * 0.08;
      const w = this.baseWidth;
      const h = this.baseHeight * (isReflection ? 1.35 : 1);
      const alpha = this.alpha * (isReflection ? 0.28 : 1);
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(x, y);
      if (!isReflection) ctx.rotate(this.tilt + Math.sin(this.swayPhase) * 0.05);
      else ctx.scale(1, -0.75);

      const glowRadius = w * (1.8 + (1 - this.z) * 1.4) * flicker;
      const glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, glowRadius);
      glow.addColorStop(0, `hsla(${this.hue + 10},100%,75%,${alpha * 0.55})`);
      glow.addColorStop(0.45, `hsla(${this.hue},95%,55%,${alpha * 0.22})`);
      glow.addColorStop(1, `hsla(${this.hue - 5},90%,45%,0)`);
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, glowRadius, 0, Math.PI * 2); ctx.fill();

      if (this.z < 0.35 && !isReflection) {                // lejanas: bokeh suave
        ctx.fillStyle = `hsla(${this.hue + 8},100%,72%,${alpha * 0.75})`;
        ctx.beginPath(); ctx.ellipse(0, 0, w * 0.55, h * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return;
      }
      const bg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      bg.addColorStop(0, `hsla(${this.hue - 4},92%,52%,${alpha})`);
      bg.addColorStop(0.45, `hsla(${this.hue + 6},98%,64%,${alpha})`);
      bg.addColorStop(0.85, `hsla(${this.hue + 14},100%,82%,${alpha})`);
      bg.addColorStop(1, `hsla(${this.hue + 18},100%,92%,${alpha})`);
      ctx.fillStyle = bg;
      const topW = w * 0.46, botW = w * 0.38;
      ctx.beginPath();
      ctx.moveTo(-topW, -h / 2);
      ctx.quadraticCurveTo(-w * 0.54, 0, -botW, h / 2);
      ctx.lineTo(botW, h / 2);
      ctx.quadraticCurveTo(w * 0.54, 0, topW, -h / 2);
      ctx.closePath(); ctx.fill();

      const core = ctx.createRadialGradient(0, h * 0.22, 0, 0, h * 0.15, w * 0.45);
      core.addColorStop(0, `rgba(255,252,230,${alpha * 0.95})`);
      core.addColorStop(0.6, `rgba(255,210,110,${alpha * 0.5})`);
      core.addColorStop(1, 'rgba(255,160,50,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(0, h * 0.18, w * 0.45, 0, Math.PI * 2); ctx.fill();

      if (this.z > 0.65 && !isReflection) {
        ctx.strokeStyle = `rgba(90,35,15,${alpha * 0.45})`; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-topW, -h / 2); ctx.lineTo(topW, -h / 2);
        ctx.moveTo(-botW, h / 2); ctx.lineTo(botW, h / 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  let ultimoW = 0, ultimoH = 0;
  function resize() {
    state.width = caja.clientWidth;
    state.height = caja.clientHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    ultimoW = state.width; ultimoH = state.height;
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    state.horizonY = state.height * 0.64;
    state.tamLinterna = Math.min(1, Math.max(0.55, state.width / 900));
    initStars();
    initLanterns();
  }
  function initStars() {
    state.stars = [];
    const n = Math.floor(state.width * state.horizonY / 14000);
    for (let i = 0; i < n; i++) state.stars.push({
      x: Math.random() * state.width, y: Math.random() * state.horizonY * 0.8,
      r: Math.random() * 1.2 + 0.3, phase: Math.random() * Math.PI * 2
    });
  }
  function initLanterns() {
    state.lanterns = [];
    // menos linternas en celular para que vaya fluido
    const n = Math.min(180, Math.max(55, Math.floor(state.width / 6.5)));
    for (let i = 0; i < n; i++) {
      const z = Math.pow(Math.random(), 1.7) * 0.88 + 0.12;
      let x = Math.random() * state.width;
      if (Math.random() > 0.4) x = state.width * (0.2 + Math.random() * 0.78);
      state.lanterns.push(new Lantern(x, Math.random() * state.horizonY * 0.96, z));
    }
    state.lanterns.sort((a, b) => a.z - b.z);
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, state.horizonY);
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = g; ctx.fillRect(0, 0, state.width, state.horizonY + 2);
    for (const s of state.stars) {
      ctx.fillStyle = `rgba(235,240,255,${0.25 + Math.sin(state.time * 1.5 + s.phase) * 0.2})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    const glow = ctx.createRadialGradient(state.width * 0.58, state.horizonY * 0.45, 20,
                                          state.width * 0.55, state.horizonY * 0.5, state.width * 0.65);
    glow.addColorStop(0, 'rgba(255,185,95,0.14)'); glow.addColorStop(0.6, 'rgba(180,130,190,0.08)'); glow.addColorStop(1, 'rgba(49,50,111,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, state.width, state.horizonY);
  }

  function drawMountainsAndMist(px) {
    const W = state.width, H = state.height, hy = state.horizonY;
    ctx.fillStyle = 'rgba(65,62,122,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, hy); ctx.lineTo(0, hy - H * 0.08);
    ctx.quadraticCurveTo(W * 0.22 + px * 5, hy - H * 0.14, W * 0.45 + px * 5, hy - H * 0.06);
    ctx.quadraticCurveTo(W * 0.65 + px * 5, hy - H * 0.12, W, hy - H * 0.05);
    ctx.lineTo(W, hy); ctx.closePath(); ctx.fill();
    const mist = ctx.createLinearGradient(0, hy - 55, 0, hy + 15);
    mist.addColorStop(0, 'rgba(135,128,196,0)'); mist.addColorStop(0.65, 'rgba(155,146,212,0.34)'); mist.addColorStop(1, 'rgba(115,108,175,0.05)');
    ctx.fillStyle = mist; ctx.fillRect(0, hy - 55, W, 70);
  }

  function drawCastleAndShip(px) {
    const W = state.width, hy = state.horizonY;
    const scale = Math.min(W, state.height) / 750;
    const bx = W * 0.88 + px * 10;
    drawDistantShip(W * 0.53 + px * 8, hy + 2, Math.max(0.55, scale * 0.72));

    ctx.fillStyle = PALETTE.castleSilhouette;
    ctx.beginPath();
    ctx.moveTo(W * 0.58 + px * 10, hy + 2);
    ctx.quadraticCurveTo(W * 0.72 + px * 10, hy - 15 * scale, W * 0.79 + px * 10, hy - 110 * scale);
    ctx.quadraticCurveTo(W * 0.86 + px * 10, hy - 210 * scale, W + 30, hy - 240 * scale);
    ctx.lineTo(W + 30, hy + 2); ctx.closePath(); ctx.fill();

    const towers = [
      { dx: -105, dy: -115, w: 18, h: 65, spire: 38 },
      { dx: -78, dy: -165, w: 22, h: 95, spire: 55 },
      { dx: -45, dy: -210, w: 26, h: 120, spire: 70 },
      { dx: -10, dy: -255, w: 30, h: 145, spire: 95 },
      { dx: 25, dy: -200, w: 24, h: 110, spire: 60 }
    ];
    for (const t of towers) {
      const tx = bx + t.dx * scale, ty = hy + t.dy * scale, tw = t.w * scale, th = t.h * scale, ts = t.spire * scale;
      ctx.fillStyle = PALETTE.castleSilhouette;
      ctx.fillRect(tx - tw / 2, ty, tw, th);
      ctx.fillRect(tx - tw * 0.6, ty - 4 * scale, tw * 1.2, 6 * scale);
      ctx.beginPath();
      ctx.moveTo(tx - tw * 0.58, ty - 4 * scale); ctx.lineTo(tx, ty - ts); ctx.lineTo(tx + tw * 0.58, ty - 4 * scale);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,110,0.85)';
      ctx.fillRect(tx - tw * 0.18, ty + th * 0.18, 2.2 * scale, 4.5 * scale);
      ctx.fillRect(tx + tw * 0.1, ty + th * 0.18, 2.2 * scale, 4.5 * scale);
      if (t.h > 100) ctx.fillRect(tx - tw * 0.08, ty + th * 0.42, 2.5 * scale, 5 * scale);
    }
    const lights = [[-140,-25],[-125,-38],[-110,-22],[-95,-52],[-85,-35],[-72,-68],[-60,-45],[-50,-82],
                    [-35,-60],[-25,-95],[-15,-40],[-5,-75],[10,-55],[20,-85],[-165,-14],[-152,-18]];
    lights.forEach(([lx, ly], i) => {
      const wx = bx + lx * scale, wy = hy + ly * scale, pulse = 0.7 + Math.sin(state.time * 2 + i) * 0.25;
      const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, 7 * scale);
      g.addColorStop(0, `rgba(255,210,120,${0.65 * pulse})`); g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(wx, wy, 7 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,235,175,${0.9 * pulse})`;
      ctx.fillRect(wx - 1.2 * scale, wy - 1.2 * scale, 2.4 * scale, 2.4 * scale);
    });
    // faro del muelle
    const lx = W * 0.88 + px * 12, ly = hy + 2;
    ctx.fillStyle = '#3c3b6e';
    ctx.beginPath();
    ctx.moveTo(lx - 7 * scale, ly); ctx.lineTo(lx - 4.5 * scale, ly - 46 * scale);
    ctx.lineTo(lx + 4.5 * scale, ly - 46 * scale); ctx.lineTo(lx + 7 * scale, ly);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.castleSilhouette;
    ctx.fillRect(lx - 5.5 * scale, ly - 54 * scale, 11 * scale, 8 * scale);
    ctx.beginPath();
    ctx.moveTo(lx - 6.5 * scale, ly - 54 * scale); ctx.lineTo(lx, ly - 62 * scale); ctx.lineTo(lx + 6.5 * scale, ly - 54 * scale);
    ctx.fill();
    const lh = ctx.createRadialGradient(lx, ly - 50 * scale, 1, lx, ly - 50 * scale, 24 * scale);
    lh.addColorStop(0, 'rgba(255,245,200,0.95)'); lh.addColorStop(0.4, 'rgba(255,195,95,0.45)'); lh.addColorStop(1, 'rgba(255,180,70,0)');
    ctx.fillStyle = lh; ctx.beginPath(); ctx.arc(lx, ly - 50 * scale, 24 * scale, 0, Math.PI * 2); ctx.fill();
  }

  function drawDistantShip(x, y, s) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = ctx.strokeStyle = 'rgba(42,43,88,0.72)'; ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-36 * s, -6 * s); ctx.quadraticCurveTo(0, 2 * s, 38 * s, -10 * s);
    ctx.lineTo(30 * s, 2 * s); ctx.lineTo(-28 * s, 2 * s); ctx.closePath(); ctx.fill();
    [-14, 4, 20].forEach((mx, i) => {
      const mh = (i === 1 ? 46 : 38) * s;
      ctx.beginPath(); ctx.moveTo(mx * s, -4 * s); ctx.lineTo(mx * s, -mh); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo((mx - 10) * s, -mh * 0.75); ctx.lineTo((mx + 10) * s, -mh * 0.75);
      ctx.moveTo((mx - 8) * s, -mh * 0.48); ctx.lineTo((mx + 8) * s, -mh * 0.48);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawWater(px, py) {
    const W = state.width, hy = state.horizonY, wh = state.height - hy;
    const g = ctx.createLinearGradient(0, hy, 0, state.height);
    g.addColorStop(0, PALETTE.waterTop); g.addColorStop(0.35, PALETTE.waterMid); g.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = g; ctx.fillRect(0, hy, W, wh);
    ctx.fillStyle = 'rgba(175,165,225,0.25)'; ctx.fillRect(0, hy, W, 1.5);
    const cr = ctx.createRadialGradient(W * 0.88 + px * 10, hy + wh * 0.45, 10, W * 0.88 + px * 10, hy + wh * 0.45, W * 0.25);
    cr.addColorStop(0, 'rgba(255,165,110,0.22)'); cr.addColorStop(0.5, 'rgba(185,110,150,0.1)'); cr.addColorStop(1, 'rgba(36,37,82,0)');
    ctx.fillStyle = cr; ctx.fillRect(W * 0.5, hy, W * 0.5, wh);
    for (const l of state.lanterns) l.draw(px, py, true);
  }

  // posición de la barca según el avance de la canción (0 = entra por la izquierda, 1 = sale por la derecha)
  function avanceCancion() {
    const dur = cancion.duration;
    if (!dur || !isFinite(dur)) return 0;
    return Math.min(1, Math.max(0, cancion.currentTime / dur));
  }

  function drawBoat(px, py) {
    const bobY = Math.sin(state.time * 1.4) * 3.5;
    const rock = Math.sin(state.time * 1.1) * 0.012;
    const s = Math.min(state.width / 760, state.height / 540, 1.35);
    const mitad = 290 * s;                                 // media longitud de la barca en pantalla
    const cx = -mitad + (state.width + mitad * 2) * avanceCancion();
    const cy = state.horizonY + (state.height - state.horizonY) * 0.44 + bobY + py * 12;
    if (cx < -mitad - 5 || cx > state.width + mitad + 5) return;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rock); ctx.scale(s, s);
    drawBoatRipples();
    const pg = ctx.createRadialGradient(265, 18, 2, 265, 25, 55);
    pg.addColorStop(0, 'rgba(255,210,110,0.45)'); pg.addColorStop(1, 'rgba(255,160,50,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(265, 22, 55, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.moveTo(-245, -45); ctx.quadraticCurveTo(0, 8, 235, -35); ctx.lineTo(220, 15); ctx.lineTo(-220, 15);
    ctx.closePath(); ctx.fill();
    const flicker = 0.94 + Math.sin(state.time * 8) * 0.06;
    drawCouple(flicker);
    drawHull();
    drawRopeAndPascal();
    drawProwLantern(flicker);
    ctx.restore();
  }

  function drawBoatRipples() {
    ctx.fillStyle = 'rgba(10,11,28,0.65)';
    ctx.beginPath(); ctx.ellipse(-10, 26, 235, 11, 0, 0, Math.PI * 2); ctx.fill();
    // estela detrás de la barca (va hacia la derecha)
    ctx.strokeStyle = 'rgba(190,190,245,0.18)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-240 - i * 40, 24 + i * 3); ctx.lineTo(-320 - i * 70, 22 + i * 6); ctx.stroke();
    }
    const ws = (state.time * 0.6) % 1;
    ctx.strokeStyle = `rgba(175,175,235,${0.35 * (1 - ws)})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(160, 22, 85 + ws * 25, 6 + ws * 3, 0, -0.3, Math.PI + 0.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,190,245,0.28)';
    ctx.beginPath(); ctx.ellipse(185, 20, 62, 4.5, 0, -0.2, Math.PI + 0.2); ctx.stroke();
  }

  function drawHull() {
    const g = ctx.createLinearGradient(0, -40, 0, 32);
    g.addColorStop(0, PALETTE.woodHighlight); g.addColorStop(0.45, PALETTE.woodMid); g.addColorStop(1, PALETTE.woodDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-252, -108);
    ctx.bezierCurveTo(-278, -110, -280, -78, -255, -78);
    ctx.bezierCurveTo(-244, -78, -244, -92, -254, -92);
    ctx.moveTo(-252, -108);
    ctx.quadraticCurveTo(-235, -102, -238, -50);
    ctx.quadraticCurveTo(-238, 12, -135, 24);
    ctx.quadraticCurveTo(0, 34, 155, 22);
    ctx.quadraticCurveTo(232, 12, 245, -35);
    ctx.bezierCurveTo(252, -55, 275, -52, 272, -32);
    ctx.bezierCurveTo(270, -20, 256, -22, 258, -32);
    ctx.quadraticCurveTo(248, -58, 228, -38);
    ctx.quadraticCurveTo(185, -2, 0, 4);
    ctx.quadraticCurveTo(-185, -2, -230, -45);
    ctx.quadraticCurveTo(-232, -85, -252, -108);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(-261, -93, 13, 0, Math.PI * 2); ctx.fill();
    const rim = ctx.createLinearGradient(-110, 0, 110, 0);
    rim.addColorStop(0, 'rgba(255,180,90,0)'); rim.addColorStop(0.5, 'rgba(255,200,110,0.55)'); rim.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.strokeStyle = rim; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-160, -10); ctx.quadraticCurveTo(-120, -2, 0, 4); ctx.quadraticCurveTo(120, -2, 160, -10); ctx.stroke();
    ctx.strokeStyle = 'rgba(25,10,15,0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-215, -18); ctx.quadraticCurveTo(0, 18, 215, -14); ctx.stroke();
  }

  function drawCouple(flicker) {
    ctx.save();
    const cg = ctx.createRadialGradient(-8, -6, 2, -8, -14, 72 * flicker);
    cg.addColorStop(0, 'rgba(255,250,210,0.95)'); cg.addColorStop(0.3, 'rgba(255,195,85,0.55)');
    cg.addColorStop(0.7, 'rgba(255,145,45,0.18)'); cg.addColorStop(1, 'rgba(255,130,40,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(-8, -14, 72 * flicker, 0, Math.PI * 2); ctx.fill();

    // él (izquierda)
    ctx.save(); ctx.translate(-56, -24);
    ctx.fillStyle = '#1b3148';
    ctx.beginPath(); ctx.moveTo(-24, 26); ctx.quadraticCurveTo(-30, -8, -6, -22); ctx.quadraticCurveTo(14, -22, 22, -4); ctx.lineTo(14, 26); ctx.closePath(); ctx.fill();
    const sl = ctx.createLinearGradient(0, -10, 38, 22);
    sl.addColorStop(0, '#9aa8c7'); sl.addColorStop(0.55, '#ede6dc'); sl.addColorStop(1, '#ffdfa8');
    ctx.fillStyle = sl;
    ctx.beginPath(); ctx.moveTo(4, -12); ctx.quadraticCurveTo(22, -2, 42, 18); ctx.lineTo(34, 24); ctx.quadraticCurveTo(10, 14, -4, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b496'; ctx.beginPath(); ctx.arc(14, -27, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.65)'; ctx.beginPath(); ctx.arc(18, -26, 8, -0.8, 1.2); ctx.fill();
    ctx.fillStyle = '#291b18';
    ctx.beginPath(); ctx.arc(11, -30, 12.5, Math.PI * 0.72, Math.PI * 2.12);
    ctx.quadraticCurveTo(23, -34, 26, -29); ctx.quadraticCurveTo(17, -28, 10, -22); ctx.quadraticCurveTo(4, -18, 2, -24);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // ella (derecha) con cabello dorado y flores
    ctx.save(); ctx.translate(32, -20);
    const dr = ctx.createLinearGradient(-22, -10, 35, 22);
    dr.addColorStop(0, '#d89ec8'); dr.addColorStop(0.5, '#7e4e85'); dr.addColorStop(1, '#4b2d59');
    ctx.fillStyle = dr;
    ctx.beginPath(); ctx.moveTo(-18, 22); ctx.quadraticCurveTo(-12, -12, 4, -16); ctx.quadraticCurveTo(24, -12, 65, 16); ctx.lineTo(55, 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5c7a3';
    ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(-34, 14); ctx.lineTo(-28, 20); ctx.lineTo(6, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7cba8'; ctx.beginPath(); ctx.arc(-4, -24, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,232,165,0.75)'; ctx.beginPath(); ctx.arc(-8, -23, 7.5, 1.8, 4.2); ctx.fill();
    const hg = ctx.createLinearGradient(-15, -35, 45, 15);
    hg.addColorStop(0, '#ffe484'); hg.addColorStop(0.45, '#e8b648'); hg.addColorStop(1, '#b88228');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(-2, -26, 12, Math.PI * 0.9, Math.PI * 2.35);
    ctx.quadraticCurveTo(16, -22, 26, -6); ctx.quadraticCurveTo(42, 4, 62, 14); ctx.quadraticCurveTo(40, 20, 14, 6); ctx.quadraticCurveTo(2, -12, -12, -22);
    ctx.closePath(); ctx.fill();
    [[6, -24, '#ff85a2'], [16, -14, '#a2d2ff'], [28, -3, '#cdb4db'], [42, 6, '#ffafcc']].forEach(([fx, fy, c]) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    ctx.fillStyle = '#fff5cc'; ctx.beginPath(); rrect(-16, -12, 16, 14, 3); ctx.fill();
    ctx.restore();
  }

  function drawRopeAndPascal() {
    ctx.save(); ctx.translate(185, -14);
    ctx.fillStyle = '#3c3b54'; ctx.strokeStyle = '#68668a'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, -i * 3.5, 22 - i * 2, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.save(); ctx.translate(-2, -12);
    ctx.strokeStyle = '#4e9a51'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(7, -2, 4, 0, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#5cb85c'; ctx.beginPath(); ctx.ellipse(0, -5, 5.5, 7, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6fd16f'; ctx.beginPath(); ctx.arc(-3, -13, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-5, -14, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-5.5, -14.3, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.restore();
  }

  function drawProwLantern(flicker) {
    ctx.save(); ctx.translate(245, -36);
    ctx.strokeStyle = '#251822'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-4, -36); ctx.bezierCurveTo(-4, -52, 22, -52, 22, -34); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-10, -28, 6, 0, Math.PI * 1.6); ctx.stroke();
    const lx = 22, ly = -22 + Math.sin(state.time * 2.2) * 1.2;
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36 * flicker);
    g.addColorStop(0, 'rgba(255,240,175,0.9)'); g.addColorStop(0.4, 'rgba(255,180,70,0.4)'); g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 36 * flicker, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe599';
    ctx.beginPath(); ctx.moveTo(lx - 5, ly - 7); ctx.lineTo(lx + 5, ly - 7); ctx.lineTo(lx + 3.5, ly + 7); ctx.lineTo(lx - 3.5, ly + 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#251822';
    ctx.beginPath(); ctx.moveTo(lx - 7, ly - 7); ctx.lineTo(lx, ly - 13); ctx.lineTo(lx + 7, ly - 7); ctx.closePath(); ctx.fill();
    ctx.fillRect(lx - 4.5, ly + 7, 9, 2.5);
    ctx.restore();
  }

  function drawVignette() {
    const v = ctx.createRadialGradient(state.width * 0.5, state.height * 0.5, state.width * 0.32,
                                       state.width * 0.5, state.height * 0.5, Math.max(state.width, state.height) * 0.78);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,10,28,0.38)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, state.width, state.height);
  }

  let previo = 0;
  function frame(ts) {
    const k = previo ? Math.min(3, (ts - previo) / 16.67) : 1;   // movimiento igual a 30, 60 o 120 Hz
    previo = ts;
    state.time = ts / 1000;
    state.mouse.x += (state.mouse.targetX - state.mouse.x) * 0.05;
    state.mouse.y += (state.mouse.targetY - state.mouse.y) * 0.05;
    const px = state.mouse.x, py = state.mouse.y;
    drawSky();
    drawMountainsAndMist(px);
    drawCastleAndShip(px);
    for (const l of state.lanterns) l.update(k);
    drawWater(px, py);
    for (const l of state.lanterns) l.draw(px, py, false);
    drawBoat(px, py);
    drawVignette();
    if (!quieto) requestAnimationFrame(frame);
  }

  window.addEventListener('mousemove', e => {
    state.mouse.targetX = (e.clientX / state.width - 0.5) * 2;
    state.mouse.targetY = (e.clientY / state.height - 0.5) * 2;
  });
  let espera;
  window.addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      // en celular la barra del navegador cambia la altura al hacer scroll: solo reiniciamos si el cambio es real
      if (caja.clientWidth !== ultimoW || Math.abs(caja.clientHeight - ultimoH) > 120) {
        resize(); if (quieto) frame(performance.now());
      }
    }, 200);
  });

  resize();
  requestAnimationFrame(frame);
  // con "reducir movimiento": se repinta una vez por segundo para que la barca avance con la canción
  if (quieto) setInterval(() => frame(performance.now()), 1000);
})();
