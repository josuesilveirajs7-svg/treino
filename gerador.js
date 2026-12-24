// Modelos prontos e gerador de treino. Só usa exercícios que a pessoa consegue fazer com o que tem.
import { porNomeEn, possivel, exercicio } from './comum.js';
import { novoId } from './dados.js';
import { hoje } from './ui.js';

const V = {     // vaga do treino -> opções em ordem de preferência
  agachar: ['Barbell Squat', 'Leg Press', 'Smith Machine Squat', 'Hack Squat', 'Goblet Squat', 'Dumbbell Squat', 'Squats - With Bands', 'Bodyweight Squat'],
  agachar2: ['Leg Press', 'Hack Squat', 'Goblet Squat', 'Dumbbell Squat', 'Squats - With Bands', 'Bodyweight Squat'],
  avanco: ['Split Squat with Dumbbells', 'Dumbbell Lunges', 'Dumbbell Step Ups', 'Barbell Lunge', 'Bodyweight Walking Lunge'],
  extensora: ['Leg Extensions', 'Dumbbell Step Ups', 'Bodyweight Walking Lunge'],
  quadril: ['Romanian Deadlift', 'Stiff-Legged Dumbbell Deadlift', 'One-Arm Kettlebell Swings', 'Band Good Morning', 'Single Leg Glute Bridge'],
  terra: ['Barbell Deadlift', 'Romanian Deadlift', 'Stiff-Legged Dumbbell Deadlift', 'One-Arm Kettlebell Swings', 'Band Good Morning', 'Single Leg Glute Bridge'],
  flexora: ['Seated Leg Curl', 'Lying Leg Curls', 'Seated Band Hamstring Curl', 'Stiff-Legged Dumbbell Deadlift', 'Butt Lift (Bridge)'],
  gluteo: ['Barbell Hip Thrust', 'Thigh Abductor', 'Hip Lift with Band', 'Single Leg Glute Bridge', 'Butt Lift (Bridge)'],
  panturrilha: ['Standing Calf Raises', 'Seated Calf Raise', 'Standing Dumbbell Calf Raise', 'Calf Raises - With Bands'],
  supino: ['Barbell Bench Press - Medium Grip', 'Dumbbell Bench Press', 'Machine Bench Press', 'Bench Press - With Bands', 'Pushups'],
  supinoLeve: ['Machine Bench Press', 'Dumbbell Bench Press', 'Pushups'],
  inclinado: ['Incline Dumbbell Press', 'Barbell Incline Bench Press - Medium Grip', 'Smith Machine Incline Bench Press', 'Push-Ups With Feet Elevated'],
  peitoIso: ['Cable Crossover', 'Butterfly', 'Dumbbell Flyes', 'Cross Over - With Bands', 'Push-Up Wide'],
  ombro: ['Dumbbell Shoulder Press', 'Machine Shoulder (Military) Press', 'Barbell Shoulder Press', 'Kettlebell Seated Press', 'Shoulder Press - With Bands'],
  militar: ['Barbell Shoulder Press', 'Dumbbell Shoulder Press', 'Machine Shoulder (Military) Press', 'Shoulder Press - With Bands'],
  lateral: ['Side Lateral Raise', 'Cable Seated Lateral Raise', 'Lateral Raise - With Bands'],
  posterior: ['Face Pull', 'Reverse Machine Flyes', 'Reverse Flyes', 'Band Pull Apart'],
  puxada: ['Wide-Grip Lat Pulldown', 'Pullups', 'Band Assisted Pull-Up', 'Chin-Up', 'Straight-Arm Dumbbell Pullover'],
  puxada2: ['Close-Grip Front Lat Pulldown', 'Chin-Up', 'Straight-Arm Pulldown'],
  remada: ['Bent Over Barbell Row', 'Seated Cable Rows', 'One-Arm Dumbbell Row', 'Bent Over Two-Dumbbell Row', 'One-Arm Kettlebell Row', 'Inverted Row', 'Superman'],
  remada2: ['Seated Cable Rows', 'One-Arm Dumbbell Row', 'Bent Over Two-Dumbbell Row', 'One-Arm Kettlebell Row', 'Inverted Row', 'Superman'],
  biceps: ['Barbell Curl', 'EZ-Bar Curl', 'Dumbbell Bicep Curl', 'Standing Biceps Cable Curl', 'Chin-Up'],
  biceps2: ['Incline Dumbbell Curl', 'Hammer Curls', 'Machine Preacher Curls'],
  triceps: ['Triceps Pushdown - Rope Attachment', 'EZ-Bar Skullcrusher', 'Standing Dumbbell Triceps Extension', 'Band Skull Crusher', 'Push-Ups - Close Triceps Position', 'Bench Dips'],
  triceps2: ['Triceps Overhead Extension with Rope', 'Standing Dumbbell Triceps Extension', 'Dips - Triceps Version', 'Bench Dips', 'Push-Ups - Close Triceps Position'],
  abdomen: ['Cable Crunch', 'Hanging Leg Raise', 'Reverse Crunch', 'Crunches'],
  firmeza: ['Plank'], firmeza2: ['Side Bridge', 'Dead Bug'],
  folego: ['One-Arm Kettlebell Swings', 'Burpees', 'Mountain Climbers'], folego2: ['Mountain Climbers', 'Jumping Jacks'],
  encolhimento: ['Barbell Shrug', 'Dumbbell Shrug'],
};
const COMPOSTO = new Set(['agachar', 'agachar2', 'quadril', 'terra', 'supino', 'inclinado', 'militar', 'ombro', 'puxada', 'remada', 'remada2', 'avanco']);
export const LESOES = { joelho: 'Joelho', ombro: 'Ombro', lombar: 'Lombar', punho: 'Punho', cotovelo: 'Cotovelo', quadril: 'Quadril', tornozelo: 'Tornozelo', pescoco: 'Pescoço' };
const EVITA = {   // retirados do gerador quando há dor ou lesão na região
  joelho: /Squat|Lunge|Step Ups|Leg Extensions|Burpee|Jumping|Leg Press/, ombro: /Shoulder Press|Military|Barbell Bench|Incline Bench|Dips|Crossover|Dumbbell Flyes|Pullups|Lateral Raise|Pullover|Push-?[Uu]p|Burpee/,
  lombar: /Deadlift|Barbell Squat|Bent Over|Swings|Good Morning|Superman|Barbell Shoulder|Burpee|Hanging/, punho: /Push-?[Uu]p|Burpee|Barbell Curl|Mountain|Dips/, cotovelo: /Skull|Overhead|Triceps Extension|Barbell Curl|Dips|Chin-Up|Close Triceps/,
  quadril: /Squat|Lunge|Deadlift|Step Ups|Hip Thrust|Swings|Leg Press/, tornozelo: /Calf|Jumping|Burpee|Lunge|Step Ups|Mountain/, pescoco: /Shrug|Barbell Shoulder|Barbell Squat|Crunch(es)?$|Upright/,
};
const D = {
  corpoA: ['Corpo inteiro A', ['agachar', 'supino', 'remada', 'quadril', 'lateral', 'abdomen']],
  corpoB: ['Corpo inteiro B', ['terra', 'ombro', 'puxada', 'avanco', 'peitoIso', 'firmeza']],
  corpoC: ['Corpo inteiro C', ['agachar2', 'inclinado', 'remada2', 'flexora', 'biceps', 'triceps', 'panturrilha']],
  supA: ['Superiores A', ['supino', 'remada', 'ombro', 'puxada', 'biceps', 'triceps', 'lateral']],
  supB: ['Superiores B', ['inclinado', 'puxada', 'remada2', 'peitoIso', 'posterior', 'biceps2', 'triceps2']],
  infA: ['Inferiores A', ['agachar', 'quadril', 'extensora', 'flexora', 'panturrilha', 'abdomen']],
  infB: ['Inferiores B', ['terra', 'agachar2', 'avanco', 'gluteo', 'panturrilha', 'firmeza']],
  empurrar: ['A · Peito, ombro e tríceps', ['supino', 'inclinado', 'ombro', 'peitoIso', 'lateral', 'triceps', 'triceps2']],
  puxar: ['B · Costas e bíceps', ['puxada', 'remada', 'puxada2', 'remada2', 'posterior', 'biceps', 'biceps2']],
  pernas: ['C · Pernas e abdômen', ['agachar', 'quadril', 'agachar2', 'extensora', 'flexora', 'panturrilha', 'abdomen']],
  peito: ['A · Peito', ['supino', 'inclinado', 'supinoLeve', 'peitoIso', 'abdomen']], costas: ['B · Costas', ['puxada', 'remada', 'puxada2', 'remada2', 'posterior']],
  perna5: ['C · Pernas', ['agachar', 'quadril', 'agachar2', 'extensora', 'flexora', 'panturrilha']], ombros: ['D · Ombros e trapézio', ['militar', 'lateral', 'ombro', 'posterior', 'encolhimento', 'firmeza']],
  bracos: ['E · Braços', ['biceps', 'triceps', 'biceps2', 'triceps2', 'abdomen', 'firmeza2']],
  circ1: ['Circuito 1', ['agachar2', 'supinoLeve', 'folego', 'remada2', 'firmeza']], circ2: ['Circuito 2', ['avanco', 'ombro', 'folego2', 'quadril', 'abdomen']],
};
const AG = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
const PARAM = { hipertrofia: { c: [6, 10, 120, 3], i: [10, 15, 75, 3], rir: 2 }, forca: { c: [3, 6, 180, 4], i: [8, 12, 90, 3], rir: 2 }, emagrecimento: { c: [8, 12, 90, 3], i: [12, 15, 60, 3], rir: 2 }, condicionamento: { c: [12, 20, 45, 3], i: [15, 20, 45, 3], rir: 3 } };
const TODOS_EQ = null;
export const MODELOS = [
  { id: 'corpo3', nome: 'Corpo inteiro 3x', txt: '3 dias. Ótimo para começar ou para quem tem pouco tempo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'hipertrofia', nivel: 'beginner' },
  { id: 'supinf', nome: 'Superiores e inferiores', txt: '4 dias. Cada músculo 2 vezes por semana.', dias: ['supA', 'infA', 'supB', 'infB'], obj: 'hipertrofia', nivel: 'intermediate' },
  { id: 'abc', nome: 'ABC', txt: '3 a 6 dias. Empurrar, puxar e pernas.', dias: ['empurrar', 'puxar', 'pernas'], obj: 'hipertrofia', nivel: 'intermediate' },
  { id: 'abc2', nome: 'ABC duas vezes', txt: '6 dias. Volume alto, para quem já treina firme.', dias: ['empurrar', 'puxar', 'pernas', 'empurrar', 'puxar', 'pernas'], obj: 'hipertrofia', nivel: 'expert' },
  { id: 'abcde', nome: 'ABCDE', txt: '5 dias. Um grupo muscular por dia.', dias: ['peito', 'costas', 'perna5', 'ombros', 'bracos'], obj: 'hipertrofia', nivel: 'expert' },
  { id: 'forca', nome: 'Força 3x', txt: '3 dias. Poucas repetições e descanso longo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'forca', nivel: 'intermediate' },
  { id: 'halteres', nome: 'Em casa com halteres', txt: '3 dias. Halteres e um banco ou cadeira firme.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'hipertrofia', nivel: 'beginner', eq: ['body only', 'dumbbell', 'banco'] },
  { id: 'elastico', nome: 'Em casa com elásticos', txt: '3 dias. Só elásticos e o peso do corpo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'hipertrofia', nivel: 'beginner', eq: ['body only', 'bands'] },
  { id: 'livre', nome: 'Sem equipamento', txt: '3 dias. Só o peso do corpo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'emagrecimento', nivel: 'beginner', eq: ['body only'] },
  { id: 'circuito', nome: 'Circuito de condicionamento', txt: '3 dias. Pouco descanso e fôlego alto.', dias: ['circ1', 'circ2', 'circ1'], obj: 'condicionamento', nivel: 'beginner' },
];
function escolher(vaga, eq, lesoes, nivel, usados) {
  for (const n of V[vaga]) {
    const x = porNomeEn(n); if (!x || usados.has(x.i) || (eq && !possivel(x, eq))) continue;
    if (lesoes.some(l => EVITA[l]?.test(n))) continue;
    if (nivel === 'beginner' && /^(Pullups|Barbell Deadlift|Split Squat)/.test(n)) continue;
    return x;
  }
  return null;
}
const segundos = e => e.series * ((e.tempo ? 35 : 42) + e.descanso) + 50;
export function montarDia(chave, { eq = TODOS_EQ, lesoes = [], nivel = 'intermediate', obj = 'hipertrofia', minutos = 0 }) {
  const [nome, vagas] = D[chave], p = PARAM[obj], usados = new Set(), ex = [], circ = obj === 'condicionamento';
  for (const v of vagas) {
    const x = escolher(v, eq, lesoes, nivel, usados); if (!x) continue; usados.add(x.i);
    const [min, max, desc, ser] = COMPOSTO.has(v) ? p.c : p.i, leve = x.q === 'body only' && !x.t;
    ex.push({ id: x.i, series: ser + (nivel === 'expert' && COMPOSTO.has(v) ? 1 : 0), min: x.t ? 30 : leve && max < 15 ? 8 : min, max: x.t ? 45 : leve && max < 15 ? 15 : max, rir: p.rir, descanso: circ ? 20 : desc, tecnica: 'normal', grupo: circ ? 'A' : '', tempo: !!x.t, nota: '' });
  }
  // corta pelo tempo: primeiro séries, depois os últimos exercícios
  const total = () => ex.reduce((a, e) => a + segundos(e), 300);
  if (minutos) { while (total() > minutos * 60 && ex.some(e => e.series > 2)) { const e = [...ex].reverse().find(e => e.series > 2); e.series--; } while (total() > minutos * 60 && ex.length > 3) ex.pop(); }
  return { nome, ex };
}
export const minutosRotina = r => Math.round((r.ex.reduce((a, e) => a + (e.tecnica === 'emom' || e.tecnica === 'amrap' ? (e.minutos || 10) * 60 : segundos(e)), 0) + 300) / 60);
const DIVISAO = { 1: ['corpoA'], 2: ['corpoA', 'corpoB'], 3: ['corpoA', 'corpoB', 'corpoC'], 4: ['supA', 'infA', 'supB', 'infB'], 5: ['empurrar', 'puxar', 'pernas', 'supB', 'infB'], 6: ['empurrar', 'puxar', 'pernas', 'empurrar', 'puxar', 'pernas'] };
export function gerar(o) {       // o: {nome, dias:[chaves] | n, diasSemana?, ...}
  const chaves = o.chaves || (o.obj === 'condicionamento' ? Array.from({ length: Math.min(6, o.n) }, (_, i) => i % 2 ? 'circ2' : 'circ1') : DIVISAO[Math.min(6, Math.max(1, o.n))]);
  const rotinas = [], porChave = {}, ids = [];
  for (const k of chaves) { if (!porChave[k]) { const r = { id: novoId(), ...montarDia(k, o), criada: hoje() }; if (!r.ex.length) continue; porChave[k] = r; rotinas.push(r); } ids.push(porChave[k].id); }
  const dias = o.diasSemana?.length === ids.length ? [...o.diasSemana].sort((a, b) => (a || 7) - (b || 7)) : AG[Math.min(6, ids.length)] || [], agenda = {};
  dias.forEach((d, i) => { agenda[d] = ids[i]; });
  return { rotinas, programa: { id: novoId(), nome: o.nome, rotinas: rotinas.map(r => r.id), agenda, inicio: hoje(), semanas: 8, deload: o.nivel === 'beginner' ? 0 : 5, modelo: 'fixa', ativo: true }, cortes: lesoesTxt(o.lesoes) };
}
const lesoesTxt = l => l?.length ? `Retirei exercícios que costumam incomodar: ${l.map(x => LESOES[x].toLowerCase()).join(', ')}. Isso não substitui avaliação médica ou fisioterápica.` : '';
export const conferirVagas = () => Object.values(V).flat().filter(n => !porNomeEn(n));
export const conferirRotina = r => r.ex.every(e => exercicio(e.id));
