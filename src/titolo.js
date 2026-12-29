// Logo 3D animato "Formula Folle" in stile Mario Kart:
// coppa d'oro dietro e sopra la scritta, scudo alato con scacchi e testo estruso 3D.
import './titolo.css';

let seq = 0;

/**
 * Strati di estrusione 3D dal fondo verso il fronte.
 * Gli strati posteriori disegnano il guscio scuro esterno; gli strati intermedi mostrano
 * le pareti laterali 3D colorate (cremisi per FORMULA, ambra/arancio per FOLLE).
 */
const DEPTHS = [
  { z: -22, x: 5.6, y: 23.0, top: '#050914', bot: '#050914', stroke: '#050914', sw: 24 },
  { z: -19, x: 4.8, y: 20.0, top: '#070e22', bot: '#070e22', stroke: '#060c1c', sw: 22 },
  { z: -16, x: 4.0, y: 17.0, top: '#660015', bot: '#7a2200', stroke: '#081126', sw: 11 },
  { z: -13, x: 3.2, y: 14.0, top: '#870219', bot: '#9c2f00', stroke: '#081126', sw: 10 },
  { z: -10, x: 2.4, y: 11.0, top: '#a8061c', bot: '#bd3f00', stroke: '#081126', sw: 9 },
  { z: -7, x: 1.6, y: 8.0, top: '#c40f22', bot: '#d95300', stroke: '#081126', sw: 8 },
  { z: -4, x: 0.8, y: 4.5, top: '#de1e28', bot: '#f06e00', stroke: '#081126', sw: 7 },
];

const VB = '0 -76 680 356';
const POSE = 'translate(340 156) rotate(-3.2) skewX(-6.5) translate(-340 -156)';
const ARC = 'M 52,146 Q 340,90 628,146';

/** Costruisce la fascia a scacchi curva lungo la base dello scudo. */
function checkers() {
  const cols = 16, rows = 2, x0 = 136, y0 = 200, cw = 25.5, ch = 16;
  let out = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dark = (r + c) % 2 === 0;
      const x = x0 + c * cw - r * 3;
      const y = y0 + r * ch + Math.sin((c / (cols - 1)) * Math.PI) * 18;
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(cw + 0.8).toFixed(1)}" height="${(ch + 0.8).toFixed(1)}" fill="${dark ? '#080f22' : '#f4f8ff'}"/>`;
    }
  }
  return out;
}

