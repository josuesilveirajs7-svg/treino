// Competição entre as pessoas cadastradas: quem falta menos e quem treina mais.
import { h, ic, cru, reg, folha, fecharFolha, campo, escolhas, seg, aviso, confirmar, plural, $ } from './ui.js';
import { sb, temServidor, usuario, estado, sincronizar, meta, apagarMeta } from './dados.js';
import { perfil, rodape } from './comum.js';
import { pintar, rota } from './rotas.js';

const CORES = ['Vermelha', 'Azul', 'Amarela', 'Verde', 'Cinza'], VAR = ['--a25', '--a20', '--a15', '--a10', '--a5'];
const PER = [[1, 'Semana'], [4, '4 semanas'], [12, '12 semanas']], DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
let R = { u: null, em: 0, fora: null, erro: '', p: {} }, per = 4, modo = 'faltas', indo = null;
async function lembrar() { if (R.u === usuario()) return; const u = usuario(); R = { u, em: 0, fora: null, erro: '', p: {} }; const g = await meta('ranking'); if (g && R.u === u && !R.em) R = { ...g, u, em: 0, erro: '' }; }
const traduz = e => /fora_da_competicao/.test(e.message) ? 'fora' : /apelido_em_uso/.test(e.message) ? 'Este apelido já está em uso. Escolha outro.' : /apelido_invalido/.test(e.message) ? 'Use de 2 a 20 letras ou números, sem os sinais < > @.' : e.code === 'PGRST202' ? 'O servidor ainda não tem a competição. Rode de novo o arquivo 1-supabase.sql no Supabase.' : /fetch|network|load failed/i.test(e.message) ? 'Sem conexão com o servidor.' : e.message;
export function carregarRanking(forca) {      // busca as três janelas de uma vez e guarda para ver sem internet
  if (!temServidor || !usuario() || estado.precisaEntrar) return Promise.resolve();
  return indo ||= (async () => {
    await lembrar(); if (!forca && Date.now() - R.em < 60000) return; const u = usuario();
    if (!navigator.onLine) { if (forca) R.erro = 'Sem internet. Este é o último ranking que você viu.'; return; }
    if (estado.pendentes) await sincronizar();
    const rs = await Promise.all(PER.map(([n]) => sb.rpc('ranking', { semanas: n }))); if (u !== usuario()) return;
    const e = rs.find(r => r.error)?.error; R.em = Date.now();
    if (e) { const t = traduz(e); if (t === 'fora') { R.fora = true; R.erro = ''; R.p = {}; await apagarMeta('ranking'); } else R.erro = t; }
    else { R.fora = false; R.erro = ''; R.visto = new Date().toISOString(); PER.forEach(([n], i) => { R.p[n] = rs[i].data; }); await meta('ranking', { fora: false, visto: R.visto, p: R.p }); }
  })().catch(e => { R.erro = traduz(e); }).finally(() => { indo = null; });
}
const buscar = async forca => { const antes = JSON.stringify([R.p, R.fora, R.erro]), em = rota(); await carregarRanking(forca); if ((forca || antes !== JSON.stringify([R.p, R.fora, R.erro])) && rota() === em && !$('dialog[open]')) pintar(); };
export function ordenar(l, m) {              // empate de verdade divide a posição
  const k = m === 'faltas' ? x => [+!x.dias, x.faltas, -x.dias] : x => [+!x.dias, -x.dias, x.faltas], s = [...l].sort((a, b) => k(a)[0] - k(b)[0] || k(a)[1] - k(b)[1] || k(a)[2] - k(b)[2] || a.apelido.localeCompare(b.apelido, 'pt-BR'));
  s.forEach((x, i) => { const a = s[i - 1]; x.pos = a && String(k(a)) === String(k(x)) ? a.pos : i + 1; }); return s;
}
const faltas = n => n === 0 ? 'nenhuma falta' : plural(n, 'falta', 'faltas'), dias = n => plural(n, 'dia', 'dias');
const disco = (x, g = '') => h`<span class="disco ${g} ${x.cor === 4 || x.cor === 2 ? 'claro' : ''}" style="--c:var(${VAR[x.cor]})" aria-hidden="true">${[...x.apelido][0].toUpperCase()}</span>`;
const valor = x => modo === 'faltas' ? h`<b class="val">${x.faltas} <i>${x.faltas === 1 ? 'falta' : 'faltas'}</i></b>` : h`<b class="val">${x.dias} <i>${x.dias === 1 ? 'dia' : 'dias'}</i></b>`;
const semana = x => h`<span class="semana" role="img" aria-label="Treinou nesta semana: ${x.semana.length ? x.semana.map(d => DIAS[d - 1]).join(', ') : 'ainda não'}">${DIAS.map((d, i) => h`<i class="${x.semana.includes(i + 1) ? 'sim' : ''}">${d[0]}</i>`)}</span>`;
const podio = t => h`<div class="podio">${[t[1], t[0], t[2]].map((x, i) => h`<div class="p${[2, 1, 3][i]} ${x.eu ? 'eu' : ''}">${disco(x, 'g')}<b>${x.apelido}</b>${valor(x)}<span>${x.pos}º</span></div>`)}</div>`;
const formulario = (n = '', c = 0, bt = 'Participar') => h`<form data-f="competir">${campo('Seu apelido no ranking', 'apelido', n, { req: 1, attr: 'minlength="2" maxlength="20"', ph: 'Como a turma te conhece' })}<fieldset><legend>Cor da sua anilha</legend><div class="cores">${CORES.map((t, i) => h`<label class="escolha"><input type="radio" name="cor" value="${i}" aria-label="${t}" ${cru(i === +c ? 'checked' : '')}><span><i class="disco" style="--c:var(${VAR[i]})"></i></span></label>`)}</div></fieldset><button class="bt largo">${bt}</button></form>`;
const regras = () => h`<details class="cartao regras"><summary>Como as faltas são contadas</summary><ul class="erros"><li>Sua meta é o número de dias de treino do seu perfil${perfil() ? `: hoje, ${plural(perfil().diasSemana.length, 'dia', 'dias')} por semana` : ''}. Pode trocar o dia, o que vale é o total da semana.</li><li>Cada dia que faltar para a meta é uma falta. Na semana atual, só conta quando já não dá mais tempo de cumprir.</li><li>Vale treino com pelo menos uma série concluída ou cardio de 10 minutos ou mais. Dois treinos no mesmo dia contam um.</li><li>A contagem começa quando você entra. Se mudar os dias no perfil, a meta nova vale na segunda-feira seguinte.</li><li>No empate de faltas, fica na frente quem treinou mais dias. Sem nenhum treino no período, a pessoa vai para o fim da lista.</li></ul></details>`;
export function telaCompeticao() {
  const T = (html, montar) => ({ titulo: 'Competição', volta: 'hoje', html: h`${html}${rodape()}`, montar });
  if (!temServidor) return T(h`<section class="cartao"><h2>Falta ligar o servidor</h2><p>A competição compara pessoas em celulares diferentes, então precisa de contas. Preencha o arquivo config.js com os dados do projeto Supabase.</p></section>${regras()}`);
  if (!usuario()) return T(h`<section class="cartao"><h2>Entre para competir</h2><p>O ranking compara quem tem conta no app. Seus registros deste aparelho vão junto.</p><button class="bt largo" type="button" data-a="irEntrar">Criar conta ou entrar</button></section>${regras()}`);
  const montar = () => { buscar(false); }, er = R.erro ? h`<p class="faixa alerta-meta">${R.erro}</p>` : '';
  if (R.u !== usuario() || R.fora === null) return T(R.erro ? h`${er}<button class="bt largo" type="button" data-a="atualizarRanking">Tentar de novo</button>` : h`<div class="vazio"><b>${navigator.onLine ? 'Buscando o ranking…' : 'Sem internet'}</b><p>${navigator.onLine ? '' : 'Conecte uma vez para ver a competição.'}</p></div>`, montar);
  if (R.fora) return T(h`${er}<section class="cartao"><h2>Entre na competição</h2><p>Compare sua presença na academia com a de quem também usa o app.</p>${formulario()}<p class="nota">Quem participa vê seu apelido, sua cor, quantos dias você treinou, suas faltas e em quais dias desta semana você treinou. Cargas, peso, dieta, fotos e e-mail continuam privados. Você pode sair quando quiser.</p></section>${regras()}`, montar);
  const l = ordenar(R.p[per] || [], modo), eu = l.find(x => x.eu), top = l.filter(x => x.dias).length >= 3 ? l.slice(0, 3) : [];
  return T(h`${seg('modoRanking', [['faltas', 'Falta menos'], ['treinos', 'Treina mais']], modo)}${er}
    ${eu ? h`<section class="heroi posicao"><div><small>Sua posição</small><b>${eu.pos}º</b><small>de ${l.length}</small></div><p>${dias(eu.dias)} de treino e ${faltas(eu.faltas)} ${per === 1 ? 'nesta semana' : `em ${per} semanas`}.${l.length === 1 ? ' Só você entrou até agora.' : ''}</p><button class="bt largo" type="button" data-a="convidar">${ic('compart', 20)} Chamar gente</button></section>` : ''}
    <section class="cartao">${seg('perRanking', PER, per)}${top.length ? podio(top) : ''}<ol class="rank">${l.map(x => h`<li class="${x.eu ? 'eu' : ''}"><span class="pos">${x.pos}º</span>${disco(x)}<div class="item-t"><b>${x.apelido}${x.eu ? ' (você)' : ''}</b>${semana(x)}</div>${valor(x)}</li>`)}</ol></section>
    ${regras()}<div class="linha-botoes"><button class="bt claro" type="button" data-a="editarApelido">Apelido e cor</button><button class="bt claro" type="button" data-a="sairRanking">Sair da competição</button></div>`, montar);
}
export function cartaoRanking() {            // resumo na tela Hoje
  if (!temServidor || !usuario()) return '';
  setTimeout(() => { if (rota() === 'hoje') buscar(false); });
  if (R.u !== usuario() || R.fora === null) return '';
  const l = ordenar(R.p[4] || [], 'faltas'), eu = l.find(x => x.eu);
  return h`<a class="cartao chamada" href="#/competicao">${ic('trofeu', 26)}<span class="item-t"><b>${eu ? `${eu.pos}º de ${l.length} na competição` : 'Entre na competição'}</b><small>${eu ? `${dias(eu.dias)} de treino e ${faltas(eu.faltas)} em 4 semanas` : 'Veja quem falta menos e quem treina mais'}</small></span>${ic('frente', 18)}</a>`;
}
reg({
  modoRanking: ({ v }) => { modo = v; pintar(); }, perRanking: ({ v }) => { per = +v; pintar(); }, atualizarRanking: () => buscar(true),
  convidar: async () => { const url = location.href.split('#')[0], texto = 'Entrei na competição do Iron Rats. Crie sua conta e vamos ver quem falta menos na academia:'; if (navigator.share) { try { await navigator.share({ title: 'Iron Rats', text: texto, url }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else { await navigator.clipboard.writeText(`${texto} ${url}`); aviso('Convite copiado'); } },
  editarApelido: () => { const eu = R.p[4]?.find(x => x.eu); folha('Apelido e cor', formulario(eu?.apelido, eu?.cor, 'Salvar')); },
  sairRanking: async () => { if (!await confirmar('Sair da competição?', 'Seu nome some do ranking agora. Seus treinos continuam no app. Se voltar em menos de 28 dias, a contagem segue de onde estava.', 'Sair', true)) return; const { error } = await sb.rpc('competicao_sair'); if (error) throw new Error(traduz(error)); await buscar(true); aviso('Você saiu da competição'); },
}, {}, {
  competir: async d => {
    if (!navigator.onLine) throw new Error('Conecte à internet para entrar na competição.'); if (estado.pendentes) await sincronizar();
    const nova = R.fora, { error } = await sb.rpc('competicao_entrar', { nome: d.apelido, cor_nova: +d.cor }); if (error) throw new Error(traduz(error));
    fecharFolha(); await indo; await buscar(true); scrollTo(0, 0); aviso(nova ? 'Você está na competição' : 'Salvo');
  },
});
