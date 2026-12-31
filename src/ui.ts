import * as C from './config';
import { Game, Receipt, Stats, sets, statsOf } from './game';
import { Contract, ControlMode, decode, encode, fresh, store } from './save';
import * as I from './icons';
import { sub, tile } from './sprites';
import { Input } from './input';
import { Sound } from './audio';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number) => Math.round(n).toLocaleString('id-ID');
const short = (n: number) => n < 1e5 ? fmt(n) : n < 1e6 ? (n / 1e3).toFixed(0) + ' rb' : (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace('.', ',') + ' jt';
const coin = '<i class="coin"></i>';
type Tab = 'up' | 'gad' | 'mus' | 'con' | 'map';

export class UI {
  g!: Game; private tab: Tab = 'up'; private receipt: Receipt | null = null; private raf = 0; private last: Record<string, string> = {}; private confirm = '';
  private toastT = 0; private tipT = 0; private tips: string[] = [];
  constructor(private input: Input, private snd: Sound) {
    document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (b) this.act(b.dataset.a!, b.dataset.v ?? '', b); });
    // Alat hanya aktif bila diketuk lalu dilepas di tombol yang sama. Pakai pointerup (bukan click) supaya jari kedua tetap terbaca saat jari lain mengemudi.
    const gads = $('gads'); let held: { b: HTMLElement; id: number; x: number; y: number } | null = null;
    const drop = () => { held?.b.classList.remove('hold'); held = null; };
    gads.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-g]'); if (!b || held) return; e.preventDefault(); held = { b, id: e.pointerId, x: e.clientX, y: e.clientY }; b.classList.add('hold'); });
    addEventListener('pointermove', e => { if (held?.id === e.pointerId && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 14) drop(); });
    addEventListener('pointerup', e => { if (held?.id !== e.pointerId) return; const k = held.b.dataset.g as C.GadKey; drop(); this.g.use(k); });
    addEventListener('pointercancel', e => { if (held?.id === e.pointerId) drop(); });
    $('gads').innerHTML = C.GADGETS.map((g, i) => `<button data-g="${g.key}" id="gad-${g.key}" aria-label="${g.name}" title="${g.name} (${i + 1})"><img src="${I.gadIcon(g.key)}" alt=""><b></b></button>`).join('');
  }
  bind(g: Game) { this.g = g; this.applySet(); }
  key(code: string) {
    const n = /^Digit([1-5])$/.exec(code); if (n) this.g.use(C.GADGETS[+n[1] - 1].key);
    if (code === 'Escape' || code === 'KeyP') { if (this.g.mode === 'play') this.act('pause'); else if (!$('pause').hidden) this.act('resume'); }
  }

  // ---------- HUD ----------
  private put(id: string, v: string) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  private bar(id: string, k: number) { const v = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; if (this.last[id] !== v) { this.last[id] = v; $(id).style.transform = v; } }
  private cls(id: string, c: string, on: boolean) { const k = id + '.' + c, v = on ? '1' : ''; if (this.last[k] !== v) { this.last[k] = v; $(id).classList.toggle(c, on); } }
  hud(dt: number) {
    const g = this.g, p = g.p, on = g.mode === 'play' || g.mode === 'rise';
    this.cls('hud', 'on', on); this.cls('ctl', 'on', on);
    if ((this.toastT -= dt) <= 0) this.cls('toast', 'on', false);
    if ((this.tipT -= dt) <= 0) { const n = on ? this.tips.shift() : undefined; if (n) { this.put('tip', n); this.cls('tip', 'on', true); this.tipT = 5; } else { this.cls('tip', 'on', false); this.tipT = 0; } }
    if (!on) return;
    this.bar('o2', p.o2 / g.st.o2); this.put('o2n', String(Math.ceil(p.o2))); this.cls('o2w', 'low', p.o2 < g.st.o2 * .25);
    this.bar('hp', p.hp / g.st.hp); this.put('hpn', String(Math.ceil(Math.max(0, p.hp)))); this.cls('hpw', 'low', p.hp < g.st.hp * .3);
    this.put('money', short(g.s.money)); this.put('depth', p.cy < C.OFF ? '0 m' : `${C.depthM(p.cy)} m`); this.put('cargo', `${g.load}/${g.st.cap}`); this.cls('cargow', 'full', g.load >= g.st.cap);
    this.bar('fev', g.fever / 100); this.cls('fevw', 'on', g.fever > 1 || g.combo > 1); this.cls('fevw', 'max', g.feverT > 0); this.put('combo', g.feverT > 0 ? 'FEVER!' : g.combo > 1 ? `Combo ${g.combo}×` : 'Fever');
    for (const d of C.GADGETS) { const b = $(`gad-${d.key}`).lastElementChild as HTMLElement, n = String(g.s.gad[d.key]); if (b.textContent !== n) { b.textContent = n; b.parentElement!.classList.toggle('off', n === '0'); } }
  }
  toast(m: string, kind = 'info') { const t = $('toast'); t.textContent = m; t.dataset.k = kind; this.cls('toast', 'on', true); this.toastT = 2.8; }
  tip(id: string, m: string) { if (this.g.s.tips.includes(id)) return; this.g.s.tips.push(id); this.tips.push(m); }
  banner(b: number) { const e = $('banner'), z = C.BIOMES[b]; e.innerHTML = `<b>${z.name}</b><span>${z.hint}</span>`; e.style.setProperty('--c', z.accent); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }

  // ---------- Panel ----------
  private open(id: string) { for (const p of document.querySelectorAll<HTMLElement>('.panel')) p.hidden = p.id !== id; this.input.enabled = !id; if (id) this.input.reset(); this.confirm = ''; }
  title() { this.open('title'); $('t-play').textContent = this.g.s.dives ? 'Lanjutkan' : 'Mulai menyelam'; $('t-info').textContent = this.g.s.dives ? `Terdalam ${this.g.s.best} m, relik ${this.g.s.relics.length}/15` : 'Gali, kumpulkan harta, naik sebelum napasmu habis.'; }
  dock(r: Receipt) { this.receipt = r; if (r.total) this.snd.coin(); this.open('dock'); this.drawDock(); this.preview(); }
  private drawDock() {
    const s = this.g.s; this.put('d-money', fmt(s.money));
    const r = this.receipt; $('d-rec').innerHTML = r && r.total ? `<div class="sold">${r.rows.map(x => `<span><img src="${I.oreIcon(x.ore)}" alt="${C.ORES[x.ore].name}">×${x.n}</span>`).join('')}</div><strong>+${fmt(r.total)} ${coin}</strong>` : '<p>Oksigen dan lambung sudah penuh lagi.</p>';
    const done = s.contracts.filter(c => c.have >= c.need).length;
    $('d-tabs').innerHTML = ([['up', 'Bengkel'], ['gad', 'Alat'], ['mus', 'Museum'], ['con', 'Kontrak'], ['map', 'Rute']] as [Tab, string][]).map(([k, n]) => `<button role="tab" data-a="tab" data-v="${k}" aria-selected="${k === this.tab}">${n}${k === 'con' && done ? `<em>${done}</em>` : ''}</button>`).join('');
    $('d-body').innerHTML = { up: () => this.vUp(), gad: () => this.vGad(), mus: () => this.vMus(), con: () => this.vCon(), map: () => this.vMap() }[this.tab]();
    $('d-pre').hidden = this.tab !== 'up';
  }
  private btn(a: string, v: string, cost: number) { const ok = this.g.s.money >= cost; return `<button class="buy" data-a="${a}" data-v="${v}" ${ok ? '' : 'aria-disabled="true"'}>${short(cost)} ${coin}</button>`; }
  private vUp() {
    const s = this.g.s;
    const val = (k: C.UpKey, st: Stats) => ({ drill: `Tenaga ${st.power.toFixed(1).replace('.', ',')}`, oxy: `${st.o2} detik`, hull: `${st.hp} HP, aman ${st.safe > 900 ? 'di mana pun' : `sampai ${st.safe * C.M} m`}`, cargo: `${st.cap} slot`, engine: `Laju ${st.speed.toFixed(1).replace('.', ',')}`, lamp: `Pandang ${(st.light * C.M).toFixed(0)} m` })[k];
    return '<ul class="rows">' + C.UPGRADES.map(u => {
      const lv = s.lv[u.key], max = lv >= 5, look = { ...s.lv, [u.key]: Math.min(5, lv + 1) }, next = statsOf({ ...s, lv: look });
      return `<li><img class="ic" src="${I.upIcon(u.key, look)}" alt=""><div><h3>${u.name} <small>${max ? u.tiers[5] : `${u.tiers[lv]} → ${u.tiers[lv + 1]}`}</small></h3><p>${max ? u.perks[5] : u.perks[lv + 1]}</p><div class="pips" aria-label="Tingkat ${lv} dari 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}<span>${max ? val(u.key, this.g.st) : `${val(u.key, this.g.st)} → ${val(u.key, next)}`}</span></div></div>${max ? '<b class="max">Maks</b>' : this.btn('up', u.key, u.cost[lv])}</li>`;
    }).join('') + '</ul>';
  }
  private vGad() { return '<ul class="rows">' + C.GADGETS.map(d => { const n = this.g.s.gad[d.key]; return `<li><img class="ic" src="${I.gadIcon(d.key)}" alt=""><div><h3>${d.name} <small>punya ${n}/${C.GAD_MAX}</small></h3><p>${d.desc}</p></div>${n >= C.GAD_MAX ? '<b class="max">Penuh</b>' : this.btn('gad', d.key, this.g.gadCost(d))}</li>`; }).join('') + '</ul>'; }
  private vMus() {
    const s = this.g.s;
    return `<p class="lead"><b>${s.relics.length} dari 15 relik.</b> Tiap relik memberi bonus permanen. Satu ruang lengkap menambah harga jual 5%${sets(s) ? ` (sekarang +${sets(s) * 5}%)` : ''}. Pakai sonar untuk melacak relik.</p>` + C.BIOMES.map((b, i) => `<section class="hall" style="--c:${b.accent};--b:${b.back}"><h3>${b.name}</h3><div>${[0, 1, 2].map(j => { const id = i * 3 + j, r = C.RELICS[id], k = s.relics.includes(id); return `<figure class="${k ? '' : 'un'}"><img src="${I.relicIcon(id, k)}" alt=""><figcaption>${k ? `<b>${r.name}</b>${r.bonus}` : '<b>Belum ditemukan</b>'}</figcaption></figure>`; }).join('')}</div></section>`).join('');
  }
  private cText(c: Contract): [string, string] {
    if (c.kind === 'ore') return [I.oreIcon(c.arg), `Kumpulkan ${c.need} ${C.ORES[c.arg].name}`];
    if (c.kind === 'chest') return [I.chestIcon(), `Buka ${c.need} peti harta`];
    if (c.kind === 'fever') return [I.feverIcon(), `Aktifkan Fever ${c.need} kali`];
    if (c.kind === 'kill') return [I.mobIcon(), `Kalahkan ${c.need} makhluk`];
    return [I.depthIcon(), `Capai kedalaman ${c.need} m`];
  }
  private vCon() {
    return '<ul class="rows">' + this.g.s.contracts.map((c, i) => { const [ic, tx] = this.cText(c), d = c.have >= c.need; return `<li class="${d ? 'done' : ''}"><img class="ic" src="${ic}" alt=""><div><h3>${tx}</h3><div class="prog"><i style="width:${Math.min(100, c.have / c.need * 100)}%"></i></div><p>${Math.min(c.have, c.need)} dari ${c.need}${c.kind === 'depth' ? ' m' : ''}</p></div>${d ? `<button class="buy" data-a="claim" data-v="${i}">Ambil ${short(this.g.payOf(c))} ${coin}</button>` : `<b class="max">${short(this.g.payOf(c))} ${coin}</b>`}</li>`; }).join('') + `</ul><p class="lead">Kontrak baru langsung muncul setelah hadiah diambil. Selesai sejauh ini: ${this.g.s.done}.</p>`;
  }
  private vMap() {
    const s = this.g.s;
    return `<p class="lead">Aktifkan stasiun di bawah laut dengan menyentuhnya, lalu turun langsung dari sini.</p><ol class="map">${C.BIOMES.map((b, i) => { const on = i === 0 || s.stations.includes(i); return `<li style="--b:${b.back};--c:${b.soft}"><div><h3>${b.name}</h3><p>${i * C.ZONE * C.M} sampai ${(i + 1) * C.ZONE * C.M} m</p></div>${i === 0 ? '<button class="buy" data-a="dive">Selam</button>' : on ? `<button class="buy" data-a="go" data-v="${i}">Ke stasiun</button>` : '<b class="max">Belum aktif</b>'}</li>`; }).join('')}</ol>
    <div class="sea"><p>${s.won ? 'Jantung Palung sudah kamu temukan. Laut berikutnya lebih ganas, tetapi semua harta bernilai 50% lebih tinggi.' : 'Dasar laut sudah habis digali? Pindah ke perairan baru, dengan harta dan terowongan yang baru. Upgrade, relik, dan stasiun tetap milikmu.'}</p><button class="alt" data-a="sea">${this.confirm === 'sea' ? 'Yakin? Ketuk lagi' : s.won ? `Berlayar ke Laut ${s.tier + 2}` : 'Pindah perairan'}</button></div>`;
  }
  /** Pratinjau kapal hidup di bengkel, selalu memakai peralatan yang terpasang. */
  private preview() {
    cancelAnimationFrame(this.raf); const cv = $<HTMLCanvasElement>('d-pre'), d = Math.min(2, devicePixelRatio || 1); let t0 = 0;
    const f = (t: number) => {
      if ($('dock').hidden) return; this.raf = requestAnimationFrame(f); if (cv.hidden || t - t0 < 30) return; t0 = t;
      const w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const c = cv.getContext('2d')!, s = this.g.s, b = Math.min(4, Math.floor(s.best / C.M / C.ZONE)), T = t / 1000, u = Math.round(h * .5); c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = C.BIOMES[b].back; c.fillRect(0, 0, w, h);
      const lr = (.9 + s.lv.lamp * .3) * u, cx = w * .42, cy = h * .5, gl = c.createRadialGradient(cx + u * .5, cy, 0, cx + u * .5, cy, lr * 1.6); gl.addColorStop(0, 'rgba(255,248,200,.5)'); gl.addColorStop(1, 'rgba(255,248,200,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h);
      const bx = Math.round(cx + u * .62); for (let y = -1; y < 3; y++) for (let x = 0; x * u + bx < w; x++) { if (y === 0 && x < 0) continue; const nm = 2; c.drawImage(previewTile(u, b, (x + y + 8) % 4 === 0 ? nm : 1, (x * 2 + y + 9) % 3, x === 0 ? 8 : 0), bx + x * u, Math.round(cy - u * .5 + y * u)); }
      for (let i = 0; i < 6; i++) { const q = (T * .5 + i / 6) % 1; c.strokeStyle = `rgba(230,255,255,${.7 * (1 - q)})`; c.lineWidth = d; c.beginPath(); c.arc(cx - u * .9 - q * u * 1.6, cy + Math.sin(i * 9) * u * .2 - q * u * .4, u * (.03 + (i % 3) * .025), 0, 7); c.stroke(); }
      c.save(); c.translate(cx, cy + Math.sin(T * 2.4) * u * .03); c.scale(u * 1.35, u * 1.35); sub(c, s.lv, T, 1, false, .4 + Math.sin(T * .9) * .3); c.restore();
      c.strokeStyle = ['#ffb36b', '#ffe08a', '#c2e6ff', '#d5ffff', '#ff9cf3', '#d6ff9a'][s.lv.drill]; c.lineWidth = u * .035; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5 + s.lv.drill * 3; i++) { const a = Math.PI + (Math.random() - .5) * 2.4, r = u * (.1 + Math.random() * .4), x = bx, y = cy; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4); } c.stroke();
    }; this.raf = requestAnimationFrame(f);
  }
  station(b: number, r: Receipt, first: boolean) {
    this.open('station'); $('s-t').textContent = first ? 'Stasiun aktif!' : 'Stasiun kedalaman';
    $('s-b').innerHTML = `<p>${first ? `Kamu bisa turun langsung ke ${C.BIOMES[b].name} dari dermaga.` : C.BIOMES[b].name + ' menanti di bawah.'} Oksigen dan lambung terisi penuh.</p>` + (r.total ? `<div class="rec"><div class="sold">${r.rows.map(x => `<span><img src="${I.oreIcon(x.ore)}" alt="${C.ORES[x.ore].name}">×${x.n}</span>`).join('')}</div><strong>+${fmt(r.total)} ${coin}</strong></div><p class="fine">Stasiun membeli dengan 75% harga dermaga.</p>` : '');
  }
  relic(id: number) { const r = C.RELICS[id]; this.g.mode = 'panel'; this.input.reset(); this.open('found'); $('f-b').innerHTML = `<img src="${I.relicIcon(id, true)}" alt=""><h2>${r.name}</h2><p>${r.lore}</p><strong>${r.bonus}</strong>${sets(this.g.s) && [0, 1, 2].every(i => this.g.s.relics.includes(Math.floor(id / 3) * 3 + i)) ? '<p>Ruang museum ini lengkap: harga jual +5%.</p>' : ''}`; }
  dead(cause: string, lost: number) { setTimeout(() => { this.open('dead'); $('x-b').textContent = `${cause}. Tim penyelamat menarikmu ke dermaga${lost ? `, tetapi ${lost} barang hanyut` : ''}. Uang, upgrade, dan relik aman.`; }, 900); }
  win() { this.open('win'); $('w-b').innerHTML = `<img src="${I.heartIcon()}" alt=""><h2>Jantung Palung!</h2><p>${C.ZONE * C.ZONES * C.M} meter di bawah laut, kamu menemukan yang dicari semua orang. Dermaga membayar mahal untuk ceritanya, dan perairan yang lebih ganas kini terbuka di menu Rute.</p>`; }

  private setHtml() {
    const s = this.g.s.set, m: [ControlMode, string, string][] = [['stick', 'Joystick', 'Sentuh dan geser di mana saja'], ['dpad', 'D-pad', 'Empat tombol besar di bawah'], ['tap', 'Tap arah', 'Sentuh di sekitar kapal']];
    const sw = (k: string, n: string) => `<button class="sw" role="switch" aria-checked="${(s as any)[k]}" data-a="set" data-v="${k}">${n}<i></i></button>`;
    $('p-b').innerHTML = `<h3>Kontrol</h3><div class="modes">${m.map(([k, n, d]) => `<button data-a="mode" data-v="${k}" aria-pressed="${s.mode === k}"><b>${n}</b>${d}</button>`).join('')}</div><div class="sws">${sw('sfx', 'Efek suara')}${sw('music', 'Musik')}${sw('vibe', 'Getar')}${sw('lefty', 'D-pad di kanan')}</div>${document.fullscreenEnabled ? `<button class="alt" data-a="full">${document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh'}</button>` : ''}
    <details><summary>Pindahkan atau hapus progres</summary><p>Salin kode ini untuk melanjutkan di perangkat atau alamat lain. Untuk memuat, tempel kode lain lalu ketuk Muat.</p><textarea id="code" rows="3" spellcheck="false" aria-label="Kode simpanan"></textarea><div class="two"><button class="alt" data-a="copy">Salin kode</button><button class="alt" data-a="load">Muat kode</button></div><button class="alt danger" data-a="wipe">Hapus semua progres</button></details>`;
  }
  applySet() {
    const s = this.g.s.set; this.input.mode = s.mode; this.input.reset(); this.snd.sfx = s.sfx; this.snd.music = s.music; this.snd.apply();
    document.body.dataset.mode = s.mode; document.body.classList.toggle('lefty', s.lefty); for (const b of document.querySelectorAll<HTMLElement>('.mute')) { b.setAttribute('aria-pressed', String(!s.sfx && !s.music)); }
  }
  private save() { this.g.sync(); if (!store(this.g.s)) this.toast('Penyimpanan browser tertutup, progres tidak tersimpan.', 'warn'); }

  private back: 'title' | 'dock' | 'play' = 'play';
  act(a: string, v = '', el?: HTMLElement) {
    const g = this.g, s = g.s; this.snd.unlock(); if (!['up', 'gad'].includes(a)) this.snd.click();
    if (a !== 'sea' && a !== 'wipe') this.confirm = '';
    switch (a) {
      case 'play': if (g.p.cy === 0) g.dock(); else { this.open(''); g.mode = 'play'; if (!s.dives) { s.dives = 1; } this.tip('move', { stick: 'Geser jari di mana saja untuk bergerak.', dpad: 'Pakai tombol arah di bawah untuk bergerak.', tap: 'Sentuh di sekitar kapal untuk bergerak.' }[s.set.mode]); this.tip('dig', 'Tabrakkan bor ke blok untuk menggalinya.'); this.tip('home', 'Naik ke kapal induk untuk menjual harta dan mengisi oksigen.'); } break;
      case 'tab': this.tab = v as Tab; this.drawDock(); $('d-body').scrollTop = 0; break;
      case 'up': if (g.buy(v as C.UpKey)) { this.snd.upgrade(); g.vibe([20, 30, 40]); const y = $('d-body').scrollTop; this.drawDock(); $('d-body').scrollTop = y; const c = $('d-pre'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); this.save(); } else this.poor(el); break;
      case 'gad': if (g.buyGad(v as C.GadKey)) { this.snd.coin(); const y = $('d-body').scrollTop; this.drawDock(); $('d-body').scrollTop = y; this.save(); } else this.poor(el); break;
      case 'claim': { const n = g.claim(+v); if (n) { this.snd.chest(); this.toast(`Hadiah kontrak +${fmt(n)} koin`, 'good'); this.drawDock(); this.save(); } break; }
      case 'dive': this.open(''); g.leave(); break;
      case 'go': this.open(''); g.travel(+v); this.banner(+v); break;
      case 'sea': if (this.confirm === 'sea') { this.confirm = ''; g.newSea(s.won); this.receipt = null; g.dock(); this.save(); this.toast('Perairan baru terbentang di bawahmu.', 'good'); } else { this.confirm = 'sea'; this.drawDock(); } break;
      case 'stay': this.open(''); g.mode = 'play'; this.save(); break;
      case 'surface': { const fee = 40 * Math.round((g.p.cy - C.OFF) / C.ZONE); this.open(''); s.money = Math.max(0, s.money - fee); g.dock(); break; }
      case 'home': this.open(''); g.dock(); break;
      case 'pause': this.back = g.mode === 'title' ? 'title' : g.mode === 'play' ? 'play' : 'dock'; if (g.mode === 'play') { g.mode = 'panel'; this.save(); } this.setHtml(); this.open('pause'); $('p-r').textContent = this.back === 'play' ? 'Lanjut menyelam' : 'Kembali'; break;
      case 'resume': if (this.back === 'title') this.title(); else if (this.back === 'dock') { this.open('dock'); this.drawDock(); this.preview(); } else { this.open(''); g.mode = 'play'; } break;
      case 'mode': s.set.mode = v as ControlMode; this.applySet(); this.setHtml(); this.save(); break;
      case 'set': { const k = v as 'sfx' | 'music' | 'vibe' | 'lefty'; s.set[k] = !s.set[k]; this.applySet(); this.setHtml(); this.save(); break; }
      case 'mute': { const on = !(s.set.sfx || s.set.music); s.set.sfx = s.set.music = on; this.applySet(); this.save(); break; }
      case 'full': (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).then(() => this.setHtml()).catch(() => this.toast('Layar penuh tidak diizinkan di sini.', 'warn')); break;
      case 'copy': { this.save(); const t = $<HTMLTextAreaElement>('code'); t.value = encode(s); t.select(); (navigator.clipboard?.writeText(t.value) ?? Promise.reject()).then(() => this.toast('Kode simpanan tersalin.', 'good')).catch(() => this.toast('Tekan lama kodenya untuk menyalin.')); break; }
      case 'load': { const n = decode($<HTMLTextAreaElement>('code').value); if (!n) { this.toast('Kode tidak dikenali.', 'warn'); break; } this.restart(n); this.toast('Progres dimuat.', 'good'); break; }
      case 'wipe': if (this.confirm === 'wipe') this.restart(fresh()); else { this.confirm = 'wipe'; if (el) el.textContent = 'Yakin? Semua akan hilang. Ketuk lagi'; } break;
    }
  }
  private restart(n: ReturnType<typeof fresh>) { this.last = {}; this.g.boot(n); this.g.mode = 'title'; this.applySet(); this.save(); this.title(); }
  private poor(el?: HTMLElement) { this.snd.deny(); this.toast('Koin belum cukup.', 'warn'); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } }
}
let pvKey = 0; const pv = new Map<string, HTMLCanvasElement>();
/** Ubin pratinjau punya cache sendiri supaya tidak menggusur cache ubin dunia. */
function previewTile(u: number, b: number, k: number, v: number, m: number) {
  if (pvKey !== u) { pv.clear(); pvKey = u; } const key = `${b}${k}${v}${m}`; let c = pv.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = u; c.getContext('2d')!.drawImage(tile(96, b, k, v, m), 0, 0, u, u); pv.set(key, c); } return c;
}
