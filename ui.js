// Peças de tela: modelo de HTML com escape automático, folhas, avisos, gráficos, datas e números.
export class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = v => v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : v === false || v === null || v === undefined || v === true ? '' : esc(v);
export const h = (p, ...v) => new Html(p.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
export const cru = s => new Html(s);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- números e datas ----------
export const num = v => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(String(v).trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))(?=.*,)/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
export const fmt = (v, c = 1) => v == null || !Number.isFinite(+v) ? '–' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: c });
export const inteiro = v => fmt(v, 0);
export const isoLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoje = () => isoLocal();
export const maisDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoLocal(d); };
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DIA3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const diaSemana = iso => new Date(iso + 'T12:00:00').getDay();
export const dataCurta = iso => { const [a, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}` + (a === String(new Date().getFullYear()) ? '' : '/' + a.slice(2)); };
export const dataLonga = iso => new Date(iso.slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
export const relativa = iso => { const n = Math.round((Date.parse(hoje()) - Date.parse(iso.slice(0, 10))) / 864e5); return n === 0 ? 'hoje' : n === 1 ? 'ontem' : n > 1 && n < 7 ? `há ${n} dias` : dataCurta(iso); };
export const relogio = s => { s = Math.max(0, Math.round(s)); const x = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), g = String(s % 60).padStart(2, '0'); return x ? `${x}:${String(m).padStart(2, '0')}:${g}` : `${m}:${g}`; };
export const duracao = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
export const horaLocal = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const plural = (n, um, varios) => `${fmt(n, 0)} ${n === 1 ? um : varios}`;

// ---------- ícones (traço próprio) ----------
const I = {
  hoje: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', treino: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', mais: 'M12 5v14M5 12h14',
  dieta: 'M6 3v7a2.5 2.5 0 0 0 5 0V3M8.500 3v18M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3z', evol: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
  perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6', volta: 'M15 5l-7 7 7 7', frente: 'M9 5l7 7-7 7', fecha: 'M6 6l12 12M18 6 6 18',
  ok: 'M5 12.500l4.500 4.500L19 7.500', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', edita: 'M4 20h4L19 9l-4-4L4 16z', busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  estrela: 'M12 3.500l2.600 5.500 6 .8-4.400 4.100 1.100 6L12 17l-5.300 2.900 1.100-6L3.400 9.800l6-.8z', agua: 'M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z',
  peso: 'M5 7h14l1.500 13h-17zM9 7a3 3 0 0 1 6 0', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', codigo: 'M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z', corre: 'M14 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM8 9l4-2 3 3 3 1M12 7l-2 6 4 3v5M10 13l-2 4-4 1',
  calend: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4', grade: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', ajuste: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  menu: 'M12 6.010V6M12 12.010V12M12 18.010V18', sobe: 'M12 19V6M6 11l6-6 6 6', desce: 'M12 5v13M6 13l6 6 6-6', troca: 'M4 8h13l-3-3M20 16H7l3 3', liga: 'M9 15l6-6M8 11l-3 3a3.500 3.500 0 0 0 5 5l3-3M16 13l3-3a3.500 3.500 0 0 0-5-5l-3 3',
  nota: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', sino: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21h4', lua: 'M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z', compart: 'M12 15V4M8 7.500 12 4l4 3.500M5 12v8h14v-8',
  trofeu: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.500 5M17 6h3c0 3-1 4.500-3.500 5M12 14v4M8 20.500h8', copia: 'M8 8h12v12H8zM16 8V4H4v12h4', cadeado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', nuvem: 'M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.500 1.500A3.300 3.300 0 0 1 17.500 18z',
  play: 'M7 4.500v15l12-7.500z', pausa: 'M8 5v14M16 5v14', lista: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01', comprimido: 'M8 20a4.200 4.200 0 0 1-3-7l8-8a4.200 4.200 0 0 1 6 6l-8 8a4.200 4.200 0 0 1-3 1zM9 9l6 6', raio: 'M13 3 5 13.500h6L10 21l8-10.500h-6z', mapa: 'M9 4 4 6v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14',
};
export const ic = (n, t = 24) => cru(`<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`);

// ---------- ações por delegação ----------
export const acoes = {}, mudancas = {}, envios = {};
export const reg = (a = {}, m = {}, f = {}) => { Object.assign(acoes, a); Object.assign(mudancas, m); Object.assign(envios, f); };
async function rodar(fn, ...a) { try { await fn(...a); } catch (e) { console.error(e); aviso(e?.message || 'Algo deu errado. Tente de novo.', 'erro'); } }
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.tagName === 'A') e.preventDefault();
  const fn = acoes[el.dataset.a]; if (fn) rodar(fn, el.dataset, el, e); else console.error('Ação sem função:', el.dataset.a);
});
document.addEventListener('change', e => { const el = e.target.closest('[data-m]'); if (el) rodar(mudancas[el.dataset.m], el.dataset, el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el) rodar(mudancas[el.dataset.i], el.dataset, el, e); });
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
  if (f.dataset.ocupado) return; f.dataset.ocupado = 1;
  const b = f.querySelector('[type=submit],button:not([type])'); if (b) b.disabled = true;
  try { await rodar(envios[f.dataset.f], Object.fromEntries(new FormData(f)), f); } finally { delete f.dataset.ocupado; if (b) b.disabled = false; }
});

// ---------- avisos e folhas ----------
let tAviso;
export function aviso(txt, tipo = '', desfazer, rotulo = 'Desfazer') {
  const a = $('#aviso'); a.className = 'aviso visivel ' + tipo; a.innerHTML = h`<span>${txt}</span>${desfazer ? h`<button type="button">${rotulo}</button>` : ''}`.s;
  if (desfazer) a.querySelector('button').onclick = () => { a.className = 'aviso'; desfazer(); };
  const topo = $$('dialog[open]').at(-1) || document.body; if (a.parentNode !== topo) topo.append(a);   // acima da folha aberta
  clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = 'aviso'; }, tipo === 'novidade' ? 30000 : desfazer ? 6000 : tipo === 'erro' ? 5500 : 2800);
}
export function folha(titulo, corpo, montar) {
  const d = document.createElement('dialog'); d.className = 'folha';
  d.innerHTML = h`<div class="folha-topo"><h2>${titulo}</h2><button class="so-ic" type="button" data-a="fecharFolha" aria-label="Fechar">${ic('fecha')}</button></div><div class="folha-corpo">${corpo}</div>`.s;
  d.addEventListener('close', () => { const a = $('#aviso', d); if (a) document.body.append(a); d.aoFechar?.(); d.remove(); });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); montar?.(d.querySelector('.folha-corpo'), d); return d;
}
export const fecharFolha = () => $$('dialog[open]').at(-1)?.close();
export const fecharTudo = () => $$('dialog[open]').reverse().forEach(d => d.close());
reg({ fecharFolha: (_, el) => el.closest('dialog').close() });
export const confirmar = (titulo, texto, sim = 'Confirmar', perigo = false) => new Promise(ok => {
  let r = false;
  const d = folha(titulo, h`<p>${texto}</p><div class="linha-botoes"><button class="bt claro" type="button" data-n>Cancelar</button><button class="bt ${perigo ? 'perigo' : ''}" type="button" data-s>${sim}</button></div>`,
    c => { c.querySelector('[data-n]').onclick = () => d2().close(); c.querySelector('[data-s]').onclick = () => { r = true; d2().close(); }; });
  function d2() { return d; } d.aoFechar = () => ok(r);
});

// ---------- formulários ----------
export const campo = (rot, nome, valor = '', o = {}) => h`<label class="campo ${o.classe || ''}"><span>${rot}</span>${o.antes || ''}<span class="com-un"><input name="${nome}" value="${valor ?? ''}" type="${o.tipo || 'text'}" ${cru(o.dec ? 'inputmode="decimal"' : o.int ? 'inputmode="numeric"' : '')} ${cru(o.req ? 'required' : '')} ${cru(o.attr || '')} placeholder="${o.ph || ''}" autocomplete="${o.auto || 'off'}">${o.un ? h`<i>${o.un}</i>` : ''}</span>${o.dica ? h`<small>${o.dica}</small>` : ''}</label>`;
export const area = (rot, nome, valor = '', ph = '') => h`<label class="campo"><span>${rot}</span><textarea name="${nome}" rows="3" placeholder="${ph}">${valor ?? ''}</textarea></label>`;
export const selecao = (rot, nome, ops, atual, attr = '') => h`<label class="campo"><span>${rot}</span><select name="${nome}" ${cru(attr)}>${ops.map(([v, t]) => h`<option value="${v}" ${cru(String(v) === String(atual ?? '') ? 'selected' : '')}>${t}</option>`)}</select></label>`;
export const escolhas = (nome, ops, atual, multi = false, classe = '') => h`<div class="escolhas ${classe}" role="group">${ops.map(([v, t, d]) => h`<label class="escolha"><input type="${multi ? 'checkbox' : 'radio'}" name="${nome}" value="${v}" ${cru((multi ? (atual || []).includes(v) : String(atual) === String(v)) ? 'checked' : '')}><span><b>${t}</b>${d ? h`<small>${d}</small>` : ''}</span></label>`)}</div>`;
export const marcados = (f, nome) => $$(`input[name="${nome}"]:checked`, f).map(i => i.value);
export const chave = (rot, nome, ligado, attr = '', dica = '') => h`<label class="chave"><span>${rot}${dica ? h`<small>${dica}</small>` : ''}</span><input type="checkbox" name="${nome}" ${cru(ligado ? 'checked' : '')} ${cru(attr)}><i></i></label>`;
export const vazio = (t, txt, bt = '') => h`<div class="vazio"><b>${t}</b><p>${txt}</p>${bt}</div>`;
export const abas = (lista, atual) => h`<nav class="abas" aria-label="Seções">${lista.map(([r, t]) => h`<a href="#/${r}" class="${r === atual ? 'on' : ''}" ${cru(r === atual ? 'aria-current="page"' : '')}>${t}</a>`)}</nav>`;
export const seg = (acao, ops, atual) => h`<div class="seg" role="group">${ops.map(([v, t]) => h`<button type="button" data-a="${acao}" data-v="${v}" class="${String(v) === String(atual) ? 'on' : ''}" aria-pressed="${String(v) === String(atual)}">${t}</button>`)}</div>`;
export const item = (href, t, sub, dir = '', esq = '') => h`<a class="item" href="${href}">${esq}<span class="item-t"><b>${t}</b>${sub ? h`<small>${sub}</small>` : ''}</span>${dir}${ic('frente', 18)}</a>`;

// ---------- barra carregada: um par de anilhas por treino da semana ----------
const ORDEM = ['var(--a25)', 'var(--a20)', 'var(--a15)', 'var(--a10)', 'var(--a5)', 'var(--a25)', 'var(--a20)'];
export function barra(feitos, meta) {
  const n = Math.max(feitos, meta, 1), larg = Math.min(15, 96 / n), pas = larg + 2.5; let s = '';
  for (let i = 0; i < n; i++) {
    const alt = 74 - i * 5, x = 116 - i * pas - larg, ok = i < feitos;
    for (const px of [x, 320 - x - larg]) s += `<rect x="${px}" y="${42 - alt / 2}" width="${larg}" height="${alt}" rx="3" ${ok ? `fill="${ORDEM[i % 7]}" class="anilha" style="--i:${i}"` : 'fill="none" stroke="var(--linha2)" stroke-width="1.500" stroke-dasharray="3 3"'}/>`;
  }
  return cru(`<svg class="barra" viewBox="0 0 320 84" role="img" aria-label="${feitos} de ${meta} treinos na semana"><rect x="4" y="39.500" width="312" height="5" rx="2" fill="var(--aco)"/><rect x="117.500" y="34" width="5" height="16" rx="1.500" fill="var(--aco)"/><rect x="197.500" y="34" width="5" height="16" rx="1.500" fill="var(--aco)"/>${s}</svg>`);
}
export const medidor = (v, meta, cor, rot) => { const p = meta ? Math.min(100, v / meta * 100) : 0; return h`<div class="medidor" role="meter" aria-label="${rot}" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="${Math.round(meta || 0)}"><i style="width:${p}%;background:${cor}"></i></div>`; };

// ---------- gráficos SVG ----------
let nG = 0; const G = new Map();
function escala(min, max, n = 4) {
  if (min === max) { min -= 1; max += 1; }
  const b = (max - min) / n, m = 10 ** Math.floor(Math.log10(b)), p = [1, 2, 2.5, 5, 10].map(x => x * m).find(x => x >= b);
  const a = Math.floor(min / p) * p, t = []; for (let v = a; v <= max + p * .999; v += p) t.push(Math.round(v * 1e6) / 1e6); return t;
}
// series: [{nome, cor, pts:[{x:iso, y, dica}], pontos}]
export function linhas(series, { un = '', casas = 1, zero = false, alvo } = {}) {
  const S = series.filter(s => s.pts.length); if (!S.length) return h``;
  const L = 340, A = 190, e = 38, d = 12, c = 12, b = 24, ys = S.flatMap(s => s.pts.map(p => p.y)).concat(alvo ? [alvo.v] : []), xs = S.flatMap(s => s.pts.map(p => Date.parse(p.x)));
  const ts = escala(zero ? 0 : Math.min(...ys), Math.max(...ys)), y0 = ts[0], y1 = ts.at(-1), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const X = v => x1 === x0 ? (e + L - d) / 2 : e + (v - x0) / (x1 - x0) * (L - e - d), Y = v => c + (1 - (v - y0) / (y1 - y0)) * (A - c - b);
  let g = ts.map(t => `<line x1="${e}" x2="${L - d}" y1="${Y(t)}" y2="${Y(t)}" class="grade"/><text x="${e - 6}" y="${Y(t) + 3.5}" text-anchor="end">${fmt(t, 2)}</text>`).join('');
  const isos = [...new Set(S.flatMap(s => s.pts.map(p => p.x)))].sort(); const rot = isos.length === 1 ? [isos[0]] : isos.length < 4 ? [isos[0], isos.at(-1)] : [isos[0], isos[Math.floor(isos.length / 2)], isos.at(-1)];
  g += rot.map((r, i) => `<text x="${X(Date.parse(r))}" y="${A - 7}" text-anchor="${rot.length === 1 ? 'middle' : i === 0 ? 'start' : i === rot.length - 1 ? 'end' : 'middle'}">${dataCurta(r)}</text>`).join('');
  if (alvo) g += `<line x1="${e}" x2="${L - d}" y1="${Y(alvo.v)}" y2="${Y(alvo.v)}" class="alvo"/><text x="${L - d}" y="${Y(alvo.v) - 5}" text-anchor="end">${esc(alvo.nome)} ${fmt(alvo.v)}</text>`;
  for (const s of S) {
    if (!s.soPontos && s.pts.length > 1) g += `<path d="M${s.pts.map(p => `${X(Date.parse(p.x)).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('L')}" fill="none" stroke="${s.cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (s.soPontos) g += s.pts.map(p => `<circle cx="${X(Date.parse(p.x))}" cy="${Y(p.y)}" r="2.500" fill="${s.cor}"/>`).join('');
    else { const u = s.pts.at(-1); g += `<circle cx="${X(Date.parse(u.x))}" cy="${Y(u.y)}" r="4.500" fill="${s.cor}" stroke="var(--cartao)" stroke-width="2"/>`; }
  }
  const id = 'g' + (++nG); if (G.size > 40) G.clear();
  G.set(id, isos.map(x => ({ px: X(Date.parse(x)), t: dataCurta(x), v: S.map(s => { const p = s.pts.find(p => p.x === x); return p && { n: s.nome, c: s.cor, y: Y(p.y), v: `${fmt(p.y, casas)}${un ? ' ' + un : ''}` }; }).filter(Boolean) })));
  return h`<div class="grafico" data-g="${id}">${S.length > 1 ? h`<div class="legenda">${S.map(s => h`<span><i style="background:${s.cor}"></i>${s.nome}</span>`)}</div>` : ''}<svg viewBox="0 0 ${L} ${A}" role="img" aria-label="Gráfico de ${S.map(s => s.nome).join(' e ')}">${cru(g)}<line class="mira" y1="${c}" y2="${A - b}"/></svg><output></output></div>${tabela(['Data', ...S.map(s => s.nome)], isos.slice().reverse().map(x => [dataCurta(x), ...S.map(s => { const p = s.pts.find(p => p.x === x); return p ? fmt(p.y, casas) : '–'; })]))}`;
}
export function colunas(dados, { cor = 'var(--dado)', un = '', casas = 0, alvo, nome = 'Valor' } = {}) {   // dados: [{r, v, dica}]
  if (!dados.length) return h``;
  const L = 340, A = 180, e = 38, d = 8, c = 14, b = 24, ts = escala(0, Math.max(...dados.map(x => x.v), alvo?.v || 0, 1)), y1 = ts.at(-1), Y = v => c + (1 - v / y1) * (A - c - b);
  const w = (L - e - d) / dados.length, lb = Math.min(24, w - 2), pula = Math.ceil(dados.length / 7);
  let g = ts.map(t => `<line x1="${e}" x2="${L - d}" y1="${Y(t)}" y2="${Y(t)}" class="grade"/><text x="${e - 6}" y="${Y(t) + 3.5}" text-anchor="end">${t >= 10000 ? fmt(t / 1000, 1) + ' mil' : fmt(t, 1)}</text>`).join('');
  const id = 'g' + (++nG), info = [];
  dados.forEach((x, i) => {
    const cx = e + w * (i + .5), y = Y(x.v), alt = A - b - y, r = Math.min(4, alt);
    if (x.v > 0) g += `<path d="M${cx - lb / 2} ${A - b}v${-(alt - r)}q0 ${-r} ${r} ${-r}h${lb - 2 * r}q${r} 0 ${r} ${r}v${alt - r}z" fill="${x.cor || cor}"/>`;
    if ((dados.length - 1 - i) % pula === 0) g += `<text x="${cx}" y="${A - 7}" text-anchor="middle">${esc(x.r)}</text>`;
    info.push({ px: cx, t: x.d || x.r, v: [{ n: nome, c: x.cor || cor, y, v: `${fmt(x.v, casas)}${un ? ' ' + un : ''}` }] });
  });
  if (alvo) g += `<line x1="${e}" x2="${L - d}" y1="${Y(alvo.v)}" y2="${Y(alvo.v)}" class="alvo"/><text x="${L - d}" y="${Y(alvo.v) - 5}" text-anchor="end">${esc(alvo.nome)} ${fmt(alvo.v)}</text>`;
  G.set(id, info);
  return h`<div class="grafico" data-g="${id}"><svg viewBox="0 0 ${L} ${A}" role="img" aria-label="Gráfico de colunas: ${nome}">${cru(g)}<line class="mira" y1="${c}" y2="${A - b}"/></svg><output></output></div>${tabela(['Período', nome], dados.slice().reverse().map(x => [x.d || x.r, fmt(x.v, casas)]))}`;
}
export const tabela = (cab, lin) => h`<details class="tabela"><summary>Ver em tabela</summary><table><thead><tr>${cab.map(c => h`<th>${c}</th>`)}</tr></thead><tbody>${lin.map(l => h`<tr>${l.map(c => h`<td>${c}</td>`)}</tr>`)}</tbody></table></details>`;
function mirar(e) {
  const g = e.target.closest?.('.grafico'); if (!g) return; const pts = G.get(g.dataset.g); if (!pts) return;
  const svg = $('svg', g), r = svg.getBoundingClientRect(), k = 340 / r.width, x = (e.clientX - r.left) * k;
  const p = pts.reduce((a, b) => Math.abs(b.px - x) < Math.abs(a.px - x) ? b : a), m = $('.mira', g), o = $('output', g);
  m.setAttribute('x1', p.px); m.setAttribute('x2', p.px); g.classList.add('mirando');
  o.innerHTML = h`<b>${p.t}</b>${p.v.map(v => h`<span><i style="background:${v.c}"></i>${p.v.length > 1 ? v.n + ' ' : ''}${v.v}</span>`)}`.s;
  o.style.left = Math.min(r.width - o.offsetWidth - 2, Math.max(2, p.px / k - o.offsetWidth / 2)) + 'px';
}
document.addEventListener('pointermove', mirar); document.addEventListener('pointerdown', e => { $$('.mirando').forEach(g => { if (!g.contains(e.target)) g.classList.remove('mirando'); }); mirar(e); });

