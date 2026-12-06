#!/usr/bin/env node
/**
 * Génère les illustrations des vignettes d'articles et de la page /bonus.
 *
 *   node scripts/generate-illustrations.mjs
 *
 * Sortie : src/assets/illustrations/<theme>-<n>.svg (+ guide.svg, a-propos-*.svg).
 * Aucune illustration ne contient de texte : le titre reste en HTML.
 * Le rendu est déterministe (étoiles tirées d'une graine fixe), donc
 * relancer le script ne change pas les fichiers.
 *
 * Couleurs : charte Nuit / Indigo / Lune (voir src/styles.scss).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'illustrations');
const W = 640;
const H = 400;

/* ---------- Palettes ---------- */
const PALETTES = {
  // Ciel nuit, collines indigo, lune dorée
  nuit:   { bg: '#0E1330', far: '#1B2150', near: '#2E3670', accent: '#F3C969', detail: '#AEB6FF', soft: '#C9CEF5', star: '#AEB6FF', surface: '#1B2150', ink: '#0E1330' },
  // Indigo profond
  indigo: { bg: '#2A3394', far: '#232C85', near: '#161C66', accent: '#F3C969', detail: '#C9CEF5', soft: '#ECEEFF', star: '#ECEEFF', surface: '#161C66', ink: '#0E1330' },
  // Fond clair « lune », formes indigo
  lune:   { bg: '#FFF4D6', far: '#F7E2A8', near: '#F3C969', accent: '#2A3394', detail: '#2A3394', soft: '#ECEEFF', star: '#2A3394', surface: '#FFFFFF', ink: '#161C66' },
  // Fond clair « brume », formes nuit
  brume:  { bg: '#ECEEFF', far: '#C9CEF5', near: '#AEB6FF', accent: '#F3C969', detail: '#2A3394', soft: '#FFFFFF', star: '#2A3394', surface: '#FFFFFF', ink: '#161C66' },
};

/* ---------- Outils ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isLight = p => p === PALETTES.lune || p === PALETTES.brume;

const r1 = n => Math.round(n * 10) / 10;

/** Croissant du logo Lune-Z (viewBox 64), placé et mis à l'échelle. */
function moon(cx, cy, size, fill) {
  const s = size / 50;
  const x = r1(cx - 30 * s);
  const y = r1(cy - 32 * s);
  return `<path transform="translate(${x} ${y}) scale(${r1(s * 100) / 100})" d="M26.48 9.25A25 25 0 1 0 54.75 37.52A20 20 0 0 1 26.48 9.25Z" fill="${fill}"/>`;
}

function stars(rand, p, count, { yMax = H * 0.62, avoid } = {}) {
  let out = '';
  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < count * 20) {
    const x = r1(16 + rand() * (W - 32));
    const y = r1(14 + rand() * (yMax - 14));
    if (avoid && x > avoid[0] && x < avoid[2] && y > avoid[1] && y < avoid[3]) { continue; }
    const r = r1(0.9 + rand() * 1.6);
    const o = r1(0.35 + rand() * 0.55);
    const fill = rand() < 0.15 ? p.accent : p.star;
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`;
    placed++;
  }
  // Deux étoiles à quatre branches
  for (let i = 0; i < 2; i++) {
    const x = r1(40 + rand() * (W - 80));
    const y = r1(24 + rand() * (yMax * 0.6));
    if (avoid && x > avoid[0] - 10 && x < avoid[2] + 10 && y > avoid[1] - 10 && y < avoid[3] + 10) { continue; }
    const k = r1(5 + rand() * 3);
    out += `<path d="M${x} ${r1(y - k)}Q${x} ${y} ${r1(x + k)} ${y}Q${x} ${y} ${x} ${r1(y + k)}Q${x} ${y} ${r1(x - k)} ${y}Q${x} ${y} ${x} ${r1(y - k)}Z" fill="${p.accent}" opacity=".9"/>`;
  }
  return out;
}

/** Petites étoiles dans un rectangle [x0, y0, x1, y1]. */
function dots(rand, [x0, y0, x1, y1], count, fill) {
  let out = '';
  for (let i = 0; i < count; i++) {
    out += `<circle cx="${r1(x0 + rand() * (x1 - x0))}" cy="${r1(y0 + rand() * (y1 - y0))}" r="${r1(0.9 + rand() * 1.2)}" fill="${fill}" opacity="${r1(0.4 + rand() * 0.5)}"/>`;
  }
  return out;
}

function hills(p, flip = false) {
  const far = 'M0 292C96 262 188 268 284 288S476 250 640 266V400H0Z';
  const near = 'M0 336C120 312 232 318 352 334S540 318 640 326V400H0Z';
  const t = flip ? ' transform="matrix(-1 0 0 1 640 0)"' : '';
  return `<g${t}><path d="${far}" fill="${p.far}"/><path d="${near}" fill="${p.near}"/></g>`;
}

function cloud(x, y, s, fill, opacity = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}" opacity="${opacity}"><circle cx="38" cy="34" r="26"/><circle cx="72" cy="24" r="32"/><circle cx="106" cy="38" r="22"/><rect x="12" y="34" width="118" height="26" rx="13"/></g>`;
}

