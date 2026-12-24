// Contas do app. Funções puras: sem tela, sem banco. Cada fórmula é citada para poder ser conferida.
export const arred = (v, p = 1) => Math.round(v / p) * p;
const dia = 86400000;

export function idade(nasc, hoje = new Date()) {
  if (!nasc) return null;
  const [a, m, d] = nasc.split('-').map(Number);
  let i = hoje.getFullYear() - a;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) i--;
  return i;
}
export const imc = (kg, cm) => kg / (cm / 100) ** 2;

// ---------- calorias ----------
export const ATIVIDADE = {
  sed: ['Sedentário', 'Trabalho sentado e pouca caminhada', 1.2],
  leve: ['Levemente ativo', 'Treino 1 a 3 dias por semana', 1.375],
  mod: ['Moderadamente ativo', 'Treino 3 a 5 dias por semana', 1.55],
  alto: ['Muito ativo', 'Treino 6 a 7 dias por semana', 1.725],
  ext: ['Extremamente ativo', 'Trabalho físico pesado e treino diário', 1.9],
};
export function tmb({ sexo, peso, altura, anos, gordura }) {
  if (gordura >= 5 && gordura <= 60) {
    const magra = peso * (1 - gordura / 100);
    return { valor: 370 + 21.6 * magra, nome: 'Katch-McArdle', conta: `370 + 21,6 × ${f1(magra)} kg de massa magra` };
  }
  const v = 10 * peso + 6.25 * altura - 5 * anos + (sexo === 'm' ? 5 : -161);
  return { valor: v, nome: 'Mifflin-St Jeor', conta: `10 × ${f1(peso)} kg + 6,25 × ${f1(altura)} cm − 5 × ${anos} anos ${sexo === 'm' ? '+ 5' : '− 161'}` };
}
const f1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
export const OBJETIVOS = {
  hipertrofia: { nome: 'Ganhar massa', ajuste: 0.08, prot: 1.8, gord: 0.9 },
  emagrecimento: { nome: 'Perder gordura', ajuste: -0.15, prot: 2.0, gord: 0.8 },
  forca: { nome: 'Ganhar força', ajuste: 0.05, prot: 1.8, gord: 0.9 },
  condicionamento: { nome: 'Condicionamento', ajuste: 0, prot: 1.6, gord: 0.9 },
};
// Limites de segurança: piso de calorias e tamanho máximo do déficit.
export const pisoCalorias = sexo => sexo === 'm' ? 1500 : 1200;
export const DEFICIT_MAX = 0.20;
export function semDeficit(p, peso) {
  const a = idade(p.nascimento);
  if (a !== null && a < 18) return 'Menores de 18 anos não devem fazer dieta restritiva por conta própria. O app não aplica déficit: procure um nutricionista ou pediatra.';
  if (p.cuidado) return 'Você pediu metas sem restrição. O app não aplica déficit nem jejum.';
  if (peso && p.altura && imc(peso, p.altura) < 18.5) return 'Seu IMC está abaixo de 18,5. O app não aplica déficit: procure um profissional de saúde.';
  return '';
}
export function calcularMetas(p, peso, gastoReal) {
  const anos = idade(p.nascimento);
  const b = tmb({ sexo: p.sexo, peso, altura: p.altura, anos, gordura: p.gordura });
  const fator = ATIVIDADE[p.atividade][2];
  const gasto = gastoReal || b.valor * fator;
  const o = OBJETIVOS[p.objetivo], trava = semDeficit(p, peso);
  let ajuste = p.ajuste ?? o.ajuste;
  const avisos = [];
  if (trava && ajuste < 0) { ajuste = 0; avisos.push(trava); }
  if (ajuste < -DEFICIT_MAX) { ajuste = -DEFICIT_MAX; avisos.push('O déficit foi limitado a 20% do seu gasto.'); }
  let kcal = gasto * (1 + ajuste);
  const piso = Math.max(pisoCalorias(p.sexo), ajuste < 0 ? Math.min(b.valor, gasto) : 0);
  if (kcal < piso) { kcal = piso; avisos.push(`A meta foi elevada a ${Math.round(piso)} kcal, o mínimo que o app sugere para você.`); }
  kcal = arred(kcal, 10);
  // proteína pelo peso; com IMC alto usa o peso equivalente a IMC 27 para não exagerar
  const ref = Math.min(peso, 27 * (p.altura / 100) ** 2);
  let prot = arred(o.prot * ref, 5), gord = arred(Math.max(o.gord * ref, kcal * 0.2 / 9), 5);
  let carb = arred((kcal - prot * 4 - gord * 9) / 4, 5);
  if (carb < 50) { gord = arred(kcal * 0.25 / 9, 5); carb = Math.max(0, arred((kcal - prot * 4 - gord * 9) / 4, 5)); }
  return { kcal, p: prot, c: carb, g: gord, fibra: arred(Math.max(25, kcal / 1000 * 14), 1), sodio: 2000, agua: arred(peso * 35, 100),
    base: { tmb: b, fator, gasto: Math.round(gasto), ajuste, ref: arred(ref, .1), prot: o.prot, gord: o.gord, real: !!gastoReal }, avisos };
}
export function avisosMeta(kcal, p, peso) {   // alerta quando a meta manual é baixa
  const a = [];
  if (!kcal) return a;
  const b = peso && p.altura && p.nascimento ? tmb({ sexo: p.sexo, peso, altura: p.altura, anos: idade(p.nascimento), gordura: p.gordura }).valor : 0;
  if (kcal < pisoCalorias(p.sexo)) a.push(`${kcal} kcal é muito pouco. Abaixo de ${pisoCalorias(p.sexo)} kcal só com acompanhamento de médico ou nutricionista.`);
  else if (b && kcal < b * 0.95) a.push(`Essa meta fica abaixo da sua taxa metabólica basal (${Math.round(b)} kcal). Converse com um nutricionista antes de seguir.`);
  const t = semDeficit(p, peso);
  if (t && b && kcal < b * ATIVIDADE[p.atividade][2] * 0.97) a.push(t);
  return a;
}
// ---------- peso: média móvel exponencial (alfa 0,1 por dia, como no "Hacker's Diet") ----------
export function tendencia(pesos) {            // [{data,kg}] ordenado
  let t = null, ant = null;
  return pesos.map(p => {
    const d = Date.parse(p.data);
    if (t === null) t = p.kg; else t += (1 - 0.9 ** Math.max(1, (d - ant) / dia)) * (p.kg - t);
    ant = d; return { data: p.data, kg: p.kg, t };
  });
}
export function inclinacao(pts) {             // regressão linear: kg por dia
  const n = pts.length; if (n < 2) return 0;
  const x0 = Date.parse(pts[0].data), xs = pts.map(p => (Date.parse(p.data) - x0) / dia), ys = pts.map(p => p.kg);
  const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let a = 0, b = 0; for (let i = 0; i < n; i++) { a += (xs[i] - mx) * (ys[i] - my); b += (xs[i] - mx) ** 2; }
  return b ? a / b : 0;
}
// Gasto real = calorias médias − variação de peso × 7.700 kcal/kg ÷ dias
export function gastoAdaptativo({ pesos, consumo, estimado }) {   // pesos/consumo dos últimos 28 dias; consumo: [{data,kcal}]
  const dias = consumo.filter(c => c.kcal >= 500);
  const vao = pesos.length > 1 ? (Date.parse(pesos.at(-1).data) - Date.parse(pesos[0].data)) / dia : 0;
  const faltaDias = Math.max(0, 10 - dias.length), faltaPesos = Math.max(0, 5 - pesos.length), faltaVao = Math.max(0, 14 - vao);
  if (faltaDias || faltaPesos || faltaVao) return { pronto: false, faltaDias, faltaPesos, faltaVao: Math.ceil(faltaVao) };
  const media = dias.reduce((a, c) => a + c.kcal, 0) / dias.length, kgDia = inclinacao(pesos);
  const bruto = media - kgDia * 7700;
  // mistura com a estimativa conforme há mais dados e limita variações irreais
  const conf = Math.min(1, dias.length / 21);
  const v = Math.min(estimado * 1.35, Math.max(estimado * 0.7, conf * bruto + (1 - conf) * estimado));
  return { pronto: true, gasto: Math.round(v), media: Math.round(media), kgSemana: kgDia * 7, dias: dias.length, pesagens: pesos.length, conf, bruto: Math.round(bruto) };
}

