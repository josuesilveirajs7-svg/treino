// Cardio: corrida, caminhada, bike e outros, com GPS (tela ligada) ou registro manual.
import { h, ic, cru, reg, folha, fecharFolha, campo, area, selecao, escolhas, chave, vazio, aviso, confirmar, fmt, num, $, relogio, hoje, isoLocal, duracao, relativa, plural, abas, colunas, dataCurta } from './ui.js';
import { um, todos, salvar, apagar, meta, apagarMeta, novoId } from './dados.js';
import { ABAS_TREINO } from './exercicios.js';
import { haversine, kcalCardio } from './calculos.js';
import { pesoAtual, rodape } from './comum.js';
import { porSemana } from './registros.js';
import { telaLigada, bip } from './sessao.js';
import { ir, pintar, rota } from './rotas.js';

export const TIPOS = { corrida: 'Corrida', caminhada: 'Caminhada', bike: 'Bicicleta', eliptico: 'Elíptico', remo: 'Remo', natacao: 'Natação', outro: 'Outro' };
const GPS = ['corrida', 'caminhada', 'bike'], VMAX = { corrida: 9, caminhada: 4, bike: 22 };
export const ritmo = (km, s, tipo) => !(km > 0) || !(s > 0) ? '–' : tipo === 'bike' ? `${fmt(km / (s / 3600))} km/h` : `${relogio(s / km)} /km`;
export let C = null; let vigia = null, tic = null, ultSalvo = 0;
export async function retomarCardio() { C = await meta('cardio_ativo') || null; if (C && !C.pausa) { C.buraco = true; ligar(); } return C; }
export const limparCardio = () => { desligar(); C = null; };
const passado = () => C ? (C.acum + (C.pausa ? 0 : Date.now() - C.ini)) / 1000 : 0;
const guardar = () => meta('cardio_ativo', C);
function ligar() {
  clearInterval(tic); tic = setInterval(tela, 500); telaLigada(true).then(ok => { const a = $('#cd-tela'); if (a) a.textContent = ok ? 'A tela fica ligada. Se ela apagar, o GPS para.' : 'Seu navegador não mantém a tela ligada. Deixe-a acesa para o GPS não parar.'; });
  if (C.gps && navigator.geolocation && vigia === null) vigia = navigator.geolocation.watchPosition(ponto, e => { C.erro = e.code === 1 ? 'Localização bloqueada. Libere nos ajustes do navegador ou registre a distância à mão.' : 'Procurando sinal de GPS…'; tela(); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
}
function desligar() { clearInterval(tic); if (vigia !== null) { navigator.geolocation.clearWatch(vigia); vigia = null; } telaLigada(false); }
export function ponto(p) {
  if (!C || C.pausa) return; const { latitude: a, longitude: o, accuracy: q } = p.coords, t = p.timestamp || Date.now(); C.erro = ''; C.prec = q;
  if (q > 35) return tela();
  const u = C.pts.at(-1); if (u && !u[3]) {
    const d = haversine(u, [a, o]), dt = (t - u[2]) / 1000; if (dt <= 0) return;
    if (d < Math.max(3, q * .35)) return tela();                 // tremido do GPS parado
    if (d / dt > VMAX[C.tipo]) { C.saltos = (C.saltos || 0) + 1; if (C.saltos < 4) return; C.saltos = 0; u[3] = 1; }  // salto irreal
    else { C.saltos = 0; if (dt > 60) C.buraco = true; C.m += d; const k = Math.floor(C.m / 1000); if (k > C.parciais.length) { C.parciais.push(Math.round(passado())); bip(2); } }
  }
  C.pts.push([+a.toFixed(5), +o.toFixed(5), t]); if (Date.now() - ultSalvo > 5000) { ultSalvo = Date.now(); guardar(); } tela();
}
function tela() {
  const t = $('#cd-t'); if (!t || !C) return; const s = passado(); t.textContent = relogio(s); const km = C.m / 1000;
  if (C.gps) { $('#cd-km').textContent = fmt(km, 2); $('#cd-r').textContent = ritmo(km, s, C.tipo); $('#cd-gps').textContent = C.erro || (C.prec == null ? 'Procurando sinal de GPS…' : `Precisão do GPS: ${Math.round(C.prec)} m`); }
}
export function telaCardioAtivo() {
  if (!C) return { titulo: 'Cardio', volta: 'cardio', html: vazio('Nada em andamento', 'Comece uma atividade na tela de cardio.', h`<a class="bt" href="#/cardio">Ir para cardio</a>`) };
  return { titulo: TIPOS[C.tipo], cheia: true, volta: 'cardio', html: h`<div class="corrida"><div class="gigante"><b id="cd-t">0:00</b><small>Tempo</small></div>${C.gps ? h`<div class="numeros"><div><b id="cd-km">0</b><small>km</small></div><div><b id="cd-r">–</b><small>${C.tipo === 'bike' ? 'Velocidade' : 'Ritmo médio'}</small></div></div><p class="nota centro" id="cd-gps"></p>` : ''}<p class="nota centro" id="cd-tela"></p>
    <div class="linha-botoes">${C.pausa ? h`<button class="bt" type="button" data-a="pausaCardio">${ic('play')} Continuar</button>` : h`<button class="bt claro" type="button" data-a="pausaCardio">${ic('pausa')} Pausar</button>`}<button class="bt perigo" type="button" data-a="fimCardio">Encerrar</button></div><button class="bt vazado largo" type="button" data-a="descartarCardio">Descartar</button></div>`, montar: tela };
}
export function tracado(pts) {
  if (!pts || pts.length < 2) return ''; const la = pts.map(p => p[0]), lo = pts.map(p => p[1]), k = Math.cos(la[0] * Math.PI / 180), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), w = (o1 - o0) * k || 1e-6, al = a1 - a0 || 1e-6, e = Math.min(300 / w, 160 / al), X = p => 170 + ((p[1] - (o0 + o1) / 2) * k) * e, Y = p => 95 - (p[0] - (a0 + a1) / 2) * e;
  let d = '', novo = true; for (const p of pts) { d += (novo ? 'M' : 'L') + X(p).toFixed(1) + ' ' + Y(p).toFixed(1); novo = !!p[3]; } const f = pts.at(-1);
  return cru(`<svg class="tracado" viewBox="0 0 340 190" role="img" aria-label="Desenho do percurso"><path d="${d}" fill="none" stroke="var(--dado)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(pts[0])}" cy="${Y(pts[0])}" r="5" fill="var(--a10)"/><circle cx="${X(f)}" cy="${Y(f)}" r="5" fill="var(--a25)"/></svg>`);
}
export const listaCardio = () => todos('cardios').sort((a, b) => a.inicio < b.inicio ? 1 : -1);
export function telaCardio() {
  const l = listaCardio(), sem = porSemana(8, (a, b) => l.filter(c => c.data >= a && c.data <= b).reduce((s, c) => s + c.seg / 60, 0));
  return { titulo: 'Cardio', aba: 'treino', html: h`${abas(ABAS_TREINO, 'cardio')}${C ? h`<a class="bt largo" href="#/cardio-ativo">Voltar para ${TIPOS[C.tipo].toLowerCase()} em andamento</a>` : h`<form class="cartao" data-f="iniCardio"><fieldset><legend>Atividade</legend>${escolhas('tipo', Object.entries(TIPOS), 'corrida', false, 'chips')}</fieldset>${chave('Medir distância com GPS', 'gps', true, '', 'Corrida, caminhada e bicicleta ao ar livre')}<button class="bt largo">${ic('play', 20)} Começar</button><button class="bt claro largo" type="button" data-a="cardioManual">Registrar sem cronômetro</button><p class="nota">O GPS só funciona com o app aberto e a tela ligada. Isso é um limite dos apps web, no Android e no iPhone.</p></form>`}
    ${l.length ? h`<section class="cartao"><h2>Minutos por semana</h2>${colunas(sem.map(s => ({ r: dataCurta(s.ini), d: 'Semana de ' + dataCurta(s.ini), v: s.v })), { un: 'min', nome: 'Minutos', alvo: { v: 150, nome: 'Recomendação da OMS' } })}</section><section class="cartao"><h2>Histórico</h2><div class="lista fina">${l.slice(0, 40).map(c => h`<button class="item" type="button" data-a="verCardio" data-id="${c.id}"><span class="item-t"><b>${c.nome}${c.km ? ` · ${fmt(c.km, 2)} km` : ''}</b><small>${relativa(c.data)} · ${relogio(c.seg)}${c.km ? ' · ' + ritmo(c.km, c.seg, c.tipo) : ''}</small></span>${ic('frente', 18)}</button>`)}</div></section>` : ''}${rodape()}` };
}
const formCardio = (o = {}) => folha(o.id ? 'Editar cardio' : 'Registrar cardio', h`<form data-f="cardio"><input type="hidden" name="id" value="${o.id || ''}">${selecao('Atividade', 'tipo', Object.entries(TIPOS), o.tipo || 'corrida')}${campo('Data', 'data', o.data || hoje(), { tipo: 'date', req: 1, attr: `max="${hoje()}"` })}<div class="tres">${campo('Horas', 'hh', o.seg ? Math.floor(o.seg / 3600) : '', { int: 1, ph: '0' })}${campo('Minutos', 'mm', o.seg ? Math.floor(o.seg % 3600 / 60) : '', { int: 1, ph: '0' })}${campo('Segundos', 'ss', o.seg ? o.seg % 60 : '', { int: 1, ph: '0' })}</div>${campo('Distância (opcional)', 'km', o.km ? fmt(o.km, 2) : '', { dec: 1, un: 'km' })}${area('Nota', 'nota', o.notas)}<button class="bt largo">Salvar</button></form>`);
reg({
  pausaCardio: async () => { if (C.pausa) { C.pausa = false; C.ini = Date.now(); if (C.pts.length) C.pts.at(-1)[3] = 1; ligar(); } else { C.acum += Date.now() - C.ini; C.pausa = true; desligar(); } await guardar(); pintar(); },
  fimCardio: async () => { const s = Math.round(passado()); if (s < 5) return aviso('Ainda não há o que salvar.', 'erro'); if (!C.pausa) { C.acum += Date.now() - C.ini; C.pausa = true; } desligar(); const km = C.m / 1000;
    const pts = C.pts.length > 800 ? C.pts.filter((p, i) => i % Math.ceil(C.pts.length / 800) === 0 || p[3] || i === C.pts.length - 1) : C.pts;
    const o = { id: novoId(), tipo: C.tipo, nome: TIPOS[C.tipo], data: C.data, inicio: C.comeco, fim: new Date().toISOString(), seg: s, km: C.gps && km > .01 ? Math.round(km * 1000) / 1000 : null, kcal: kcalCardio(C.tipo, s / 60, pesoAtual() || 70, C.gps ? km : 0), pts: C.gps ? pts : [], parciais: C.parciais, buraco: !!C.buraco && C.gps, notas: '' };
    await salvar('cardios', o); C = null; await apagarMeta('cardio_ativo'); ir('cardio'); aviso('Atividade salva'); verCardio(o); },
  descartarCardio: async () => { if (await confirmar('Descartar atividade?', 'Nada será salvo.', 'Descartar', true)) { desligar(); C = null; await apagarMeta('cardio_ativo'); ir('cardio'); } },
  cardioManual: () => formCardio(), verCardio: ({ id }) => verCardio(um('cardios', id)), editarCardio: ({ id }) => { fecharFolha(); formCardio(um('cardios', id)); },
  apagarCardio: async ({ id }) => { if (await confirmar('Excluir atividade?', 'Ela sai do histórico e das estatísticas.', 'Excluir', true)) { await apagar('cardios', id); fecharFolha(); pintar(); } },
}, {}, {
  iniCardio: async d => { const gps = !!d.gps && GPS.includes(d.tipo); if (gps && !navigator.geolocation) return aviso('Este navegador não tem GPS. Desligue a opção para usar só o cronômetro.', 'erro'); C = { tipo: d.tipo, gps, data: hoje(), comeco: new Date().toISOString(), ini: Date.now(), acum: 0, pausa: false, m: 0, pts: [], parciais: [], prec: null }; await guardar(); ligar(); ir('cardio-ativo'); },
  cardio: async d => { const s = (num(d.hh) || 0) * 3600 + (num(d.mm) || 0) * 60 + (num(d.ss) || 0), km = num(d.km); if (!(s > 0)) return aviso('Informe o tempo.', 'erro'); const a = d.id ? um('cardios', d.id) : {}; await salvar('cardios', { ...a, id: d.id || undefined, tipo: d.tipo, nome: TIPOS[d.tipo], data: d.data, inicio: a.inicio || new Date(d.data + 'T12:00:00').toISOString(), seg: Math.round(s), km: km > 0 ? km : null, kcal: kcalCardio(d.tipo, s / 60, pesoAtual() || 70, km || 0), notas: d.nota.trim() }); fecharFolha(); aviso('Atividade salva'); pintar(); },
});
function verCardio(c) {
  folha(`${c.nome}, ${dataCurta(c.data)}`, h`${tracado(c.pts)}<div class="numeros"><div><b>${relogio(c.seg)}</b><small>Tempo</small></div>${c.km ? h`<div><b>${fmt(c.km, 2)}</b><small>km</small></div><div><b>${ritmo(c.km, c.seg, c.tipo).replace(' /km', '')}</b><small>${c.tipo === 'bike' ? 'Velocidade' : 'Ritmo por km'}</small></div>` : ''}<div><b>${fmt(c.kcal, 0)}</b><small>kcal estimadas</small></div></div>
    ${c.buraco ? h`<p class="faixa">Houve um trecho sem GPS. A distância pode estar menor que a real; dá para corrigir em Editar.</p>` : ''}${c.parciais?.length ? h`<table class="tab"><thead><tr><th>Km</th><th>Tempo do km</th></tr></thead><tbody>${c.parciais.map((p, i) => h`<tr><td>${i + 1}</td><td>${relogio(p - (c.parciais[i - 1] || 0))}</td></tr>`)}</tbody></table>` : ''}${c.notas ? h`<p>${c.notas}</p>` : ''}
    <div class="linha-botoes"><button class="bt claro" type="button" data-a="editarCardio" data-id="${c.id}">Editar</button><button class="bt claro" type="button" data-a="apagarCardio" data-id="${c.id}">Excluir</button></div>`);
}
