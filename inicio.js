// Tela inicial e registro rápido (qualquer coisa em até 2 toques).
import { temFoto } from './ia.js';
import { h, ic, reg, folha, fecharFolha, fmt, hoje, barra, medidor, dataLonga, DIAS, diaSemana, relativa, aviso } from './ui.js';
import { um, todos, salvar } from './dados.js';
import { metas, ajustes, pesos, rodape, nomeEx, perfil } from './comum.js';
import { tendencia, sequenciaDias } from './calculos.js';
import { treinoDoDia, proximoTreino, metaSemanal, resumoRotina } from './planos.js';
import { minutosRotina } from './gerador.js';
import { treinosNaSemana } from './registros.js';
import { S } from './sessao.js';
import { sequencia, folhaPeso } from './evolucao.js';
import { totalDia, aguaDia, somarAgua } from './dieta.js';
import { cartaoRanking } from './ranking.js';
import { pintar, ir } from './rotas.js';

export const MACROS = [['p', 'Proteína', 'var(--a25)'], ['c', 'Carboidrato', 'var(--a20)'], ['g', 'Gordura', 'var(--a15)'], ['fibra', 'Fibra', 'var(--a10)']];
export const linhasMacro = (t, m, ks = ['p', 'c', 'g']) => h`<div class="macros">${MACROS.filter(x => ks.includes(x[0])).map(([k, n, c]) => { const r = m[k] - (t[k] || 0); return h`<div class="macro"><b>${n}</b><span>${fmt(t[k] || 0, 0)} de ${m[k]} g${k === 'fibra' ? '' : Math.round(r) === 0 ? ', na meta' : r > 0 ? `, restam ${fmt(r, 0)}` : `, passou ${fmt(-r, 0)}`}</span>${medidor(t[k] || 0, m[k], c, n)}</div>`; })}</div>`;
export function telaHoje() {
  const t = treinoDoDia(), fz = todos('sessoes').filter(s => s.data === hoje()), n = treinosNaSemana(), ms = metaSemanal(), px = proximoTreino(), m = metas(), tot = totalDia(hoje()), ag = aguaDia(hoje()), ps = tendencia(pesos()), up = ps.at(-1), r = m.kcal - (tot.kcal || 0), hb = um('habitos', hoje()), sq = sequencia();
  const [tit, sub, bt] = S ? [S.nome, 'Treino em andamento', h`<a class="bt largo" href="#/sessao">Continuar treino</a>`] : fz.length ? ['Treino feito', fz.map(s => s.nome).join(', '), h`<a class="bt claro largo" href="#/historico/${fz.at(-1).id}">Ver resumo</a>`]
    : t?.rotina ? [t.rotina.nome, `${resumoRotina(t.rotina)}. Cerca de ${minutosRotina(t.rotina)} min.${t.semana.rot ? ' ' + t.semana.rot + '.' : ''}`, h`<button class="bt largo" type="button" data-a="iniciar" data-id="${t.rotina.id}">${ic('play', 20)} Iniciar treino</button>`]
    : t ? ['Descanso', px ? `Próximo: ${px.rotina.nome}, ${DIAS[diaSemana(px.data)].toLowerCase()}.` : 'Sem treino marcado.', px ? h`<button class="bt claro largo" type="button" data-a="iniciar" data-id="${px.rotina.id}">Adiantar treino</button>` : h`<a class="bt claro largo" href="#/calendario">Abrir calendário</a>`]
    : ['Monte seu treino', 'O app cria os treinos pelo seu objetivo, tempo e equipamento.', h`<button class="bt largo" type="button" data-a="abrirGerador">Gerar meu treino</button>`];
  return { titulo: 'Hoje', aba: 'hoje', acao: h`<button class="bt mini-bt" type="button" data-a="rapido">${ic('mais', 18)} Registrar</button>`, html: h`
    <section class="heroi">${barra(n, ms)}<p>${n} de ${ms} treinos na semana${sq > 1 ? `, ${sq} semanas seguidas` : ''}</p><div><h2>${tit}</h2><p>${sub}</p></div>${bt}</section>${cartaoRanking()}
    <section class="cartao"><div class="cab"><h2>Calorias</h2><button class="bt mini-bt" type="button" data-a="addComida">${ic('mais', 18)} Comida</button></div><a href="#/dieta" style="text-decoration:none;display:grid;gap:12px"><div class="restam"><b>${fmt(Math.abs(r), 0)}</b><span class="fraco">${r >= 0 ? 'kcal restantes' : 'kcal acima da meta'} de ${fmt(m.kcal, 0)}</span></div>${linhasMacro(tot, m)}</a></section>
    <div class="lado"><section class="cartao"><a href="#/agua"><small>Água</small><b class="n">${fmt(ag / 1000, 2)} L</b><small>de ${fmt(m.agua / 1000, 1)} L</small></a>${medidor(ag, m.agua, 'var(--dado)', 'Água')}<button class="bt claro mini-bt" type="button" data-a="maisAgua" data-ml="${ajustes().copo}">+${ajustes().copo} ml</button></section>
      <section class="cartao"><a href="#/corpo"><small>Peso</small><b class="n">${up ? fmt(up.kg) : '–'} kg</b><small>${up ? `${relativa(up.data)}, tendência ${fmt(up.t)}` : 'Nenhuma pesagem'}</small></a><button class="bt claro mini-bt" type="button" data-a="regPeso">Pesar</button></section></div>
    <section class="cartao"><div class="cab"><div class="item-t"><b>Como você está?</b><small>${hb ? 'Registrado hoje. Toque para mudar.' : 'Sono, passos, humor, energia e dor'}</small></div><button class="bt claro mini-bt" type="button" data-a="checkin">${hb ? 'Editar' : 'Registrar'}</button></div></section>${rodape()}` };
}
const bts = l => l.map(([a, i, n]) => h`<button class="bt claro" type="button" data-a="fazR" data-f="${a}" data-ml="${ajustes().copo}">${ic(i)} ${n}</button>`);
reg({
  rapido: () => { const t = treinoDoDia(); folha('Registrar', h`<div class="rapidos">${S ? h`<a class="bt" href="#/sessao" data-a="irRapido" data-r="sessao">${ic('treino')} Continuar treino</a>` : h`<button class="bt" type="button" data-a="fazR" data-f="iniciar" data-id="${t?.rotina?.id || ''}">${ic('treino')} ${t?.rotina ? 'Treino de hoje' : 'Treino livre'}</button>`}
    ${bts([['addComida', 'dieta', 'Comida'], ...(temFoto() ? [['fotoPrato', 'camera', 'Foto do prato']] : []), ['maisAgua', 'agua', `Água, ${ajustes().copo} ml`], ['regPeso', 'peso', 'Peso']])}</div><h3>Outros registros</h3><div class="rapidos menores">${bts([['lerCodigo', 'codigo', 'Código de barras'], ['cardioManual', 'corre', 'Cardio'], ['checkin', 'lua', 'Sono e humor'], ['regSuplementos', 'comprimido', 'Suplementos'], ['regMedidas', 'evol', 'Medidas'], ['novaFoto', 'camera', 'Foto do corpo']])}</div>`); },
  irRapido: ({ r }) => { fecharFolha(); ir(r); },
  maisAgua: async ({ ml }) => { await somarAgua(+ml); },
});
