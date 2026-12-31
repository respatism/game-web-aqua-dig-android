// HUD dan panel (DOM). Tidak menyimpan keadaan game; semua aksi diteruskan ke main lewat act().
import { FINAL, MODS, PERKS, card, modMult, type ModId } from './config';
import { nf, t } from './i18n';
import type { Save } from './save';
import type { Sim } from './sim';
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const P: Record<string, string> = {
  wide: 'M4 12 20 4v16Z', focus: 'M3 12h11m0-5 6 5-6 5M14 7v10', mature: 'M12 4v8l5 3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', fork: 'M12 12 3 7v10ZM12 12l9-5v10Z', burn: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 3 3',
  buoy: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M6 6a9 9 0 0 0 0 12M18 6a9 9 0 0 1 0 12', cold: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9', call: 'M4 10v4h4l7 5V5L8 10ZM18 9q2 3 0 6', tank: 'M6 6h12v14H6ZM9 6V3h6v3M6 13h12', thrift: 'M12 20V10M12 10c-4 0-6-2-6-6 4 0 6 2 6 6 0-3 2-5 6-5 0 4-2 6-6 6',
  nova: 'M6 17V11a6 6 0 0 1 12 0v6l2 1H4ZM10 21h4', mend: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11M12 10v5M9.500 12.500h5', dense: 'M4 7q4-3 8 0t8 0M4 12q4-3 8 0t8 0M4 17q4-3 8 0t8 0', gold: 'M4 9l3-5h10l3 5-8 11ZM4 9h16', glass: 'M8 3h8l2 18H6ZM12 3l-2 7 4 4-2 7',
  pause: 'M8 5v14M16 5v14', vol: 'M4 10v4h4l6 5V5L8 10ZM17 9q2 3 0 6', mute: 'M4 10v4h4l6 5V5L8 10ZM17 9l5 6M22 9l-5 6',
};
const svg = (k: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const HEART = 'viewBox="0 0 24 24"><path d="M12 21S3 15 3 8.500A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.500C21 15 12 21 12 21Z"/></svg>';
const btn = (a: string, s: string, c = '', x = '') => `<button class="btn ${c}" data-act="${a}" ${x}>${s}</button>`;
const sw = (a: string, on: boolean, name: string) => `<button class="sw" role="switch" aria-checked="${on}" aria-label="${name}" data-act="${a}"></button>`;
export class Ui {
  private seen: Record<string, string> = {}; panel = el('panel'); private oil = el('oil');
  constructor(act: (a: string, v?: string) => void) {
    document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]'); if (b && !(b as HTMLButtonElement).disabled) act(b.dataset.act!); });
    document.addEventListener('input', e => { const i = e.target as HTMLInputElement; if (i.dataset.range) act('range:' + i.dataset.range, i.value); });
    el('b-pause').dataset.act = 'pause'; el('b-pause').innerHTML = svg('pause'); el('b-mute').dataset.act = 'mute';
  }
  private put(id: string, html: string) { if (this.seen[id] !== html) { this.seen[id] = html; el(id).innerHTML = html; } }
  words(s: Save) { el('b-pause').ariaLabel = t('paused'); el('b-mute').ariaLabel = t('mute'); el('pad0').lastElementChild!.textContent = t('amber'); el('pad1').lastElementChild!.textContent = t('teal'); this.put('b-mute', svg(s.opt.mute ? 'mute' : 'vol')); el('hearts').ariaLabel = '♥'; this.oil.ariaLabel = t('oil'); }
  hud(s: Sim, hue: number, score: number) {
    this.put('hour', s.wave <= FINAL ? t('dawnAt', s.wave) : t('hour', s.wave)); this.put('score', nf(score));
    this.put('hearts', Array.from({ length: s.s.hearts }, (_, i) => `<svg class="${i < s.hearts ? '' : 'off'}" ${HEART}`).join('')); this.put('combo', s.combo > 1 ? `${t('f_convoy', s.combo)} ×${s.mult.toFixed(2).replace(/0$/, '')}` : '');
    const f = s.oil / s.s.tank; (this.oil.firstElementChild as HTMLElement).style.transform = `scaleX(${f.toFixed(3)})`; this.oil.classList.toggle('low', s.dry || f < .25);
    this.put('ups', Object.keys(s.ups).map(id => `<span class="chip ${card(id).branch}" title="${t(id)}">${svg(id)}${s.ups[id] > 1 ? s.ups[id] : ''}</span>`).join(''));
    el('knob').setAttribute('transform', `rotate(${(s.ang * 57.2958).toFixed(1)})`); el('pad0').classList.toggle('sel', hue === 0); el('pad1').classList.toggle('sel', hue === 1);
  }
  tip(s: string) { this.put('tip', s); }
  show(html: string, shade = true) { this.panel.innerHTML = html; this.panel.classList.toggle('shade', shade); this.panel.querySelector('.box,.home')?.classList.add('scroll'); }
  hide() { this.panel.innerHTML = ''; this.panel.classList.remove('shade'); }
  get open() { return !!this.panel.firstChild; }
  iris() { const i = el('iris'); i.classList.remove('go'); void i.offsetWidth; i.classList.add('go'); }
  title(s: Save, day: string, daily: ModId, canInstall: boolean) {
    this.show(`<section class="home"><h1>${t('title')}</h1><p>${t('tag')}</p>
      ${s.run ? btn('cont', t('cont', s.run.wave), 'big') + btn('play', t('play')) : btn('play', t('play') + (s.mods.length ? ` ×${modMult(s.mods).toFixed(1)}` : ''), 'big')}
      <div class="row">${btn('daily', `${t('daily')}<small>${s.daily.day === day && s.daily.best ? t('dbest', nf(s.daily.best)) : t(daily)}</small>`)}${btn('risk', `${t('risk')}<small>${s.mods.length ? s.mods.map(m => t(m)).join(', ') : '×1'}</small>`)}</div>
      <div class="row">${btn('shop', `${t('shop')}<small>${t('embers', nf(s.embers))}</small>`)}${btn('set', `${t('set')}<small>${s.best ? t('best', nf(s.best)) : '&nbsp;'}</small>`)}</div>${canInstall ? btn('install', t('install')) : ''}</section>`, false);
  }
  cards(ids: string[], s: Sim, rolls: number) {
    this.show(`<section class="box wide"><h2>${t('pick')}</h2><div class="cards three">${ids.map((id, i) => { const n = s.ups[id] || 0; return `<button class="card ${card(id).branch}" data-act="card:${i}">${svg(id)}<h3>${t(id)}${n ? `<em>${t('level', n + 1)}</em>` : ''}</h3><p>${t(id + '_d')}</p></button>`; }).join('')}</div>${rolls > 0 ? btn('reroll', t('reroll', rolls)) : ''}</section>`);
  }
  pause() { this.show(`<section class="box"><h2>${t('paused')}</h2>${btn('resume', t('resume'), 'big')}<div class="row">${btn('restart', t('restart'))}${btn('set', t('set'))}${btn('quit', t('quit'))}</div><p class="note">${t('keys')}</p></section>`); }
  end(s: Sim, dawn: boolean, best: boolean, em: number) {
    this.show(`<section class="box end"><h2>${t(dawn ? 'dawn' : 'over')}</h2><div><div class="num huge">${nf(s.score)}</div>${best ? `<b class="badge">${t('newbest')}</b>` : `<span class="note">${t('hour', s.wave)}</span>`}</div>
      <div class="stats"><span>${t('r_ship')}</span><b>${s.docked}</b><span>${t('r_far')}</span><b>${s.farKills}</b><span>${t('r_combo')}</span><b>${s.bestCombo}</b><span>${t('r_ember')}</span><b class="harbor">+${em}</b></div>
      ${dawn ? btn('endless', t('endless'), 'big') : btn('again', t('again'), 'big')}<div class="row">${btn('shop', t('shop'))}${btn('quit', t('quit'))}</div></section>`);
  }
  shop(s: Save) {
    this.show(`<section class="box"><h2>${t('shop')}</h2><b class="harbor">${t('embers', nf(s.embers))}</b><div>${PERKS.map(p => { const n = s.perks[p.id] || 0, c = p.cost[n]; return `<div class="perk"><div><b>${t(p.id)}</b> <span class="pips">${'●'.repeat(n)}${'○'.repeat(p.cost.length - n)}</span><p>${t(p.id + '_d')}</p></div>${c ? btn('buy:' + p.id, t('embers', c), '', s.embers < c ? 'disabled' : '') : `<b class="badge">${t('owned')}</b>`}</div>`; }).join('')}</div>${btn('back', t('close'))}</section>`);
  }
  risk(s: Save) { this.show(`<section class="box"><h2>${t('risk')}</h2><b class="harbor">×${modMult(s.mods).toFixed(1)}</b>${MODS.map(m => `<div class="mod"><div><b>${t(m.id)}</b><p>${t(m.id + '_d')}</p></div>${sw('mod:' + m.id, s.mods.includes(m.id), t(m.id))}</div>`).join('')}${btn('back', t('close'))}</section>`); }
  settings(s: Save) {
    const o = s.opt, seg = (a: string, l: string[], v: string, f: (x: string) => string) => `<div class="seg">${l.map(x => `<button data-act="${a}:${x}" aria-pressed="${x === v}">${f(x)}</button>`).join('')}</div>`, row = (k: string, c: string) => `<div class="set"><span>${t(k)}</span>${c}</div>`, y = this.panel.querySelector('.box')?.scrollTop || 0;
    this.show(`<section class="box"><h2>${t('set')}</h2><div>${row('sfx', `<input type="range" min="0" max="1" step=".05" value="${o.sfx}" data-range="sfx" aria-label="${t('sfx')}">`)}${row('amb', `<input type="range" min="0" max="1" step=".05" value="${o.amb}" data-range="amb" aria-label="${t('amb')}">`)}
      ${(['mute', 'buzz', 'shake', 'ghost', 'dial', 'left'] as const).map(k => row(k, sw('opt:' + k, o[k], t(k)))).join('')}${row('orient', seg('orient', ['auto', 'portrait', 'landscape'], o.orient, x => t('o_' + x)))}${row('lang', seg('lang', ['id', 'en'], o.lang, x => x === 'id' ? 'Indonesia' : 'English'))}</div>
      <div class="row">${btn('full', t('full'))}${btn('tutor', t('tutor'))}</div>${btn('back', t('close'), 'big')}</section>`); const b = this.panel.querySelector('.box'); if (b) b.scrollTop = y;
  }
}
