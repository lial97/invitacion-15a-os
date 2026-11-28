/* =========================================================
   Entrada con farol · Opción 1 "Se enciende"

   Uso:
     EntradaFarol.iniciar({
       invitacion: '#invitacion',          // contenedor de la invitación (se revela al final)
       nombre: 'Anny Sofía',
       subtitulo: 'MIS XV AÑOS',
       pista: 'Toca el farol para encender la magia',
       alTocar: () => { ... },             // en el mismo toque: música y giroscopio (el celular lo exige)
       alTerminar: () => { ... },          // cuando la invitación ya está visible
     });
   ========================================================= */
(function () {
  const FAROL_SVG = `
    <svg viewBox="0 0 120 150" aria-hidden="true">
      <defs>
        <linearGradient id="efApagado" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#cdbad6"/><stop offset=".5" stop-color="#ebdfd0"/><stop offset="1" stop-color="#bfa9cc"/>
        </linearGradient>
        <linearGradient id="efEncendido" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#f2b84a"/><stop offset=".45" stop-color="#ffeab0"/><stop offset="1" stop-color="#e9a43a"/>
        </linearGradient>
        <radialGradient id="efHalo" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#ffe2a0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffcf6b" stop-opacity=".35"/>
          <stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="efLuzInt" cx=".5" cy=".7" r=".5">
          <stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle class="ef-halo" cx="60" cy="70" r="85" fill="url(#efHalo)"/>
      <path d="M22 22 Q60 10 98 22 L90 118 Q60 128 30 118 Z" fill="url(#efApagado)"/>
      <path class="ef-papel-luz" d="M22 22 Q60 10 98 22 L90 118 Q60 128 30 118 Z" fill="url(#efEncendido)"/>
      <path d="M22 22 Q60 10 98 22 L98 28 Q60 16 22 28Z M30 112 Q60 122 90 112 L90 118 Q60 128 30 118Z" fill="#9b7a5a" opacity=".5"/>
      <g fill="none" stroke="#8a6a4a" stroke-opacity=".35" stroke-width="1.2">
        <path d="M42 18 Q38 70 44 122"/><path d="M60 15 V125"/><path d="M78 18 Q82 70 76 122"/>
      </g>
      <ellipse class="ef-luz-int" cx="60" cy="80" rx="26" ry="38" fill="url(#efLuzInt)"/>
      <ellipse cx="60" cy="124" rx="13" ry="3.5" fill="#5a4060" opacity=".55"/>
      <g class="ef-llama">
        <ellipse cx="60" cy="122" rx="5" ry="8" fill="#ffb347"/>
        <ellipse cx="60" cy="123" rx="2.6" ry="4.5" fill="#fffbe8"/>
      </g>
    </svg>`;

  // tiempos (ms) — cámbialos para hacerla más lenta o más rápida
  const T = {
    encender: 600,      // la llama prende
    subir: 1200,        // el farol sube mientras su luz crece
    destello: 650,      // la luz cubre la pantalla
    revelar: 1400,      // la luz se disuelve y aparece la invitación
  };

  function iniciar(op = {}) {
    const inv = typeof op.invitacion === 'string' ? document.querySelector(op.invitacion) : op.invitacion;
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (inv) inv.classList.add('ef-esperando');

    // --- construir la entrada ---
    const intro = document.createElement('section');
    intro.className = 'ef-intro';
    intro.setAttribute('aria-label', 'Entrada de la invitación');
    intro.innerHTML = `
      <div class="ef-nombre">${op.nombre || ''}<small>${op.subtitulo || ''}</small></div>
      <div class="ef-farol" role="button" tabindex="0" aria-label="Encender el farol y abrir la invitación">${FAROL_SVG}</div>
      <div class="ef-pista">${op.pista || 'Toca el farol para encender la magia'}</div>`;
    for (let i = 0; i < 70; i++) {
      const e = document.createElement('span');
      e.className = 'ef-estrella';
      e.style.left = Math.random() * 100 + '%';
      e.style.top = Math.random() * 80 + '%';
      e.style.opacity = (.2 + Math.random() * .6).toFixed(2);
      e.style.animationDelay = -Math.random() * 3 + 's';
      intro.appendChild(e);
    }
    const velo = document.createElement('div'); velo.className = 'ef-velo';
    const destello = document.createElement('div'); destello.className = 'ef-destello';
    document.body.append(intro, velo, destello);
    document.documentElement.style.overflow = 'hidden';            // sin scroll mientras está la entrada

    const farol = intro.querySelector('.ef-farol');
    const anim = (el, frames, o) => el.animate(frames, Object.assign({ fill: 'forwards', easing: 'ease' }, o));
    let tocado = false;

    function revelar(ms) {
      if (!inv) return;
      inv.classList.remove('ef-esperando');
      anim(inv, [{ opacity: 0, filter: 'blur(8px)', transform: 'scale(1.04)' }, { opacity: 1, filter: 'blur(0)', transform: 'scale(1)' }],
        { duration: ms, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = (e) => { e.target.cancel(); };
    }
    function limpiar() {
      intro.remove(); velo.remove(); destello.remove();
      document.documentElement.style.overflow = '';
      if (op.alTerminar) op.alTerminar();
    }

    function encender() {
      if (tocado) return;
      tocado = true;
      intro.classList.add('ef-tocado');
      try { op.alTocar && op.alTocar(); } catch (e) { console.warn(e); }

      if (reducido) {                                               // sin destello: fundido simple
        anim(intro, [{ opacity: 1 }, { opacity: 0 }], { duration: 600 });
        revelar(600);
        setTimeout(limpiar, 650);
        return;
      }
      farol.classList.add('ef-encendido');
      setTimeout(() => anim(farol, [{ transform: 'translateY(0)' }, { transform: 'translateY(-40px) scale(1.08)' }],
        { duration: T.subir, easing: 'ease-in-out' }), T.encender);

      setTimeout(() => {
        const r = farol.getBoundingClientRect();
        destello.style.left = r.left + r.width / 2 + 'px';
        destello.style.top = r.top + r.height / 2 + 'px';
        const escala = Math.hypot(innerWidth, innerHeight) / 40 * 1.6;
        anim(destello, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: `scale(${escala})` }],
          { duration: T.destello, easing: 'cubic-bezier(.5,0,.8,.4)' });
        anim(velo, [{ opacity: 0 }, { opacity: 1 }], { duration: T.destello, delay: 250, easing: 'ease-in' });
      }, T.encender + T.subir * .67);

      setTimeout(() => {
        intro.style.visibility = 'hidden';
        revelar(T.revelar);
        anim(velo, [{ opacity: 1 }, { opacity: 0 }], { duration: T.revelar - 100, easing: 'ease-out' });
        anim(destello, [{ opacity: 1 }, { opacity: 0 }], { duration: T.revelar - 400, easing: 'ease-out' });
      }, T.encender + T.subir * .67 + T.destello + 50);

      setTimeout(limpiar, T.encender + T.subir * .67 + T.destello + T.revelar + 100);
    }

    intro.addEventListener('click', encender);
    farol.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); encender(); } });
  }

  window.EntradaFarol = { iniciar, tiempos: T };
})();