/* ---------- Motifs ---------- */
const MOTIFS = {
  // Lune et collines
  moonHills(p, rand, v) {
    const left = v % 2 === 1;
    const mx = left ? 170 : 460;
    return stars(rand, p, 26, { avoid: [mx - 80, 40, mx + 80, 200] })
      + moon(mx, 128, 120, p.accent)
      + hills(p, left);
  },

  // Lune derrière les nuages
  cloudMoon(p, rand, v) {
    const left = v % 2 === 1;
    const mx = left ? 230 : 390;
    return stars(rand, p, 24, { avoid: [mx - 90, 50, mx + 90, 250] })
      + moon(mx, 160, 150, p.accent)
      + cloud(left ? 250 : 210, 176, 1.5, p.near)
      + cloud(left ? 60 : 430, 250, 1, p.far, 0.95)
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`;
  },

  // Fenêtre ouverte sur la nuit, rideaux
  window(p, rand) {
    const sky = isLight(p) ? PALETTES.nuit.bg : '#0B0F26';
    return stars(rand, p, 18, { avoid: [196, 40, 444, 330] })
      + `<rect x="210" y="56" width="220" height="250" rx="110" ry="110" fill="${sky}"/>`
      + `<rect x="210" y="166" width="220" height="140" fill="${sky}"/>`
      + dots(rng(7), [236, 120, 410, 290], 9, PALETTES.nuit.star)
      + moon(382, 128, 52, PALETTES.nuit.accent)
      + `<path d="M320 56V306M210 196H430" stroke="${p.surface}" stroke-width="8"/>`
      + `<rect x="210" y="56" width="220" height="250" rx="110" ry="110" fill="none" stroke="${p.surface}" stroke-width="12"/>`
      + `<path d="M170 40C230 120 214 240 196 330H150V40Z" fill="${p.near}"/>`
      + `<path d="M470 40C410 120 426 240 444 330H490V40Z" fill="${p.near}"/>`
      + `<rect x="140" y="30" width="360" height="12" rx="6" fill="${p.detail}"/>`
      + `<rect x="186" y="316" width="268" height="14" rx="7" fill="${p.detail}"/>`
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`;
  },

  // Réveil
  clock(p, rand, v) {
    const cx = v % 2 ? 340 : 300;
    const cy = 214;
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const r0 = i % 3 === 0 ? 62 : 70;
      ticks += `<path d="M${r1(cx + Math.sin(a) * r0)} ${r1(cy - Math.cos(a) * r0)}L${r1(cx + Math.sin(a) * 78)} ${r1(cy - Math.cos(a) * 78)}"/>`;
    }
    const face = isLight(p) ? p.surface : p.near;
    return stars(rand, p, 22, { avoid: [cx - 140, 60, cx + 140, 340] })
      + moon(v % 2 ? 120 : 520, 96, 64, p.accent)
      + `<path d="M${cx - 64} ${cy - 80}a34 34 0 0 1 46-22z" fill="${p.accent}"/>`
      + `<path d="M${cx + 64} ${cy - 80}a34 34 0 0 0-46-22z" fill="${p.accent}"/>`
      + `<path d="M${cx - 60} ${cy + 82}l-22 26M${cx + 60} ${cy + 82}l22 26" stroke="${p.detail}" stroke-width="10" stroke-linecap="round"/>`
      + `<circle cx="${cx}" cy="${cy}" r="98" fill="${face}" stroke="${p.detail}" stroke-width="10"/>`
      + `<g stroke="${p.detail}" stroke-width="5" stroke-linecap="round" opacity=".8">${ticks}</g>`
      + `<path d="M${cx} ${cy}L${cx - 30} ${cy - 30}M${cx} ${cy}L${cx + 44} ${cy - 22}" stroke="${p.ink === '#0E1330' && face === p.near ? p.soft : p.ink}" stroke-width="8" stroke-linecap="round"/>`
      + `<circle cx="${cx}" cy="${cy}" r="9" fill="${p.accent}"/>`
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`;
  },

  // Respiration : ondes calmes
  waves(p, rand, v) {
    let out = stars(rand, p, 22, { yMax: 170 });
    out += moon(v % 2 ? 140 : 500, 96, 74, p.accent);
    for (let i = 0; i < 5; i++) {
      const y = 196 + i * 34;
      const a = 22 - i * 2;
      const ph = (i % 2) * 80 + (v % 2) * 40;
      let d = `M-40 ${y}`;
      for (let x = -40; x < W + 40; x += 160) {
        d += `C${x + 40 + ph % 40} ${y - a} ${x + 120 - ph % 40} ${y + a} ${x + 160} ${y}`;
      }
      out += `<path d="${d}" fill="none" stroke="${i === 2 ? p.accent : p.detail}" stroke-width="${i === 2 ? 7 : 5}" stroke-linecap="round" opacity="${r1(1 - i * 0.14)}"/>`;
    }
    return out;
  },

  // Lit et oreiller
  bed(p, rand, v) {
    const flip = v % 2 === 1;
    const g = `<g${flip ? ' transform="matrix(-1 0 0 1 640 0)"' : ''}>`
      + `<rect x="430" y="70" width="120" height="120" rx="14" fill="${PALETTES.nuit.bg}" stroke="${p.surface}" stroke-width="8"/>`
      + dots(rng(11), [444, 84, 536, 176], 5, PALETTES.nuit.star)
      + moon(492, 132, 50, PALETTES.nuit.accent)
      + `<rect x="96" y="176" width="30" height="168" rx="12" fill="${p.detail}"/>`
      + `<rect x="110" y="262" width="404" height="48" rx="12" fill="${p.surface}"/>`
      + `<rect x="110" y="300" width="404" height="22" rx="8" fill="${p.near}"/>`
      + `<path d="M120 322v30M504 322v30" stroke="${p.detail}" stroke-width="12" stroke-linecap="round"/>`
      + `<rect x="138" y="226" width="104" height="44" rx="22" fill="${p.soft}"/>`
      + `<path d="M228 258C270 238 330 232 380 238C430 244 474 236 520 246V306H228Z" fill="${p.accent}"/>`
      + `<path d="M268 276C320 266 380 268 450 274" fill="none" stroke="${p.ink}" stroke-width="4" stroke-linecap="round" opacity=".18"/>`
      + `</g>`;
    return stars(rand, p, 16, { yMax: 200, avoid: flip ? [80, 60, 220, 200] : [420, 60, 560, 200] })
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`
      + g;
  },

  // Tasse fumante (tisane du soir)
  cup(p, rand, v) {
    const cx = v % 2 ? 360 : 290;
    return stars(rand, p, 20, { avoid: [cx - 120, 40, cx + 140, 360] })
      + moon(v % 2 ? 130 : 520, 92, 62, p.accent)
      + `<g fill="none" stroke="${p.detail}" stroke-width="7" stroke-linecap="round" opacity=".75">`
      + `<path d="M${cx - 30} 176c-18-22 18-34 0-58s14-32 4-48"/><path d="M${cx + 6} 170c-16-20 16-30 0-52s12-30 4-44"/><path d="M${cx + 40} 176c-18-22 18-34 0-58"/></g>`
      + `<ellipse cx="${cx + 6}" cy="324" rx="128" ry="18" fill="${p.near}"/>`
      + `<path d="M${cx + 76} 222c48-4 56 58 4 64" fill="none" stroke="${p.surface}" stroke-width="16"/>`
      + `<path d="M${cx - 76} 196H${cx + 88}V270c0 34-30 52-62 52H${cx - 14}c-32 0-62-18-62-52Z" fill="${p.surface}"/>`
      + `<rect x="${cx - 76}" y="226" width="164" height="18" fill="${p.accent}"/>`
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`;
  },

  // Lampe de chevet et livres
  lamp(p, rand, v) {
    const x = v % 2 ? 380 : 220;
    return stars(rand, p, 20, { avoid: [x - 120, 40, x + 160, 360] })
      + moon(v % 2 ? 140 : 520, 96, 60, p.accent)
      + `<path d="M${x - 16} 130L${x - 130} 330H${x + 170}L${x + 56} 130Z" fill="${isLight(p) ? '#FFFFFF' : p.accent}" opacity="${isLight(p) ? '.75' : '.16'}"/>`
      + `<path d="M${x - 30} 70H${x + 70}L${x + 96} 136H${x - 56}Z" fill="${p.accent}"/>`
      + `<rect x="${x + 14}" y="136" width="12" height="104" fill="${p.detail}"/>`
      + `<rect x="${x - 26}" y="232" width="92" height="16" rx="8" fill="${p.detail}"/>`
      + `<rect x="${x - 110}" y="248" width="270" height="22" rx="8" fill="${p.surface}"/>`
      + `<rect x="${x - 96}" y="270" width="242" height="82" fill="${p.near}"/>`
      + `<rect x="${x + 92}" y="214" width="58" height="14" rx="4" fill="${p.soft}"/>`
      + `<rect x="${x + 86}" y="228" width="70" height="20" rx="4" fill="${p.detail}"/>`
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`;
  },

  // Livre ouvert, la lune s'en échappe
  book(p, rand, v) {
    const cx = 320;
    return stars(rand, p, 26, { yMax: 230, avoid: [cx - 70, 50, cx + 70, 180] })
      + moon(cx + (v % 2 ? -10 : 10), 120, 92, p.accent)
      + `<ellipse cx="${cx}" cy="338" rx="210" ry="16" fill="${p.near}"/>`
      + `<path d="M${cx} 236C${cx - 50} 214 ${cx - 130} 210 ${cx - 190} 226V330C${cx - 130} 316 ${cx - 50} 318 ${cx} 336Z" fill="${p.soft}"/>`
      + `<path d="M${cx} 236C${cx + 50} 214 ${cx + 130} 210 ${cx + 190} 226V330C${cx + 130} 316 ${cx + 50} 318 ${cx} 336Z" fill="#FFFFFF"/>`
      + `<path d="M${cx} 236V336" stroke="${p.detail}" stroke-width="4"/>`
      + `<g stroke="${p.detail}" stroke-width="5" stroke-linecap="round" opacity=".35"><path d="M${cx - 160} 254C${cx - 110} 244 ${cx - 60} 246 ${cx - 24} 258M${cx - 160} 278C${cx - 110} 268 ${cx - 60} 270 ${cx - 24} 282M${cx - 160} 302C${cx - 120} 294 ${cx - 80} 294 ${cx - 50} 302"/><path d="M${cx + 24} 258C${cx + 60} 246 ${cx + 110} 244 ${cx + 160} 254M${cx + 24} 282C${cx + 60} 270 ${cx + 110} 268 ${cx + 160} 278"/></g>`
      + `<g fill="${p.accent}"><circle cx="${cx - 40}" cy="200" r="4"/><circle cx="${cx + 52}" cy="190" r="3"/><circle cx="${cx - 14}" cy="176" r="2.5"/></g>`;
  },

  // Lever du jour : la lune s'efface, le soleil se lève (première nuit complète)
  dawn(p, rand) {
    let rays = '';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i + 1) * (Math.PI / 10);
      rays += `<path d="M${r1(320 + Math.cos(a) * 104)} ${r1(300 + Math.sin(a) * 104)}L${r1(320 + Math.cos(a) * 150)} ${r1(300 + Math.sin(a) * 150)}"/>`;
    }
    return `<g opacity=".35">${stars(rand, p, 14, { yMax: 140, avoid: [150, 120, 490, 320] })}</g>`
      + `<g opacity=".45">${moon(116, 88, 54, p.detail)}</g>`
      + `<g stroke="${PALETTES.nuit.accent}" stroke-width="7" stroke-linecap="round" opacity=".7">${rays}</g>`
      + `<circle cx="320" cy="300" r="86" fill="${PALETTES.nuit.accent}"/>`
      + hills(p);
  },

  // Jauge (tests)
  gauge(p, rand, v) {
    const cx = 320;
    const cy = 290;
    const r = 150;
    const arc = (a0, a1) => {
      const p0 = [cx + r * Math.cos(Math.PI + a0), cy + r * Math.sin(Math.PI + a0)];
      const p1 = [cx + r * Math.cos(Math.PI + a1), cy + r * Math.sin(Math.PI + a1)];
      return `M${r1(p0[0])} ${r1(p0[1])}A${r} ${r} 0 0 1 ${r1(p1[0])} ${r1(p1[1])}`;
    };
    const needle = v % 2 ? 2.2 : 0.9;
    const nx = r1(cx + 118 * Math.cos(Math.PI + needle));
    const ny = r1(cy + 118 * Math.sin(Math.PI + needle));
    return stars(rand, p, 24, { yMax: 300, avoid: [cx - 190, 110, cx + 190, 320] })
      + moon(v % 2 ? 110 : 530, 86, 58, p.accent)
      + `<g fill="none" stroke-width="30">`
      + `<path d="${arc(0.04, 1.0)}" stroke="${p.soft}"/>`
      + `<path d="${arc(1.08, 2.06)}" stroke="${p.detail}"/>`
      + `<path d="${arc(2.14, 3.1)}" stroke="${p.accent}"/></g>`
      + `<path d="M${cx} ${cy}L${nx} ${ny}" stroke="${p.ink === '#0E1330' && p.bg !== PALETTES.brume.bg && p.bg !== PALETTES.lune.bg ? p.soft : p.ink}" stroke-width="10" stroke-linecap="round"/>`
      + `<circle cx="${cx}" cy="${cy}" r="18" fill="${p.accent}"/>`
      + `<rect x="0" y="330" width="${W}" height="70" fill="${p.far}"/>`;
  },

  // Questionnaire coché (tests)
  checklist(p, rand, v) {
    const x = v % 2 ? 250 : 220;
    let rows = '';
    for (let i = 0; i < 3; i++) {
      const y = 132 + i * 66;
      const done = i < 2;
      rows += `<circle cx="${x + 46}" cy="${y}" r="17" fill="${done ? p.accent : 'none'}" stroke="${done ? p.accent : p.detail}" stroke-width="4"/>`;
      if (done) {
        rows += `<path d="M${x + 38} ${y}l6 7 12-14" fill="none" stroke="${PALETTES.nuit.bg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      rows += `<rect x="${x + 80}" y="${y - 12}" width="${[110, 86, 100][i]}" height="10" rx="5" fill="${p.detail}" opacity=".55"/>`;
      rows += `<rect x="${x + 80}" y="${y + 4}" width="${[70, 96, 60][i]}" height="8" rx="4" fill="${p.detail}" opacity=".3"/>`;
    }
    return stars(rand, p, 22, { avoid: [x - 20, 60, x + 260, 360] })
      + moon(v % 2 ? 130 : 540, 100, 66, p.accent)
      + `<rect x="${x}" y="78" width="230" height="250" rx="22" fill="${p.surface}"/>`
      + `<rect x="${x + 70}" y="66" width="90" height="26" rx="13" fill="${p.detail}"/>`
      + rows
      + `<rect x="0" y="352" width="${W}" height="48" fill="${p.far}"/>`;
  },
};

/* ---------- Thèmes (une catégorie = un thème, 6 variantes) ---------- */
const THEMES = {
  sommeil:  [['moonHills', 'indigo'], ['book', 'indigo'], ['cloudMoon', 'brume'], ['window', 'nuit'], ['moonHills', 'lune'], ['cloudMoon', 'nuit']],
  insomnie: [['clock', 'nuit'], ['window', 'indigo'], ['clock', 'lune'], ['lamp', 'nuit'], ['cloudMoon', 'nuit'], ['clock', 'brume']],
  apnee:    [['waves', 'nuit'], ['bed', 'indigo'], ['waves', 'brume'], ['moonHills', 'indigo'], ['waves', 'indigo'], ['bed', 'lune']],
  hygiene:  [['bed', 'nuit'], ['cup', 'indigo'], ['lamp', 'brume'], ['book', 'nuit'], ['cup', 'lune'], ['bed', 'brume']],
  troubles: [['cloudMoon', 'nuit'], ['waves', 'indigo'], ['window', 'brume'], ['clock', 'indigo'], ['cloudMoon', 'lune'], ['lamp', 'lune']],
  quizz:    [['gauge', 'nuit'], ['checklist', 'indigo'], ['gauge', 'brume'], ['checklist', 'nuit'], ['gauge', 'lune'], ['checklist', 'brume']],
};

function svg(body, bg, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><rect width="${W}" height="${H}" fill="${bg}"/>${body}</svg>\n`;
}

mkdirSync(OUT, { recursive: true });

let total = 0;
for (const [theme, variants] of Object.entries(THEMES)) {
  variants.forEach(([motif, paletteName], index) => {
    const palette = PALETTES[paletteName];
    const seed = [...`${theme}-${index}`].reduce((acc, c) => acc * 31 + c.charCodeAt(0), 7);
    const body = MOTIFS[motif](palette, rng(seed), index);
    const file = join(OUT, `${theme}-${index + 1}.svg`);
    writeFileSync(file, svg(body, palette.bg, 'Illustration'));
    total++;
  });
}

/* Page /a-propos : les trois temps de l'histoire de Romain. */
const ABOUT = {
  'a-propos-nuits': ['clock', 'nuit'],
  'a-propos-recherches': ['book', 'indigo'],
  'a-propos-premiere-nuit': ['dawn', 'brume'],
};
for (const [name, [motif, paletteName]] of Object.entries(ABOUT)) {
  const palette = PALETTES[paletteName];
  const seed = [...name].reduce((acc, c) => acc * 31 + c.charCodeAt(0), 7);
  writeFileSync(join(OUT, `${name}.svg`), svg(MOTIFS[motif](palette, rng(seed), 0), palette.bg, 'Illustration'));
  total++;
}

/* Couverture du guide (page /bonus) : nuit, lune, collines, livre ouvert. */
{
  const p = PALETTES.nuit;
  const body = stars(rng(2026), p, 30, { yMax: 230, avoid: [250, 30, 400, 190] })
    + moon(326, 112, 118, p.accent)
    + hills(p)
    + `<path d="M320 300C276 282 214 280 168 292V352C214 342 276 344 320 360Z" fill="${p.soft}"/>`
    + `<path d="M320 300C364 282 426 280 472 292V352C426 342 364 344 320 360Z" fill="#FFFFFF"/>`
    + `<path d="M320 300V360" stroke="${p.detail}" stroke-width="3"/>`;
  writeFileSync(join(OUT, 'guide.svg'), svg(body, p.bg, 'Illustration'));
  total++;
}

console.log(`${total} illustrations écrites dans ${OUT}`);
