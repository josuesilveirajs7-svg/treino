// Treino em execução: séries, descanso por horário, técnicas, retomada e finalização.
import { h, ic, cru, reg, folha, fecharFolha, fecharTudo, campo, area, chave, escolhas, vazio, aviso, confirmar, fmt, num, $, $$, relogio, hoje, isoLocal, plural, duracao } from './ui.js';
import { um, todos, salvar, meta, apagarMeta, novoId } from './dados.js';
import { exercicio, MUSCULOS, ajustes, pref, passoDe, substitutos } from './comum.js';
import { sugerir, aplicarSemana, semanaDoPrograma, contaSerie, aquecimento, anilhas, umRM, cargaPara, volume, f2 } from './calculos.js';
import { historicoEx, txtSerie, recordesDaSessao, volumeSessao } from './registros.js';
import { programaAtivo } from './planos.js';
import { escolherExercicio, temDemo, verDemo } from './exercicios.js';
import { ir, pintar, rota } from './rotas.js';

export let S = null;
export async function retomar() { S = await meta('sessao_ativa') || null; if (S?.descanso && S.descanso.fim < Date.now()) S.descanso = null; ligarRelogio(); return S; }
const guardar = () => meta('sessao_ativa', S);
export const limparSessao = () => { S = null; };

// ---------- tela ligada, som e vibração ----------
let trava = null, querTrava = false;
export async function telaLigada(sim) {
  querTrava = sim;
  if (!sim) { trava?.release().catch(() => {}); trava = null; return true; }
  if (!('wakeLock' in navigator)) return false;
  try { trava = await navigator.wakeLock.request('screen'); return true; } catch { return false; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && querTrava) telaLigada(true); });
let audio = null;
const abrirAudio = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch { /* sem áudio */ } };
document.addEventListener('pointerdown', abrirAudio, { passive: true });
export function bip(vezes = 1, f = 880) {
  const a = ajustes(); if (a.vibrar) navigator.vibrate?.(vezes > 1 ? [250, 120, 250, 120, 400] : 80);
  if (!a.som || !audio) return;
  for (let i = 0; i < vezes; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .28; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .22); }
}
async function notificar(txt) { if (document.visibilityState === 'visible' || !('Notification' in window) || Notification.permission !== 'granted' || !ajustes().avisoDesc) return; const r = await navigator.serviceWorker?.getRegistration(); r?.showNotification('Iron Rats', { body: txt, tag: 'descanso', icon: './icone-192.png', badge: './icone-192.png' }); }

