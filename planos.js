// Planejamento: tela de treino do dia, rotinas, programas, modelos, gerador e calendário.
import { h, ic, cru, reg, folha, fecharFolha, fecharTudo, campo, area, selecao, escolhas, marcados, chave, vazio, aviso, confirmar, fmt, abas, item, DIAS, DIA3, diaSemana, hoje, maisDias, dataCurta, dataLonga, num, $, barra, plural, seg, duracao, relativa } from './ui.js';
import { um, todos, salvar, salvarVarios, apagar, novoId } from './dados.js';
import { perfil, exercicio, nomeEx, MUSCULOS, EQUIP, EXTRAS, equipDisponivel, passoDe, rodape, corpo } from './comum.js';
import { segunda, semanaDoPrograma, aplicarSemana, PERIODIZACAO, OBJETIVOS } from './calculos.js';
import { MODELOS, gerar, minutosRotina, LESOES, NIVEIS_CAL, DIVISOES, LOCAIS, planejarSemana } from './gerador.js';
import { ABAS_TREINO, escolherExercicio } from './exercicios.js';
import { sessoes, volumeSessao, seriesSessao, treinosNaSemana } from './registros.js';
import { ir, pintar } from './rotas.js';

export const TECNICAS = { normal: 'Séries normais', drop: 'Drop set no fim', restpause: 'Rest-pause no fim', amrap: 'AMRAP (máximo no tempo)', emom: 'EMOM (a cada minuto)' };
export const programaAtivo = () => todos('programas').find(p => p.ativo);
export const metaSemanal = () => { const p = programaAtivo(); return (p && Object.values(p.agenda).filter(Boolean).length) || perfil()?.dias || 3; };
export function treinoDoDia(data = hoje()) {
  const p = programaAtivo(); if (!p) return null;
  const r = p.agenda[diaSemana(data)] && um('rotinas', p.agenda[diaSemana(data)]);
  return { programa: p, rotina: r || null, semana: semanaDoPrograma(p, data) };
}
export function proximoTreino() { for (let i = 1; i < 8; i++) { const t = treinoDoDia(maisDias(hoje(), i)); if (t?.rotina) return { ...t, data: maisDias(hoje(), i) }; } return null; }
export const resumoRotina = r => { const m = {}; for (const e of r.ex) { const x = exercicio(e.id); if (x) m[x.m[0]] = (m[x.m[0]] || 0) + 1; } return Object.keys(m).slice(0, 4).map(k => MUSCULOS[k]).join(', '); };
const faixa = e => e.tecnica === 'emom' || e.tecnica === 'amrap' ? `${e.minutos || 10} min · ${e.min} ${e.tempo ? 's' : 'rep'}` : `${e.series} × ${e.min === e.max ? e.min : `${e.min}–${e.max}`}${e.tempo ? ' s' : ''}`;
const cartaoRotina = (r, extra = '') => h`<article class="cartao rotina"><a href="#/rotina/${r.id}"><h3>${r.nome}</h3><p>${plural(r.ex.length, 'exercício', 'exercícios')} · cerca de ${minutosRotina(r)} min${resumoRotina(r) ? ' · ' + resumoRotina(r) : ''}</p></a>${extra}<button class="bt" type="button" data-a="iniciar" data-id="${r.id}">${ic('play', 20)} Iniciar</button></article>`;

