/* =====================================================================
   TARJETA ACUARELA
   Nubes que ondulan, colinas, torre y suelo + marco de enredaderas con
   flores, mariposas y pétalos. Paralaje con el ratón o el giroscopio.

   Uso:
     TarjetaAcuarela.crearTarjeta(elemento, { escena: true, semilla: 7 });
     TarjetaAcuarela.encender();             // empieza a animar
     TarjetaAcuarela.activarMovimiento();    // llamar dentro de un toque (iPhone)

   Rendimiento:
   - un solo requestAnimationFrame para todas las tarjetas
   - una tarjeta alta se divide por dentro en tramos de ~1 pantalla (sin costuras)
   - solo se animan los tramos visibles (IntersectionObserver)
   - todo se pausa con la pestaña oculta (visibilitychange)
   - devicePixelRatio limitado a 2
   - las imágenes se cargan una vez y se comparten (WebP con respaldo a PNG)
   - tamaños recalculados con ResizeObserver
   ===================================================================== */
(function () {
  'use strict';

  // Rutas relativas a index.html (funciona en https://USUARIO.github.io/REPO/)
  const RUTA = 'assets/';

  /* ===== Capas de nubes (de atrás hacia adelante) =====
     profundidad: cuánto se mueve con el celular/ratón
     onda: cuánto "respira" la capa (px), vel: velocidad de la oscilación */
  const CAPAS = [
    { src: 'nubes/nube-capa1-fondo',  profundidad: .15, onda: 2.0, vel: .35, deriva: 4 },
    { src: 'nubes/nube-capa2-medio',  profundidad: .25, onda: 3.0, vel: .50, deriva: 7 },
    { src: 'nubes/nube-capa3-frente', profundidad: .35, onda: 4.0, vel: .65, deriva: 10 },
  ];
  /* ===== Escena de abajo: colinas, torre y suelo (de atrás hacia adelante) ===== */
  const COLINAS = { src: 'escena/escena-capa1-colinas', profundidad: .45, onda: .6, vel: .3, filas: [850, 1300] };
  const TORRE   = { src: 'escena/escena-capa2-torre',   profundidad: .70, onda: 0,  vel: .4, torre: true };
  const SUELO   = { src: 'escena/escena-capa3-suelo',   profundidad: 1.0, onda: 1.2, vel: .8, filas: [1040, 1376] };
  const ATLAS_SRC = 'flores/flores-atlas';
  /* ===== La chica (cuerpo y cabello por separado), camina hacia la torre ===== */
  const CHICA = {
    cuerpo: { src: 'chica/chica-capa1-cuerpo' }, cabello: { src: 'chica/chica-capa2-cabello' },
    profundidad: 1.05,
    alto: .37,        // alto de la figura respecto al alto de referencia (tarjeta 9:16)
    cintura: 230,     // fila (en la imagen) desde donde se mueve la falda
    nuca: 70,         // fila desde donde se mueve el cabello
  };
  /* Recorrido: aparece a la izquierda, camina hacia la torre (se aleja y se ve más pequeña),
     se queda un momento, se desvanece y vuelve a empezar. Tiempos en segundos.
     cx = centro horizontal (0 a 1), pies = altura de los pies (0 a 1 del alto de referencia). */
  const CAMINO = {
    desde: { cx: .30, pies: .965, esc: 1 },
    hasta: { cx: .56, pies: .915, esc: .7 },
    quieta: { cx: .40, pies: .965, esc: 1 },   // con movimiento reducido
    aparece: 1, camina: 420, espera: 20, desvanece: 3,   // 7 minutos para llegar: casi no se nota
  };

  // ventanas de la torre (en píxeles de la imagen original 768×1376) para la luz que titila
  const VENTANAS = [[600, 702, 34], [625, 812, 16], [572, 866, 16], [624, 934, 16], [672, 872, 14]];
  const MOV_X = 28, MOV_Y = 12;   // desplazamiento máximo por paralaje (px)
  const SOBRANTE = 1.45;          // la nube es más ancha que la tarjeta para que no se vean los bordes
  const FRANJA = 4;               // ancho de las franjas que ondulan (px de pantalla)
  const BASE = 420;               // ancho de diseño de la tarjeta
  const PROPORCION = 16 / 9;      // alto de referencia = ancho × 16/9
  const MARCO_PROF = { atras: .55, frente: .8, mariposa: 1.1, petalo: 1.3 };
  const PAD = 16;                 // margen de la caché del marco (cubre el paralaje del marco)
  const REPINTA_MARCO = 1 / 12;   // la brisa es lenta: hojas y flores se repintan ~12 veces/s
  const TORRE_CAJA = [440, 400, 300, 790];   // recorte de la torre dentro de su imagen 768×1376
  let dprMax = 2;                 // baja a 1.5 o 1 si el equipo no da abasto

  // Coordenadas del atlas [x, y, ancho, alto] (copia de assets/flores/flores-atlas.json)
  const ATLAS = {"rama":[[0,0,110,177],[112,0,122,175],[447,0,110,166],[768,0,90,139],[776,179,94,122],[0,317,79,117],[198,317,85,114],[351,543,58,89]],"mimosa":[[236,0,131,168],[0,179,107,136],[380,179,111,130],[599,179,87,126],[285,317,96,113]],"zarcillo":[[369,0,76,168],[692,0,74,140],[100,543,65,95]],"boton_tallo":[[559,0,131,162],[688,179,86,123]],"mariposa":[[860,0,143,136],[109,179,140,135],[383,317,115,111],[167,543,86,89],[411,543,83,87],[650,543,80,84],[732,543,83,84]],"violeta":[[251,179,127,130],[500,317,107,110],[609,317,108,109],[719,317,109,109],[0,436,108,105],[213,436,107,104],[322,436,98,102],[590,436,97,100],[761,436,97,96],[0,543,98,95],[563,543,85,84],[0,640,85,82],[87,640,83,81]],"hoja":[[493,179,104,129],[110,436,101,104],[422,436,61,102],[689,436,70,99],[496,543,65,86],[262,640,59,79],[323,640,81,76],[632,640,75,65]],"margarita":[[872,179,118,117],[81,317,115,114],[485,436,103,102],[860,436,100,95]],"margarita_lila":[[830,317,89,106]],"rosa":[[255,543,94,89],[817,543,88,84],[907,543,89,84],[172,640,88,81]],"boton":[[406,640,81,74],[489,640,74,67]],"petalo_lila":[[565,640,65,66],[709,640,62,64],[773,640,56,61],[831,640,53,60],[931,640,66,59],[209,724,63,52]],"petalo_oro":[[886,640,43,59],[0,724,61,56],[63,724,49,54],[114,724,38,53],[154,724,53,53],[274,724,47,49],[323,724,45,46]]};

  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===================== IMÁGENES COMPARTIDAS ===================== */
  const imagenes = {};
  function cargarImagen(nombre) {
    return new Promise(ok => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => ok(img);
      img.onerror = () => {                       // sin WebP: respaldo al PNG
        if (img.src.endsWith('.webp')) img.src = RUTA + nombre + '.png';
        else ok(null);
      };
      img.src = RUTA + nombre + '.webp';
      imagenes[nombre] = img;
    });
  }
  /* Versiones ya escaladas al tamaño de pantalla (una por capa y tamaño, compartidas
     entre tarjetas): así cada franja que ondula es una copia casi 1:1, mucho más barata. */
  const escaladas = new Map();
  function escalada(img, sx, sy, sw, sh, dw, dh, fundido) {
    const clave = img.src + '|' + sx + ',' + sy + ',' + sw + ',' + sh + '|' + dw + 'x' + dh + '|' + (fundido || 0);
    let c = escaladas.get(clave);
    if (!c) {
      c = document.createElement('canvas');
      c.width = dw; c.height = dh;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      if (fundido) {                       // borde de arriba difuminado, como acuarela
        const d = g.createLinearGradient(0, 0, 0, dh * fundido);
        d.addColorStop(0, 'rgba(0,0,0,1)');
        d.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = d; g.fillRect(0, 0, dw, dh * fundido);
      }
      if (escaladas.size > 16) escaladas.delete(escaladas.keys().next().value);   // tamaños viejos
      escaladas.set(clave, c);
    }
    return c;
  }
  // brillo de las ventanas: un degradado radial dibujado una sola vez
  let luzVentana = null;
  function brilloVentana() {
    if (!luzVentana) {
      luzVentana = document.createElement('canvas');
      luzVentana.width = luzVentana.height = 72;
      const g = luzVentana.getContext('2d');
      const d = g.createRadialGradient(36, 36, 0, 36, 36, 72 * 1.8 / 4);
      d.addColorStop(0, 'rgba(255,190,80,1)');
      d.addColorStop(1, 'rgba(255,190,80,0)');
      g.fillStyle = d; g.fillRect(0, 0, 72, 72);
    }
    return luzVentana;
  }
  // sombra suave a los pies de la chica
  let sombraPies = null;
  function sombra() {
    if (!sombraPies) {
      sombraPies = document.createElement('canvas');
      sombraPies.width = sombraPies.height = 64;
      const g = sombraPies.getContext('2d');
      const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      d.addColorStop(0, 'rgba(90,110,70,.28)');
      d.addColorStop(1, 'rgba(90,110,70,0)');
      g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    }
    return sombraPies;
  }
  let cargadas = null;
  function cargar() {
    if (!cargadas) {
      const capas = [...CAPAS, COLINAS, TORRE, SUELO, CHICA.cuerpo, CHICA.cabello];
      cargadas = Promise.all(capas.map(c => c.src).concat(ATLAS_SRC).map(cargarImagen)).then(() => {
        capas.forEach(c => { c.img = imagenes[c.src]; });
      });
    }
    return cargadas;
  }

  /* ===================== ENTRADA: RATÓN O GIROSCOPIO ===================== */
  const objetivo = { x: 0, y: 0 }, actual = { x: 0, y: 0 };
  const limita = v => Math.max(-1, Math.min(1, v));
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;      // en el celular manda el giroscopio
    objetivo.x = limita((e.clientX / innerWidth - .5) * 2.4);
    objetivo.y = limita((e.clientY / innerHeight - .5) * 2.4);
  }, { passive: true });

  function alGirar(e) {
    if (e.gamma == null || e.beta == null) return;
    objetivo.x = limita(e.gamma / 30);
    objetivo.y = limita((e.beta - 45) / 30);
  }
  let escuchando = false;
  function escucharGiro() {
    if (escuchando) return;
    escuchando = true;
    addEventListener('deviceorientation', alGirar, { passive: true });
  }
  const pidePermiso = typeof DeviceOrientationEvent !== 'undefined' &&
                      typeof DeviceOrientationEvent.requestPermission === 'function';
  if (!pidePermiso) escucharGiro();             // Android y computador: sin permiso

  /* Debe llamarse dentro del mismo toque del usuario (iPhone/iPad).
     Si el permiso se niega, todo sigue con la animación automática. */
  function activarMovimiento() {
    if (!pidePermiso || escuchando) return Promise.resolve();
    let p;
    try { p = DeviceOrientationEvent.requestPermission(); } catch (e) { return Promise.resolve(); }
    return Promise.resolve(p).then(r => { if (r === 'granted') escucharGiro(); }).catch(() => {});
  }

  /* ===================== UTILIDADES ===================== */
  function azar(semilla) {
    let s = Math.abs(Math.floor(semilla)) % 233280;
    return () => (s = (s * 9301 + 49297) % 233280) / 233280;
  }
  // punto y tangente sobre una curva cúbica
  function bez(p, t) {
    const u = 1 - t;
    const x = u*u*u*p[0][0] + 3*u*u*t*p[1][0] + 3*u*t*t*p[2][0] + t*t*t*p[3][0];
    const y = u*u*u*p[0][1] + 3*u*u*t*p[1][1] + 3*u*t*t*p[2][1] + t*t*t*p[3][1];
    const dx = 3*u*u*(p[1][0]-p[0][0]) + 6*u*t*(p[2][0]-p[1][0]) + 3*t*t*(p[3][0]-p[2][0]);
    const dy = 3*u*u*(p[1][1]-p[0][1]) + 6*u*t*(p[2][1]-p[1][1]) + 3*t*t*(p[3][1]-p[2][1]);
    return [x, y, Math.atan2(dy, dx)];
  }

  /* ===================== TARJETA ===================== */
  /* Una tarjeta puede ser muy alta (toda la invitación en un solo contenedor).
     Un lienzo gigante pesaría demasiado en el celular, así que por dentro se divide en
     TRAMOS del alto de una pantalla, pegados sin costuras (sus bordes caen en píxeles
     enteros). Cada tramo tiene sus dos lienzos y solo se animan los que se ven. */
  const tarjetas = [];
  const tramoDe = new WeakMap();          // lienzo → tramo (para el IntersectionObserver)

  class Tramo {
    constructor(tj, top, h) {
      this.tj = tj; this.top = top; this.h = h;
      this.visible = false;
      this.cache = null;                  // [atrás, frente] del marco, solo mientras se ve
      this.tick = -1;
      this.fondo = document.createElement('canvas');
      this.frente = document.createElement('canvas');
      this.fondo.className = 'ta-fondo';
      this.frente.className = 'ta-frente';
      [this.fondo, this.frente].forEach(c => {
        c.setAttribute('aria-hidden', 'true');
        c.style.top = top + 'px';
        c.style.height = h + 'px';
        c.width = Math.round(tj.W * tj.dpr);
        c.height = Math.round(h * tj.dpr);
        tj.el.appendChild(c);
      });
      this.ctx = this.fondo.getContext('2d');
      this.ctxF = this.frente.getContext('2d');
      tramoDe.set(this.fondo, this);
      if (io) io.observe(this.fondo); else this.visible = true;
    }
    quitar() {
      if (io) io.unobserve(this.fondo);
      this.fondo.remove(); this.frente.remove();
      this.cache = null;
    }
    // ¿el rango vertical [y0, y1] de la tarjeta cae dentro de este tramo?
    toca(y0, y1) { return y1 >= this.top && y0 <= this.top + this.h; }
  }

  class Tarjeta {
    constructor(el, opciones) {
      this.el = el;
      this.escena = !!opciones.escena;
      this.semilla = opciones.semilla != null ? opciones.semilla : tarjetas.length * 977 + 1515;
      this.espejo = !this.escena && !!opciones.espejo;   // suelo volteado (solo tarjetas sin escena)
      this.W = 0; this.H = 0; this.dpr = 1;
      this.marco = null;
      this.tramos = [];
      el.classList.add('tarjeta-acuarela');
    }

    get visible() { return this.tramos.some(s => s.visible); }

    medir() {
      const r = this.el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, dprMax);
      const W = Math.round(r.width), H = Math.round(r.height);
      if (!W || !H || (W === this.W && H === this.H && dpr === this.dpr)) return false;
      this.W = W; this.H = H; this.dpr = dpr;
      // tramos de ~1 pantalla, con bordes múltiplos de 4 px (enteros también a 1.25×, 1.5× y 2×)
      this.tramos.forEach(s => s.quitar());
      const alto = Math.max(400, Math.round(W * PROPORCION / 4) * 4);
      const cortes = [];
      for (let y = 0; y < H; y += alto) cortes.push(y);
      if (cortes.length > 1 && H - cortes[cortes.length - 1] < alto * .5) cortes.pop();
      this.tramos = cortes.map((y, i) => new Tramo(this, y, (cortes[i + 1] || H) - y));
      this.marco = this.armarMarco();
      return true;
    }

    /* ----- nubes: franjas verticales en píxeles reales (sin rayas) ----- */
    dibujarNube(seg, capa, t) {
      const ctx = seg.ctx, img = capa.img, W = this.W, dpr = this.dpr;
      const ancho = W * SOBRANTE;
      const alto = ancho * img.height / img.width;
      // lo máximo que la capa puede bajar: así el borde de arriba nunca deja un hueco
      const margen = MOV_Y * capa.profundidad + capa.deriva * .25 + capa.onda * 1.4 + 2;
      const x0 = (W - ancho) / 2
        + actual.x * MOV_X * capa.profundidad
        + (reducido ? 0 : Math.sin(t * capa.vel * .6 + capa.profundidad * 3) * capa.deriva);
      const y0 = -Math.max(alto * .04, margen)
        + actual.y * MOV_Y * capa.profundidad
        + (reducido ? 0 : Math.sin(t * capa.vel * .8 + 1.3) * capa.deriva * .25);
      if (!seg.toca(y0 - 10, y0 + alto * 1.02 + 10)) return;
      const AX = Math.round(ancho * dpr), AY = Math.round(alto * dpr), X0 = Math.round(x0 * dpr);
      const src = escalada(img, 0, 0, img.width, img.height, AX, AY);
      const Y = (y0 - seg.top) * dpr;
      if (reducido) { ctx.drawImage(src, X0, Math.round(Y)); return; }
      // franjas verticales con un pequeño desfase senoidal: la nube "respira" como un dibujo vivo.
      // Se dibuja en píxeles reales de pantalla y sin encimar franjas, para que no aparezcan rayas.
      const F = Math.max(2, Math.round(FRANJA * dpr));
      for (let x = 0; x < AX; x += F) {
        const px = X0 + x;
        if (px + F < 0 || px > seg.fondo.width) continue;   // fuera de la tarjeta
        const w = Math.min(F, AX - x);
        const xc = x / dpr;
        const dy = Math.sin(xc * .012 + t * capa.vel * 2) * capa.onda
                 + Math.sin(xc * .031 - t * capa.vel * 1.3) * capa.onda * .4;
        const sy = 1 + Math.sin(xc * .008 + t * capa.vel) * .012;   // leve estiramiento
        ctx.drawImage(src, x, 0, w, AY, px, Y + dy * dpr, w, AY * sy);
      }
    }

    /* Escala común de la escena: según el ANCHO (alto de referencia 9:16), con
       sobrante suficiente para que el paralaje del suelo nunca muestre los bordes. */
    escalaEscena(img) {
      const W = this.W;
      return Math.max(W * 1.1 / img.width, (W + 2 * (MOV_X + 4)) / img.width, W * PROPORCION * 1.1 / img.height);
    }

    /* ----- colinas, torre y suelo, pegados abajo ----- */
    dibujarEscena(seg, capa, t, opc) {
      const ctx = seg.ctx, img = capa.img, W = this.W, H = this.H, dpr = this.dpr;
      const s = this.escalaEscena(img);
      const ancho = img.width * s, alto = img.height * s;
      const x0 = (W - ancho) / 2 + actual.x * MOV_X * capa.profundidad * (this.espejo ? -1 : 1);
      const y0 = H - alto + MOV_Y + 4 + actual.y * MOV_Y * capa.profundidad;

      if (capa.torre) {
        const [tx, ty, tw, th] = TORRE_CAJA;   // solo la caja de la torre, no la imagen entera
        if (!seg.toca(y0 + ty * s - 4, y0 + (ty + th) * s + 4)) return;
        // la torre apenas "respira": un vaivén de ~0.2° desde la base. Para ángulos tan
        // pequeños girar equivale a desplazar cada franja horizontal un poquito, y copiar
        // franjas rectas es mucho más barato que dibujar una imagen girada.
        const giro = reducido ? 0 : Math.sin(t * .6) * .004;
        const by = y0 + 1170 * s;
        const TW = Math.round(tw * s * dpr), TH = Math.round(th * s * dpr);
        const src = escalada(img, tx, ty, tw, th, TW, TH);
        // Y entero: las franjas encajan exacto, sin líneas horizontales entre ellas
        const X = (x0 + tx * s) * dpr, Y = Math.round((y0 + ty * s - seg.top) * dpr);
        const B = Math.max(8, Math.round(8 * dpr));
        for (let y = 0; y < TH; y += B) {
          const h = Math.min(B, TH - y);
          if (Y + y + h < 0 || Y + y > seg.fondo.height) continue;
          const dx = ((by - seg.top) * dpr - (Y + y + h / 2)) * giro;
          ctx.drawImage(src, 0, y, TW, h, X + dx, Y + y, TW, h);
        }
        // luz cálida que titila en las ventanas
        ctx.globalCompositeOperation = 'lighter';
        const luz = brilloVentana();
        VENTANAS.forEach(([vx, vy, r], i) => {
          const brillo = reducido ? .5 : .45 + .25 * Math.sin(t * 2.2 + i * 1.7) + .1 * Math.sin(t * 7.3 + i);
          const dx = (by - (y0 + vy * s)) * giro;
          ctx.globalAlpha = Math.max(0, Math.min(1, brillo * .55));
          ctx.drawImage(luz, (x0 + (vx - r * 2) * s + dx) * dpr, (y0 + (vy - r * 2) * s - seg.top) * dpr, r * 4 * s * dpr, r * 4 * s * dpr);
        });
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        return;
      }

      const [f0, f1] = (opc && opc.filas) || capa.filas || [0, img.height];   // solo la franja donde hay dibujo
      if (!seg.toca(y0 + f0 * s - 4, y0 + f1 * s + 4)) return;
      const AX = Math.round(ancho * dpr), BH = Math.round((f1 - f0) * s * dpr), X0 = Math.round(x0 * dpr);
      const src = escalada(img, 0, f0, img.width, f1 - f0, AX, BH, opc && opc.fundido);
      const Y = (y0 + f0 * s - seg.top) * dpr;
      // el espejo voltea todo el lienzo (sigue alineado a píxel)
      if (this.espejo) ctx.setTransform(-1, 0, 0, 1, seg.fondo.width, 0);
      if (reducido || !capa.onda) {
        ctx.drawImage(src, X0, Math.round(Y));
      } else {
        // ondulación suave (pasto y colinas con brisa)
        const F = Math.max(2, Math.round(FRANJA * dpr));
        for (let x = 0; x < AX; x += F) {
          const px = X0 + x;
          if (px + F < 0 || px > seg.fondo.width) continue;
          const w = Math.min(F, AX - x), xc = x / dpr;
          const dy = Math.sin(xc * .02 + t * capa.vel * 2) * capa.onda;
          ctx.drawImage(src, x, 0, w, BH, px, Y + dy * dpr, w, BH);
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    dibujarFondo(seg, t) {
      const ctx = seg.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);       // todo el fondo se dibuja en píxeles reales
      ctx.clearRect(0, 0, seg.fondo.width, seg.fondo.height);
      CAPAS.forEach(c => c.img && this.dibujarNube(seg, c, t));
      if (this.escena) {
        [COLINAS, TORRE, SUELO].forEach(c => c.img && this.dibujarEscena(seg, c, t));
        this.dibujarChica(seg, t);     // camina sobre el pasto, delante de todo el paisaje
      } else if (SUELO.img) {
        // sin escena: solo la parte baja del suelo (las flores), con el borde de arriba
        // difuminado; así queda más bajo y no se ve el corte donde estaba la torre
        this.dibujarEscena(seg, SUELO, t, { filas: [1180, 1376], fundido: .5 });
      }
    }

    /* ----- la chica ----- */
    // dibuja la imagen en franjas horizontales que se desplazan de lado: ondulación de tela o cabello
    franjasHorizontales(seg, img, x0, y0, s, desde, fuerza, t, vel, fase) {
      const ctx = seg.ctx, dpr = this.dpr;
      const AH = Math.round(img.height * s * dpr), F = Math.max(2, Math.round(2 * dpr));
      const esc = img.height / AH, X0 = x0 * dpr, Y0 = Math.round((y0 - seg.top) * dpr);
      for (let y = 0; y < AH; y += F) {
        if (Y0 + y + F < 0 || Y0 + y > seg.fondo.height) continue;
        const h = Math.min(F, AH - y), fy = y * esc;
        const k = Math.max(0, (fy - desde) / (img.height - desde));
        const dx = reducido ? 0 : (Math.sin(t * vel - fy * .018 + fase) * fuerza + Math.sin(t * vel * 1.7 - fy * .04) * fuerza * .35) * Math.pow(k, 1.4);
        ctx.drawImage(img, 0, fy, img.width, h * esc, X0 + dx * s * dpr, Y0 + y, img.width * s * dpr, h);
      }
    }

    // en qué punto del recorrido va (0 = inicio, 1 = junto a la torre) y su opacidad
    pasoChica(t) {
      if (reducido) return { pos: CAMINO.quieta, alfa: 1, camina: false };
      if (!encendida) return { pos: CAMINO.desde, alfa: 1, camina: false };
      if (this.chicaT0 == null) this.chicaT0 = t;          // empieza cuando se ve por primera vez
      const C = CAMINO, ciclo = C.aparece + C.camina + C.espera + C.desvanece;
      const u = (t - this.chicaT0) % ciclo;
      let p = 0, alfa = 1, camina = false;
      if (u < C.aparece) alfa = u / C.aparece;
      else if (u < C.aparece + C.camina) {
        const k = (u - C.aparece) / C.camina;
        p = k * .6 + k * k * (3 - 2 * k) * .4;               // paso casi constante, arranca y frena suave
        camina = true;
      } else {
        p = 1;
        const q = u - C.aparece - C.camina - C.espera;
        if (q > 0) alfa = 1 - q / C.desvanece;
      }
      const a = C.desde, b = C.hasta, mezcla = (x, y) => x + (y - x) * p;
      return { pos: { cx: mezcla(a.cx, b.cx), pies: mezcla(a.pies, b.pies), esc: mezcla(a.esc, b.esc) }, alfa, camina };
    }

    dibujarChica(seg, t) {
      const cu = CHICA.cuerpo.img, ca = CHICA.cabello.img;
      if (!cu || !ca) return;
      const W = this.W, H = this.H, dpr = this.dpr, HR = W * PROPORCION, ctx = seg.ctx;
      if (!seg.toca(H - HR * .5, H)) return;               // solo el tramo de abajo
      const { pos, alfa } = this.pasoChica(t);
      if (alfa <= 0) return;
      const s = HR * CHICA.alto * pos.esc / cu.height;
      // balanceo suave (el avance es tan lento que no se marcan los pasos)
      const paso = reducido ? 0 : Math.sin(t * 2.4) * .8;
      const vaiven = 0;
      const pies = H - (1 - pos.pies) * HR + actual.y * MOV_Y * CHICA.profundidad;
      const x0 = W * pos.cx - cu.width * s / 2 + actual.x * MOV_X * CHICA.profundidad + vaiven;
      const y0 = pies - cu.height * s + paso;
      if (!seg.toca(y0 - 10, pies + 20)) return;
      ctx.globalAlpha = alfa;
      const ws = cu.width * s * .9;                        // sombra a los pies
      ctx.drawImage(sombra(), (x0 + cu.width * s * .52 - ws / 2) * dpr, (pies - ws * .11 - seg.top) * dpr, ws * dpr, ws * .22 * dpr);
      this.franjasHorizontales(seg, cu, x0, y0, s, CHICA.cintura, 4, t, 1.6, 1);   // falda
      this.franjasHorizontales(seg, ca, x0, y0, s, CHICA.nuca, 9, t, 1.3, 0);      // cabello al viento
      ctx.globalAlpha = 1;
    }

    /* ===================== MARCO DE ENREDADERAS CON FLORES ===================== */
    armarMarco() {
      const W = this.W, H = this.H;
      const r = azar(this.semilla);
      const elige = cat => ATLAS[cat][Math.floor(r() * ATLAS[cat].length)];
      const k = W / BASE;                 // escala según el ancho de la tarjeta
      const HR = W * PROPORCION;          // alto de referencia (una tarjeta 9:16)
      const densidad = H / HR;
      const jit = v => v * (.85 + r() * .3);

      /* Tallo de un lado como cadena de curvas (una cada ~0.6 pantallas), unidas con
         continuidad para que parezca un solo trazo de pincel aunque la tarjeta sea larga. */
      const tallos = [];                  // [curva, hojasPorCurva, tipo]
      const lateral = (izq, yIni, yFin) => {
        const X = v => izq ? v : W - v;
        const tramos = Math.max(1, Math.round((yFin - yIni) / (HR * .6)));
        const L = (yFin - yIni) / tramos;
        let p0 = [X(6), yIni], c1 = [X(jit(34) * k), yIni + L * .28];
        for (let i = 0; i < tramos; i++) {
          const ya = yIni + L * i, yb = ya + L;
          const p3 = [X(i === tramos - 1 ? jit(24) * k : (4 + r() * 16) * k), yb];
          const c2 = [X(r() * 6), ya + L * .62];
          tallos.push([[p0, c1, c2, p3], Math.round(34 * L / HR), 'lado']);
          // la siguiente curva sale en la misma dirección (reflejo del control), sin salirse del borde
          const ref = [2 * p3[0] - c2[0], 2 * p3[1] - c2[1]];
          const xr = izq ? Math.min(40 * k, Math.max(0, ref[0])) : Math.max(W - 40 * k, Math.min(W, ref[0]));
          p0 = p3; c1 = [xr, ref[1]];
        }
      };
      lateral(true, HR * .03, H * .995);
      // derecha: con escena llega solo hasta un poco antes de la torre
      const topeTorre = this.escena ? H - W * 1.68 : H * .995;
      if (topeTorre > HR * .3) lateral(false, HR * .02, topeTorre);
      else tallos.push([[[W - 6, HR * .02], [W - jit(34) * k, HR * .12], [W - 2, HR * .24], [W - jit(20) * k, HR * .34]], 16, 'lado']);
      // guirnalda de arriba, colgando un poco
      tallos.push([[[-30, 10 * k], [W * .3, jit(40) * k], [W * .7, jit(40) * k], [W + 30, 10 * k]], 28, 'guirnalda']);
      // con escena: abajo a la derecha, sobre el pasto
      if (this.escena) tallos.push([[[W * .62, H + 10], [W * .78, H - 30 * k], [W * .9, H - 10 * k], [W + 20, H - 40 * k]], 16, 'pasto']);

      const piezas = [];  // {cat, s:[x,y,w,h], x, y, ang, esc, capa, fase, amp, ancla, rad}
      const pon = (cat, x, y, ang, esc, capa, extra) => piezas.push(Object.assign(
        { cat, s: elige(cat), x, y, ang, esc: esc * k, capa, fase: r() * 6.28, amp: .03 + r() * .05, ancla: 'base' }, extra || {}));

      tallos.forEach(([p, n, tipo]) => {
        for (let i = 1; i < n; i++) {
          const t = i / n + (r() - .5) * .02;
          const [x, y, a] = bez(p, t);
          const lado = i % 2 ? 1 : -1;
          const normal = a + lado * Math.PI / 2;
          if (tipo === 'guirnalda') {                           // cosas que cuelgan
            if (i % 3 === 0) pon('hoja', x, y, Math.PI / 2 + (r() - .5) * .8, .32, 'atras');
            else if (i % 3 === 1) pon(r() < .75 ? 'violeta' : 'margarita', x, y + 6 * k, 0, .26 + r() * .08, 'frente', { ancla: 'centro' });
            else pon('rama', x, y, Math.PI + (r() - .5) * .6, .34, 'atras');   // ramas colgando hacia abajo
            if (i % 6 === 2) pon('boton', x + 4, y + 14 * k, 0, .28, 'frente', { ancla: 'centro' });
            continue;
          }
          // hojas y ramas a los dos lados del tallo
          pon(r() < .6 ? 'hoja' : 'rama', x, y, normal + (r() - .5) * .5 + Math.PI / 2, .3 + r() * .12, 'atras');
          if (r() < .5) pon('hoja', x, y, -normal + (r() - .5) * .5 + Math.PI / 2, .24 + r() * .08, 'atras');
          // flores hacia adentro de la tarjeta
          if (i % 2 === 0 || r() < .25) {
            const cat = r() < .55 ? 'violeta' : (r() < .55 ? 'margarita' : 'boton');
            const haciaDentro = (x < W / 2 ? 1 : -1) * (6 + r() * 10) * k;
            pon(cat, x + haciaDentro, y + (r() - .5) * 8 * k, r() * .6 - .3, .24 + r() * .12, 'frente', { ancla: 'centro' });
          }
          if (i % 5 === 3) pon('zarcillo', x, y, normal + Math.PI / 2, .28, 'atras');
        }
      });

      // racimos en las esquinas de arriba
      const esquina = (cx, cy, dir) => {
        pon('mimosa', cx + 22 * k * dir, cy, dir > 0 ? .5 : -.5, .4, 'atras');
        pon('rama', cx + 8 * k * dir, cy + 4 * k, dir > 0 ? 2.2 : -2.2, .4, 'atras');
        pon('rosa', cx + 6 * k * dir, cy + 2 * k, 0, .42, 'frente', { ancla: 'centro' });
        pon('violeta', cx + 34 * k * dir, cy + 14 * k, .2, .32, 'frente', { ancla: 'centro' });
        pon('margarita', cx + 14 * k * dir, cy + 32 * k, -.2, .3, 'frente', { ancla: 'centro' });
      };
      esquina(10 * k, 18 * k, 1);
      esquina(W - 10 * k, 18 * k, -1);

      // abajo: flores que crecen desde el borde
      const ramoAbajo = (dir) => {
        const X = v => dir > 0 ? v * k : W - v * k;
        [['boton_tallo', 18], ['mimosa', 46], ['margarita_lila', 70], ['boton_tallo', 96]].forEach(([cat, x], i) =>
          pon(cat, X(x), H + 4, (r() - .5) * .3, .42 + r() * .08, i % 2 ? 'atras' : 'frente'));
        pon('rosa', X(34), H - 22 * k, 0, .44, 'frente', { ancla: 'centro' });
        pon('margarita', X(70), H - 14 * k, .3 * dir, .36, 'frente', { ancla: 'centro' });
      };
      ramoAbajo(1);
      if (this.escena) {
        pon('rosa', W - 30 * k, H - 26 * k, 0, .44, 'frente', { ancla: 'centro' });
        pon('rosa', W - 62 * k, H - 12 * k, 0, .36, 'frente', { ancla: 'centro' });
        pon('margarita', W - 90 * k, H - 18 * k, -.3, .34, 'frente', { ancla: 'centro' });
        pon('mimosa', W - 8 * k, H + 4, -.3, .44, 'atras');
      } else {
        ramoAbajo(-1);
      }
      piezas.forEach(p => { p.rad = Math.hypot(p.s[2], p.s[3]) * p.esc * (p.ancla === 'centro' ? .5 : 1) + 4; });

      // mariposas volando (unas 2 por pantalla) y pétalos cayendo (12 por pantalla)
      const nMar = Math.max(3, Math.round(densidad * 2));
      const mariposas = Array.from({ length: nMar }, (_, i) => ({
        s: elige('mariposa'), fase: r() * 6.28, vel: .12 + r() * .06,
        cx: W * (i % 2 ? .72 : .28) + (r() - .5) * W * .1,
        cy: Math.min(H - HR * .2, HR * .25 + (H - HR * .3) * i / Math.max(1, nMar - 1)),
        rx: W * (.15 + r() * .1), ry: HR * (.06 + r() * .05), esc: (.26 + r() * .08) * k }));
      const petalos = Array.from({ length: Math.round(12 * densidad) }, () => ({
        s: elige(r() < .6 ? 'petalo_lila' : 'petalo_oro'),
        x: r() * W, y: r() * H, vy: 14 + r() * 22, vx: (r() - .5) * 8, giro: (r() - .5) * 2,
        ang: r() * 6.28, fase: r() * 6.28, esc: (.22 + r() * .1) * k }));

      // tallos muestreados una sola vez, con un leve temblor de pincel
      const trazos = tallos.map(([p]) => {
        const pts = [];
        let y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i <= 80; i++) {
          const [x, y, a] = bez(p, i / 80);
          const tiembla = Math.sin(i * .9) * 2.2 + Math.sin(i * 2.3) * .8;
          const py = y + Math.sin(a + Math.PI / 2) * tiembla;
          pts.push([x + Math.cos(a + Math.PI / 2) * tiembla, py]);
          y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        }
        return { pts, y0, y1 };
      });

      // reparto por tramo: qué piezas y tallos le tocan y qué cuadros de su caché tienen algo
      const T = 40, M = PAD + 4;
      this.tramos.forEach(seg => {
        seg.atras = piezas.filter(p => p.capa === 'atras' && seg.toca(p.y - p.rad - M, p.y + p.rad + M));
        seg.delante = piezas.filter(p => p.capa === 'frente' && seg.toca(p.y - p.rad - M, p.y + p.rad + M));
        seg.trazos = trazos.filter(z => seg.toca(z.y0 - 8 - M, z.y1 + 8 + M));
        const cols = Math.ceil((W + PAD * 2) / T), filas = Math.ceil((seg.h + PAD * 2) / T);
        const lleno = [new Uint8Array(cols * filas), new Uint8Array(cols * filas)];
        const marca = (capa, x, y, rad) => {
          const yy = y - seg.top;
          const c0 = Math.max(0, Math.floor((x + PAD - rad) / T)), c1 = Math.min(cols - 1, Math.floor((x + PAD + rad) / T));
          const f0 = Math.max(0, Math.floor((yy + PAD - rad) / T)), f1 = Math.min(filas - 1, Math.floor((yy + PAD + rad) / T));
          for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) lleno[capa][f * cols + c] = 1;
        };
        seg.atras.forEach(p => marca(0, p.x, p.y, p.rad));
        seg.delante.forEach(p => marca(1, p.x, p.y, p.rad));
        seg.trazos.forEach(z => z.pts.forEach(([x, y]) => marca(0, x, y, 6)));
        seg.cuadros = lleno.map(l => {
          const lista = [];
          for (let f = 0; f < filas; f++) {
            let c = 0;
            while (c < cols) {
              if (!l[f * cols + c]) { c++; continue; }
              const ini = c;
              while (c < cols && l[f * cols + c]) c++;
              lista.push([ini * T, f * T, (c - ini) * T, T]);
            }
          }
          return lista;
        });
        seg.cache = null;
      });
      return { mariposas, petalos, azar: r, k };
    }

    pieza(c, p, ox, oy, t, quieto) {
      const atlas = imagenes[ATLAS_SRC];
      const [sx, sy, sw, sh] = p.s;
      const w = sw * p.esc, h = sh * p.esc;
      const brisa = quieto ? 0 : Math.sin(t * .9 + p.fase) * p.amp + Math.sin(t * 2.1 + p.fase * 2) * p.amp * .3;
      const cos = Math.cos(p.ang + brisa), sin = Math.sin(p.ang + brisa), d = this.dpr;
      // una sola transformación (más barato que save/translate/rotate/restore)
      c.setTransform(cos * d, sin * d, -sin * d, cos * d, (p.x + ox) * d, (p.y + oy) * d);
      if (p.ancla === 'centro') c.drawImage(atlas, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
      else c.drawImage(atlas, sx, sy, sw, sh, -w / 2, -h, w, h);    // anclada en la base (sale del tallo)
    }

    tallo(c, pts, ox, oy) {
      const k = this.marco.k, d = this.dpr;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.lineCap = 'round';
      // dos trazos encimados para que parezca acuarela
      [[3.4, 'rgba(160,186,128,.28)', .8], [1.5, 'rgba(110,140,84,.7)', 0]].forEach(([g, col, s]) => {
        c.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const x = pts[i][0] + s + ox, y = pts[i][1] + s + oy;
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.lineWidth = g * k; c.strokeStyle = col; c.stroke();
      });
    }

    // capa del marco: 0 = atrás (tallos, hojas, ramas, zarcillos), 1 = adelante (flores)
    pintarCapa(c, seg, cual, ox, oy, t, quieto) {
      if (cual === 0) {
        seg.trazos.forEach(z => this.tallo(c, z.pts, ox, oy));
        seg.atras.forEach(p => this.pieza(c, p, ox, oy, t, quieto));
      } else {
        seg.delante.forEach(p => this.pieza(c, p, ox, oy, t, quieto));
      }
    }

    pintarCache(seg, i, t) {
      const c = seg.cache[i];
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      this.pintarCapa(c, seg, i, PAD, PAD - seg.top, t, false);
    }

    // pétalos: se mueven una vez por cuadro para toda la tarjeta (cruzan de un tramo a otro)
    actualizar(t, dt) {
      const m = this.marco;
      if (!m) return;
      m.petalos.forEach(p => {
        p.y += p.vy * dt; p.x += (p.vx + Math.sin(t + p.fase) * 12) * dt; p.ang += p.giro * dt;
        if (p.y > this.H + 20) { p.y = -20; p.x = m.azar() * this.W; }
      });
    }

    dibujarMarco(seg, t, quieto) {
      const m = this.marco, c = seg.ctxF, d = this.dpr, W = this.W;
      const atlas = imagenes[ATLAS_SRC];
      if (!m || !atlas || !seg.atras) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, seg.frente.width, seg.frente.height);
      const off = prof => [actual.x * MOV_X * prof * .6, actual.y * MOV_Y * prof * .6];

      if (quieto) {                                   // marco estático, sin brisa ni bichos
        const [ax, ay] = off(MARCO_PROF.atras), [fx, fy] = off(MARCO_PROF.frente);
        this.pintarCapa(c, seg, 0, ax, ay - seg.top, 0, true);
        this.pintarCapa(c, seg, 1, fx, fy - seg.top, 0, true);
        return;
      }

      // hojas y flores: se repintan en caché ~12 veces por segundo (alternando atrás/adelante)
      // y en cada cuadro solo se copian con su paralaje: es lo que mantiene los 60 fps.
      // El turno es global, así dos tramos vecinos repintan juntos y no se nota la unión.
      const tick = Math.floor(t / (REPINTA_MARCO / 2));
      if (!seg.cache) {
        const nuevo = () => {
          const cv = document.createElement('canvas');
          cv.width = Math.round((W + PAD * 2) * d); cv.height = Math.round((seg.h + PAD * 2) * d);
          return cv.getContext('2d');
        };
        seg.cache = [nuevo(), nuevo()];
        this.pintarCache(seg, 0, t); this.pintarCache(seg, 1, t);
        seg.tick = tick;
      } else if (tick !== seg.tick) {
        this.pintarCache(seg, tick % 2, t);
        seg.tick = tick;
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      [MARCO_PROF.atras, MARCO_PROF.frente].forEach((prof, i) => {
        const [ox, oy] = off(prof);
        const cv = seg.cache[i].canvas;
        // en píxeles enteros (copia directa) y solo los cuadros con flores: el centro está vacío
        const dx = Math.round((ox - PAD) * d), dy = Math.round((oy - PAD) * d);
        seg.cuadros[i].forEach(([x, y, w, h]) => {
          const sx = Math.round(x * d), sy = Math.round(y * d);
          const sw = Math.min(cv.width - sx, Math.round(w * d)), sh = Math.min(cv.height - sy, Math.round(h * d));
          if (sw > 0 && sh > 0) c.drawImage(cv, sx, sy, sw, sh, sx + dx, sy + dy, sw, sh);
        });
      });

      // mariposas: vuelo suave en ocho y aleteo
      let [ox, oy] = off(MARCO_PROF.mariposa);
      m.mariposas.forEach(b => {
        const a = t * b.vel * 2 + b.fase;
        const x = b.cx + Math.sin(a) * b.rx, y = b.cy + Math.sin(a * 2) * b.ry;
        if (!seg.toca(y - 60, y + 60)) return;
        const vx = Math.cos(a) * b.rx;
        const [sx, sy, sw, sh] = b.s, w = sw * b.esc, h = sh * b.esc;
        const aleteo = .35 + .65 * Math.abs(Math.sin(t * 9 + b.fase));
        c.setTransform(d, 0, 0, d, 0, 0);
        c.translate(x + ox, y + oy - seg.top);
        c.rotate(Math.sin(a * 2) * .25);
        c.scale((vx < 0 ? -1 : 1) * aleteo, 1);
        c.drawImage(atlas, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
      });
      // pétalos que caen
      [ox, oy] = off(MARCO_PROF.petalo);
      m.petalos.forEach(p => {
        if (!seg.toca(p.y - 40, p.y + 40)) return;
        const [sx, sy, sw, sh] = p.s, w = sw * p.esc, h = sh * p.esc;
        c.setTransform(d, 0, 0, d, 0, 0);
        c.translate(p.x + ox, p.y + oy - seg.top); c.rotate(p.ang);
        c.scale(1, .6 + .4 * Math.abs(Math.sin(t * 2 + p.fase)));     // da vueltas en el aire
        c.drawImage(atlas, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
      });
    }

    dibujarTramo(seg, t, quieto) {
      if (!this.W || !listas) return;
      this.dibujarFondo(seg, t);
      this.dibujarMarco(seg, t, quieto);
    }
  }

  /* ===================== BUCLE ÚNICO ===================== */
  let encendida = false, rafId = 0, inicio = performance.now(), previo = 0, listas = false;
  let lentos = 0, ultimoAjuste = 0;

  function hayQueAnimar() {
    return encendida && listas && !reducido && !document.hidden && tarjetas.some(t => t.visible);
  }
  function arrancar() {
    if (!rafId && hayQueAnimar()) { previo = 0; rafId = requestAnimationFrame(cuadro); }
  }
  function cuadro(ahora) {
    rafId = 0;
    const dt = previo ? Math.min(.05, (ahora - previo) / 1000) : 1 / 60;
    previo = ahora;
    const t = (ahora - inicio) / 1000;
    // suavizado del paralaje, igual a 30, 60 o 120 Hz
    const f = 1 - Math.pow(1 - .06, dt * 60);
    actual.x += (objetivo.x - actual.x) * f;
    actual.y += (objetivo.y - actual.y) * f;
    for (const tj of tarjetas) {
      if (!tj.visible) continue;
      tj.actualizar(t, dt);
      for (const seg of tj.tramos) if (seg.visible) tj.dibujarTramo(seg, t, false);
    }
    vigilarRitmo(ahora, dt);
    if (hayQueAnimar()) rafId = requestAnimationFrame(cuadro);
  }
  /* Calidad adaptativa: si durante un rato el equipo no llega a ~40 fps,
     baja la resolución de los lienzos (2 → 1.5 → 1). */
  function vigilarRitmo(ahora, dt) {
    lentos = lentos * .96 + (dt > 1 / 40 ? .04 : 0);
    const dprReal = window.devicePixelRatio || 1;
    if (lentos > .6 && ahora - ultimoAjuste > 3000 && Math.min(dprReal, dprMax) > 1) {
      dprMax = Math.min(dprReal, dprMax) > 1.5 ? 1.5 : 1;
      ultimoAjuste = ahora; lentos = 0;
      escaladas.clear();
      tarjetas.forEach(x => x.medir());
    }
  }
  // sin animación (movimiento reducido, o antes de tocar el farol de la entrada): un cuadro quieto
  function quietos(tj) {
    if (!listas || (encendida && !reducido)) return;
    tj.tramos.forEach(seg => { if (seg.visible) tj.dibujarTramo(seg, 0, true); });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; }
    else arrancar();
  });

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entradas => {
    entradas.forEach(e => {
      const seg = tramoDe.get(e.target);
      if (!seg) return;
      seg.visible = e.isIntersecting;
      if (!seg.visible) seg.cache = null;           // fuera de la vista: suelta la memoria de la caché
      else if (listas && (reducido || !encendida)) seg.tj.dibujarTramo(seg, 0, true);
    });
    arrancar();
  }, { rootMargin: '150px 0px' }) : null;

  const ro = 'ResizeObserver' in window ? new ResizeObserver(entradas => {
    entradas.forEach(e => {
      const tj = tarjetas.find(x => x.el === e.target);
      if (tj && tj.medir()) quietos(tj);
    });
  }) : null;
  if (!ro) addEventListener('resize', () => tarjetas.forEach(tj => { if (tj.medir()) quietos(tj); }));

  /* ===================== API ===================== */
  function crearTarjeta(elemento, opciones) {
    const tj = new Tarjeta(elemento, opciones || {});
    tarjetas.push(tj);
    if (ro) ro.observe(elemento);
    cargar().then(() => {
      listas = true;
      tj.medir();
      quietos(tj);
      arrancar();
    });
    return tj;
  }
  function encender() {
    encendida = true;
    inicio = performance.now();
    if (reducido) tarjetas.forEach(quietos);
    arrancar();
  }

  window.TarjetaAcuarela = { crearTarjeta, encender, activarMovimiento, cargar };
})();