// ---------- início ----------
function montarItem(e, semana) {
  const x = exercicio(e.id), a = aplicarSemana(e, semana), hist = historicoEx(e.id), ant = hist.at(-1)?.series, tempo = !!(x ? x.t : e.tempo);
  const sug = sugerir({ anterior: ant, penultimo: hist.at(-2)?.series, min: a.min, max: a.max, rir: a.rir, passo: x ? passoDe(x) : 2.5, tempo, multCarga: semana?.multCarga || 1 });
  const series = [];
  if (e.aquece && sug?.kg) for (const w of aquecimento(sug.kg, ['barbell', 'e-z curl bar'].includes(x?.q) ? ajustes().barra : 0, 2.5).filter(w => w.kg > 0)) series.push({ t: 'A', kg: w.kg, reps: w.reps, ok: false });
  if (!['amrap', 'emom'].includes(a.tecnica)) for (let i = 0; i < a.series; i++) series.push({ t: 'N', ok: false });
  return { uid: novoId(), id: e.id, nome: x?.n || e.nome || 'Exercício', mus: x ? { m: x.m, s: x.s } : e.mus, grupo: a.grupo || '', tecnica: a.tecnica || 'normal', descanso: a.descanso ?? 90, min: a.min, max: a.max, rir: a.rir ?? 2, minutos: a.minutos || 10, tempo, nota: '', dica: [e.nota, pref(e.id).nota].filter(Boolean).join(' · '), sug, ant: (ant || []).filter(contaSerie), series };
}
async function iniciar(rid) {
  if (S) { ir('sessao'); return aviso('Já existe um treino em andamento.'); }
  const r = rid && um('rotinas', rid), p = programaAtivo(), sem = r && p?.rotinas.includes(rid) ? semanaDoPrograma(p, hoje()) : null;
  S = { id: novoId(), data: hoje(), inicio: new Date().toISOString(), nome: r?.nome || 'Treino livre', rotina: rid || null, programa: sem ? p.id : null, semana: sem?.rot || '', ex: r ? r.ex.filter(e => exercicio(e.id)).map(e => montarItem(e, sem)) : [], notas: '', descanso: null };
  await guardar(); ligarRelogio(); ir('sessao');
}
// ---------- tela ----------
const TIPOS = { N: ['', 'Normal'], A: ['A', 'Aquecimento'], D: ['D', 'Drop set'], P: ['P', 'Rest-pause'], F: ['F', 'Até a falha'], M: ['M', 'AMRAP (máximo de repetições)'] };
const alvo = (e, s, i) => {       // o que aparece em cinza no campo e entra ao tocar em ✓
  const n = e.series.slice(0, i).filter(x => x.t !== 'A'), feitas = n.filter(x => x.ok && !['D', 'P'].includes(x.t)), u = feitas.at(-1), a = e.ant.filter(x => !['D', 'P'].includes(x.t))[n.length];
  if (s.t === 'D') { const b = [...e.series.slice(0, i)].reverse().find(x => x.ok || x.kg); return { kg: b?.kg ? Math.round(b.kg * .8 / 2.5) * 2.5 : null, reps: e.max }; }
  if (s.t === 'P') { const b = [...e.series.slice(0, i)].reverse().find(x => x.kg != null); return { kg: b?.kg ?? null, reps: 4 }; }
  if (e.tempo) return { kg: u?.kg ?? a?.kg ?? null, seg: e.sug?.seg ?? a?.seg ?? e.min };
  return { kg: u?.kg ?? e.sug?.kg ?? a?.kg ?? null, reps: e.sug?.reps ?? (u?.reps || e.min) };
};
function linhaSerie(e, s, i, ei) {
  const al = alvo(e, s, i), nn = e.series.slice(0, i + 1).filter(x => x.t === 'N' || x.t === 'F' || x.t === 'M').length, iN = e.series.slice(0, i).filter(x => x.t !== 'A').length, a = s.t !== 'A' && e.ant[iN], d = h`data-e="${ei}" data-s="${i}"`;
  return h`<div class="serie ${s.ok ? 'feita' : ''} t-${s.t}"><button class="tipo" type="button" data-a="tipoSerie" ${d} aria-label="Série ${i + 1}, ${TIPOS[s.t][1]}. Mudar tipo">${TIPOS[s.t][0] || nn}</button>
    <label><input inputmode="decimal" value="${s.kg == null ? '' : f2(s.kg)}" placeholder="${al.kg == null ? '–' : f2(al.kg)}" data-m="serieKg" ${d} aria-label="Carga em kg"><i>kg</i></label>
    ${e.tempo ? h`<label><input inputmode="numeric" value="${s.seg ?? ''}" placeholder="${al.seg ?? ''}" data-m="serieSeg" ${d} aria-label="Segundos"><i>s</i></label>` : h`<label><input inputmode="numeric" value="${s.reps ?? ''}" placeholder="${al.reps ?? ''}" data-m="serieReps" ${d} aria-label="Repetições"><i>rep</i></label>`}
    <button class="rir ${s.rir != null ? 'on' : ''}" type="button" data-a="rirSerie" ${d} aria-label="Esforço da série">${s.rir != null ? h`${s.rir}<i>RIR</i>` : h`<i>RIR</i>`}</button>
    <button class="check" type="button" data-a="marcar" ${d} aria-pressed="${s.ok}" aria-label="${s.ok ? 'Desmarcar série' : 'Concluir série'}">${ic('ok', 26)}</button>${a ? h`<small>Antes: ${txtSerie(a)}${a.rir != null ? `, RIR ${a.rir}` : ''}</small>` : ''}</div>`;
}
function cartaoEx(e, ei) {
  const x = exercicio(e.id), bloco = ['amrap', 'emom'].includes(e.tecnica), ok = e.series.length && e.series.every(s => s.ok);
  return h`<article class="cartao ex ${ok ? 'pronto' : ''}" id="ex-${ei}"><header><a href="#/exercicio/${encodeURIComponent(e.id)}">${e.grupo ? h`<i class="grupo">${e.grupo}</i>` : ''}<span><b>${e.nome}</b><small>${bloco ? `${e.tecnica.toUpperCase()} · ${e.minutos} min · ${e.min} rep por volta` : `${e.min === e.max ? e.min : `${e.min} a ${e.max}`} ${e.tempo ? 's' : 'rep'} · descanso ${e.descanso}s${e.tecnica === 'drop' ? ' · drop set no fim' : e.tecnica === 'restpause' ? ' · rest-pause no fim' : ''}`}</small></span></a>${x && (temDemo(x) || x.p.length) ? h`<button class="so-ic" type="button" data-a="verDemo" data-id="${e.id}" aria-label="Ver como se faz ${e.nome}">${ic('play')}</button>` : ''}<button class="so-ic" type="button" data-a="menuEx" data-e="${ei}" aria-label="Opções de ${e.nome}">${ic('menu')}</button></header>
    ${e.sug ? h`<p class="sugestao ${e.sug.tipo}">${ic({ sobe: 'sobe', desce: 'desce' }[e.sug.tipo] || 'frente', 18)} ${e.sug.motivo}</p>` : ''}${e.dica ? h`<p class="dica">${ic('nota', 16)} ${e.dica}</p>` : ''}
    ${bloco ? blocoHtml(e, ei) : h`<div class="series">${e.series.map((s, i) => linhaSerie(e, s, i, ei))}</div><button class="bt claro largo baixo" type="button" data-a="addSerie" data-e="${ei}">${ic('mais', 18)} Série</button>`}
    ${e.nota ? h`<p class="dica">${ic('edita', 16)} ${e.nota}</p>` : ''}</article>`;
}
const blocoHtml = (e, ei) => h`<div class="bloco" data-bloco="${ei}">${e.bloco?.feito ? h`<p><b>${plural(e.series.length, 'volta', 'voltas')}</b> ${e.series.length ? txtSerie(e.series[0]) : ''}</p><button class="bt claro" type="button" data-a="refazerBloco" data-e="${ei}">Refazer</button>`
  : h`<div class="dois">${campo('Carga', 'kg', e.bkg ?? e.ant[0]?.kg ?? '', { dec: 1, un: 'kg', attr: `data-m="blocoKg" data-e="${ei}"` })}${campo('Por volta', 'rp', e.brp ?? e.min, { int: 1, un: e.tempo ? 's' : 'rep', attr: `data-m="blocoRp" data-e="${ei}"` })}</div>
   ${e.bloco ? h`<div class="bloco-relogio"><b data-rel>--</b><span data-inf></span></div><div class="linha-botoes">${e.tecnica === 'amrap' ? h`<button class="bt" type="button" data-a="voltaBloco" data-e="${ei}">+1 volta</button>` : ''}<button class="bt claro" type="button" data-a="fimBloco" data-e="${ei}">Encerrar bloco</button></div>` : h`<button class="bt largo" type="button" data-a="iniBloco" data-e="${ei}">${ic('play', 20)} Começar ${e.minutos} min</button>`}`}</div>`;
