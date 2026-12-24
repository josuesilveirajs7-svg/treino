// Ponto de partida: abre os dados, cuida do login, desenha as telas e atualiza o app.
import { h, ic, reg, acoes, aviso, folha, fecharFolha, fecharTudo, $, $$ } from './ui.js';
import { sb, temServidor, estado, usuario, abrir, sincronizar, agendar, aoMudar, meta } from './dados.js';
import { perfil, ajustes, carregarCatalogo } from './comum.js';
import { definirDesenho, rota, ir, pintar } from './rotas.js';
import { carregarTaco } from './alimentos.js';
import { telaHoje } from './inicio.js';
import { telaEntrar, telaInicio0, telaMais, telaPerfil, telaMetas, telaAjustes, telaSobre, aplicarTema, corBarra, textoSinc, definirModo, oferecerImportar } from './conta.js';
import { telaTreino, telaRotinas, telaRotina, telaModelos, telaCalendario } from './planos.js';
import { telaExercicios, telaExercicio } from './exercicios.js';
import { telaSessao, telaFerramentas, retomar, S, limparSessao } from './sessao.js';
import { telaCardio, telaCardioAtivo, retomarCardio, limparCardio, C } from './cardio.js';
import { telaEvolucao, telaHistorico, telaSessaoFeita, telaMusculos, telaCorpo, telaRecordes } from './evolucao.js';
import { telaRelatorios } from './relatorios.js';
import { telaDieta, telaReceitas, telaReceita, telaAgua, telaNutrientes } from './dieta.js';
import { telaCardapio, telaCompras } from './cardapio.js';
import { telaHabitos, telaConquistas, verificarConquistas } from './habitos.js';
import { telaCapa, passouEntrada } from './entrada.js';
import { telaCompeticao } from './ranking.js';
import { telaLembretes, renovarInscricao } from './lembretes.js';