/** Restituisce l'HTML del logo 3D (usabile dentro <h1> o qualsiasi contenitore). */
export function titleMarkup(size = 'hero') {
  const id = `ff${++seq}`;
  const mini = size === 'mini';
  const layers = mini ? [DEPTHS[0], DEPTHS[3], DEPTHS[6]] : DEPTHS;

  const trophySvg = `
    <svg class="ff-layer ff-trophy" viewBox="${VB}" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-t-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff9bd"/>
          <stop offset="26%" stop-color="#ffe033"/>
          <stop offset="58%" stop-color="#f59e0b"/>
          <stop offset="84%" stop-color="#c96400"/>
          <stop offset="100%" stop-color="#ffe566"/>
        </linearGradient>
        <linearGradient id="${id}-t-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffd9"/>
          <stop offset="50%" stop-color="#ffd21f"/>
          <stop offset="100%" stop-color="#b85b00"/>
        </linearGradient>
        <linearGradient id="${id}-t-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#b85800"/>
          <stop offset="100%" stop-color="#5e2300"/>
        </linearGradient>
        <radialGradient id="${id}-t-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffe44d" stop-opacity=".58"/>
          <stop offset="55%" stop-color="#ff9900" stop-opacity=".18"/>
          <stop offset="100%" stop-color="#ff9900" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g transform="rotate(-3.2 340 156)">
        <circle cx="340" cy="4" r="108" fill="url(#${id}-t-halo)"/>
        <g stroke="#ffe878" stroke-width="3.5" stroke-linecap="round" opacity=".55">
          <line x1="340" y1="-68" x2="340" y2="-52"/>
          <line x1="274" y1="-58" x2="284" y2="-44"/>
          <line x1="406" y1="-58" x2="396" y2="-44"/>
          <line x1="226" y1="-26" x2="242" y2="-18"/>
          <line x1="454" y1="-26" x2="438" y2="-18"/>
        </g>
        <path d="M 272,-34 C 216,-36 212,26 266,40 L 274,24 C 236,14 238,-18 274,-18 Z" fill="url(#${id}-t-gold)" stroke="#071024" stroke-width="7.5" stroke-linejoin="round"/>
        <path d="M 408,-34 C 464,-36 468,26 414,40 L 406,24 C 444,14 442,-18 406,-18 Z" fill="url(#${id}-t-gold)" stroke="#071024" stroke-width="7.5" stroke-linejoin="round"/>
        <path d="M 316,58 L 364,58 L 372,118 L 308,118 Z" fill="url(#${id}-t-dark)" stroke="#071024" stroke-width="8" stroke-linejoin="round"/>
        <path d="M 254,-46 L 426,-46 C 424,22 396,68 340,74 C 284,68 256,22 254,-46 Z" fill="url(#${id}-t-gold)" stroke="#071024" stroke-width="9" stroke-linejoin="round"/>
        <ellipse cx="340" cy="-46" rx="88" ry="15" fill="url(#${id}-t-rim)" stroke="#071024" stroke-width="8"/>
        <ellipse cx="340" cy="-47" rx="68" ry="7.5" fill="#9e4c00" opacity=".62"/>
        <path d="M 276,-30 C 278,12 294,42 316,56 C 304,34 294,6 294,-30 Z" fill="#ffffff" opacity=".62"/>
        <path d="M 398,-26 C 396,10 384,38 368,52" fill="none" stroke="#fff6b8" stroke-width="4.5" stroke-linecap="round" opacity=".5"/>
        <path d="M 340,-22 L 347,-6 L 364,-4 L 351,7 L 355,24 L 340,15 L 325,24 L 329,7 L 316,-4 L 333,-6 Z" fill="#fff9cc" stroke="#9e4400" stroke-width="3.2" stroke-linejoin="round"/>
      </g>
    </svg>`;

  const crestSvg = `
    <svg class="ff-layer ff-crest" viewBox="${VB}" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-c-wing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="32%" stop-color="#cfe4ff"/>
          <stop offset="68%" stop-color="#6d92c4"/>
          <stop offset="100%" stop-color="#28426e"/>
        </linearGradient>
        <linearGradient id="${id}-c-shield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2ca3ff"/>
          <stop offset="48%" stop-color="#104cc4"/>
          <stop offset="100%" stop-color="#071a52"/>
        </linearGradient>
        <linearGradient id="${id}-c-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="48%" stop-color="#d4e8ff"/>
          <stop offset="100%" stop-color="#7fa4d4"/>
        </linearGradient>
        <clipPath id="${id}-c-check">
          <path d="M 140,198 Q 340,238 540,198 L 534,230 Q 340,274 146,230 Z"/>
        </clipPath>
      </defs>
      <g transform="rotate(-3.2 340 156)">
        <g fill="url(#${id}-c-wing)" stroke="#071024" stroke-width="6.5" stroke-linejoin="round">
          <path d="M 122,94 L 22,78 L 58,114 L 10,128 L 62,152 L 30,174 L 118,176 Z"/>
          <path d="M 558,94 L 658,78 L 622,114 L 670,128 L 618,152 L 650,174 L 562,176 Z"/>
        </g>
        <path d="M 116,84 Q 340,34 564,84 L 540,226 Q 340,278 140,226 Z" fill="url(#${id}-c-shield)" stroke="#071024" stroke-width="14" stroke-linejoin="round"/>
        <g clip-path="url(#${id}-c-check)" opacity=".95">${checkers()}</g>
        <path d="M 116,84 Q 340,34 564,84 L 540,226 Q 340,278 140,226 Z" fill="none" stroke="url(#${id}-c-rim)" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M 134,92 Q 340,50 546,92 L 538,128 Q 340,94 142,128 Z" fill="#ffffff" opacity=".16"/>
        <path d="M 32,198 L 94,192 M 54,213 L 108,208" stroke="#ffd21f" stroke-width="4.8" stroke-linecap="round" opacity=".9"/>
        <path d="M 586,192 L 648,198 M 572,208 L 626,213" stroke="#38c6ff" stroke-width="4.8" stroke-linecap="round" opacity=".9"/>
      </g>
    </svg>`;

  const depthSvgs = layers.map((d, i) => `
    <svg class="ff-layer ff-depth" style="--z:${d.z}px" viewBox="${VB}" aria-hidden="true">
      <defs><path id="${id}-d${i}" d="${ARC}"/></defs>
      <g transform="translate(${d.x} ${d.y}) ${POSE}">
        <text class="ff-word" font-size="108" letter-spacing="3.5" fill="${d.top}" stroke="${d.stroke}" stroke-width="${d.sw}" stroke-linejoin="round" paint-order="stroke fill"><textPath href="#${id}-d${i}" startOffset="50%" text-anchor="middle">FORMULA</textPath></text>
        <text class="ff-word" x="342" y="232" text-anchor="middle" font-size="138" letter-spacing="6" fill="${d.bot}" stroke="${d.stroke}" stroke-width="${d.sw}" stroke-linejoin="round" paint-order="stroke fill">FOLLE</text>
      </g>
    </svg>`).join('');

  const rimSvg = `
    <svg class="ff-layer ff-rim" viewBox="${VB}" aria-hidden="true">
      <defs><path id="${id}-r-arc" d="${ARC}"/></defs>
      <g transform="${POSE}">
        <text class="ff-word" font-size="108" letter-spacing="3.5" fill="none" stroke="#081126" stroke-width="21" stroke-linejoin="round"><textPath href="#${id}-r-arc" startOffset="50%" text-anchor="middle">FORMULA</textPath></text>
        <text class="ff-word" x="342" y="232" text-anchor="middle" font-size="138" letter-spacing="6" fill="none" stroke="#081126" stroke-width="23" stroke-linejoin="round">FOLLE</text>
        <text class="ff-word" font-size="108" letter-spacing="3.5" fill="none" stroke="#ffffff" stroke-width="9" stroke-linejoin="round"><textPath href="#${id}-r-arc" startOffset="50%" text-anchor="middle">FORMULA</textPath></text>
        <text class="ff-word" x="342" y="232" text-anchor="middle" font-size="138" letter-spacing="6" fill="none" stroke="#fff8d6" stroke-width="9.5" stroke-linejoin="round">FOLLE</text>
      </g>
    </svg>`;

  const faceSvg = `
    <svg class="ff-layer ff-face" viewBox="${VB}" aria-hidden="true">
      <defs>
        <path id="${id}-f-arc" d="${ARC}"/>
        <linearGradient id="${id}-f-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffb486"/>
          <stop offset="22%" stop-color="#ff482e"/>
          <stop offset="56%" stop-color="#ee0f24"/>
          <stop offset="86%" stop-color="#c40022"/>
          <stop offset="100%" stop-color="#ff6438"/>
        </linearGradient>
        <linearGradient id="${id}-f-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffcc"/>
          <stop offset="24%" stop-color="#ffea38"/>
          <stop offset="56%" stop-color="#ffae00"/>
          <stop offset="86%" stop-color="#ff6200"/>
          <stop offset="100%" stop-color="#ffdc4d"/>
        </linearGradient>
        <linearGradient id="${id}-f-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".86"/>
          <stop offset="55%" stop-color="#ffffff" stop-opacity=".22"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${id}-f-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="38%" stop-color="#ffffff" stop-opacity=".06"/>
          <stop offset="50%" stop-color="#ffffff" stop-opacity=".92"/>
          <stop offset="62%" stop-color="#fff4a8" stop-opacity=".18"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <clipPath id="${id}-f-text">
          <g transform="${POSE}">
            <text class="ff-word" font-size="108" letter-spacing="3.5"><textPath href="#${id}-f-arc" startOffset="50%" text-anchor="middle">FORMULA</textPath></text>
            <text class="ff-word" x="342" y="232" text-anchor="middle" font-size="138" letter-spacing="6">FOLLE</text>
          </g>
        </clipPath>
      </defs>
      <g transform="${POSE}">
        <text class="ff-word" font-size="108" letter-spacing="3.5" fill="url(#${id}-f-red)" stroke="#081126" stroke-width="4.8" stroke-linejoin="round" paint-order="stroke fill"><textPath href="#${id}-f-arc" startOffset="50%" text-anchor="middle">FORMULA</textPath></text>
        <text class="ff-word" x="342" y="232" text-anchor="middle" font-size="138" letter-spacing="6" fill="url(#${id}-f-gold)" stroke="#081126" stroke-width="4.8" stroke-linejoin="round" paint-order="stroke fill">FOLLE</text>
      </g>
      <g clip-path="url(#${id}-f-text)" pointer-events="none">
        <path d="M 20,20 L 660,20 L 660,94 Q 340,62 20,104 Z" fill="url(#${id}-f-gloss)"/>
        <path d="M 70,130 L 610,120 L 610,182 Q 340,158 70,188 Z" fill="url(#${id}-f-gloss)" opacity=".88"/>
        <rect class="ff-shine" x="-260" y="-40" width="175" height="420" fill="url(#${id}-f-shine)"/>
      </g>
    </svg>`;

  const sparklesSvg = mini ? '' : `
    <svg class="ff-layer ff-sparkles" viewBox="${VB}" aria-hidden="true">
      <g transform="translate(88 46)"><path class="ff-star s1" d="M0-22 L5-5 L22 0 L5 5 L0 22 L-5 5 L-22 0 L-5-5 Z" fill="#fff7a8" stroke="#ff9900" stroke-width="2"/></g>
      <g transform="translate(604 52)"><path class="ff-star s2" d="M0-25 L5.5-5.5 L25 0 L5.5 5.5 L0 25 L-5.5 5.5 L-25 0 L-5.5-5.5 Z" fill="#ffffff" stroke="#38c6ff" stroke-width="2"/></g>
      <g transform="translate(566 238)"><path class="ff-star s3" d="M0-17 L4-4 L17 0 L4 4 L0 17 L-4 4 L-17 0 L-4-4 Z" fill="#ffe63b" stroke="#ff5500" stroke-width="1.8"/></g>
      <g transform="translate(116 244)"><path class="ff-star s4" d="M0-15 L3.5-3.5 L15 0 L3.5 3.5 L0 15 L-3.5 3.5 L-15 0 L-3.5-3.5 Z" fill="#b8f0ff" stroke="#1e88ff" stroke-width="1.5"/></g>
      <g transform="translate(262 -44)"><path class="ff-star s5" d="M0-14 L3.2-3.2 L14 0 L3.2 3.2 L0 14 L-3.2 3.2 L-14 0 L-3.2-3.2 Z" fill="#ffffff"/></g>
      <g transform="translate(418 -46)"><path class="ff-star s6" d="M0-16 L3.6-3.6 L16 0 L3.6 3.6 L0 16 L-3.6 3.6 L-16 0 L-3.6-3.6 Z" fill="#fff4a8" stroke="#ffaa00" stroke-width="1.5"/></g>
    </svg>`;

  return `<span class="ff-sr">Formula Folle</span><span class="ff-logo ff-${size}" aria-hidden="true"><span class="ff-tilt"><span class="ff-stage"><span class="ff-glow"></span>${trophySvg}${crestSvg}${depthSvgs}${rimSvg}${faceSvg}${sparklesSvg}</span></span></span>`;
}

