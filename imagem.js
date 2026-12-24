// Imagem do treino para compartilhar (1080 × 1350), desenhada no próprio aparelho.
import { entregar, fmt, duracao, dataLonga, plural } from './ui.js';
import { volumeSessao, seriesSessao, recordesDaSessao, resumoSeries, treinosNaSemana } from './registros.js';
import { exercicio } from './comum.js';
import { metaSemanal } from './planos.js';
export async function desenharTreino(s) {
  await document.fonts?.load('700 80px Archivo').catch(() => {}); const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), T = (t, x, y, f, cor = '#f3f5f6', max = 920, al = 'left') => { g.font = f; g.fillStyle = cor; g.textAlign = al; let u = t; while (g.measureText(u).width > max && u.length > 4) u = u.slice(0, -2).trimEnd() + '…'; if (u !== t) u = u.replace(/…+$/, '…'); g.fillText(u, x, y); };
  const F = (p, t) => `${p} ${t}px Archivo, sans-serif`; g.fillStyle = '#14171a'; g.fillRect(0, 0, 1080, 1350);
  // barra carregada com os treinos da semana
  const n = Math.max(1, treinosNaSemana(s.data)), cores = ['#d8343c', '#1f6fd6', '#e0a100', '#0b8a4b', '#f3f5f6', '#d8343c', '#1f6fd6']; g.fillStyle = '#8d969e'; g.fillRect(80, 173, 920, 14); g.fillRect(392, 158, 14, 44); g.fillRect(674, 158, 14, 44);
  for (let i = 0; i < n; i++) { const a = 200 - i * 14, x = 386 - (i + 1) * 40; g.fillStyle = cores[i % 7]; for (const px of [x, 1080 - x - 34]) { g.beginPath(); g.roundRect(px, 180 - a / 2, 34, a, 8); g.fill(); } }
  T(s.nome, 80, 380, F(800, 72)); T(dataLonga(s.data), 80, 432, F(500, 34), '#9aa4ad'); const v = volumeSessao(s), N = [[duracao(s.duracao), 'duração'], [String(seriesSessao(s)), 'séries'], v ? [fmt(v, 0) + ' kg', 'volume'] : null].filter(Boolean); N.forEach(([a, b], i) => { const x = 80 + i * 310; T(a, x, 540, F(700, 60), '#f3f5f6', 290); T(b, x, 582, F(500, 30), '#9aa4ad', 290); });
  let y = 670; const pr = recordesDaSessao(s), ex = s.ex.slice(0, pr.length ? 5 : 7); for (const e of ex) { T(exercicio(e.id)?.n || e.nome, 80, y, F(700, 38)); T(resumoSeries(e.series), 80, y + 44, F(500, 30), '#9aa4ad'); y += 98; } if (s.ex.length > ex.length) { T(`e mais ${plural(s.ex.length - ex.length, 'exercício', 'exercícios')}`, 80, y, F(500, 30), '#9aa4ad'); y += 50; }
  if (pr.length) { g.fillStyle = '#e0a100'; g.beginPath(); g.roundRect(80, 1150, 920, 88, 14); g.fill(); T(pr.length === 1 ? `Recorde: ${pr[0].nome}, ${pr[0].v}` : `${pr.length} recordes neste treino`, 112, 1207, F(700, 38), '#14171a', 860); }
  T('Iron Rats', 80, 1300, F(800, 38)); T(`${n} de ${metaSemanal()} na semana`, 1000, 1300, F(500, 32), '#9aa4ad', 500, 'right'); return new Promise(ok => c.toBlob(ok, 'image/png'));
}
export const compartilharTreino = async s => entregar(await desenharTreino(s), `treino-${s.data}.png`, s.nome);
