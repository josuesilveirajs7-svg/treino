// Competição entre as pessoas cadastradas: quem falta menos e quem treina mais.
import { h, ic, cru, reg, folha, fecharFolha, campo, seg, aviso, confirmar, plural, relativa, $, hoje, maisDias } from './ui.js';
import { F, nuvem, temServidor, usuario, estado, sincronizar, aoMudar, meta, apagarMeta, todos } from './dados.js';
import { contaSerie, segunda } from './calculos.js';
import { perfil, rodape } from './comum.js';
import { pintar, rota } from './rotas.js';

const CORES = ['Vermelha', 'Azul', 'Amarela', 'Verde', 'Cinza'], VAR = ['--a25', '--a20', '--a15', '--a10', '--a5'];
const PER = [[1, 'Semana'], [4, '4 semanas'], [12, '12 semanas']], DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const SEMANAS = 12, difDias = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
let R = { u: null, em: 0, fora: null, erro: '', l: [] }, per = 4, modo = 'faltas', indo = null;
let meu = { u: null, d: undefined };         // minha linha publicada: undefined = ainda não li, null = nunca entrei
const linhaDe = u => F.doc(nuvem, 'competicao', u), apelidoDe = c => F.doc(nuvem, 'apelidos', c);
async function lembrar() { if (R.u === usuario()) return; const u = usuario(); R = { u, em: 0, fora: null, erro: '', l: [] }; const g = await meta('ranking'); if (g?.l && R.u === u && !R.em) R = { u, em: 0, fora: false, erro: '', l: g.l }; }
const traduz = e => /permission-denied/.test(e.code) ? 'O servidor recusou o acesso. Publique de novo as regras (firestore.rules) no Firebase.' : /resource-exhausted/.test(e.code) ? 'O limite gratuito do servidor acabou por hoje. O ranking volta amanhã.' : /unavailable|network|deadline/.test(e.code) || /failed to fetch|load failed/i.test(e.message) ? 'Sem conexão com o servidor.' : e.message;

// ---------- o que eu publico ----------
export function diasFeitos(desde) {          // dias com pelo menos uma série concluída ou 10 min de cardio
  const d = new Set(), v = x => x.data >= desde && x.data <= hoje();
  for (const s of todos('sessoes')) if (v(s) && s.ex.some(e => e.series.some(x => x.ok))) d.add(s.data);
  for (const c of todos('cardios')) if (v(c) && c.seg >= 600) d.add(c.data);
  return [...d].sort();
}
export function metasAtuais(metas, dias, hj = hoje()) {     // a mudança de dias vale na próxima segunda
  const prox = maisDias(segunda(hj), 7), l = metas.filter(m => m.d !== prox).sort((a, b) => a.d < b.d ? -1 : 1);
  if (!l.length) return [{ d: segunda(hj), m: dias }];
  if (l.at(-1).m !== dias) l.push({ d: prox, m: dias }); return l.slice(-20);
}
const minhaMeta = () => Math.min(7, Math.max(1, perfil()?.diasSemana?.length || 3));
const montar = (b, hj = hoje()) => ({ ...b, metas: metasAtuais(b.metas || [], minhaMeta(), hj), dias: diasFeitos([segunda(b.entrou), maisDias(segunda(hj), -7 * (SEMANAS - 1))].sort()[1]) });
async function lerMinha() { const u = usuario(); if (meu.u !== u || meu.d === undefined) { const g = await F.getDoc(linhaDe(u)); meu = { u, d: g.exists() ? g.data() : null }; } return meu.d; }
async function publicar() {                  // só grava quando algo mudou
  const u = usuario(), a = await lerMinha(); if (!a?.ativo || u !== usuario() || !perfil()) return;
  const n = montar(a); if (JSON.stringify([n.metas.map(m => [m.d, m.m]), n.dias]) === JSON.stringify([a.metas.map(m => [m.d, m.m]), a.dias])) return;
  await F.setDoc(linhaDe(u), n); meu = { u, d: n };
}
aoMudar(q => { if (q === 'ok' && temServidor && usuario()) publicar().catch(() => { /* tenta na próxima sincronização */ }); });
async function entrarNaCompeticao(nome, cor) {
  const u = usuario(), apelido = nome.replace(/\s+/g, ' ').trim(), hj = hoje();
  if ([...apelido].length < 2 || apelido.length > 20 || /[<>@/\\\p{Cc}]/u.test(apelido)) throw new Error('Use de 2 a 20 letras ou números, sem os sinais < > @ / \\.');
  const chave = encodeURIComponent(apelido.toLocaleLowerCase('pt-BR'));
  const novo = await F.runTransaction(nuvem, async t => {
    const g = await t.get(linhaDe(u)), a = g.exists() ? g.data() : null, dono = await t.get(apelidoDe(chave));
    if (dono.exists() && dono.data().u !== u) throw new Error('Este apelido já está em uso. Escolha outro.');
    // sair e voltar logo em seguida não zera as faltas
    const segue = a && (a.ativo || difDias(hj, a.saiu) < 28), l = montar({ ativo: true, apelido, chave, cor, entrou: segue ? a.entrou : hj, saiu: '', metas: segue ? a.metas : [] });
    if (!dono.exists()) t.set(apelidoDe(chave), { u }); if (a?.chave && a.chave !== chave) t.delete(apelidoDe(a.chave));
    t.set(linhaDe(u), l); return l;
  });
  meu = { u, d: novo };
}
async function sairDaCompeticao() {
  const u = usuario(), b = F.writeBatch(nuvem); meu = { u: null, d: undefined }; const a = await lerMinha(); if (!a?.ativo) return;
  const n = { ...a, ativo: false, apelido: '', chave: '', dias: [], saiu: hoje() }; b.set(linhaDe(u), n); b.delete(apelidoDe(a.chave)); await b.commit(); meu = { u, d: n };
}