// ---------- arquivos ----------
export async function entregar(blob, nome, titulo) {        // compartilha (iPhone) ou baixa
  const f = new File([blob], nome, { type: blob.type });
  const toque = matchMedia('(pointer: coarse)').matches;
  if (toque && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: titulo || nome }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); return true;
}
export const escolherArquivo = (aceita, varios = false) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = aceita; i.multiple = varios; i.style.display = 'none'; document.body.append(i); i.onchange = () => { ok(varios ? [...i.files] : i.files[0]); i.remove(); }; i.oncancel = () => { ok(varios ? [] : null); i.remove(); }; i.click(); });
export async function reduzirFoto(arq, lado = 1280, q = .82) {
  const u = URL.createObjectURL(arq);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir esta imagem.')); i.src = u; });
    const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));       // recodificar também remove o local gravado na foto (EXIF)
  } finally { URL.revokeObjectURL(u); }
}
export function csv(cab, linhas) { const c = v => { if (v == null) return ''; let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v); if (/^[=+\-@\t]/.test(s) && typeof v !== 'number') s = "'" + s; return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return new Blob(['\ufeff' + [cab, ...linhas].map(l => l.map(c).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }); }
export function lerCsv(t) {
  t = t.replace(/^\ufeff/, ''); const l1 = t.split('\n')[0], sep = (l1.match(/;/g) || []).length > (l1.match(/,/g) || []).length ? ';' : ',';
  const r = []; let l = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === sep) { l.push(c); c = ''; } else if (x === '\n') { l.push(c.replace(/\r$/, '')); r.push(l); l = []; c = ''; } else c += x; }
  if (c || l.length) { l.push(c.replace(/\r$/, '')); r.push(l); }
  const cab = (r.shift() || []).map(s => s.trim()); return { cab, linhas: r.filter(x => x.some(y => y.trim())).map(x => Object.fromEntries(cab.map((k, i) => [k, (x[i] ?? '').trim()]))) };
}
