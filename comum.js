// Dados compartilhados entre as telas: perfil, ajustes, metas e catálogo de exercícios.
import { um, todos, salvar } from './dados.js';
import { calcularMetas } from './calculos.js';
import { semAcento, hoje, h, cru } from './ui.js';

const PADRAO = { id: 'ajustes', tema: 'auto', passoSup: 2.5, passoInf: 5, barra: 20, fotosEx: true, som: true, vibrar: true, telaLigada: true,
  anilhas: [{ kg: 25, pares: 0 }, { kg: 20, pares: 4 }, { kg: 15, pares: 2 }, { kg: 10, pares: 2 }, { kg: 5, pares: 2 }, { kg: 2.5, pares: 2 }, { kg: 1.25, pares: 2 }],
  refeicoes: ['Café da manhã', 'Almoço', 'Lanche', 'Jantar'], copo: 250, jejum: false, adaptativa: false, passos: 8000, sono: 8 };
export const perfil = () => um('perfil', 'perfil');
export const ajustes = () => ({ ...PADRAO, ...um('ajustes', 'ajustes') });
export const salvarAjustes = p => salvar('ajustes', { ...ajustes(), ...p, id: 'ajustes' });
export const pesos = () => todos('pesos').sort((a, b) => a.data < b.data ? -1 : 1);
export const pesoAtual = () => pesos().at(-1)?.kg || perfil()?.pesoInicial || null;
export function metas() {
  const p = perfil(), kg = pesoAtual(); if (!p || !kg) return null;
  const a = ajustes(), c = calcularMetas(p, kg, a.adaptativa && a.gastoReal || 0);
  const m = a.metaManual ? { ...c, ...a.metaManual, manual: true } : c;
  if (a.metaAgua) m.agua = a.metaAgua; if (a.metaSodio) m.sodio = a.metaSodio; return m;
}
export const horaMinuto = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// ---------- catálogo ----------
export const MUSCULOS = { chest: 'Peito', lats: 'Dorsais', 'middle back': 'Meio das costas', 'lower back': 'Lombar', traps: 'Trapézio', shoulders: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', forearms: 'Antebraço', abdominals: 'Abdômen', quadriceps: 'Quadríceps', hamstrings: 'Posterior de coxa', glutes: 'Glúteos', calves: 'Panturrilha', adductors: 'Adutores', abductors: 'Abdutores', neck: 'Pescoço' };
export const EQUIP = { 'body only': 'Peso do corpo', barbell: 'Barra', dumbbell: 'Halteres', cable: 'Polia', machine: 'Máquina', kettlebells: 'Kettlebell', bands: 'Elástico', 'e-z curl bar': 'Barra W', 'exercise ball': 'Bola suíça', 'medicine ball': 'Medicine ball', 'foam roll': 'Rolo', other: 'Outro' };
export const EXTRAS = { banco: 'Banco', barrafixa: 'Barra fixa', paralelas: 'Paralelas' };
export const NIVEIS = { beginner: 'Iniciante', intermediate: 'Intermediário', expert: 'Avançado' };
export const CATEG = { strength: 'Força', stretching: 'Alongamento', plyometrics: 'Pliometria', powerlifting: 'Powerlifting', cardio: 'Cardio', 'olympic weightlifting': 'Levantamento olímpico', strongman: 'Strongman' };
const FOTO = 'yuhonas/free-exercise-db', COMMIT = 'a304abf2afcf2d2e89db658431f2a1ae52b5ebf1';
// exercícios sem foto no projeto têm um desenho próprio: c = cabeça, l = traços, v = parede, o = batente, w = toalha, z = visto de cima
const desenho = (d, i) => { const b = d[i], linha = p => `<polyline points="${p.map(q => q.join()).join(' ')}"/>`; return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90" width="480" height="360"><rect width="120" height="90" fill="#eceef1"/>${b.z ? '' : '<path d="M0 82h120v8H0z" fill="#cfd4da"/>'}${b.v ? `<path d="M0 0h${b.v}v82H0z" fill="#cfd4da"/>` : ''}${b.o ? `<rect x="${b.o[0]}" y="${b.o[1]}" width="${b.o[2]}" height="${b.o[3]}" fill="#a9b0b8"/>` : ''}${b.w ? `<path d="M${b.w.map(q => q.join()).join('L')}" stroke="#8b939c" stroke-width="4"/>` : ''}<g fill="none" stroke="#14171a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${b.l.map(linha).join('')}</g><circle cx="${b.c[0]}" cy="${b.c[1]}" r="7" fill="#d7263d"/></svg>`); };
export const fotoUrl = (x, i) => x.d ? desenho(x.d, i) : `https://raw.githubusercontent.com/${FOTO}/${COMMIT}/exercises/${x.i}/${x.g[i]}`;
export const fotoReserva = u => u.replace(`https://raw.githubusercontent.com/${FOTO}/${COMMIT}/`, `https://cdn.jsdelivr.net/gh/${FOTO}@${COMMIT}/`);

const base = new Map(), porEn = new Map(); let lista = [];
export async function carregarCatalogo() {
  if (base.size) return;
  const r = await fetch('./exercicios.json'); if (!r.ok) throw new Error('Não consegui abrir a lista de exercícios. Confira se o arquivo exercicios.json foi enviado.');
  for (const x of await r.json()) { x.b = semAcento(x.n + ' ' + x.e + ' ' + x.m.map(m => MUSCULOS[m]).join(' ')); base.set(x.i, x); porEn.set(x.e, x); }
  lista = [...base.values()].sort((a, b) => (b.r || 0) - (a.r || 0) || a.n.localeCompare(b.n, 'pt'));
}
const proprio = o => ({ i: o.id, n: o.nome, e: '', m: o.musculos, s: o.secundarios || [], q: o.equip, l: o.nivel || 'beginner', c: 'strength', x: o.padrao || '', p: (o.passos || '').split('\n').filter(Boolean), g: [], t: o.tempo ? 1 : 0, meu: true, b: semAcento(o.nome + ' ' + o.musculos.map(m => MUSCULOS[m]).join(' ')) });
export const exercicio = id => { if (base.has(id)) return base.get(id); const o = um('exercicios', id); return o ? proprio(o) : null; };
export const porNomeEn = n => porEn.get(n);
export const catalogo = () => [...todos('exercicios').map(proprio), ...lista];
export const nomeEx = (id, reserva) => exercicio(id)?.n || reserva || 'Exercício removido';
export const pref = id => um('exercicio_prefs', id) || {};
export const inferior = x => x && ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors', 'lower back'].includes(x.m[0]);
export const passoDe = x => pref(x.i).passo || (inferior(x) && ['barbell', 'machine'].includes(x.q) ? ajustes().passoInf : ajustes().passoSup);
export function precisa(x) {       // o que o exercício exige além do equipamento principal
  const r = x.q === 'body only' ? [] : [x.q];
  if (x.x === 'barrafixa' || /Hanging|Inverted Row|Bodyweight Mid Row|One Handed Hang|Scapular/.test(x.e)) r.push('barrafixa');
  if (x.x === 'mergulho' && !/Bench/.test(x.e)) r.push('paralelas');
  if (/Bench(?! Pull)|Incline|Decline|Flyes$|Step Ups|Split Squat with|Hip Thrust|Pullover|Skull/.test(x.e) && !['machine', 'cable'].includes(x.q) && !/Push-?[Uu]p/.test(x.e)) r.push('banco');
  return r;
}
export const equipDisponivel = () => perfil()?.equip || [...Object.keys(EQUIP), ...Object.keys(EXTRAS)];
export const possivel = (x, eq = equipDisponivel()) => precisa(x).every(q => eq.includes(q));

export const ERROS = {
  agachamento: ['Arredondar a lombar no fundo do movimento', 'Deixar os joelhos caírem para dentro', 'Tirar os calcanhares do chão'],
  terra: ['Arredondar as costas ao puxar', 'Deixar a carga longe das pernas', 'Jogar o tronco para trás no fim'],
  avanco: ['Dar um passo curto demais', 'Deixar o joelho da frente cair para dentro', 'Usar impulso da perna de trás'],
  legpress: ['Descer até o quadril descolar do encosto', 'Travar os joelhos com força no fim', 'Descer só um pouco para usar mais carga'],
  extensora: ['Subir com tranco', 'Soltar o peso na descida', 'Tirar o quadril do banco'],
  flexora: ['Levantar o quadril para ajudar', 'Descer rápido demais', 'Usar amplitude curta'],
  gluteo: ['Arquear a lombar em vez de estender o quadril', 'Não parar no topo', 'Empurrar com a ponta dos pés'],
  panturrilha: ['Fazer repetições curtas e rápidas', 'Não alongar embaixo', 'Dobrar os joelhos para dar impulso'],
  supino: ['Abrir os cotovelos a 90° do corpo', 'Tirar o quadril do banco', 'Quicar a carga no peito'],
  flexao: ['Deixar o quadril cair', 'Abrir demais os cotovelos', 'Fazer só metade da descida'],
  mergulho: ['Descer além do que o ombro permite', 'Subir os ombros em direção às orelhas', 'Balançar o corpo'],
  crucifixo: ['Usar carga demais e transformar em supino', 'Esticar os cotovelos por completo', 'Descer além da linha do ombro com dor'],
  desenvolvimento: ['Arquear a lombar para empurrar', 'Descer só até a metade', 'Travar os cotovelos com tranco'],
  elevlateral: ['Balançar o tronco', 'Encolher os ombros', 'Subir muito acima da linha dos ombros com carga alta'],
  crucinv: ['Usar impulso do tronco', 'Encolher os ombros', 'Usar carga que não permite segurar no topo'],
  encolhimento: ['Girar os ombros', 'Dobrar os cotovelos', 'Projetar a cabeça para a frente'],
  remada: ['Puxar com o tronco em vez das costas', 'Arredondar a lombar', 'Não juntar as escápulas'],
  puxada: ['Puxar a barra atrás do pescoço', 'Inclinar demais o tronco', 'Soltar o peso na volta'],
  barrafixa: ['Fazer meia repetição', 'Balançar as pernas', 'Encolher os ombros na subida'],
  rosca: ['Balançar o tronco', 'Levar os cotovelos para a frente', 'Soltar a descida'],
  triceps: ['Abrir os cotovelos', 'Mover o ombro junto', 'Não estender até o fim'],
  punho: ['Usar carga demais', 'Mover o antebraço junto', 'Fazer rápido demais'],
  abdominal: ['Puxar o pescoço com as mãos', 'Usar o embalo', 'Prender a respiração'],
  prancha: ['Deixar o quadril cair', 'Subir demais o quadril', 'Prender a respiração'],
  escalador: ['Subir o quadril', 'Apoiar as mãos à frente dos ombros', 'Perder a firmeza do abdômen'],
  burpee: ['Deixar a lombar ceder na prancha', 'Aterrissar com os joelhos rígidos', 'Perder a técnica por pressa'],
  swing: ['Agachar em vez de dobrar o quadril', 'Puxar com os braços', 'Arredondar as costas'],
  kettlebell: ['Dobrar o punho para trás', 'Tirar os olhos da carga quando ela está no alto', 'Começar pesado demais'],
  olimpico: ['Puxar com os braços antes de estender o quadril', 'Deixar a barra longe do corpo', 'Tentar sem orientação de um profissional'],
  pliometria: ['Aterrissar com os joelhos para dentro', 'Fazer saltos demais já cansado', 'Usar superfície dura ou instável'],
  alongamento: ['Forçar até sentir dor', 'Balançar em vez de manter', 'Prender a respiração'],
  liberacao: ['Rolar sobre ossos ou articulações', 'Ir rápido demais', 'Insistir em ponto com dor aguda'],
  cardio: ['Começar forte demais', 'Pular o aquecimento', 'Aumentar o volume de uma vez'],
  strongman: ['Arredondar as costas sob carga', 'Usar carga sem dominar a técnica', 'Prender a respiração por muito tempo'],
  pescoco: ['Usar movimentos bruscos', 'Começar com carga alta', 'Continuar com dor ou tontura'],
};

// ---------- corpo em SVG (desenho próprio) ----------
const SILH = 'M50 23h5l1 7 13 5q9 3 10 14l2 20 5 22 2 13-4 2-5-12-6-20-3-16-2 17-1 16 4 20-1 28-3 20 0 20-2 21 4 6h-11l0-26-2-22-3-34-3-12z';
const FR = { neck: 'M50 24h4l1 6-5 2z', traps: 'M56 30.500l7 3.500-8 1.500z', shoulders: 'M66 35.500q11 2 11.500 14l-.5 4q-7-2-9-8z', chest: 'M51 37l13-1 3.500 10q-.5 9-8.500 9.500l-8-1.500z', biceps: 'M70.500 50.500l7 4 1.500 13.500-5 1.500z', forearms: 'M74.500 71.500l5.500-1.500 4 21-3.500 1.500z', abdominals: 'M51 57l8.500 1v33q-3 9-8.500 13zM61 58l5.500-4-.5 18-1 16-4 4z', abductors: 'M66.500 92l3 12-1 8-4-9z', quadriceps: 'M60.500 104l8 9q2 18-2.500 38h-6.500q-4-21-1-37z', adductors: 'M51 110l6.500 3-1 23-3-5z', calves: 'M59 160h6.500q2 14-1.500 31h-3.500q-3-15-1.500-31z' };
const CO = { neck: 'M50 24h4l.5 5-4.500 1z', traps: 'M51 31l4.500-1 7.500 4.500-6 9-6 6z', shoulders: FR.shoulders, triceps: 'M70.500 50.500l7 4 1.500 13.500-5 2z', forearms: FR.forearms, 'middle back': 'M51 51l6-5.500 4 5-3 12-7 10z', lats: 'M62.500 46l5.500 5-2 21-8 9-6-7 7-10z', 'lower back': 'M51 77l6.500 6 2 9-8.500 3z', glutes: 'M51 97l13-3.500q7 8 4.500 19-9 5-17.500 2z', abductors: 'M66 90.500l2 4-2.500-2z', hamstrings: 'M53 119l14.500-2q2 17-2 34h-7.500q-4-15-5-32z', adductors: 'M51 117l1.500 1 2 12-2-3z', calves: 'M58 156h8.500q3 12-2.500 28h-3.500q-4.500-13-2.500-28z' };
export function corpo(cores, rot = 'Mapa muscular') {        // cores: {musculo: cor css}
  const lado = m => { const s = `<path d="${SILH}" class="silh"/>` + Object.entries(m).map(([k, d]) => `<path d="${d}" fill="${cores[k] || 'var(--corpo)'}"/>`).join(''); return `<circle cx="50" cy="13" r="9.500" class="silh"/><g>${s}</g><g transform="translate(100 0) scale(-1 1)">${s}</g>`; };
  return cru(`<svg class="corpo" viewBox="0 0 208 222" role="img" aria-label="${rot}"><g>${lado(FR)}</g><g transform="translate(108 0)">${lado(CO)}</g><text x="50" y="220" text-anchor="middle">Frente</text><text x="158" y="220" text-anchor="middle">Costas</text></svg>`);
}
export const corpoEx = x => corpo(Object.fromEntries([...x.s.map(m => [m, 'color-mix(in srgb, var(--a25) 38%, var(--corpo))']), ...x.m.map(m => [m, 'var(--a25)'])]), `Músculos: ${x.m.map(m => MUSCULOS[m]).join(', ')}`);
export function substitutos(x, n = 8) {
  const eq = equipDisponivel();
  return catalogo().filter(y => y.i !== x.i && y.m[0] === x.m[0] && y.c !== 'stretching' && possivel(y, eq) && !!y.t === !!x.t)
    .map(y => [y, (y.x === x.x ? 6 : 0) + (y.r ? 3 : 0) + (y.q !== x.q ? 1 : 0) + y.s.filter(m => x.s.includes(m)).length + (y.l === 'expert' ? -4 : 0) + (y.c === x.c ? 1 : 0) + (pref(y.i).fav ? 2 : 0)])
    .sort((a, b) => b[1] - a[1]).slice(0, n).map(a => a[0]);
}
export const rodape = () => h`<footer class="rodape">Desenvolvido por Josué Silveira</footer>`;
