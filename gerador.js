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
  panturrilha: ['Standing Calf Raises', 'Seated Calf Raise', 'Standing Dumbbell Calf Raise', 'Calf Raises - With Bands', 'Bodyweight Calf Raise'],
  supino: ['Barbell Bench Press - Medium Grip', 'Dumbbell Bench Press', 'Machine Bench Press', 'Bench Press - With Bands', 'Pushups'],
  supinoLeve: ['Machine Bench Press', 'Dumbbell Bench Press', 'Pushups'],
  inclinado: ['Incline Dumbbell Press', 'Barbell Incline Bench Press - Medium Grip', 'Smith Machine Incline Bench Press', 'Push-Ups With Feet Elevated'],
  peitoIso: ['Cable Crossover', 'Butterfly', 'Dumbbell Flyes', 'Cross Over - With Bands', 'Push-Up Wide'],
  ombro: ['Dumbbell Shoulder Press', 'Machine Shoulder (Military) Press', 'Barbell Shoulder Press', 'Kettlebell Seated Press', 'Shoulder Press - With Bands', 'Pike Push-Up'],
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
  joelho: /Squat|Lunge|Step Ups|Leg Extensions|Burpee|Jump|Leg Press|Wall Sit|Knee Push-Up|High Knees|Bear Crawl/, ombro: /Shoulder Press|Military|Barbell Bench|Incline Bench|Dips|Crossover|Dumbbell Flyes|Pullups|Lateral Raise|Pullover|Push-?[Uu]p|Burpee|Snow Angel|Inchworm|Bear Crawl|Reverse Plank|Shoulder Taps|Prone Swimmer|Prone Bodyweight/,
  lombar: /Deadlift|Barbell Squat|Bent Over|Swings|Good Morning|Superman|Barbell Shoulder|Burpee|Hanging|Snow Angel|Jackknife|Prone Swimmer|Prone Bodyweight|Floor Leg Raise|Hollow|Russian Twist|Hindu|Inchworm/, punho: /Inchworm|Bear Crawl|Reverse Plank|Shoulder Taps|Bird Dog|Push-?[Uu]p|Burpee|Barbell Curl|Mountain|Dips/, cotovelo: /Skull|Overhead|Triceps Extension|Barbell Curl|Dips|Chin-Up|Close Triceps/,
  quadril: /Squat|Lunge|Deadlift|Step Ups|Hip Thrust|Swings|Leg Press|Wall Sit|Jump|High Knees|Floor Leg Raise/, tornozelo: /High Knees|Pistol|Calf|Jump|Burpee|Lunge|Step Ups|Mountain/, pescoco: /Shrug|Barbell Shoulder|Barbell Squat|Crunch(es)?$|Upright|Air Bike|Jackknife|Hollow|Heel Touchers/,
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
  peitoTri: ['A · Peito e tríceps', ['supino', 'inclinado', 'peitoIso', 'triceps', 'triceps2', 'abdomen']],
  peito: ['A · Peito', ['supino', 'inclinado', 'supinoLeve', 'peitoIso', 'abdomen']], costas: ['B · Costas', ['puxada', 'remada', 'puxada2', 'remada2', 'posterior']],
  perna5: ['C · Pernas', ['agachar', 'quadril', 'agachar2', 'extensora', 'flexora', 'panturrilha']], ombros: ['D · Ombros e trapézio', ['militar', 'lateral', 'ombro', 'posterior', 'encolhimento', 'firmeza']],
  bracos: ['E · Braços', ['biceps', 'triceps', 'biceps2', 'triceps2', 'abdomen', 'firmeza2']],
  circ1: ['Circuito 1', ['agachar2', 'supinoLeve', 'folego', 'remada2', 'firmeza']], circ2: ['Circuito 2', ['avanco', 'ombro', 'folego2', 'quadril', 'abdomen']],
};
const AG = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
const PARAM = { hipertrofia: { c: [6, 10, 120, 3], i: [10, 15, 75, 3], rir: 2 }, forca: { c: [3, 6, 180, 4], i: [8, 12, 90, 3], rir: 2 }, emagrecimento: { c: [8, 12, 90, 3], i: [12, 15, 60, 3], rir: 2 }, condicionamento: { c: [12, 20, 45, 3], i: [15, 20, 45, 3], rir: 3 } };
// Calistenia em casa: chão, parede, batente de porta e toalha. Cada vaga tem as opções de iniciante, intermediário e avançado.
const igual = (...e) => [e, e, e];
const K = {
  agachar: [['Bodyweight Squat'], ['Freehand Jump Squat'], ['Wall-Assisted Pistol Squat']], afundo: [['Bodyweight Reverse Lunge'], ['Bodyweight Walking Lunge'], ['Alternating Split Squat Jumps']], lateral: [['Bodyweight Sumo Squat'], ['Bodyweight Side Lunge'], ['Bodyweight Side Lunge']], parede: igual('Wall Sit'),
  empurrar: [['Knee Push-Up'], ['Pushups'], ['Plyo Push-up']], empurrar2: [['Wall Push-Up'], ['Push-Up Wide'], ['Pushups (Close and Wide Hand Positions)']], mergulho: [['Wall Push-Up'], ['Bodyweight Hindu Push-Up'], ['Bodyweight Hindu Push-Up']], ombro: [['Inchworm Walkout'], ['Pike Push-Up'], ['Pike Push-Up']], triceps: [['Reverse Plank'], ['Push-Ups - Close Triceps Position'], ['Push-Ups - Close Triceps Position']],
  puxar: igual('Doorway Row', 'Prone Bodyweight Pulldown'), puxar2: igual('Seated Towel Row Hold', 'Reverse Snow Angel'), puxar3: igual('Prone Bodyweight Pulldown'), costas: igual('Superman'), costas2: igual('Reverse Snow Angel'), nadar: [['Bodyweight Bird Dog'], ['Prone Swimmer'], ['Prone Swimmer']],
  posterior: [['Butt Lift (Bridge)'], ['Single Leg Glute Bridge'], ['Single Leg Glute Bridge']], posterior2: [['Reverse Plank'], ['Bodyweight Single-Leg Deadlift'], ['Glute Bridge Walkout']], gluteo: igual('Glute Kickback'), abdutor: igual('Side-Lying Leg Raise'), panturrilha: [['Bodyweight Calf Raise'], ['Single-Leg Calf Raise'], ['Single-Leg Calf Raise']],
  centro: [['Dead Bug'], ['Floor Leg Raise', 'Reverse Crunch'], ['Jackknife Sit-Up', 'Reverse Crunch']], centro2: [['Crunches', 'Dead Bug'], ['Air Bike', 'Dead Bug'], ['Hollow Body Hold', 'Dead Bug']], prancha: [['Plank'], ['Plank Shoulder Taps'], ['Hollow Body Hold']], lado: igual('Side Bridge'), obliquo: [['Alternate Heel Touchers'], ['Russian Twist'], ['Russian Twist']],
  folego: [['Jumping Jacks'], ['Mountain Climbers'], ['Burpees']], folego2: [['Shadow Boxing'], ['High Knees'], ['Star Jump']], folego3: [['High Knees'], ['Bear Crawl'], ['Bear Crawl']],
};
const KD = {
  A: ['Corpo inteiro A', ['agachar', 'empurrar', 'puxar', 'posterior', 'costas2', 'prancha', 'panturrilha', 'folego']], B: ['Corpo inteiro B', ['afundo', 'puxar2', 'ombro', 'gluteo', 'costas', 'centro', 'triceps', 'folego2']], C: ['Corpo inteiro C', ['lateral', 'mergulho', 'puxar3', 'posterior2', 'nadar', 'obliquo', 'abdutor', 'folego3']],
  S1: ['Superiores A', ['empurrar', 'puxar', 'ombro', 'costas2', 'triceps', 'prancha', 'lado', 'folego']], I1: ['Pernas e abdômen A', ['agachar', 'posterior', 'lateral', 'gluteo', 'centro', 'panturrilha', 'parede', 'folego2']], S2: ['Superiores B', ['puxar2', 'mergulho', 'puxar3', 'costas', 'nadar', 'obliquo', 'folego3']], I2: ['Pernas e abdômen B', ['afundo', 'posterior2', 'abdutor', 'panturrilha', 'centro2', 'parede', 'lado', 'folego']],
  S3: ['Superiores C', ['puxar', 'empurrar2', 'costas2', 'ombro', 'costas', 'centro', 'prancha', 'folego2']], I3: ['Pernas e abdômen C', ['lateral', 'posterior', 'afundo', 'abdutor', 'gluteo', 'panturrilha', 'obliquo', 'folego3']],
  cA: ['A · Peito, ombro e tríceps', ['empurrar', 'ombro', 'mergulho', 'triceps', 'empurrar2', 'prancha', 'folego']], cB: ['B · Costas e bíceps', ['puxar', 'puxar2', 'puxar3', 'costas2', 'costas', 'nadar', 'lado']], cC: ['C · Pernas e abdômen', ['agachar', 'posterior', 'afundo', 'lateral', 'gluteo', 'panturrilha', 'centro', 'parede']],
  cAT: ['A · Peito e tríceps', ['empurrar', 'mergulho', 'triceps', 'empurrar2', 'prancha', 'centro', 'folego']], cP: ['A · Peito', ['empurrar', 'mergulho', 'empurrar2', 'prancha', 'centro', 'folego']], cL: ['C · Pernas', ['agachar', 'posterior', 'afundo', 'posterior2', 'lateral', 'abdutor', 'panturrilha', 'parede']],
  cO: ['D · Ombros e abdômen', ['ombro', 'costas2', 'prancha', 'centro', 'obliquo', 'lado', 'folego2']], cBr: ['E · Braços e abdômen', ['triceps', 'puxar', 'puxar2', 'centro2', 'obliquo', 'lado', 'folego3']],
};
// ---------- semana com academia, calistenia ou os dois ----------
// cada letra tem a versão da academia e a de casa, para a divisão seguir igual onde quer que a pessoa treine
const PARES = {
  corpo: [['corpoA', 'A'], ['corpoB', 'B'], ['corpoC', 'C']], supinf: [['supA', 'S1'], ['infA', 'I1'], ['supB', 'S2'], ['infB', 'I2']], abc: [['empurrar', 'cA'], ['puxar', 'cB'], ['pernas', 'cC']],
  abcd: [['peitoTri', 'cAT'], ['puxar', 'cB'], ['perna5', 'cL'], ['ombros', 'cO']], abcde: [['peito', 'cP'], ['costas', 'cB'], ['perna5', 'cL'], ['ombros', 'cO'], ['bracos', 'cBr']],
};
const PAR5 = [...PARES.abc, ['supB', 'S2'], ['infB', 'I2']];
export const DIVISOES = [['auto', 'Automática', 'O app escolhe pelos dias'], ['corpo', 'Corpo inteiro', 'Tudo em cada treino'], ['supinf', 'Superiores e inferiores', '2 ou mais dias'], ['abc', 'ABC', '3 ou mais dias'], ['abcd', 'ABCD', '4 ou mais dias'], ['abcde', 'ABCDE', '5 ou mais dias']];
export const LOCAIS = { a: 'Academia', c: 'Calistenia', m: 'Os dois' };
export function planejarSemana(div, locais, obj) {     // locais: 'a', 'c' ou 'm' (os dois no mesmo dia), um por dia de treino
  const n = locais.length, min = { supinf: 2, abc: 3, abcd: 4, abcde: 5 }[div] || 1;
  if (n < min) return { erro: `${DIVISOES.find(x => x[0] === div)[1]} precisa de pelo menos ${min} dias de treino. Você marcou ${n}.` };
  const circ = obj + '' === 'condicionamento' && div === 'auto', l = div !== 'auto' ? PARES[div] : n < 4 ? PARES.corpo : n === 5 ? PAR5 : n === 4 ? PARES.supinf : PARES.abc;
  return { dias: locais.map((m, i) => { const [a, c] = l[i % l.length], g = circ ? ['circ1', 'circ2'][i % 2] : a; return { m, a: g, c, nome: m === 'c' ? KD[c][0] : D[g][0] }; }) };
}
function montarMisto({ m, a, c, nome }, o) {
  if (m === 'a') return montarDia(a, o); if (m === 'c') return montarCalistenia(c, o.nivel, o.lesoes, o.minutos);
  const [x, y] = o.minutos <= 30 ? [2, 2] : o.minutos <= 45 ? [3, 3] : [4, 4], g = montarDia(a, { ...o, minutos: 0 }).ex.slice(0, x), usados = new Set(g.map(e => e.id));
  const cal = montarCalistenia(c, o.nivel, o.lesoes, 0).ex.filter(e => !usados.has(e.id)), fecha = [].concat(o.obj).includes('condicionamento') && cal.length > y;      // com condicionamento, termina no exercício de fôlego
  return { nome, ex: caber([...g, ...(fecha ? [...cal.slice(0, y - 1), cal.at(-1)] : cal.slice(0, y))], o.minutos) };
}
const KDIV = { 1: ['A'], 2: ['A', 'B'], 3: ['A', 'B', 'C'], 4: ['S1', 'I1', 'S2', 'I2'], 5: ['S1', 'I1', 'S2', 'I2', 'C'], 6: ['S1', 'I1', 'S2', 'I2', 'S3', 'I3'] };
export const NIVEIS_CAL = [['beginner', 'Iniciante', 'Flexão com joelhos no chão, agachamento e pranchas curtas'], ['intermediate', 'Intermediário', 'Para quem já faz 10 flexões completas'], ['expert', 'Avançado', 'Saltos, flexão com impulso e burpee. Para quem já faz 20 flexões completas']];
const KP = [{ s: 3, r: [8, 12], t: [20, 30], d: 60, rir: 3 }, { s: 3, r: [10, 15], t: [30, 45], d: 60, rir: 2 }, { s: 4, r: [10, 15], t: [40, 60], d: 75, rir: 2 }];
export function montarCalistenia(chave, nivel, lesoes = [], minutos = 0) {
  const n = Math.max(0, NIVEIS_CAL.findIndex(x => x[0] === nivel)), [nome, vagas] = KD[chave], p = KP[n], usados = new Set(), ex = [];
  for (const v of vagas) {
    const x = K[v][n].concat(n ? K[v].slice(0, n).reverse().flat() : []).filter(e => !lesoes.some(l => EVITA[l]?.test(e))).map(porNomeEn).find(e => e && !usados.has(e.i)); if (!x) continue;      // com dor na região, tenta a versão mais leve
    usados.add(x.i); const forte = /Plyo|Split Squat Jumps|Jump Squat|Pike|Burpees|Pistol|Star Jump|Hindu|Walkout/.test(x.e), [min, max] = x.t ? p.t : forte ? [6, 10] : p.r; ex.push({ id: x.i, series: ex.length < 4 ? p.s : 3, min, max, rir: p.rir, descanso: forte ? 90 : p.d, tecnica: 'normal', grupo: '', tempo: !!x.t, nota: '' });
  }
  return { nome, ex: caber(ex, minutos) };
}
const TODOS_EQ = null;
export const MODELOS = [
  { id: 'corpo3', nome: 'Corpo inteiro 3x', txt: '3 dias. Ótimo para começar ou para quem tem pouco tempo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'hipertrofia', nivel: 'beginner' },
  { id: 'supinf', nome: 'Superiores e inferiores', txt: '4 dias. Cada músculo 2 vezes por semana.', dias: ['supA', 'infA', 'supB', 'infB'], obj: 'hipertrofia', nivel: 'intermediate' },
  { id: 'abc', nome: 'ABC', txt: '3 a 6 dias. Empurrar, puxar e pernas.', dias: ['empurrar', 'puxar', 'pernas'], obj: 'hipertrofia', nivel: 'intermediate' },
  { id: 'abc2', nome: 'ABC duas vezes', txt: '6 dias. Volume alto, para quem já treina firme.', dias: ['empurrar', 'puxar', 'pernas', 'empurrar', 'puxar', 'pernas'], obj: 'hipertrofia', nivel: 'expert' },
  { id: 'abcd', nome: 'ABCD', txt: '4 dias. Peito e tríceps, costas e bíceps, pernas, ombros.', dias: ['peitoTri', 'puxar', 'perna5', 'ombros'], obj: 'hipertrofia', nivel: 'intermediate' },
  { id: 'abcde', nome: 'ABCDE', txt: '5 dias. Um grupo muscular por dia.', dias: ['peito', 'costas', 'perna5', 'ombros', 'bracos'], obj: 'hipertrofia', nivel: 'expert' },
  { id: 'forca', nome: 'Força 3x', txt: '3 dias. Poucas repetições e descanso longo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'forca', nivel: 'intermediate' },
  { id: 'halteres', nome: 'Em casa com halteres', txt: '3 dias. Halteres e um banco ou cadeira firme.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'hipertrofia', nivel: 'beginner', eq: ['body only', 'dumbbell', 'banco'] },
  { id: 'elastico', nome: 'Em casa com elásticos', txt: '3 dias. Só elásticos e o peso do corpo.', dias: ['corpoA', 'corpoB', 'corpoC'], obj: 'hipertrofia', nivel: 'beginner', eq: ['body only', 'bands'] },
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
// mais de um objetivo: força manda nos exercícios principais, massa nos isolados, perder gordura encurta o descanso e condicionamento fecha com fôlego
function parametros(objs) {
  if (objs.length === 1) return PARAM[objs[0]];
  const tem = o => objs.includes(o), pega = (...l) => PARAM[l.find(tem)], seca = tem('emagrecimento') || tem('condicionamento');
  const c = [...pega('forca', 'hipertrofia', 'emagrecimento', 'condicionamento').c], i = [...pega('hipertrofia', 'emagrecimento', 'condicionamento', 'forca').i];
  if (seca) { c[2] = Math.min(c[2], tem('forca') ? 150 : 90); i[2] = Math.min(i[2], 60); } return { c, i, rir: 2 };
}
export function montarDia(chave, { eq = TODOS_EQ, lesoes = [], nivel = 'intermediate', obj = 'hipertrofia', minutos = 0 }) {
  const objs = [].concat(obj), [nome, vagas] = D[chave], p = parametros(objs), usados = new Set(), ex = [], circ = objs.length === 1 && objs[0] === 'condicionamento';
  for (const v of vagas) {
    const x = escolher(v, eq, lesoes, nivel, usados); if (!x) continue; usados.add(x.i);
    const [min, max, desc, ser] = COMPOSTO.has(v) ? p.c : p.i, leve = x.q === 'body only' && !x.t;
    ex.push({ id: x.i, series: ser + (nivel === 'expert' && COMPOSTO.has(v) ? 1 : 0), min: x.t ? 30 : leve && max < 15 ? 8 : min, max: x.t ? 45 : leve && max < 15 ? 15 : max, rir: p.rir, descanso: circ ? 20 : desc, tecnica: 'normal', grupo: circ ? 'A' : '', tempo: !!x.t, nota: '' });
  }
  const curto = minutos && minutos <= 30; if (curto && objs.length > 1) ex.forEach(e => { e.descanso = Math.min(e.descanso, 90); });      // treino curto: cabe no tempo sem perder exercício
  const fim = !curto && objs.length > 1 && objs.includes('condicionamento') && escolher('folego', eq, lesoes, nivel, usados);
  if (!fim) return { nome, ex: caber(ex, minutos) };
  const f = { id: fim.i, series: 3, min: fim.t ? 30 : 10, max: fim.t ? 45 : 15, rir: 2, descanso: 30, tecnica: 'normal', grupo: '', tempo: !!fim.t, nota: '' };
  return { nome, ex: [...caber(ex, minutos && minutos - segundos(f) / 60), f] };
}
function caber(ex, minutos) {     // corta pelo tempo: primeiro séries, depois os últimos exercícios
  const total = () => ex.reduce((a, e) => a + segundos(e), 300);
  if (minutos) { while (total() > minutos * 60 && ex.some(e => e.series > 2)) { const e = [...ex].reverse().find(e => e.series > 2); e.series--; } while (total() > minutos * 60 && ex.length > 3) ex.pop(); }
  return ex;
}
export const minutosRotina = r => Math.round((r.ex.reduce((a, e) => a + (e.tecnica === 'emom' || e.tecnica === 'amrap' ? (e.minutos || 10) * 60 : segundos(e)), 0) + 300) / 60);
const DIVISAO = { 1: ['corpoA'], 2: ['corpoA', 'corpoB'], 3: ['corpoA', 'corpoB', 'corpoC'], 4: ['supA', 'infA', 'supB', 'infB'], 5: ['empurrar', 'puxar', 'pernas', 'supB', 'infB'], 6: ['empurrar', 'puxar', 'pernas', 'empurrar', 'puxar', 'pernas'] };
export function gerar(o) {       // o: {nome, dias:[chaves] | n, diasSemana?, ...}
  if (o.semana) {      // semana montada dia a dia: [{m, a, c, nome}] na ordem de diasSemana
    const mistura = new Set(o.semana.map(x => x.m)).size > 1 || o.semana[0].m === 'm', rs = {}, agenda = {};
    o.semana.forEach((x, i) => { const k = x.m + x.a + x.c; if (!rs[k]) { const r = montarMisto(x, o); if (!r.ex.length) return; rs[k] = { id: novoId(), ...r, nome: r.nome + (mistura ? { a: ' (academia)', c: ' (calistenia)', m: ' (academia + calistenia)' }[x.m] : ''), criada: hoje() }; } agenda[o.diasSemana[i]] = rs[k].id; });
    const rotinas = Object.values(rs); return { rotinas, programa: { id: novoId(), nome: o.nome, rotinas: rotinas.map(r => r.id), agenda, inicio: hoje(), semanas: 8, deload: o.nivel === 'beginner' ? 0 : 5, modelo: 'fixa', ativo: true, ...o.guardar }, cortes: lesoesTxt(o.lesoes) };
  }
  const chaves = o.calistenia ? KDIV[Math.min(6, Math.max(1, o.n))] : o.chaves || (o.obj === 'condicionamento' ? Array.from({ length: Math.min(6, o.n) }, (_, i) => i % 2 ? 'circ2' : 'circ1') : DIVISAO[Math.min(6, Math.max(1, o.n))]);
  const rotinas = [], porChave = {}, ids = [];
  for (const k of chaves) { if (!porChave[k]) { const r = { id: novoId(), ...(o.calistenia ? montarCalistenia(k, o.nivel, o.lesoes, o.minutos) : montarDia(k, o)), criada: hoje() }; if (!r.ex.length) continue; porChave[k] = r; rotinas.push(r); } ids.push(porChave[k].id); }
  const dias = o.diasSemana?.length === ids.length ? [...o.diasSemana].sort((a, b) => (a || 7) - (b || 7)) : AG[Math.min(6, ids.length)] || [], agenda = {};
  dias.forEach((d, i) => { agenda[d] = ids[i]; });
  return { rotinas, programa: { id: novoId(), nome: o.nome, rotinas: rotinas.map(r => r.id), agenda, inicio: hoje(), semanas: 8, deload: o.nivel === 'beginner' ? 0 : 5, modelo: 'fixa', ativo: true }, cortes: lesoesTxt(o.lesoes) };
}
const lesoesTxt = l => l?.length ? `Retirei exercícios que costumam incomodar: ${l.map(x => LESOES[x].toLowerCase()).join(', ')}. Isso não substitui avaliação médica ou fisioterápica.` : '';
export const conferirVagas = () => [...Object.values(V).flat(), ...Object.values(K).flat(2)].filter(n => !porNomeEn(n));
export const conferirRotina = r => r.ex.every(e => exercicio(e.id));