// ---------- a conta ----------
// Falta = dia da meta semanal que não foi cumprido. Na semana atual só conta quando já não sobram dias.
export function calcularRanking(linhas, semanas, eu, hj = hoje()) {
  const seg0 = segunda(hj);
  return linhas.map(x => {
    const ini = segunda(x.entrou), dias = new Set(x.dias.filter(d => d >= ini && d <= hj)), ms = [...x.metas].sort((a, b) => a.d < b.d ? -1 : 1); let fez = 0, faltas = 0, semana = [];
    for (let k = 0; k < semanas; k++) {
      const s = maisDias(seg0, -7 * k), f = maisDias(s, 6); if (f < x.entrou) break;
      const d = [...dias].filter(y => y >= s && y <= f), cheia = (ms.filter(m => m.d <= s).at(-1) || ms[0])?.m || 3, meta = Math.min(7, cheia, difDias(f, x.entrou > s ? x.entrou : s) + 1);
      if (!k) semana = d.map(y => difDias(y, s) + 1).sort(); fez += d.length;
      faltas += Math.max(0, meta - d.length - (k ? 0 : difDias(f, hj) + (dias.has(hj) ? 0 : 1)));
    }
    return { u: x.u, eu: x.u === eu, ultimo: [...dias].sort().at(-1) || '', apelido: String(x.apelido), cor: VAR[x.cor] ? x.cor : 0, dias: fez, faltas, semana };
  });
}
export function carregarRanking(forca) {      // busca as linhas e guarda para ver sem internet
  if (!temServidor || !usuario() || estado.precisaEntrar) return Promise.resolve();
  return indo ||= (async () => {
    await lembrar(); if (!forca && Date.now() - R.em < 300000) return; const u = usuario();
    if (!navigator.onLine) { if (forca) R.erro = 'Sem internet. Este é o último ranking que você viu.'; return; }
    if (estado.pendentes || !estado.ultima) await sincronizar(); if (forca) meu = { u: null, d: undefined };
    const a = await lerMinha(); if (u !== usuario()) return;
    if (!a?.ativo) { Object.assign(R, { em: Date.now(), fora: true, erro: '', l: [] }); return apagarMeta('ranking'); }
    await publicar(); const g = await F.getDocs(F.query(F.collection(nuvem, 'competicao'), F.where('ativo', '==', true), F.limit(300))); if (u !== usuario()) return;
    const l = g.docs.map(x => { const { apelido, cor, entrou, metas, dias } = x.data(); return { u: x.id, apelido, cor, entrou, metas, dias }; }); Object.assign(R, { em: Date.now(), fora: false, erro: '', l }); await meta('ranking', { l });
  })().catch(e => { console.error(e); R.erro = traduz(e); }).finally(() => { indo = null; });
}
const buscar = async forca => { const antes = JSON.stringify([R.l, R.fora, R.erro]), em = rota(); await carregarRanking(forca); if ((forca || antes !== JSON.stringify([R.l, R.fora, R.erro])) && rota() === em && !$('dialog[open]')) pintar(); };
export function ordenar(l, m) {              // empate de verdade divide a posição
  const k = m === 'faltas' ? x => [+!x.dias, x.faltas, -x.dias] : x => [+!x.dias, -x.dias, x.faltas], s = [...l].sort((a, b) => k(a)[0] - k(b)[0] || k(a)[1] - k(b)[1] || k(a)[2] - k(b)[2] || a.apelido.localeCompare(b.apelido, 'pt-BR'));
  s.forEach((x, i) => { const a = s[i - 1]; x.pos = a && String(k(a)) === String(k(x)) ? a.pos : i + 1; }); return s;
}
const faltas = n => n === 0 ? 'nenhuma falta' : plural(n, 'falta', 'faltas'), dias = n => plural(n, 'dia', 'dias');
const disco = (x, g = '') => h`<span class="disco ${g} ${x.cor === 4 || x.cor === 2 ? 'claro' : ''}" style="--c:var(${VAR[x.cor]})" aria-hidden="true">${[...x.apelido][0].toUpperCase()}</span>`;
const valor = x => modo === 'faltas' ? h`<b class="val">${x.faltas} <i>${x.faltas === 1 ? 'falta' : 'faltas'}</i></b>` : h`<b class="val">${x.dias} <i>${x.dias === 1 ? 'dia' : 'dias'}</i></b>`;
const semana = x => h`<span class="semana" role="img" aria-label="Treinou nesta semana: ${x.semana.length ? x.semana.map(d => DIAS[d - 1]).join(', ') : 'ainda não'}">${DIAS.map((d, i) => h`<i class="${x.semana.includes(i + 1) ? 'sim' : ''}">${d[0]}</i>`)}</span>`;
const podio = t => h`<div class="podio">${[t[1], t[0], t[2]].map((x, i) => h`<div class="p${[2, 1, 3][i]} ${x.eu ? 'eu' : ''}">${disco(x, 'g')}<b>${x.apelido}</b>${valor(x)}<span>${x.pos}º</span></div>`)}</div>`;
// o que falta para subir uma posição, ou quem vem logo atrás
export function disputa(l, m) {
  const eu = l.find(x => x.eu); if (!eu || l.length < 2) return '';
  if (!eu.dias) return 'Treine para entrar na disputa. Quem ainda não treinou fica no fim da lista.';
  const r = l.filter(x => x.pos < eu.pos).at(-1), q = l.find(x => x.pos > eu.pos && x.dias), iguais = l.filter(x => !x.eu && x.pos === eu.pos), d = (a, b) => { const f = b.faltas - a.faltas, t = a.dias - b.dias; return m === 'faltas' && f ? plural(f, 'falta', 'faltas') + ' a menos' : t > 0 ? `${dias(t)} a mais` : plural(f, 'falta', 'faltas') + ' a menos'; };
  if (r) return `${r.apelido} está logo à sua frente, com ${d(r, eu)}.`;
  if (iguais.length) return `Você divide a liderança com ${iguais.map(x => x.apelido).join(', ')}.`;
  return q ? `Você lidera. ${q.apelido} vem logo atrás: você tem ${d(eu, q)}.` : 'Você lidera.';
}
const quando = d => !d ? 'nenhum' : relativa(d);
function duelo(id) {
  const c = PER.map(([k, n]) => [n, calcularRanking(R.l, k, usuario())]), de = (l, f) => l.find(f), eu = de(c[0][1], x => x.eu), x = de(c[0][1], y => y.u === id); if (!eu || !x) return;
  const cel = y => h`<td><b>${y.dias}</b><small>${plural(y.faltas, 'falta', 'faltas')}</small></td>`, so = x.eu;
  folha(so ? 'Sua presença' : `Você e ${x.apelido}`, h`<table class="duelo"><thead><tr><th><span class="fraco">Dias de treino</span></th><th>${disco(eu)}Você</th>${so ? '' : h`<th>${disco(x)}${x.apelido}</th>`}</tr></thead><tbody>${c.map(([n, l]) => h`<tr><th>${n}</th>${cel(de(l, y => y.eu))}${so ? '' : cel(de(l, y => y.u === id))}</tr>`)}<tr><th>Último treino</th><td>${quando(eu.ultimo)}</td>${so ? '' : h`<td>${quando(x.ultimo)}</td>`}</tr></tbody></table><p class="nota">A contagem de cada pessoa começa no dia em que ela entrou na competição.</p>`);
}
const treinaramHoje = l => { const t = l.filter(x => x.ultimo === hoje()); return h`<section class="cartao"><h2>Treinaram hoje</h2>${t.length ? h`<div class="hoje-rank">${t.map(x => h`<span>${disco(x)}${x.eu ? 'Você' : x.apelido}</span>`)}</div>` : h`<p class="fraco">Ninguém ainda. O primeiro treino do dia pode ser o seu.</p>`}</section>`; };
const formulario = (n = '', c = 0, bt = 'Participar') => h`<form data-f="competir">${campo('Seu apelido no ranking', 'apelido', n, { req: 1, attr: 'minlength="2" maxlength="20"', ph: 'Como a turma te conhece' })}<fieldset><legend>Cor da sua anilha</legend><div class="cores">${CORES.map((t, i) => h`<label class="escolha"><input type="radio" name="cor" value="${i}" aria-label="${t}" ${cru(i === +c ? 'checked' : '')}><span><i class="disco" style="--c:var(${VAR[i]})"></i></span></label>`)}</div></fieldset><button class="bt largo">${bt}</button></form>`;
const regras = () => h`<details class="cartao regras"><summary>Como as faltas são contadas</summary><ul class="erros"><li>Sua meta é o número de dias de treino do seu perfil${perfil() ? `: hoje, ${plural(perfil().diasSemana.length, 'dia', 'dias')} por semana` : ''}. Pode trocar o dia, o que vale é o total da semana.</li><li>Cada dia que faltar para a meta é uma falta. Na semana atual, só conta quando já não dá mais tempo de cumprir.</li><li>Vale treino com pelo menos uma série concluída ou cardio de 10 minutos ou mais. Dois treinos no mesmo dia contam um.</li><li>A contagem começa quando você entra. Se mudar os dias no perfil, a meta nova vale na segunda-feira seguinte.</li><li>No empate de faltas, fica na frente quem treinou mais dias. Sem nenhum treino no período, a pessoa vai para o fim da lista.</li></ul></details>`;
export function telaCompeticao() {
  const T = (html, aoAbrir) => ({ titulo: 'Competição', aba: 'competicao', html: h`${html}${rodape()}`, montar: aoAbrir });
  if (!temServidor) return T(h`<section class="cartao"><h2>Falta ligar o servidor</h2><p>A competição compara pessoas em celulares diferentes, então precisa de contas. Preencha o arquivo config.js com os dados do projeto Firebase.</p></section>${regras()}`);
  if (!usuario()) return T(h`<section class="cartao"><h2>Entre para competir</h2><p>O ranking compara quem tem conta no app. Seus registros deste aparelho vão junto.</p><button class="bt largo" type="button" data-a="irEntrar">Criar conta ou entrar</button></section>${regras()}`);
  const aoAbrir = () => { buscar(false); }, er = R.erro ? h`<p class="faixa alerta-meta">${R.erro}</p>` : '';
  if (R.u !== usuario() || R.fora === null) return T(R.erro ? h`${er}<button class="bt largo" type="button" data-a="atualizarRanking">Tentar de novo</button>` : h`<div class="vazio"><b>${navigator.onLine ? 'Buscando o ranking…' : 'Sem internet'}</b><p>${navigator.onLine ? '' : 'Conecte uma vez para ver a competição.'}</p></div>`, aoAbrir);
  if (R.fora) return T(h`${er}<section class="cartao"><h2>Entre na competição</h2><p>Compare sua presença na academia com a de quem também usa o app.</p>${formulario()}<p class="nota">Quem participa vê seu apelido, sua cor, quantos dias você treinou, suas faltas e em quais dias treinou nas últimas 12 semanas. Cargas, peso, dieta, fotos e e-mail continuam privados. Você pode sair quando quiser.</p></section>${regras()}`, aoAbrir);
  const l = ordenar(calcularRanking(R.l, per, usuario()), modo), eu = l.find(x => x.eu), top = l.filter(x => x.dias).length >= 3 ? l.slice(0, 3) : [];
  return T(h`${seg('modoRanking', [['faltas', 'Falta menos'], ['treinos', 'Treina mais']], modo)}${er}
    ${eu ? h`<section class="heroi posicao"><div><small>Sua posição</small><b>${eu.pos}º</b><small>de ${l.length}</small></div><p>${dias(eu.dias)} de treino e ${faltas(eu.faltas)} ${per === 1 ? 'nesta semana' : `em ${per} semanas`}.${l.length === 1 ? ' Só você entrou até agora.' : ''}</p>${l.length > 1 ? h`<p><strong>${disputa(l, modo)}</strong></p>` : ''}<button class="bt largo" type="button" data-a="convidar">${ic('compart', 20)} Chamar gente</button></section>` : ''}
    <section class="cartao">${seg('perRanking', PER, per)}${top.length ? podio(top) : ''}<ol class="rank">${l.map(x => h`<li class="${x.eu ? 'eu' : ''}"><button class="linha-rank" type="button" data-a="duelo" data-id="${x.u}"><span class="pos">${x.pos}º</span>${disco(x)}<div class="item-t"><b>${x.apelido}${x.eu ? ' (você)' : ''}</b>${semana(x)}</div>${valor(x)}</button></li>`)}</ol><p class="nota">Toque em alguém para comparar com você.</p></section>${treinaramHoje(l)}
    ${regras()}<div class="linha-botoes"><button class="bt claro" type="button" data-a="editarApelido">Apelido e cor</button><button class="bt claro" type="button" data-a="sairRanking">Sair da competição</button></div>`, aoAbrir);
}
export function cartaoRanking() {            // resumo na tela Hoje
  if (!temServidor || !usuario()) return '';
  setTimeout(() => { if (rota() === 'hoje') buscar(false); });
  if (R.u !== usuario() || R.fora === null) return '';
  const l = ordenar(calcularRanking(R.l, 4, usuario()), 'faltas'), eu = l.find(x => x.eu);
  return h`<a class="cartao chamada" href="#/competicao">${ic('trofeu', 26)}<span class="item-t"><b>${eu ? `${eu.pos}º de ${l.length} na competição` : 'Entre na competição'}</b><small>${eu ? `${dias(eu.dias)} de treino e ${faltas(eu.faltas)} em 4 semanas` : 'Veja quem falta menos e quem treina mais'}</small></span>${ic('frente', 18)}</a>`;
}
reg({
  duelo: ({ id }) => duelo(id), modoRanking: ({ v }) => { modo = v; pintar(); }, perRanking: ({ v }) => { per = +v; pintar(); }, atualizarRanking: () => buscar(true),
  convidar: async () => { const url = location.href.split('#')[0], texto = 'Entrei na competição do Iron Rats. Crie sua conta e vamos ver quem falta menos na academia:'; if (navigator.share) { try { await navigator.share({ title: 'Iron Rats', text: texto, url }); } catch (e) { if (e.name !== 'AbortError') throw e; } } else { await navigator.clipboard.writeText(`${texto} ${url}`); aviso('Convite copiado'); } },
  editarApelido: () => { const eu = R.l.find(x => x.u === usuario()); folha('Apelido e cor', formulario(eu?.apelido, eu?.cor, 'Salvar')); },
  sairRanking: async () => { if (!await confirmar('Sair da competição?', 'Seu nome some do ranking agora. Seus treinos continuam no app. Se voltar em menos de 28 dias, a contagem segue de onde estava.', 'Sair', true)) return; try { await sairDaCompeticao(); } catch (e) { throw new Error(traduz(e)); } await buscar(true); aviso('Você saiu da competição'); },
}, {}, {
  competir: async d => {
    if (!navigator.onLine) throw new Error('Conecte à internet para entrar na competição.'); if (estado.pendentes) await sincronizar();
    const nova = R.fora; try { await entrarNaCompeticao(d.apelido, +d.cor); } catch (e) { throw new Error(traduz(e)); }
    fecharFolha(); await indo; await buscar(true); scrollTo(0, 0); aviso(nova ? 'Você está na competição' : 'Salvo');
  },
});
