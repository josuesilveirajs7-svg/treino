// Leitura dos treinos feitos: histórico por exercício, recordes, volume e recuperação.
import { todos } from './dados.js';
import { umRM, contaSerie, volume, segunda } from './calculos.js';
import { exercicio } from './comum.js';
import { fmt, hoje, maisDias } from './ui.js';

export const sessoes = () => todos('sessoes').sort((a, b) => a.inicio < b.inicio ? -1 : 1);
export const txtSerie = s => s.seg ? `${s.kg ? fmt(s.kg, 2) + ' kg × ' : ''}${s.seg} s` : s.kg ? `${fmt(s.kg, 2)} × ${s.reps}` : `${s.reps} rep`;
export function resumoSeries(ss) {
  const v = ss.filter(contaSerie); if (!v.length) return 'Só aquecimento';
  const g = []; for (const s of v) { const t = txtSerie(s), u = g.at(-1); if (u?.t === t) u.n++; else g.push({ t, n: 1 }); }
  return g.map(x => x.n > 1 ? `${x.n}× ${x.t}` : x.t).join(' · ');
}
export function historicoEx(id, antesDe) {
  const r = [];
  for (const s of sessoes()) {
    if (antesDe && s.id === antesDe) continue;
    const ss = s.ex.filter(e => e.id === id).flatMap(e => e.series).filter(contaSerie); if (!ss.length) continue;
    r.push({ sessao: s.id, data: s.data, series: s.ex.filter(e => e.id === id).flatMap(e => e.series), rm: Math.max(0, ...ss.map(x => umRM(x.kg, x.reps, x.rir))), carga: Math.max(0, ...ss.map(x => x.kg || 0)), reps: Math.max(0, ...ss.map(x => x.reps || 0)), seg: Math.max(0, ...ss.map(x => x.seg || 0)), vol: ss.reduce((a, x) => a + volume(x), 0), txt: resumoSeries(ss) });
  }
  return r;
}
export function recordesEx(id, antesDe) {
  const r = {}; const p = (k, v, s) => { if (v > 0 && (!r[k] || v > r[k].v)) r[k] = { v, data: s.data, sessao: s.sessao }; };
  for (const s of historicoEx(id, antesDe)) { p('rm', s.rm, s); p('carga', s.carga, s); p('volume', s.vol, s); p('reps', s.reps, s); p('seg', s.seg, s); }
  if (r.rm && !r.volume) r.volume = r.rm; return r;
}
// compara uma sessão com tudo que veio antes dela
export function recordesDaSessao(s) {
  const r = [];
  for (const id of new Set(s.ex.map(e => e.id))) {
    const ant = historicoEx(id).filter(x => x.data < s.data || (x.data === s.data && x.sessao !== s.id && todos('sessoes').find(y => y.id === x.sessao).inicio < s.inicio));
    if (!ant.length) continue;
    const ss = s.ex.filter(e => e.id === id).flatMap(e => e.series).filter(contaSerie); if (!ss.length) continue;
    const mx = (l, f) => Math.max(0, ...l.map(f)), nome = exercicio(id)?.n || s.ex.find(e => e.id === id).nome;
    const c = mx(ss, x => x.kg || 0), ca = mx(ant, x => x.carga), m = mx(ss, x => umRM(x.kg, x.reps, x.rir)), ma = mx(ant, x => x.rm), rp = mx(ss, x => x.reps || 0), ra = mx(ant, x => x.reps), t = mx(ss, x => x.seg || 0), ta = mx(ant, x => x.seg);
    if (c > ca && c > 0) r.push({ id, nome, tipo: 'Maior carga', v: `${fmt(c, 2)} kg`, de: ca ? `${fmt(ca, 2)} kg` : '' });
    if (m > ma + .05 && c > 0) r.push({ id, nome, tipo: '1RM estimado', v: `${fmt(m)} kg`, de: ma ? `${fmt(ma)} kg` : '' });
    if (!c && !ca && rp > ra) r.push({ id, nome, tipo: 'Mais repetições', v: `${rp} rep`, de: `${ra} rep` });
    if (t > ta && ta > 0) r.push({ id, nome, tipo: 'Maior tempo', v: `${t} s`, de: `${ta} s` });
  }
  return r;
}
export const volumeSessao = s => s.ex.reduce((a, e) => a + e.series.reduce((b, x) => b + volume(x), 0), 0);
export const seriesSessao = s => s.ex.reduce((a, e) => a + e.series.filter(contaSerie).length, 0);
// séries por músculo: principal conta 1, secundário conta meia
export function seriesPorMusculo(de, ate = hoje()) {
  const r = {};
  for (const s of todos('sessoes')) { if (s.data < de || s.data > ate) continue;
    for (const e of s.ex) { const x = exercicio(e.id), m = x || e.mus; if (!m || x?.c === 'stretching') continue; const n = e.series.filter(contaSerie).length; for (const k of m.m) r[k] = (r[k] || 0) + n; for (const k of m.s) r[k] = (r[k] || 0) + n / 2; } }
  return r;
}
const HORAS = { quadriceps: 72, hamstrings: 72, glutes: 72, 'lower back': 72, chest: 60, lats: 60, 'middle back': 60 };
export function recuperacao(agora = Date.now()) {        // 0 = recém-treinado, 1 = recuperado
  const f = {};
  for (const s of todos('sessoes')) { const hs = (agora - Date.parse(s.fim || s.inicio)) / 36e5; if (hs > 96 || hs < 0) continue;
    for (const e of s.ex) { const x = exercicio(e.id); if (!x || x.c === 'stretching') continue; const n = e.series.filter(contaSerie).length;
      for (const [ks, w] of [[x.m, 1], [x.s, .5]]) for (const k of ks) { const tot = HORAS[k] || 48; const carga = Math.min(1, n * w / 6) * Math.max(0, 1 - hs / tot); f[k] = Math.min(1, (f[k] || 0) + carga); } } }
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, 1 - v]));
}
export function porSemana(n, f) {     // últimas n semanas: [{ini, v}]
  const r = [], s0 = segunda(hoje()); for (let i = n - 1; i >= 0; i--) { const ini = maisDias(s0, -7 * i); r.push({ ini, v: f(ini, maisDias(ini, 6)) }); } return r;
}
export const treinosNaSemana = (ref = hoje()) => { const i = segunda(ref), f = maisDias(i, 6); return new Set([...todos('sessoes'), ...todos('cardios')].filter(s => s.data >= i && s.data <= f).map(s => s.data)).size; };