// ---------- força ----------
// 1RM estimado: Epley, carga × (1 + repetições ÷ 30). Repetições em reserva contam como possíveis.
export function umRM(kg, reps, rir = 0) {
  if (!(kg > 0) || !(reps > 0)) return 0;
  const r = reps + (rir > 0 ? rir : 0);
  return r <= 1 ? kg : kg * (1 + r / 30);
}
export const cargaPara = (rm, reps) => reps <= 1 ? rm : rm / (1 + reps / 30);
export const contaSerie = s => s.ok && s.t !== 'A';
export const volume = s => contaSerie(s) ? (s.kg || 0) * (s.reps || 0) : 0;
export function anilhas(total, barra, disponiveis) {   // disponiveis: [{kg, pares}]
  let lado = (total - barra) / 2; const r = [];
  if (lado < 0) return { lista: [], sobra: total - barra, montado: barra };
  for (const a of [...disponiveis].sort((x, y) => y.kg - x.kg)) {
    let n = Math.min(a.pares, Math.floor((lado + 1e-9) / a.kg));
    if (n > 0) { r.push({ kg: a.kg, n }); lado -= n * a.kg; }
  }
  lado = Math.round(lado * 1000) / 1000;
  return { lista: r, sobra: lado * 2, montado: total - lado * 2 };
}
export function aquecimento(carga, barra = 20, passo = 2.5) {
  if (!(carga > 0)) return [];
  const e = [[0, 10], [.5, 8], [.7, 5], [.85, 2]], r = [];
  for (const [p, reps] of e) {
    const kg = p === 0 ? barra : Math.max(barra, arred(carga * p, passo));
    if (kg >= carga || (r.length && kg <= r.at(-1).kg)) continue;
    r.push({ kg, reps });
  }
  return r;
}
// Progressão dupla: primeiro sobe repetições dentro da faixa, depois sobe a carga.
export function sugerir({ anterior, penultimo, min, max, rir = 2, passo = 2.5, tempo = false, multCarga = 1 }) {
  const s = (anterior || []).filter(x => contaSerie(x) && x.t !== 'D' && x.t !== 'P');
  if (!s.length) return null;
  if (tempo) { const m = Math.max(...s.map(x => x.seg || 0)); return m ? { seg: m + 5, motivo: `Última vez: ${m} s. Tente 5 s a mais.`, tipo: 'sobe' } : null; }
  const kg = Math.max(...s.map(x => x.kg || 0)), doTopo = s.filter(x => (x.kg || 0) === kg);
  const menor = Math.min(...doTopo.map(x => x.reps || 0));
  const rirs = doTopo.map(x => x.rir).filter(x => x !== null && x !== undefined && x !== '');
  const folga = rirs.length ? Math.min(...rirs) : null;
  const ajuste = (c) => multCarga === 1 ? c : arred(c * multCarga, passo);
  if (multCarga < 1) return { kg: ajuste(kg), reps: min, motivo: 'Semana leve: menos carga para recuperar.', tipo: 'leve' };
  if (menor >= max && kg && doTopo.length < s.length / 2)
    return { kg, reps: min, motivo: `Só ${doTopo.length === 1 ? 'uma série' : doTopo.length + ' séries'} com ${f2(kg)} kg. Faça todas com essa carga antes de subir.`, tipo: 'mantem' };
  if (menor >= max && (folga === null || folga >= Math.max(0, rir - 1))) {
    if (!kg) return { kg: 0, reps: max + 1, motivo: 'Você chegou ao topo da faixa. Some uma repetição ou use carga.', tipo: 'sobe' };
    return { kg: kg + passo, reps: min, motivo: `Você chegou a ${max} repetições com ${f2(kg)} kg. Suba para ${f2(kg + passo)} kg.`, tipo: 'sobe' };
  }
  if (menor < min && kg) {
    const p = (penultimo || []).filter(x => contaSerie(x) && x.t !== 'D' && x.t !== 'P' && (x.kg || 0) >= kg);
    if (p.length && Math.min(...p.map(x => x.reps || 0)) < min) {
      const n = Math.max(0, Math.min(kg - passo, arred(kg * .9, passo)));
      return { kg: n, reps: max, motivo: `Duas sessões abaixo de ${min} repetições. Volte para ${f2(n)} kg e reconstrua.`, tipo: 'desce' };
    }
    return { kg, reps: min, motivo: `Repita ${f2(kg)} kg e busque ${min} repetições.`, tipo: 'mantem' };
  }
  return { kg, reps: Math.min(max, menor + 1), motivo: kg ? `Mantenha ${f2(kg)} kg e busque ${Math.min(max, menor + 1)} repetições.` : `Busque ${Math.min(max, menor + 1)} repetições.`, tipo: 'mantem' };
}
export const f2 = v => String(Math.round(v * 100) / 100).replace('.', ',');