export function telaTreino() {
  const t = treinoDoDia(), rs = todos('rotinas'), feito = todos('sessoes').filter(s => s.data === hoje()), ult = sessoes().slice(-3).reverse(), prox = proximoTreino();
  return { titulo: 'Treino', aba: 'treino', html: h`${abas(ABAS_TREINO, 'treino')}
    ${t?.semana.rot ? h`<p class="faixa">${t.programa.nome} · semana ${t.semana.n}${t.semana.total ? ` de ${t.semana.total}` : ''} · ${t.semana.rot}</p>` : t ? h`<p class="faixa">${t.programa.nome} · semana ${t.semana.n}${t.semana.total ? ` de ${t.semana.total}` : ''}</p>` : ''}
    ${t?.semana.acabou ? h`<div class="cartao"><p>O plano chegou ao fim das ${t.semana.total} semanas. Recomece com cargas novas ou monte outro.</p><div class="linha-botoes"><button class="bt claro" type="button" data-a="recomecarPrograma" data-id="${t.programa.id}">Recomeçar</button><a class="bt claro" href="#/modelos">Trocar</a></div></div>` : ''}
    ${feito.length ? h`<div class="cartao feito">${ic('ok')}<div><b>Treino de hoje feito</b><small>${feito.map(s => s.nome).join(', ')}</small></div><a class="bt claro" href="#/historico/${feito.at(-1).id}">Ver</a></div>` : ''}
    ${t?.rotina ? cartaoRotina(t.rotina, h`<ul class="previa">${t.rotina.ex.slice(0, 8).map(e => h`<li><span>${e.grupo ? h`<i class="grupo">${e.grupo}</i>` : ''}${nomeEx(e.id)}</span><b>${faixa(aplicarSemana(e, t.semana))}</b></li>`)}</ul>`)
      : t ? h`<div class="cartao"><h3>Hoje é descanso</h3><p class="fraco">${prox ? `Próximo: ${prox.rotina.nome}, ${DIAS[diaSemana(prox.data)].toLowerCase()}.` : 'Nenhum dia marcado no calendário.'}</p>${prox ? h`<button class="bt claro largo" type="button" data-a="iniciar" data-id="${prox.rotina.id}">Adiantar este treino</button>` : ''}</div>`
      : h`<div class="cartao"><h3>Monte seu plano</h3><p class="fraco">Responda objetivo, tempo e equipamento. O app monta os treinos e o calendário.</p><button class="bt largo" type="button" data-a="abrirGerador">Gerar meu treino</button><a class="bt claro largo" href="#/modelos">Ver modelos prontos</a></div>`}
    <div class="linha-botoes"><button class="bt claro" type="button" data-a="iniciar">${ic('mais', 20)} Treino livre</button><a class="bt claro" href="#/cardio">${ic('corre', 20)} Cardio</a></div>
    ${ult.length ? h`<section class="cartao"><h2>Últimos treinos</h2><div class="lista fina">${ult.map(s => h`<a class="item" href="#/historico/${s.id}"><span class="item-t"><b>${s.nome}</b><small>${relativa(s.data)} · ${duracao(s.duracao)} · ${plural(seriesSessao(s), 'série', 'séries')}${volumeSessao(s) ? ` · ${fmt(volumeSessao(s), 0)} kg` : ''}</small></span>${ic('frente', 18)}</a>`)}</div><a class="mais-link" href="#/historico">Ver histórico completo</a></section>` : ''}<div class="lista">${item('#/calendario', 'Calendário', 'Veja a semana e troque os dias', '', ic('calend', 22))}${item('#/ferramentas', 'Calculadoras', 'Anilhas, aquecimento e carga máxima', '', ic('treino', 22))}</div>${rodape()}` };
}
export function telaRotinas() {
  const ps = todos('programas').sort((a, b) => (b.ativo || 0) - (a.ativo || 0) || a.nome.localeCompare(b.nome)), rs = todos('rotinas'), em = new Set(ps.flatMap(p => p.rotinas)), soltas = rs.filter(r => !em.has(r.id)).sort((a, b) => a.nome.localeCompare(b.nome));
  return { titulo: 'Meus treinos', aba: 'treino', html: h`${abas(ABAS_TREINO, 'rotinas')}
    ${ps.map(p => h`<section class="programa"><div class="programa-topo"><h2>${p.nome}${p.ativo ? h` <em>Em uso</em>` : ''}</h2><button class="bt claro mini-bt" type="button" data-a="editarPrograma" data-id="${p.id}">Ajustar</button></div>${p.rotinas.map(id => um('rotinas', id)).filter(Boolean).map(r => cartaoRotina(r))}</section>`)}
    ${soltas.length ? h`<section class="programa"><div class="programa-topo"><h2>Fora do plano</h2></div>${soltas.map(r => cartaoRotina(r))}</section>` : ''}
    ${rs.length ? '' : vazio('Nenhum treino ainda', 'Deixe o app montar para você, use um modelo ou crie do zero.')}<button class="bt ${rs.length ? 'claro ' : ''}largo" type="button" data-a="criarTreino">${ic('mais', 20)} Criar treino</button>${rodape()}` };
}
// ---------- editor de rotina ----------
let R = null;           // rascunho
export function telaRotina(id) {
  if (!R || R.id !== id) { const o = um('rotinas', id); if (!o) return { titulo: 'Treino', volta: 'rotinas', html: vazio('Treino não encontrado', 'Ele pode ter sido excluído.') }; R = structuredClone(o); }
  return { titulo: R.nome, aba: 'treino', volta: 'rotinas', acao: h`<button class="so-ic" type="button" data-a="menuRotina" aria-label="Mais opções">${ic('menu')}</button>`, html: h`
    <label class="campo"><span>Nome do treino</span><input value="${R.nome}" data-m="rotNome" maxlength="60"></label>
    <div class="lista-ed">${R.ex.map((e, i) => { const x = exercicio(e.id); return h`<article class="cartao ed"><button class="ed-nome" type="button" data-a="editarItem" data-n="${i}">${e.grupo ? h`<i class="grupo">${e.grupo}</i>` : ''}<span><b>${x?.n || 'Exercício removido'}</b><small>${faixa(e)} · descanso ${e.descanso}s${e.tecnica !== 'normal' ? ' · ' + TECNICAS[e.tecnica] : ''}${e.aquece ? ' · com aquecimento' : ''}</small></span></button>
      <div class="ed-bts"><button class="so-ic" type="button" data-a="moverItem" data-n="${i}" data-d="-1" ${cru(i ? '' : 'disabled')} aria-label="Subir">${ic('sobe', 20)}</button><button class="so-ic" type="button" data-a="moverItem" data-n="${i}" data-d="1" ${cru(i < R.ex.length - 1 ? '' : 'disabled')} aria-label="Descer">${ic('desce', 20)}</button><button class="so-ic" type="button" data-a="tirarItem" data-n="${i}" aria-label="Tirar">${ic('lixo', 20)}</button></div></article>`; })}</div>
    ${R.ex.length ? '' : vazio('Treino vazio', 'Adicione o primeiro exercício.')}
    <button class="bt claro largo" type="button" data-a="addItem">${ic('mais', 20)} Adicionar exercício</button>
    <label class="campo"><span>Observações</span><textarea rows="2" data-m="rotNotas">${R.notas || ''}</textarea></label>
    ${R.ex.length ? h`<button class="bt largo" type="button" data-a="iniciar" data-id="${R.id}">${ic('play', 20)} Iniciar treino</button><p class="nota centro">Cerca de ${minutosRotina(R)} min. As mudanças são salvas sozinhas.</p>` : ''}` };
}
const guardarR = async () => { await salvar('rotinas', R); pintar(); };
const itemNovo = x => ({ id: x.i, series: 3, min: x.t ? 30 : 8, max: x.t ? 45 : 12, rir: 2, descanso: x.c === 'stretching' ? 15 : 90, tecnica: 'normal', grupo: '', tempo: !!x.t, nota: '' });
function folhaItem(n) {
  const e = R.ex[n], x = exercicio(e.id), u = e.tempo ? 's' : 'rep';
  folha(x?.n || 'Exercício', h`<form data-f="itemRotina"><input type="hidden" name="n" value="${n}"><div class="tres">${campo('Séries', 'series', e.series, { int: 1 })}${campo('De', 'min', e.min, { int: 1, un: u })}${campo('Até', 'max', e.max, { int: 1, un: u })}</div>
    <div class="dois">${campo('Descanso', 'descanso', e.descanso, { int: 1, un: 's' })}${e.tempo ? '' : campo('Reps na reserva', 'rir', e.rir, { int: 1, dica: '0 = até a falha' })}</div>
    ${selecao('Técnica', 'tecnica', Object.entries(TECNICAS), e.tecnica)}${campo('Duração do bloco', 'minutos', e.minutos || 10, { int: 1, un: 'min', dica: 'Só para AMRAP e EMOM' })}
    ${selecao('Supersérie ou circuito', 'grupo', [['', 'Sozinho'], ...'ABCDEF'.split('').map(l => [l, `Grupo ${l}`])], e.grupo)}<p class="nota">Exercícios seguidos com a mesma letra são feitos em sequência, com descanso só no fim da volta.</p>
    ${e.tempo ? '' : chave('Incluir séries de aquecimento', 'aquece', e.aquece)}${area('Observação', 'nota', e.nota)}
    <button class="bt largo">Salvar</button><button class="bt claro largo" type="button" data-a="trocarItem" data-n="${n}">Trocar exercício</button></form>`);
}
// ---------- modelos e gerador ----------
export const telaModelos = () => ({ titulo: 'Modelos prontos', aba: 'treino', volta: 'rotinas', html: h`<p class="fraco">Os exercícios são trocados conforme o equipamento do seu perfil.</p><article class="cartao"><h3>Calistenia em casa</h3><p class="fraco">Sem equipamento, só o peso do corpo. Três níveis, nos dias do seu perfil.</p><button class="bt largo" type="button" data-a="calistenia">Escolher o nível</button></article>${MODELOS.map(m => h`<article class="cartao"><h3>${m.nome}</h3><p class="fraco">${m.txt}</p><button class="bt claro largo" type="button" data-a="usarModelo" data-id="${m.id}">Usar este modelo</button></article>`)}${rodape()}` });
const emOrdem = ds => ds.map(Number).sort((a, b) => (a || 7) - (b || 7)).slice(0, 6);
function lerSemana(f, ant = {}) {      // o que está marcado no formulário: dias, local de cada um e divisão
  const onde = marcados(f, 'onde'), dias = emOrdem(marcados(f, 'dias')), dois = onde.length === 2;
  const locais = dias.map((d, i) => dois ? f.elements['loc' + d]?.value || ant[d] || (i % 2 ? 'c' : 'a') : onde[0] || '');
  return { onde, dias, dois, locais, div: marcados(f, 'div')[0] || 'auto', obj: marcados(f, 'obj') };
}
function pintarSemana(f, ant) {
  const s = lerSemana(f, ant), foco = document.activeElement?.name, p = s.onde.length && s.dias.length ? planejarSemana(s.div, s.locais, s.obj) : { erro: s.onde.length ? 'Escolha pelo menos um dia.' : 'Marque academia, calistenia ou os dois.' };
  $('#cron', f).innerHTML = h`${p.erro ? h`<p class="aviso-min" role="alert">${p.erro}</p>` : ''}${s.onde.length ? h`<div class="cron">${s.dias.map((d, i) => h`<div class="cron-l"><div><b>${DIAS[d]}</b><small>${p.dias?.[i].nome || ''}</small></div>${s.dois ? h`<label class="campo"><select name="loc${d}" aria-label="Onde treinar: ${DIAS[d]}">${Object.entries(LOCAIS).map(([v, t]) => h`<option value="${v}" ${cru(v === s.locais[i] ? 'selected' : '')}>${t}</option>`)}</select></label>` : ''}</div>`)}</div>` : ''}${s.dias.length === 6 && marcados(f, 'dias').length > 6 ? h`<p class="nota">O plano vai até 6 treinos. Domingo fica para descanso.</p>` : ''}`.s;
  $('#eq-ger', f).style.display = s.onde.includes('c') && !s.onde.includes('a') ? 'none' : ''; $('#nota-cal', f).hidden = !s.onde.includes('c');
  if (foco?.startsWith('loc')) f.elements[foco]?.focus();
}
function abrirGerador() {
  const p = perfil() || {}, at = programaAtivo(), ant = at?.locais || {}, usa = Object.values(ant), onde = usa.length ? ['a', 'c'].filter(x => usa.includes(x) || usa.includes('m')) : ['a'];
  const f = $('form', folha('Gerar treino', h`<form data-f="gerar" data-m="semanaGer"><fieldset><legend>Onde você treina? Pode marcar os dois.</legend>${escolhas('onde', [['a', 'Academia', 'Com o equipamento que você marcar'], ['c', 'Calistenia', 'Em casa, com o peso do corpo']], onde, true, 'duas')}</fieldset>
    <fieldset><legend>Dias de treino</legend>${escolhas('dias', [1, 2, 3, 4, 5, 6, 0].map(d => [d, DIA3[d]]), (p.diasSemana || [1, 3, 5]).map(Number), true, 'chips')}</fieldset>
    <fieldset><legend>Divisão</legend>${escolhas('div', DIVISOES, at?.div || 'auto', false, 'duas')}</fieldset>
    <fieldset><legend>Sua semana</legend><div id="cron"></div></fieldset>
    <fieldset><legend>Objetivo. Pode marcar mais de um.</legend>${escolhas('obj', Object.entries(OBJETIVOS).map(([k, o]) => [k, o.nome]), at?.objs || [p.objetivo || 'hipertrofia'], true, 'duas')}</fieldset>
    ${selecao('Tempo por treino', 'min', [20, 30, 45, 60, 75, 90].map(m => [m, `${m} minutos`]), p.minutos || 60)}${selecao('Nível', 'nivel', [['beginner', 'Iniciante'], ['intermediate', 'Intermediário'], ['expert', 'Avançado']], p.nivel || 'beginner')}<p class="nota" id="nota-cal">Na calistenia, intermediário é para quem já faz 10 flexões completas, e avançado, 20.</p>
    <fieldset id="eq-ger"><legend>Equipamento</legend>${escolhas('eq', Object.entries({ ...EQUIP, ...EXTRAS }), equipDisponivel(), true, 'chips')}</fieldset>
    <fieldset><legend>Dor ou lesão</legend>${escolhas('les', Object.entries(LESOES), p.lesoes || [], true, 'chips')}</fieldset><button class="bt largo">Gerar treino</button></form>`)); f.closest('dialog').classList.add('alta'); pintarSemana(f, ant);
}
async function instalar(g) {
  await salvarVarios('programas', todos('programas').filter(p => p.ativo).map(p => ({ ...p, ativo: false })));
  await salvarVarios('rotinas', g.rotinas); await salvar('programas', g.programa);
}
function folhaPrograma(p) {
  const rs = todos('rotinas').sort((a, b) => a.nome.localeCompare(b.nome));
  folha(p.novo ? 'Novo plano' : 'Ajustar plano', h`<form data-f="programa"><input type="hidden" name="id" value="${p.id}">${campo('Nome', 'nome', p.nome, { req: 1 })}
    <fieldset><legend>Dia da semana</legend>${[1, 2, 3, 4, 5, 6, 0].map(d => selecao(DIAS[d], 'd' + d, [['', 'Descanso'], ...rs.map(r => [r.id, r.nome])], p.agenda[d]))}</fieldset>
    <fieldset><legend>Periodização</legend>${escolhas('modelo', Object.entries(PERIODIZACAO).map(([k, v]) => [k, ...v]), p.modelo)}</fieldset>
    <div class="dois">${campo('Duração', 'semanas', p.semanas || '', { int: 1, un: 'sem', ph: 'sem fim' })}${selecao('Semana leve', 'deload', [[0, 'Nunca'], [4, 'A cada 4'], [5, 'A cada 5'], [6, 'A cada 6'], [8, 'A cada 8']], p.deload)}</div>${campo('Início', 'inicio', p.inicio, { tipo: 'date', req: 1 })}
    ${chave('Usar este plano agora', 'ativo', p.ativo)}<button class="bt largo">Salvar</button>${p.novo ? '' : h`<button class="bt claro largo" type="button" data-a="apagarPrograma" data-id="${p.id}">Excluir plano</button>`}</form>`).classList.add('alta');
}
// ---------- calendário ----------
let semanaVista = 0;
export function telaCalendario() {
  const ini = maisDias(segunda(hoje()), semanaVista * 7), p = programaAtivo(), dias = Array.from({ length: 7 }, (_, i) => maisDias(ini, i)), sm = p && semanaDoPrograma(p, ini);
  return { titulo: 'Calendário', aba: 'treino', volta: 'treino', html: h`<div class="navega"><button class="so-ic" type="button" data-a="semanaCal" data-d="-1" aria-label="Semana anterior">${ic('volta')}</button><b>${dataCurta(ini)} a ${dataCurta(dias[6])}</b><button class="so-ic" type="button" data-a="semanaCal" data-d="1" aria-label="Próxima semana">${ic('frente')}</button></div>
    ${p ? h`<p class="faixa">${p.nome}${ini >= segunda(p.inicio) ? ` · semana ${sm.n}${sm.rot ? ' · ' + sm.rot : ''}` : ' · ainda não começou'}</p>` : ''}
    <div class="agenda">${dias.map(d => { const ss = todos('sessoes').filter(s => s.data === d), cs = todos('cardios').filter(s => s.data === d), r = p && d >= p.inicio && um('rotinas', p.agenda[diaSemana(d)] || '-'), falta = r && !ss.length && d < hoje();
      return h`<div class="dia ${d === hoje() ? 'hoje' : ''}"><time><b>${d.slice(8)}</b>${DIA3[diaSemana(d)]}</time><div class="dia-c">${ss.map(s => h`<a class="ev ok" href="#/historico/${s.id}">${ic('ok', 16)} ${s.nome}</a>`)}${cs.map(c => h`<a class="ev ok" href="#/cardio">${ic('corre', 16)} ${c.nome}${c.km ? ` · ${fmt(c.km, 2)} km` : ''}</a>`)}${r && !ss.some(s => s.rotina === r.id) ? h`<a class="ev ${falta ? 'falta' : ''}" href="#/rotina/${r.id}">${r.nome}</a>` : ''}${!ss.length && !cs.length && !r ? h`<span class="fraco">Descanso</span>` : ''}</div>${p ? h`<button class="so-ic" type="button" data-a="trocarDia" data-d="${diaSemana(d)}" aria-label="Mudar treino de ${DIAS[diaSemana(d)]}">${ic('edita', 18)}</button>` : ''}</div>`; })}</div>
    ${p ? h`<button class="bt claro largo" type="button" data-a="editarPrograma" data-id="${p.id}">Periodização e semana leve</button>` : vazio('Sem plano em uso', 'Crie um treino para ver a semana montada.', h`<button class="bt" type="button" data-a="abrirGerador">Gerar treino</button>`)}${rodape()}` };
}
reg({
  criarTreino: () => { const op = (a, t, sub, i) => h`<button class="item" type="button" data-a="fazR" data-f="${a}">${ic(i, 22)}<span class="item-t"><b>${t}</b><small>${sub}</small></span>${ic('frente', 18)}</button>`;
    folha('Criar treino', h`<div class="lista">${op('abrirGerador', 'Montar para mim', 'Academia, calistenia ou os dois, com divisão ABC, ABCD ou ABCDE', 'treino')}${op('calistenia', 'Calistenia em casa', 'Sem equipamento, só o peso do corpo', 'perfil')}${op('verModelos', 'Usar um modelo pronto', 'Planos prontos, como ABC, ABCD e corpo inteiro', 'lista')}${op('novaRotina', 'Criar do zero', 'Você escolhe cada exercício', 'edita')}${todos('rotinas').length ? op('novoPrograma', 'Organizar a semana', 'Junte seus treinos em um plano, com os dias de cada um', 'calend') : ''}</div>`); },
  verModelos: () => ir('modelos'),
  calistenia: () => { const n = Math.min(6, perfil()?.diasSemana?.length || 3); folha('Calistenia em casa', h`<p>Só o chão, uma parede, um batente de porta e uma toalha. São ${plural(n, 'treino', 'treinos')} por semana, nos dias do seu perfil. Escolha o seu nível:</p><div class="lista">${NIVEIS_CAL.map(([v, t, s]) => h`<button class="item" type="button" data-a="usarCalistenia" data-v="${v}"><span class="item-t"><b>${t}</b><small>${s}</small></span>${ic('frente', 18)}</button>`)}</div><p class="nota">Quando todas as séries chegarem ao máximo de repetições, passe para o próximo nível. As costas treinam no batente da porta e com uma toalha. Confira se o batente é firme.</p>`); },
  usarCalistenia: async ({ v }) => { const p = perfil() || {}, ds = p.diasSemana?.map(Number); if (programaAtivo() && !await confirmar('Trocar de plano?', 'O plano atual fica guardado em Meus treinos.', 'Trocar')) return;
    const g = gerar({ calistenia: true, nome: `Calistenia, ${NIVEIS_CAL.find(x => x[0] === v)[1].toLowerCase()}`, n: ds?.length || 3, lesoes: p.lesoes || [], nivel: v, minutos: p.minutos || 0, diasSemana: ds });
    if (!g.rotinas.length) return aviso('Com as lesões do seu perfil não sobrou exercício. Reveja o perfil.', 'erro'); await instalar(g); fecharTudo(); ir('rotinas'); aviso(g.cortes || 'Plano pronto e em uso'); },
  novaRotina: async () => { const r = await salvar('rotinas', { nome: 'Novo treino', ex: [], criada: hoje() }); ir('rotina/' + r.id); },
  addItem: async () => { const x = await escolherExercicio(); if (x) { R.ex.push(itemNovo(x)); await guardarR(); } },
  editarItem: ({ n }) => folhaItem(+n),
  trocarItem: async ({ n }) => { fecharFolha(); const x = await escolherExercicio('Trocar exercício'); if (x) { const a = R.ex[n]; R.ex[n] = { ...itemNovo(x), ...(!!a.tempo === !!x.t ? { series: a.series, min: a.min, max: a.max, rir: a.rir, descanso: a.descanso, tecnica: a.tecnica, minutos: a.minutos } : {}), grupo: a.grupo }; await guardarR(); } },
  moverItem: async ({ n, d }) => { const i = +n, j = i + +d; [R.ex[i], R.ex[j]] = [R.ex[j], R.ex[i]]; await guardarR(); },
  tirarItem: async ({ n }) => { const [e] = R.ex.splice(+n, 1), rr = R; await guardarR(); aviso('Exercício tirado', '', async () => { rr.ex.splice(+n, 0, e); await salvar('rotinas', rr); pintar(); }); },
  menuRotina: () => folha('Opções do treino', h`<button class="bt claro largo" type="button" data-a="duplicarRotina">${ic('copia', 20)} Duplicar</button><button class="bt claro largo" type="button" data-a="apagarRotina">${ic('lixo', 20)} Excluir</button>`),
  duplicarRotina: async () => { const r = await salvar('rotinas', { ...R, id: novoId(), nome: R.nome + ' (cópia)' }); fecharTudo(); ir('rotina/' + r.id); },
  apagarRotina: async () => { fecharFolha(); if (!await confirmar('Excluir treino?', 'Ele também sai dos planos. O histórico de treinos continua.', 'Excluir', true)) return; const id = R.id;
    await salvarVarios('programas', todos('programas').filter(p => p.rotinas.includes(id) || Object.values(p.agenda).includes(id)).map(p => ({ ...p, rotinas: p.rotinas.filter(x => x !== id), agenda: Object.fromEntries(Object.entries(p.agenda).filter(([, v]) => v !== id)) }))); await apagar('rotinas', id); R = null; ir('rotinas'); },
  abrirGerador, usarModelo: async ({ id }) => { const m = MODELOS.find(m => m.id === id), p = perfil() || {}, ds = p.diasSemana?.map(Number); if (programaAtivo() && !await confirmar('Trocar de plano?', 'O plano atual fica guardado em Meus treinos.', 'Trocar')) return;
    const g = gerar({ nome: m.nome, chaves: m.dias, eq: m.eq || equipDisponivel(), lesoes: p.lesoes || [], nivel: m.nivel, obj: m.obj, minutos: p.minutos && !['abcde'].includes(id) ? Math.max(45, p.minutos) : 0, diasSemana: ds });
    if (!g.rotinas.length) return aviso('Com o equipamento do seu perfil não sobrou exercício. Reveja o perfil.', 'erro'); await instalar(g); ir('rotinas'); aviso(g.cortes || 'Plano pronto e em uso'); },
  novoPrograma: () => folhaPrograma({ id: novoId(), novo: true, nome: '', agenda: {}, modelo: 'fixa', semanas: 8, deload: 0, inicio: hoje(), ativo: true }),
  editarPrograma: ({ id }) => folhaPrograma(um('programas', id)),
  recomecarPrograma: async ({ id }) => { await salvar('programas', { ...um('programas', id), inicio: hoje() }); aviso('Plano recomeçado'); pintar(); },
  apagarPrograma: async ({ id }) => { if (await confirmar('Excluir plano?', 'Os treinos continuam em Meus treinos.', 'Excluir', true)) { await apagar('programas', id); fecharTudo(); pintar(); } },
  semanaCal: ({ d }) => { semanaVista += +d; pintar(); },
  trocarDia: ({ d }) => { const p = programaAtivo(); folha(DIAS[d], h`<div class="lista">${[{ id: '', nome: 'Descanso' }, ...todos('rotinas')].map(r => h`<button class="item" type="button" data-a="definirDia" data-d="${d}" data-id="${r.id}"><span class="item-t"><b>${r.nome}</b></span>${(p.agenda[d] || '') === r.id ? ic('ok', 20) : ''}</button>`)}</div>`); },
  definirDia: async ({ d, id }) => { const p = structuredClone(programaAtivo()); if (id) { p.agenda[d] = id; if (!p.rotinas.includes(id)) p.rotinas.push(id); } else delete p.agenda[d]; await salvar('programas', p); fecharFolha(); pintar(); },
}, { semanaGer: (_, f) => pintarSemana(f), rotNome: async (_, el) => { R.nome = el.value.trim() || 'Treino'; await salvar('rotinas', R); }, rotNotas: async (_, el) => { R.notas = el.value; await salvar('rotinas', R); } }, {
  itemRotina: async (d, f) => { const e = R.ex[+d.n], n = (k, a, b, c) => Math.min(b, Math.max(a, Math.round(num(d[k]) ?? c))); e.series = n('series', 1, 20, 3); e.min = n('min', 1, 3600, 8); e.max = Math.max(e.min, n('max', 1, 3600, 12)); e.descanso = n('descanso', 0, 900, 90); if ('rir' in d) e.rir = n('rir', 0, 6, 2); e.tecnica = d.tecnica; e.minutos = n('minutos', 1, 90, 10); e.grupo = d.grupo; e.aquece = !!d.aquece; e.nota = d.nota.trim(); fecharFolha(); await guardarR(); },
  gerar: async (d, f) => { const s = lerSemana(f), so = !s.dois && s.onde[0], eq = marcados(f, 'eq'); if (!s.onde.length) return aviso('Marque academia, calistenia ou os dois.', 'erro'); if (!s.dias.length) return aviso('Escolha pelo menos um dia.', 'erro'); if (!s.obj.length) return aviso('Escolha pelo menos um objetivo.', 'erro'); if (so !== 'c' && !eq.length) return aviso('Marque pelo menos "Peso do corpo".', 'erro');
    const pl = planejarSemana(s.div, s.locais, s.obj); if (pl.erro) return aviso(pl.erro, 'erro');
    const tipo = s.locais.every(x => x === 'c') ? 'Calistenia' : s.locais.every(x => x === 'a') ? s.obj.length > 2 ? `${s.obj.length} objetivos` : s.obj.map((k, i) => i ? OBJETIVOS[k].nome.toLowerCase() : OBJETIVOS[k].nome).join(' e ') : 'Academia e calistenia', nd = s.div === 'auto' ? '' : ` ${DIVISOES.find(x => x[0] === s.div)[1]}`;
    const g = gerar({ nome: `${tipo}${nd}, ${plural(s.dias.length, 'dia', 'dias')}`, semana: pl.dias, diasSemana: s.dias, obj: s.obj, minutos: +d.min, nivel: d.nivel, eq, lesoes: marcados(f, 'les'), guardar: { objs: s.obj, div: s.div, locais: Object.fromEntries(s.dias.map((x, i) => [x, s.locais[i]])) } });
    if (!g.rotinas.length) return aviso('Não sobrou exercício com essas opções. Marque mais equipamentos.', 'erro'); await instalar(g); fecharTudo(); ir('rotinas'); aviso(g.cortes || 'Treino montado. Ajuste o que quiser.'); },
  programa: async d => { const ant = um('programas', d.id) || {}, agenda = {}; for (let i = 0; i < 7; i++) if (d['d' + i]) agenda[i] = d['d' + i]; const ativo = !!d.ativo;
    if (ativo) await salvarVarios('programas', todos('programas').filter(p => p.ativo && p.id !== d.id).map(p => ({ ...p, ativo: false })));
    await salvar('programas', { ...ant, id: d.id, nome: d.nome.trim(), agenda, rotinas: [...new Set([...(ant.rotinas || []), ...Object.values(agenda)])], modelo: d.modelo || 'fixa', semanas: Math.max(0, Math.round(num(d.semanas) || 0)), deload: +d.deload, inicio: d.inicio, ativo }); fecharFolha(); pintar(); aviso('Plano salvo'); },
});