export function telaSessao() {
  if (!S) return { titulo: 'Treino', volta: 'treino', html: vazio('Nenhum treino em andamento', 'Escolha um treino para começar.', h`<a class="bt" href="#/treino">Ver rotinas</a>`) };
  const a = ajustes(); if (a.telaLigada) telaLigada(true);
  return { titulo: S.nome, cheia: true, volta: 'treino', sair: () => telaLigada(false), acao: h`<button class="bt" type="button" data-a="finalizar">Finalizar</button>`, html: h`<div class="placar"><span>${ic('relogio', 18)} <b id="tempo-total">0:00</b></span><span id="placar-series"></span>${S.semana ? h`<span>${S.semana}</span>` : ''}</div>
    <div id="exs">${S.ex.map(cartaoEx)}</div>${S.ex.length ? '' : vazio('Treino livre', 'Adicione o primeiro exercício.')}
    <button class="bt claro largo" type="button" data-a="addEx">${ic('mais', 20)} Adicionar exercício</button><button class="bt claro largo" type="button" data-a="notaTreino">${ic('nota', 20)} ${S.notas ? 'Editar nota do treino' : 'Nota do treino'}</button><button class="bt vazado largo" type="button" data-a="descartar">Descartar treino</button>`, montar: () => { placar(); tique(); } };
}
const redesenha = ei => { const el = document.getElementById('ex-' + ei); if (el) el.outerHTML = cartaoEx(S.ex[ei], ei).s; placar(); };
function placar() { const p = $('#placar-series'); if (!p || !S) return; const t = S.ex.flatMap(e => e.series).filter(s => s.t !== 'A'), v = volumeSessao(S); p.textContent = `${t.filter(s => s.ok).length}/${t.length} séries${v ? ` · ${fmt(v, 0)} kg` : ''}`; }