const TELAS = { hoje: telaHoje, treino: telaTreino, rotinas: telaRotinas, rotina: telaRotina, modelos: telaModelos, calendario: telaCalendario, exercicios: telaExercicios, exercicio: telaExercicio, sessao: telaSessao, ferramentas: telaFerramentas, cardio: telaCardio, 'cardio-ativo': telaCardioAtivo, historico: p => p ? telaSessaoFeita(p) : telaHistorico(), evolucao: telaEvolucao, musculos: telaMusculos, corpo: telaCorpo, recordes: telaRecordes, relatorios: telaRelatorios, dieta: telaDieta, cardapio: telaCardapio, receitas: telaReceitas, receita: telaReceita, compras: telaCompras, agua: telaAgua, nutrientes: telaNutrientes, habitos: telaHabitos, conquistas: telaConquistas, lembretes: telaLembretes, competicao: telaCompeticao, mais: telaMais, perfil: telaPerfil, metas: telaMetas, ajustes: telaAjustes, sobre: telaSobre, entrar: telaEntrar };
let pronto = false, atual = null, erroBaixar = '', recuperando = false;
const semConta = () => !temServidor || localStorage.getItem('carga-local') === '1';
const nav = aba => h`<div>${[['hoje', 'hoje', 'Hoje'], ['treino', 'treino', 'Treino'], 0, ['dieta', 'dieta', 'Dieta'], ['evolucao', 'evol', 'Evolução']].map(x => x ? h`<a href="#/${x[0]}" class="${aba === x[0] ? 'on' : ''}">${ic(x[1])}${x[2]}</a>` : h`<button type="button" data-a="rapido" aria-label="Registrar">${ic('mais', 28)}</button>`)}</div>`;
function escolherTela() {
  const [r, ...p] = rota().split('/'); if (recuperando) { definirModo('nova'); return telaEntrar(); } const pedir = !usuario() && (!semConta() || (temServidor && r === 'entrar')); if (!usuario() && !passouEntrada() && (pedir || !perfil())) return telaCapa(); if (pedir) return telaEntrar();
  if (!perfil()) return erroBaixar ? { fora: true, html: h`<div class="capa"><h1>Quase lá</h1><section class="cartao"><p>${erroBaixar}</p><button class="bt largo" type="button" data-a="tentarBaixar">Tentar de novo</button><button class="bt claro largo" type="button" data-a="comecarDoZero">Minha conta é nova, começar</button></section></div>` } : telaInicio0();
  return (TELAS[r] || telaHoje)(p.join('/') ? decodeURIComponent(p.join('/')) : undefined);
}
function desenhar(nova) {
  if (!pronto) return; const y = scrollY; let t; try { t = escolherTela(); } catch (e) { console.error(e); t = { titulo: 'Algo deu errado', volta: 'hoje', html: h`<div class="vazio"><b>Esta tela não abriu</b><p>${e.message}</p><a class="bt" href="#/hoje">Voltar ao início</a></div>` }; }
  if (nova && atual?.sair) atual.sair(); atual = t; document.body.className = `${t.fora ? 'fora' : ''} ${t.cheia ? 'cheia' : ''} ${t.noite ? 'noite' : ''}`; corBarra(t.noite); document.title = t.titulo ? `${t.titulo} · Iron Rats` : 'Iron Rats';
  $('#topo').innerHTML = h`${t.volta ? h`<button class="so-ic" type="button" data-a="voltar" data-r="${t.volta}" aria-label="Voltar">${ic('volta')}</button>` : ''}<h1>${t.titulo || ''}</h1><span id="sinc"></span>${t.acao || ''}`.s; $('#tela').innerHTML = t.html.s; $('#nav').innerHTML = nav(t.aba).s; marcaSinc(); t.montar?.($('#tela')); $$('.abas').forEach(a => { const o = $('.on', a); if (o) a.scrollLeft = o.offsetLeft - (a.clientWidth - o.offsetWidth) / 2; }); if (nova) { scrollTo(0, 0); } else scrollTo(0, y);
}
function marcaSinc() { const e = $('#sinc'), m = $('#sinc-mais'); if (m) m.textContent = textoSinc(); if (!e) return; const ruim = usuario() && (estado.precisaEntrar || estado.erro || estado.recusados.length || (!navigator.onLine)); e.innerHTML = ruim ? h`<a class="so-ic" href="#/mais" aria-label="${textoSinc()}">${ic('nuvem', 22)}</a>`.s : ''; e.className = estado.precisaEntrar || estado.recusados.length ? 'sinc alerta' : 'sinc'; }
let hist = 0; addEventListener('hashchange', () => { if (!pronto) return; hist++; fecharTudo(); desenhar(true); });
const ocupado = () => $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || ['sessao', 'cardio-ativo'].includes(rota());
let repinta = false; aoMudar(q => { if (q === 'sinc') marcaSinc(); if (q === 'erro') aviso(estado.erro, 'erro'); if (q === 'dados') { aplicarTema(ajustes().tema); if (pronto) { if (ocupado()) repinta = true; else pintar(); } } });
setInterval(() => { if (repinta && !ocupado()) { repinta = false; pintar(); } }, 1500);
reg({
  voltar: ({ r }) => { if (hist > 0) { hist -= 2; history.back(); } else ir(r); }, fazR: (d, el, e) => { fecharFolha(); return acoes[d.f](d, el, e); },
  tentarBaixar: async (_, el) => { el.disabled = true; await primeiraVez(); desenhar(true); }, comecarDoZero: () => { erroBaixar = ''; desenhar(true); },
});
async function primeiraVez() { erroBaixar = ''; if (!usuario() || perfil() || await meta('ultima')) return; const ok = await sincronizar(); if (!ok && !perfil()) erroBaixar = 'Não consegui baixar os dados da sua conta. ' + (navigator.onLine ? estado.erro || 'Confira se o arquivo 1-supabase.sql foi executado no Supabase.' : 'Conecte à internet na primeira vez.'); }
async function abrirDados(u) { limparSessao(); limparCardio(); await abrir(u); await retomar(); await retomarCardio(); aplicarTema(ajustes().tema); }
let trocando = Promise.resolve();
function entrou(sessao) {     // chamado pelo login; nunca espera o Supabase de dentro do aviso dele
  trocando = trocando.then(async () => { const u = sessao.user.id; if (usuario() === u) { estado.precisaEntrar = false; agendar(200); return; } localStorage.setItem('carga-uid', u); localStorage.setItem('carga-email', sessao.user.email || ''); localStorage.removeItem('carga-local'); $('#tela').innerHTML = '<div class="vazio"><b>Baixando seus dados…</b></div>'; await abrirDados(u); await primeiraVez(); if (rota() === 'entrar') history.replaceState(null, '', '#/hoje'); desenhar(true); agendar(100); renovarInscricao(); if (!recuperando) await oferecerImportar(); }).catch(e => { console.error(e); aviso(e.message, 'erro'); });
}
async function iniciar() {
  aplicarTema(localStorage.getItem('carga-tema') || 'auto'); const hs = location.hash; let volta = false, erroLink = '';
  if (/access_token=|error=|error_code=/.test(hs)) { volta = true; if (/type=recovery/.test(hs)) recuperando = true; if (/error/.test(hs)) erroLink = 'O link do e-mail venceu ou já foi usado. Peça outro.'; }
  if (sb) sb.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') { recuperando = true; if (pronto) setTimeout(() => desenhar(true)); } if (ev === 'USER_UPDATED') recuperando = false; if (s && ['SIGNED_IN', 'INITIAL_SESSION', 'PASSWORD_RECOVERY'].includes(ev)) setTimeout(() => iniciado.then(() => entrou(s))); if (ev === 'SIGNED_OUT' && usuario()) { estado.precisaEntrar = true; marcaSinc(); } });
  if (volta) { await sb?.auth.getSession(); history.replaceState(null, '', location.pathname + location.search + '#/hoje'); }
  await Promise.all([carregarCatalogo(), carregarTaco()]); await abrirDados(temServidor ? localStorage.getItem('carga-uid') : null); pronto = true; await Promise.race([primeiraVez(), new Promise(r => setTimeout(r, 12000))]);
  if (!location.hash) history.replaceState(null, '', S ? '#/sessao' : C ? '#/cardio-ativo' : '#/hoje'); desenhar(true); if (erroLink) aviso(erroLink, 'erro'); agendar(800); renovarInscricao(); setTimeout(() => { if (perfil() && !ocupado()) verificarConquistas(); }, 2500);
}
addEventListener('hashchange', () => { if (pronto && perfil() && rota() === 'hoje') verificarConquistas(); });
let diaAberto = new Date().toDateString(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && diaAberto !== new Date().toDateString()) { diaAberto = new Date().toDateString(); if (pronto && !ocupado()) pintar(); } });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const tinha = !!navigator.serviceWorker.controller; const oferece = w => { if (!w || !tinha) return; const f = () => { if (w.state === 'installed') aviso('Há uma versão nova do app.', 'novidade', () => { if (S) return aviso('Termine o treino para atualizar.'); w.postMessage('atualizar'); }, 'Atualizar'); }; f(); w.addEventListener('statechange', f); };
  navigator.serviceWorker.register('./sw.js').then(r => { oferece(r.waiting); r.addEventListener('updatefound', () => oferece(r.installing)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }); }).catch(e => console.error('Modo offline indisponível:', e)); let recarregou = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
}
definirDesenho(desenhar);
const iniciado = iniciar(); iniciado.catch(e => { console.error(e); $('#tela').innerHTML = h`<div class="vazio"><b>O app não abriu</b><p>${e.message}</p></div>`.s; });
