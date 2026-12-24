// Biblioteca de exercícios: lista, filtros, detalhes, exercício próprio e seletor.
import { h, ic, cru, reg, folha, fecharFolha, campo, area, selecao, escolhas, marcados, chave, vazio, semAcento, aviso, confirmar, fmt, linhas, relativa, dataCurta, abas } from './ui.js';
import { salvar, apagar, todos, um } from './dados.js';
import { catalogo, exercicio, MUSCULOS, EQUIP, NIVEIS, CATEG, ERROS, fotoUrl, fotoReserva, pref, ajustes, substitutos, corpoEx, possivel, passoDe, rodape } from './comum.js';
import { historicoEx, recordesEx } from './registros.js';
import { ir, pintar } from './rotas.js';

const F = { q: '', m: '', e: '', l: '', so: '', n: 40 };
export function filtrar(f) {
  const ts = semAcento(f.q).split(/\s+/).filter(Boolean);
  const r = catalogo().filter(x => ts.every(t => x.b.includes(t)) && (!f.m || x.m.includes(f.m)) && (!f.e || x.q === f.e) && (!f.l || x.l === f.l) && (f.so !== 'fav' || pref(x.i).fav) && (f.so !== 'meus' || x.meu) && (f.so !== 'pode' || possivel(x)));
  if (ts.length) { const q = ts.join(' '); const p = x => (semAcento(x.n).startsWith(q) ? 4 : 0) + (x.r ? 2 : 0) + (pref(x.i).fav ? 3 : 0); r.sort((a, b) => p(b) - p(a)); }
  return r;
}
export const mini = x => x.g.length && ajustes().fotosEx ? h`<img class="mini" src="${fotoUrl(x, 0)}" crossorigin="anonymous" loading="lazy" alt="" data-foto>` : h`<span class="mini sem">${ic('treino', 20)}</span>`;
// demonstração: alterna as fotos reais do começo e do fim do movimento
const PARADO = /stretching/;
export const temDemo = x => x.g.length > 1 && ajustes().fotosEx;
export const demo = x => temDemo(x) ? h`<figure class="demo${PARADO.test(x.c) || x.t ? ' lenta' : ''}"><button type="button" data-a="pausarDemo" aria-pressed="false" aria-label="Pausar a demonstração de ${x.n}">${x.g.slice(0, 2).map((_, i) => h`<img src="${fotoUrl(x, i)}" crossorigin="anonymous" alt="${x.n}, ${i ? 'fim' : 'começo'} do movimento" data-foto>`)}<span class="demo-ic">${ic('play', 26)}</span></button><figcaption><span>Toque para pausar. </span>Fotos do projeto free-exercise-db, com autoria não confirmada.</figcaption></figure>` : '';
export function verDemo(id) {
  const x = exercicio(id); if (!x) return;
  folha(x.n, h`${demo(x)}${x.p.length ? h`<ol class="passos">${x.p.map(s => h`<li>${s}</li>`)}</ol>${!x.meu && !x.r ? h`<p class="nota">Tradução automática do original em inglês.</p>` : ''}` : ''}<a class="bt claro largo" href="#/exercicio/${encodeURIComponent(id)}">Ver tudo sobre o exercício</a>`);
}
document.addEventListener('load', e => {         // só anima quando as duas fotos chegaram
  const f = e.target instanceof HTMLImageElement && e.target.closest('.demo'); if (f && [...f.querySelectorAll('img')].every(i => i.complete && i.naturalWidth && !i.classList.contains('falhou'))) f.classList.add('viva-demo');
}, true);
document.addEventListener('error', e => {        // foto falhou: tenta o espelho uma vez, depois some
  const i = e.target; if (!(i instanceof HTMLImageElement) || !('foto' in i.dataset)) return;
  const r = fotoReserva(i.src); if (!i.dataset.r && r !== i.src) { i.dataset.r = 1; i.src = r; } else i.classList.add('falhou');
}, true);
const linhaEx = (x, acao) => h`<${cru(acao ? 'button type="button"' : 'a')} class="item" ${acao ? h`data-a="${acao}" data-id="${x.i}"` : h`href="#/exercicio/${encodeURIComponent(x.i)}"`}>${mini(x)}<span class="item-t"><b>${x.n}</b><small>${x.m.map(m => MUSCULOS[m]).join(', ')} · ${EQUIP[x.q] || x.q}${x.meu ? ' · meu' : ''}</small></span>${pref(x.i).fav ? h`<span class="fav">${ic('estrela', 16)}</span>` : ''}</${cru(acao ? 'button' : 'a')}>`;
const filtros = (f, pf) => h`<div class="filtros"><label class="busca">${ic('busca', 20)}<input type="search" placeholder="Nome, músculo ou nome em inglês" value="${f.q}" data-i="${pf}q" aria-label="Buscar exercício" enterkeyhint="search"></label>
  <div class="rolagem">${[['m', 'Músculo', MUSCULOS], ['e', 'Equipamento', EQUIP], ['l', 'Nível', NIVEIS], ['so', 'Mostrar', { fav: 'Favoritos', meus: 'Criados por mim', pode: 'Com o que tenho' }]].map(([k, t, o]) => h`<select data-m="${pf}f" data-k="${k}" aria-label="${t}" class="${f[k] ? 'on' : ''}"><option value="">${t}</option>${Object.entries(o).map(([v, n]) => h`<option value="${v}" ${cru(f[k] === v ? 'selected' : '')}>${n}</option>`)}</select>`)}</div></div>`;