/** Riempie un <h1> con il logo 3D e attiva il rimbalzo turbo al tocco / inclinazione al cursore. */
export function mountTitle(el, size = 'hero') {
  if (!el) return;
  el.classList.add('ff-heading');
  el.innerHTML = titleMarkup(size);
  const logo = el.querySelector('.ff-logo');
  if (!logo || logo.dataset.wired) return;
  logo.dataset.wired = '1';
  logo.addEventListener('pointerdown', () => {
    logo.classList.remove('is-rev');
    void logo.offsetWidth;
    logo.classList.add('is-rev');
    logo.dispatchEvent(new CustomEvent('ff-rev', { bubbles: true }));
  });
  logo.addEventListener('animationend', (e) => {
    if (e.animationName === 'ff-rev') logo.classList.remove('is-rev');
  });
  if (size === 'hero' && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const tilt = logo.querySelector('.ff-tilt');
    addEventListener('pointermove', (e) => {
      if (!logo.offsetParent) return;
      const r = logo.getBoundingClientRect();
      const cx = (e.clientX - (r.left + r.width / 2)) / Math.max(220, innerWidth * 0.45);
      const cy = (e.clientY - (r.top + r.height / 2)) / Math.max(180, innerHeight * 0.45);
      tilt.style.setProperty('--my', `${(Math.max(-1, Math.min(1, cx)) * 9).toFixed(2)}deg`);
      tilt.style.setProperty('--mx', `${(Math.max(-1, Math.min(1, -cy)) * 7).toFixed(2)}deg`);
    }, { passive: true });
  }
}