// ---------- periodização ----------
export const PERIODIZACAO = {
  fixa: ['Progressão dupla', 'Sobe repetições e depois carga. Boa para a maioria.'],
  linear: ['Linear', 'A cada bloco de semanas, menos repetições e mais carga.'],
  ondulatoria: ['Ondulatória', 'Alterna semanas de volume, médias e pesadas.'],
};
export function semanaDoPrograma(p, data) {
  const ini = Date.parse(segunda(p.inicio)), d = Date.parse(segunda(data));
  const n = Math.max(1, Math.round((d - ini) / (7 * dia)) + 1), tot = p.semanas || 0;
  const dl = p.deload || 0, leve = dl > 0 && n % dl === 0;
  let dReps = 0, dRir = 0, rot = '';
  if (leve) rot = 'Semana leve (deload)';
  else if (p.modelo === 'linear') {
    const f = Math.min(1, (n - 1) / Math.max(1, (tot || 9) - 1));
    dReps = f < .34 ? 2 : f < .67 ? 0 : -3; dRir = f < .34 ? 1 : f < .67 ? 0 : -1;
    rot = f < .34 ? 'Bloco de volume' : f < .67 ? 'Bloco intermediário' : 'Bloco pesado';
  } else if (p.modelo === 'ondulatoria') {
    const k = (n - 1) % 3; dReps = [2, 0, -3][k]; rot = ['Semana de volume', 'Semana média', 'Semana pesada'][k];
  }
  return { n, total: tot, leve, dReps, dRir, rot, multCarga: leve ? .85 : 1, multSeries: leve ? .6 : 1, acabou: tot > 0 && n > tot };
}
export function aplicarSemana(ex, s) {
  if (!s) return { ...ex };
  const min = Math.max(1, ex.min + s.dReps), max = Math.max(min + 1, ex.max + s.dReps);
  return { ...ex, min, max, rir: s.leve ? 4 : Math.max(0, (ex.rir ?? 2) + s.dRir), series: Math.max(1, Math.round(ex.series * s.multSeries)) };
}
export function segunda(iso) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }

// ---------- cardio ----------
export function haversine(a, b) {
  const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export const MET = { corrida: 9.8, caminhada: 3.8, bike: 7.5, eliptico: 5, remo: 7, natacao: 6, outro: 5 };
export function kcalCardio(tipo, min, kg, km) {
  if (km > 0 && min > 0 && (tipo === 'corrida' || tipo === 'caminhada')) {  // equações do ACSM, terreno plano
    const v = km * 1000 / min, vo2 = tipo === 'corrida' && v > 100 ? .2 * v + 3.5 : .1 * v + 3.5;
    return Math.round(vo2 / 3.5 * 3.5 * kg / 200 * min);
  }
  return Math.round((MET[tipo] || 5) * 3.5 * kg / 200 * min);
}

// ---------- dieta ----------
export const NUTRI = ['kcal','p','c','g','fibra','sodio','satur','calcio','ferro','magnesio','potassio','zinco','vitc','vita'];
export function porcao(n100, gramas) { const r = {}; for (const k of NUTRI) r[k] = n100[k] == null ? null : n100[k] * gramas / 100; return r; }
export function somar(lista) {
  const r = {}; for (const k of NUTRI) { let s = null; for (const n of lista) if (n?.[k] != null) s = (s || 0) + n[k]; r[k] = s; } return r;
}
// Ajusta as gramas de cada item para o total chegar perto da meta (descida por coordenadas com limites).
export function ajustarPorcoes(itens, meta) {     // itens: [{n:{por 100 g}, g, min, max, fixo}]
  const W = { kcal: 1 / meta.kcal, p: 1.4 / meta.p, c: .8 / meta.c, g: .8 / meta.g }, ks = Object.keys(W);
  const x = itens.map(i => i.g);
  const tot = k => itens.reduce((a, i, j) => a + (i.n[k] || 0) * x[j] / 100, 0);
  for (let v = 0; v < 200; v++) itens.forEach((i, j) => {
    if (i.fixo) return; let a = 0, b = 0;
    for (const k of ks) { const c = (i.n[k] || 0) / 100 * W[k], e = (meta[k] - tot(k)) * W[k] + c * x[j]; a += c * e; b += c * c; }
    const reg = 1e-7; const novo = (a + reg * i.g) / (b + reg);
    x[j] = Math.min(i.max, Math.max(i.min, novo));
  });
  return x.map(g => arred(g, 5));
}
// ---------- sequência ----------
export function sequenciaSemanas(datas, meta, hoje) {    // semanas seguidas batendo a meta de treinos
  const c = {}; for (const d of new Set(datas)) { const s = segunda(d); c[s] = (c[s] || 0) + 1; }
  let s = segunda(hoje), n = 0; const volta = x => { const d = new Date(x + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); };
  if ((c[s] || 0) >= meta) n++; s = volta(s);
  while ((c[s] || 0) >= meta) { n++; s = volta(s); }
  return n;
}
export function sequenciaDias(datas, hoje) {
  const c = new Set(datas); const ant = x => { const d = new Date(x + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  let d = c.has(hoje) ? hoje : ant(hoje), n = 0; while (c.has(d)) { n++; d = ant(d); } return n;
}