function resultado(f, acao, mais) {
  const r = filtrar(f); if (!r.length) return vazio('Nada encontrado', 'Tente outra palavra, tire um filtro ou crie um exercício seu.');
  return h`<p class="conta">${fmt(r.length, 0)} exercícios</p><div class="lista">${r.slice(0, f.n).map(x => linhaEx(x, acao))}</div>${r.length > f.n ? h`<button class="bt claro largo" type="button" data-a="${mais}">Mostrar mais</button>` : ''}`;
}
export const telaExercicios = () => ({ titulo: 'Exercícios', aba: 'treino', html: h`${abas(ABAS_TREINO, 'exercicios')}${filtros(F, 'lib')}<div id="lib-r">${resultado(F, '', 'libMais')}</div><button class="bt largo" type="button" data-a="novoExercicio">${ic('mais')} Criar exercício</button>${rodape()}` });
export const ABAS_TREINO = [['treino', 'Hoje'], ['rotinas', 'Rotinas'], ['calendario', 'Calendário'], ['exercicios', 'Exercícios'], ['cardio', 'Cardio']];
const atualizaLib = () => { document.getElementById('lib-r').innerHTML = resultado(F, '', 'libMais').s; };

export function telaExercicio(id) {
  const x = exercicio(id); if (!x) return { titulo: 'Exercício', volta: 'exercicios', html: vazio('Exercício não encontrado', 'Ele pode ter sido excluído.') };
  const p = pref(id), hist = historicoEx(id), rec = recordesEx(id);
  return { titulo: x.n, aba: 'treino', volta: 'exercicios', acao: h`<button class="so-ic ${p.fav ? 'ligado' : ''}" type="button" data-a="favEx" data-id="${id}" aria-label="${p.fav ? 'Tirar dos favoritos' : 'Favoritar'}" aria-pressed="${!!p.fav}">${ic('estrela')}</button>`,
    html: h`${demo(x)}
    <div class="etq"><span>${NIVEIS[x.l] || x.l}</span><span>${EQUIP[x.q] || x.q}</span><span>${CATEG[x.c] || x.c}</span>${x.meu ? h`<span>Criado por mim</span>` : ''}</div>
    <section class="cartao dupla-corpo">${corpoEx(x)}<div><h3>Principal</h3><p>${x.m.map(m => MUSCULOS[m]).join(', ')}</p>${x.s.length ? h`<h3>Também trabalha</h3><p>${x.s.map(m => MUSCULOS[m]).join(', ')}</p>` : ''}</div></section>
    ${x.p.length ? h`<section class="cartao"><h2>Execução</h2><ol class="passos">${x.p.map(s => h`<li>${s}</li>`)}</ol>${!x.meu && !x.r ? h`<p class="nota">Tradução automática do original em inglês. Em caso de dúvida, peça ajuda a um profissional.</p>` : ''}</section>` : ''}
    ${ERROS[x.x] ? h`<section class="cartao"><h2>Erros comuns</h2><ul class="erros">${ERROS[x.x].map(e => h`<li>${e}</li>`)}</ul></section>` : ''}
    <section class="cartao"><h2>Seu histórico</h2>${hist.length ? h`${rec.rm ? h`<div class="numeros"><div><b>${fmt(rec.rm.v)} <i>kg</i></b><small>1RM estimado</small></div><div><b>${fmt(rec.carga.v)} <i>kg</i></b><small>Maior carga</small></div><div><b>${fmt(rec.volume.v, 0)} <i>kg</i></b><small>Maior volume</small></div></div>` : ''}
      ${hist.some(s => s.rm) ? linhas([{ nome: '1RM estimado', cor: 'var(--dado)', pts: hist.filter(s => s.rm).map(s => ({ x: s.data, y: s.rm })) }], { un: 'kg' }) : hist.some(s => s.reps) ? linhas([{ nome: 'Repetições na melhor série', cor: 'var(--dado)', pts: hist.filter(s => s.reps).map(s => ({ x: s.data, y: s.reps })) }], { casas: 0 }) : ''}
      <div class="lista fina">${hist.slice(-5).reverse().map(s => h`<a class="item" href="#/historico/${s.sessao}"><span class="item-t"><b>${relativa(s.data)}</b><small>${s.txt}</small></span></a>`)}</div>` : h`<p class="fraco">Registre este exercício em um treino para ver carga, 1RM e volume ao longo do tempo.</p>`}</section>
    <section class="cartao"><h2>Substitutos</h2><p class="fraco">Mesmo músculo principal, com o equipamento que você tem.</p><div class="lista fina">${substitutos(x, 5).map(y => linhaEx(y))}</div></section>
    <form class="cartao" data-f="prefEx"><input type="hidden" name="id" value="${id}">${area('Minhas anotações', 'nota', p.nota, 'Regulagem do banco, pegada, dor…')}${x.t ? '' : campo('Aumento de carga', 'passo', p.passo ?? '', { dec: 1, un: 'kg', ph: fmt(passoDe(x), 2) })}<button class="bt claro largo">Salvar anotações</button></form>
    ${x.meu ? h`<div class="linha-botoes"><button class="bt claro" type="button" data-a="editarExercicio" data-id="${id}">${ic('edita')} Editar</button><button class="bt claro" type="button" data-a="apagarExercicio" data-id="${id}">${ic('lixo')} Excluir</button></div>` : ''}${rodape()}` };
}
function formExercicio(o = {}) {
  return new Promise(ok => { let criado = null; const d = folha(o.id ? 'Editar exercício' : 'Criar exercício', h`<form data-f="exercicio"><input type="hidden" name="id" value="${o.id || ''}">${campo('Nome', 'nome', o.nome, { req: 1, attr: 'maxlength="80"' })}${selecao('Músculo principal', 'm', Object.entries(MUSCULOS), o.musculos?.[0])}
    <fieldset><legend>Também trabalha</legend>${escolhas('s', Object.entries(MUSCULOS), o.secundarios, true, 'chips')}</fieldset>${selecao('Equipamento', 'q', Object.entries(EQUIP), o.equip || 'dumbbell')}${selecao('Nível', 'l', Object.entries(NIVEIS), o.nivel)}${chave('Medir por tempo, não por repetições', 'tempo', o.tempo)}${area('Como fazer (uma etapa por linha)', 'passos', o.passos)}<button class="bt largo">Salvar</button></form>`, (_, dd) => { dd.salvou = v => { criado = v; }; }); d.aoFechar = () => ok(criado); });
}
// seletor usado em rotinas e no treino
let P = { q: '', m: '', e: '', l: '', so: 'pode', n: 40 }, escolhido = null;
export function escolherExercicio(titulo = 'Escolher exercício', sugestoes = []) {
  P = { q: '', m: '', e: '', l: '', so: 'pode', n: 40 }; escolhido = null;
  return new Promise(ok => { const d = folha(titulo, h`${sugestoes.length ? h`<h3>Sugestões</h3><div class="lista">${sugestoes.map(x => linhaEx(x, 'pegarEx'))}</div><h3>Todos</h3>` : ''}${filtros(P, 'pk')}<div id="pk-r">${resultado(P, 'pegarEx', 'pkMais')}</div><button class="bt claro largo" type="button" data-a="criarEPegar">${ic('mais')} Criar exercício</button>`); d.classList.add('alta'); d.aoFechar = () => ok(escolhido); });
}
const atualizaPk = () => { document.getElementById('pk-r').innerHTML = resultado(P, 'pegarEx', 'pkMais').s; };
reg({
  pausarDemo: (_, el) => { const p = el.closest('.demo').classList.toggle('pausada'); el.setAttribute('aria-pressed', p); },
  libMais: () => { F.n += 60; atualizaLib(); }, pkMais: () => { P.n += 60; atualizaPk(); },
  pegarEx: ({ id }) => { escolhido = exercicio(id); fecharFolha(); },
  criarEPegar: async () => { const o = await formExercicio(); if (o) { escolhido = exercicio(o.id); fecharFolha(); } },
  novoExercicio: async () => { const o = await formExercicio(); if (o) ir('exercicio/' + o.id); },
  editarExercicio: async ({ id }) => { if (await formExercicio(um('exercicios', id))) pintar(); },
  apagarExercicio: async ({ id }) => { if (todos('rotinas').some(r => r.ex.some(e => e.id === id))) return aviso('Ele está em uma rotina. Tire de lá antes de excluir.', 'erro'); if (await confirmar('Excluir exercício?', 'Os treinos já registrados continuam no histórico.', 'Excluir', true)) { await apagar('exercicios', id); ir('exercicios'); } },
  favEx: async ({ id }) => { await salvar('exercicio_prefs', { ...pref(id), id, fav: !pref(id).fav }); pintar(); },
}, {
  libq: (_, el) => { F.q = el.value; F.n = 40; atualizaLib(); }, libf: (d, el) => { F[d.k] = el.value; el.classList.toggle('on', !!el.value); F.n = 40; atualizaLib(); },
  pkq: (_, el) => { P.q = el.value; P.n = 40; atualizaPk(); }, pkf: (d, el) => { P[d.k] = el.value; el.classList.toggle('on', !!el.value); P.n = 40; atualizaPk(); },
}, {
  exercicio: async (d, f) => { const o = await salvar('exercicios', { id: d.id || undefined, nome: d.nome.trim(), musculos: [d.m], secundarios: marcados(f, 's').filter(m => m !== d.m), equip: d.q, nivel: d.l, tempo: !!d.tempo, passos: d.passos }); f.closest('dialog').salvou(o); fecharFolha(); aviso('Exercício salvo'); },
  prefEx: async d => { const passo = Number(String(d.passo || '').replace(',', '.')); await salvar('exercicio_prefs', { ...pref(d.id), id: d.id, nota: d.nota.trim(), passo: passo > 0 ? passo : null }); aviso('Anotações salvas'); },
});