// ---------- relógio único: tudo é calculado pela hora, nunca por contagem ----------
let tic = null, ultMin = -1;
function ligarRelogio() { clearInterval(tic); if (S) tic = setInterval(tique, 250); tique(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tique(); });
function tique() {
  const b = $('#descanso'); if (!S) { clearInterval(tic); b.hidden = true; $('#retoma').hidden = true; return; }
  const ag = Date.now(), naTela = rota() === 'sessao', t = $('#tempo-total'); if (t) t.textContent = relogio((ag - Date.parse(S.inicio)) / 1000);
  const m = $('#retoma'); m.hidden = naTela || S.vendo; if (!m.hidden) $('#retoma-t').textContent = S.descanso ? `Descanso ${relogio((S.descanso.fim - ag) / 1000)}` : `${S.nome} · ${relogio((ag - Date.parse(S.inicio)) / 1000)}`;
  const d = S.descanso; b.hidden = !d || !naTela;
  if (d) { const r = (d.fim - ag) / 1000; if (r <= 0) { S.descanso = null; guardar(); b.hidden = true; if (r > -5) { bip(3); notificar('Descanso terminou. Hora da próxima série.'); } } else { $('#desc-t').textContent = relogio(Math.ceil(r)); $('#desc-b').style.transform = `scaleX(${Math.min(1, r / d.total)})`; } }
  S.ex.forEach((e, ei) => { if (!e.bloco || e.bloco.feito) return; const tot = e.minutos * 60, p = (ag - e.bloco.ini) / 1000, r = tot - p, c = $(`[data-bloco="${ei}"]`);
    if (r <= 0) return encerrarBloco(ei, true);
    const min = Math.floor(p / 60); if (e.tecnica === 'emom') { if (min !== ultMin) { if (ultMin >= 0 && min > 0) bip(2, 988); ultMin = min; } }
    if (c && $('[data-rel]', c)) { $('[data-rel]', c).textContent = e.tecnica === 'emom' ? relogio(Math.ceil(60 - p % 60)) : relogio(Math.ceil(r)); $('[data-inf]', c).textContent = e.tecnica === 'emom' ? `Minuto ${min + 1} de ${e.minutos}` : `${plural(e.bloco.voltas, 'volta', 'voltas')}`; } });
}
function descansar(seg) { if (!(seg > 0)) return; S.descanso = { fim: Date.now() + seg * 1000, total: seg }; tique(); }
async function encerrarBloco(ei, sozinho) {
  const e = S.ex[ei]; if (!e.bloco || e.bloco.feito) return; const n = e.tecnica === 'emom' ? (sozinho ? e.minutos : Math.floor((Date.now() - e.bloco.ini) / 60000)) : e.bloco.voltas, kg = e.bkg ?? e.ant[0]?.kg ?? null, rp = e.brp ?? e.min;
  e.series = Array.from({ length: n }, () => ({ t: 'N', kg, ...(e.tempo ? { seg: rp } : { reps: rp }), ok: true })); e.bloco = { ...e.bloco, feito: true }; ultMin = -1; if (sozinho) { bip(3); notificar('Bloco encerrado.'); } await guardar(); redesenha(ei);
}
const pega = d => [S.ex[+d.e], S.ex[+d.e].series[+d.s], +d.e, +d.s];
const PEDE = ['barbell', 'dumbbell', 'cable', 'machine', 'kettlebells', 'e-z curl bar'];
async function marcar(d, el) {
  const [e, s, ei, si] = pega(d);
  if (s.ok) { s.ok = false; await guardar(); return redesenha(ei); }
  // lê o que está digitado agora, mesmo sem ter saído do campo
  const lin = el.closest('.serie'), v = n => num($(`[data-m="${n}"]`, lin)?.value), al = alvo(e, s, si);
  s.kg = v('serieKg') ?? al.kg; if (e.tempo) s.seg = Math.round(v('serieSeg') ?? al.seg); else s.reps = Math.round(v('serieReps') ?? al.reps ?? 0);
  if (s.kg == null && PEDE.includes(exercicio(e.id)?.q)) { $('[data-m="serieKg"]', lin).focus(); return aviso('Informe a carga. Use 0 se foi sem peso.', 'erro'); }
  s.kg = Math.max(0, Math.min(1000, s.kg || 0)); if (!e.tempo) s.reps = Math.max(0, Math.min(1000, s.reps)); if (s.t === 'F' && s.rir == null) s.rir = 0; s.ok = true;
  let desc = s.t === 'A' ? Math.min(60, e.descanso) : e.descanso, prox = ei;
  const ultN = !e.series.slice(si + 1).some(x => ['N', 'F', 'M'].includes(x.t));
  if (ultN && ['N', 'F', 'M'].includes(s.t) && !e.series.some(x => x.t === 'D' || x.t === 'P')) {
    if (e.tecnica === 'drop' && s.kg) { e.series.push({ t: 'D', ok: false }, { t: 'D', ok: false }); desc = 0; }
    if (e.tecnica === 'restpause') { e.series.push({ t: 'P', ok: false }, { t: 'P', ok: false }); desc = 15; }
  } else if (s.t === 'D' && e.series.slice(si + 1).some(x => x.t === 'D' && !x.ok)) desc = 0; else if (s.t === 'P' && e.series.slice(si + 1).some(x => x.t === 'P' && !x.ok)) desc = 15;
  if (e.grupo && s.t !== 'A' && desc !== 0 && desc !== 15) {   // supersérie: vai ao próximo do grupo sem descanso
    const g = S.ex.map((x, i) => [x, i]).filter(([x]) => x.grupo === e.grupo), pos = g.findIndex(([, i]) => i === ei), fz = x => x.series.filter(y => y.ok && y.t !== 'A').length, lim = fz(e);
    const p = g.slice(pos + 1).find(([x]) => fz(x) < lim && x.series.some(y => !y.ok)); if (p) { prox = p[1]; desc = Math.min(desc, 0); } else { const v0 = g.find(([x]) => x.series.some(y => !y.ok)); if (v0) prox = v0[1]; }
  }
  const acabou = S.ex.every(x => x.series.every(y => y.ok) && (!['amrap', 'emom'].includes(x.tecnica) || x.bloco?.feito));
  if (acabou) S.descanso = null; else if (desc) descansar(desc); else S.descanso = null;
  await guardar(); redesenha(ei); tique();
  if (e.series.every(y => y.ok) && prox === ei) { const n = S.ex.findIndex((x, i) => i > ei && x.series.some(y => !y.ok)); if (n > 0) prox = n; }
  if (prox !== ei) document.getElementById('ex-' + prox)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (acabou) aviso('Tudo feito. Toque em Finalizar para salvar.');
}
const folhaRir = d => folha('Quantas repetições ainda sairiam?', h`<p class="fraco">RIR é a reserva. RPE é o esforço de 1 a 10.</p><div class="grade-rir">${[[0, 'Falha', 10], [1, 'Mais 1', 9], [2, 'Mais 2', 8], [3, 'Mais 3', 7], [4, 'Mais 4', 6], [5, '5 ou mais', 5]].map(([v, t, r]) => h`<button type="button" class="bt claro" data-a="defRir" data-e="${d.e}" data-s="${d.s}" data-v="${v}"><b>${t}</b><small>RIR ${v} · RPE ${r}</small></button>`)}</div><button class="bt vazado largo" type="button" data-a="defRir" data-e="${d.e}" data-s="${d.s}" data-v="">Limpar</button>`);
reg({
  iniciar: ({ id }) => iniciar(id), marcar, rirSerie: folhaRir,
  defRir: async d => { const [, s, ei] = pega(d); s.rir = d.v === '' ? null : +d.v; fecharFolha(); await guardar(); redesenha(ei); },
  tipoSerie: d => folha('Tipo da série', h`<div class="lista">${Object.entries(TIPOS).map(([k, v]) => h`<button class="item" type="button" data-a="defTipo" data-e="${d.e}" data-s="${d.s}" data-v="${k}"><span class="item-t"><b>${v[1]}</b></span>${S.ex[d.e].series[d.s].t === k ? ic('ok', 20) : ''}</button>`)}</div><button class="bt claro largo" type="button" data-a="tirarSerie" data-e="${d.e}" data-s="${d.s}">${ic('lixo', 20)} Tirar esta série</button>`),
  defTipo: async d => { const [, s, ei] = pega(d); s.t = d.v; fecharFolha(); await guardar(); redesenha(ei); },
  tirarSerie: async d => { S.ex[+d.e].series.splice(+d.s, 1); fecharFolha(); await guardar(); redesenha(+d.e); },
  addSerie: async ({ e }) => { S.ex[+e].series.push({ t: 'N', ok: false }); await guardar(); redesenha(+e); },
  addEx: async () => { const x = await escolherExercicio(); if (x) { S.ex.push(montarItem({ id: x.i, series: 3, min: x.t ? 30 : 8, max: x.t ? 45 : 12, rir: 2, descanso: 90 })); await guardar(); pintar(); document.getElementById('ex-' + (S.ex.length - 1))?.scrollIntoView(); } },
  verDemo: ({ id }) => verDemo(id),
  menuEx: ({ e }) => { const i = +e, x = S.ex[i]; folha(x.nome, h`<div class="lista"><button class="item" type="button" data-a="trocarEx" data-e="${e}">${ic('troca')}<span class="item-t"><b>Trocar exercício</b><small>Aparelho ocupado, dor ou preferência</small></span></button>
      <button class="item" type="button" data-a="notaEx" data-e="${e}">${ic('nota')}<span class="item-t"><b>Nota</b><small>${x.nota || 'Como foi, regulagem, dor'}</small></span></button><button class="item" type="button" data-a="aquecerEx" data-e="${e}">${ic('raio')}<span class="item-t"><b>Adicionar aquecimento</b><small>Séries leves até a carga de hoje</small></span></button>
      <button class="item" type="button" data-a="anilhasEx" data-e="${e}">${ic('treino')}<span class="item-t"><b>Calcular anilhas</b></span></button><button class="item" type="button" data-a="descEx" data-e="${e}">${ic('relogio')}<span class="item-t"><b>Mudar descanso</b><small>${x.descanso} segundos</small></span></button>
      ${i > 0 ? h`<button class="item" type="button" data-a="moverEx" data-e="${e}" data-d="-1">${ic('sobe')}<span class="item-t"><b>Subir</b></span></button>` : ''}${i < S.ex.length - 1 ? h`<button class="item" type="button" data-a="moverEx" data-e="${e}" data-d="1">${ic('desce')}<span class="item-t"><b>Descer</b></span></button>` : ''}
      <button class="item" type="button" data-a="tirarEx" data-e="${e}">${ic('lixo')}<span class="item-t"><b>Tirar do treino</b></span></button></div>`); },
  trocarEx: async ({ e }) => { fecharFolha(); const a = S.ex[+e], x0 = exercicio(a.id), x = await escolherExercicio('Trocar por', x0 ? substitutos(x0, 5) : []); if (!x) return; const feitas = a.series.filter(s => s.ok);
    const n = montarItem({ id: x.i, series: Math.max(1, a.series.filter(s => s.t !== 'A').length - feitas.filter(s => s.t !== 'A').length), min: !!x.t === a.tempo ? a.min : x.t ? 30 : 8, max: !!x.t === a.tempo ? a.max : x.t ? 45 : 12, rir: a.rir, descanso: a.descanso, grupo: a.grupo, tecnica: a.tecnica, minutos: a.minutos });
    if (feitas.length) { a.series = feitas; S.ex.splice(+e + 1, 0, n); } else S.ex[+e] = n; S.mudou = true; await guardar(); pintar(); },
  notaEx: ({ e }) => { fecharFolha(); folha('Nota do exercício', h`<form data-f="notaEx"><input type="hidden" name="e" value="${e}">${area('Nota', 'nota', S.ex[+e].nota)}<button class="bt largo">Salvar</button></form>`); },
  descEx: ({ e }) => { fecharFolha(); folha('Descanso', h`<form data-f="descEx"><input type="hidden" name="e" value="${e}">${escolhas('seg', [30, 45, 60, 90, 120, 150, 180, 240, 300].map(s => [s, s < 60 ? s + ' s' : relogio(s)]), S.ex[+e].descanso, false, 'chips')}<button class="bt largo">Salvar</button></form>`); },
  aquecerEx: async ({ e }) => { const x = S.ex[+e], kg = x.series.find(s => s.t !== 'A' && s.kg)?.kg ?? x.sug?.kg; fecharFolha(); if (!kg) return aviso('Digite a carga da primeira série e tente de novo.', 'erro'); const b = ['barbell', 'e-z curl bar'].includes(exercicio(x.id)?.q); const w = aquecimento(kg, b ? ajustes().barra : 0, 2.5).filter(s => s.kg > 0); if (!w.length) return aviso('A carga é leve demais para dividir em aquecimento.'); x.series = [...w.map(s => ({ t: 'A', kg: s.kg, reps: s.reps, ok: false })), ...x.series.filter(s => s.t !== 'A' || s.ok)]; await guardar(); redesenha(+e); },
  anilhasEx: ({ e }) => { const x = S.ex[+e], kg = x.series.find(s => !s.ok && s.kg)?.kg ?? x.sug?.kg ?? x.series.find(s => s.kg)?.kg; fecharFolha(); folha('Anilhas', formAnilhas(kg)); calcAnilhas(); },
  moverEx: async ({ e, d }) => { const i = +e, j = i + +d; [S.ex[i], S.ex[j]] = [S.ex[j], S.ex[i]]; fecharFolha(); await guardar(); pintar(); },
  tirarEx: async ({ e }) => { fecharFolha(); if (S.ex[+e].series.some(s => s.ok) && !await confirmar('Tirar exercício?', 'As séries já feitas dele serão perdidas.', 'Tirar', true)) return; S.ex.splice(+e, 1); S.mudou = true; await guardar(); pintar(); },
  notaTreino: () => folha('Nota do treino', h`<form data-f="notaTreino">${area('Nota', 'nota', S.notas)}<button class="bt largo">Salvar</button></form>`),
  descansoMais: ({ d }) => { if (!S?.descanso) return; S.descanso.fim += +d * 1000; S.descanso.total = Math.max(S.descanso.total, (S.descanso.fim - Date.now()) / 1000); guardar(); tique(); }, descansoFim: () => { S.descanso = null; guardar(); tique(); },
  iniBloco: async ({ e }) => { S.ex[+e].bloco = { ini: Date.now(), voltas: 0 }; ultMin = -1; bip(1); await guardar(); redesenha(+e); tique(); }, voltaBloco: async ({ e }) => { S.ex[+e].bloco.voltas++; bip(1); await guardar(); tique(); }, fimBloco: ({ e }) => encerrarBloco(+e), refazerBloco: async ({ e }) => { S.ex[+e].bloco = null; S.ex[+e].series = []; await guardar(); redesenha(+e); },
  descartar: async () => { if (await confirmar('Descartar treino?', 'Nada deste treino será salvo.', 'Descartar', true)) { S = null; await apagarMeta('sessao_ativa'); tique(); telaLigada(false); ir('treino'); } },
  finalizar: async () => { const feitas = S.ex.flatMap(e => e.series).filter(s => s.ok).length; if (!feitas) return aviso('Conclua pelo menos uma série ou descarte o treino.', 'erro'); const falta = S.ex.flatMap(e => e.series).filter(s => !s.ok).length, seg = (Date.now() - Date.parse(S.inicio)) / 1000, r = S.rotina && um('rotinas', S.rotina);
    folha('Finalizar treino', h`<form data-f="finalizar">${falta ? h`<p class="faixa">${plural(falta, 'série não feita ficará de fora', 'séries não feitas ficarão de fora')}.</p>` : ''}${campo('Nome', 'nome', S.nome, { req: 1 })}${campo('Duração', 'min', Math.max(1, Math.round(Math.min(seg, 6 * 3600) / 60)), { int: 1, un: 'min' })}<fieldset><legend>Como foi?</legend>${escolhas('sensacao', [[1, 'Péssimo'], [2, 'Ruim'], [3, 'Normal'], [4, 'Bom'], [5, 'Ótimo']], 3, false, 'chips')}</fieldset>${area('Nota', 'nota', S.notas)}${r && S.mudou ? chave('Atualizar o treino salvo com as trocas de hoje', 'atualizar', false) : ''}<button class="bt largo">Salvar treino</button></form>`); },
  calcAnilhas: () => calcAnilhas(), calcFerr: () => calcFerr(),
}, {
  serieKg: async (d, el) => { const [, s] = pega(d); const v = num(el.value); s.kg = v == null ? null : Math.max(0, Math.min(1000, v)); await guardar(); placar(); }, serieReps: async (d, el) => { const [, s] = pega(d); const v = num(el.value); s.reps = v == null ? null : Math.max(0, Math.min(1000, Math.round(v))); await guardar(); placar(); },
  serieSeg: async (d, el) => { const [, s] = pega(d); const v = num(el.value); s.seg = v == null ? null : Math.max(0, Math.min(36000, Math.round(v))); await guardar(); }, blocoKg: async (d, el) => { S.ex[+d.e].bkg = num(el.value); await guardar(); }, blocoRp: async (d, el) => { S.ex[+d.e].brp = Math.max(1, Math.round(num(el.value) || 1)); await guardar(); },
  calcAnilhas: () => calcAnilhas(), calcFerr: () => calcFerr(),
}, {
  notaEx: async d => { S.ex[+d.e].nota = d.nota.trim(); fecharFolha(); await guardar(); redesenha(+d.e); }, descEx: async d => { S.ex[+d.e].descanso = +d.seg; fecharFolha(); await guardar(); redesenha(+d.e); }, notaTreino: async d => { S.notas = d.nota.trim(); fecharFolha(); await guardar(); pintar(); },
  finalizar: async d => { const fim = new Date(), dur = Math.max(1, num(d.min) || 1) * 60;
    const s = { id: S.id, data: S.data, inicio: S.inicio, fim: new Date(Math.min(+fim, Date.parse(S.inicio) + dur * 1000)).toISOString(), duracao: dur, nome: d.nome.trim() || S.nome, rotina: S.rotina, programa: S.programa, semana: S.semana, sensacao: +d.sensacao, notas: d.nota.trim(),
      ex: S.ex.map(e => ({ id: e.id, nome: e.nome, mus: e.mus, grupo: e.grupo, tecnica: e.tecnica, nota: e.nota, series: e.series.filter(x => x.ok).map(({ t, kg, reps, seg, rir }) => ({ t, kg: kg || 0, ...(e.tempo ? { seg } : { reps }), ...(rir != null ? { rir } : {}), ok: true })) })).filter(e => e.series.length) };
    await salvar('sessoes', s);
    if (d.atualizar) { const r = structuredClone(um('rotinas', S.rotina)); if (r) { r.ex = S.ex.map(e => { const o = r.ex.find(x => x.id === e.id); return o || { id: e.id, series: Math.max(1, e.series.filter(x => x.t !== 'A').length), min: e.min, max: e.max, rir: e.rir, descanso: e.descanso, tecnica: e.tecnica, grupo: e.grupo, tempo: e.tempo, nota: '', minutos: e.minutos }; }); await salvar('rotinas', r); } }
    S = null; await apagarMeta('sessao_ativa'); tique(); telaLigada(false); fecharTudo(); ir('historico/' + s.id); const pr = recordesDaSessao(s); aviso(pr.length ? `Treino salvo com ${plural(pr.length, 'recorde', 'recordes')}!` : 'Treino salvo'); },
});
// ---------- calculadoras ----------
const COR = { 25: 'var(--a25)', 20: 'var(--a20)', 15: 'var(--a15)', 10: 'var(--a10)' };
const formAnilhas = kg => h`<div class="dois">${campo('Carga total', 'total', kg ? f2(kg) : '', { dec: 1, un: 'kg', attr: 'id="an-t" data-i="calcAnilhas"' })}${campo('Barra', 'barra', f2(ajustes().barra), { dec: 1, un: 'kg', attr: 'id="an-b" data-i="calcAnilhas"' })}</div><div id="an-r"></div><p class="nota">As anilhas da sua academia ficam em Mais → Ajustes.</p>`;
function calcAnilhas() {
  const t = num($$('#an-t').at(-1)?.value), b = num($$('#an-b').at(-1)?.value) ?? 20, r = $$('#an-r').at(-1); if (!r) return; if (!t) { r.innerHTML = '<p class="fraco">Digite a carga total.</p>'; return; }
  if (t < b) { r.innerHTML = '<p class="fraco">A carga é menor que o peso da barra.</p>'; return; }
  const a = anilhas(t, b, ajustes().anilhas); let x = 60, s = '';
  for (const p of a.lista) for (let i = 0; i < p.n; i++) { const alt = Math.max(26, Math.min(76, 26 + p.kg * 2.2)), l = Math.max(7, Math.min(16, 5 + p.kg * .5)); s += `<rect x="${x}" y="${42 - alt / 2}" width="${l}" height="${alt}" rx="2" fill="${COR[p.kg] || 'var(--aco)'}"/>`; x += l + 2; }
  r.innerHTML = h`${cru(`<svg class="barra" viewBox="0 0 320 84" role="img" aria-label="Montagem de um lado da barra"><rect x="0" y="39.500" width="312" height="5" fill="var(--aco)"/><rect x="50" y="33" width="7" height="18" rx="2" fill="var(--aco)"/>${s}</svg>`)}<p><b>De cada lado:</b> ${a.lista.length ? a.lista.map(p => `${p.n} × ${f2(p.kg)} kg`).join(', ') : 'nenhuma anilha'}</p>${a.sobra > 0.001 ? h`<p class="faixa">Com as suas anilhas dá para montar ${f2(a.montado)} kg. Faltam ${f2(a.sobra)} kg.</p>` : ''}`.s;
}
function calcFerr() {
  const kg = num($('#fe-kg').value), rp = Math.round(num($('#fe-rp').value) || 0), r = $('#fe-r'); if (!(kg > 0) || !(rp > 0)) { r.innerHTML = '<p class="fraco">Digite carga e repetições.</p>'; return; }
  const rm = umRM(kg, rp); r.innerHTML = h`<div class="numeros"><div><b>${fmt(rm)} <i>kg</i></b><small>1RM estimado</small></div></div><p class="nota">Epley: ${f2(kg)} × (1 + ${rp} ÷ 30). ${rp > 12 ? 'Acima de 12 repetições a estimativa perde precisão.' : 'É uma estimativa, não um teste.'}</p><table class="tab"><thead><tr><th>Repetições</th><th>Carga</th><th>% do 1RM</th></tr></thead><tbody>${[1, 2, 3, 5, 6, 8, 10, 12, 15].map(n => h`<tr><td>${n}</td><td>${fmt(cargaPara(rm, n))} kg</td><td>${fmt(cargaPara(rm, n) / rm * 100, 0)}%</td></tr>`)}</tbody></table>
    <h3>Aquecimento até ${f2(kg)} kg</h3>${aquecimento(kg, ajustes().barra, 2.5).length ? h`<table class="tab"><thead><tr><th>Série</th><th>Carga</th><th>Repetições</th></tr></thead><tbody>${aquecimento(kg, ajustes().barra, 2.5).map((s, i) => h`<tr><td>${i + 1}</td><td>${f2(s.kg)} kg</td><td>${s.reps}</td></tr>`)}</tbody></table>` : h`<p class="fraco">A carga é menor ou igual à barra de ${f2(ajustes().barra)} kg.</p>`}`.s;
}
export const telaFerramentas = () => ({ titulo: 'Calculadoras', aba: 'treino', volta: 'treino', html: h`<section class="cartao"><h2>Anilhas</h2>${formAnilhas('')}</section><section class="cartao"><h2>1RM e aquecimento</h2><div class="dois">${campo('Carga', 'kg', '', { dec: 1, un: 'kg', attr: 'id="fe-kg" data-i="calcFerr"' })}${campo('Repetições', 'rp', '', { int: 1, attr: 'id="fe-rp" data-i="calcFerr"' })}</div><div id="fe-r"></div></section>`, montar: () => { calcAnilhas(); calcFerr(); } });
