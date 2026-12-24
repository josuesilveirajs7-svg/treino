// Tela de entrada: logo, o que o app faz e os caminhos para começar.
import { h, cru, reg } from './ui.js';
import { temServidor } from './dados.js';
import { definirModo } from './conta.js';
import { logo } from './marca.js';
import { rodape } from './comum.js';
import { ir, pintar, rota } from './rotas.js';

let passou = false;
export const passouEntrada = () => passou;
const D = {      // desenhos sem números: mostram a ideia, não dados inventados
  treino: '<rect x="4" y="38" width="112" height="5" rx="2" fill="#8b949c"/><rect x="24" y="8" width="12" height="65" rx="3" fill="var(--a25)"/><rect x="10" y="16" width="11" height="49" rx="3" fill="var(--a20)"/><rect x="84" y="8" width="12" height="65" rx="3" fill="var(--a25)"/><rect x="99" y="16" width="11" height="49" rx="3" fill="var(--a20)"/>',
  dieta: '<g fill="none" stroke-width="13"><circle cx="60" cy="40" r="28" stroke="var(--a25)" stroke-dasharray="54 122"/><circle cx="60" cy="40" r="28" stroke="var(--a20)" stroke-dasharray="76 100" stroke-dashoffset="-58"/><circle cx="60" cy="40" r="28" stroke="var(--a15)" stroke-dasharray="34 142" stroke-dashoffset="-138"/></g>',
  ranking: '<rect x="8" y="42" width="32" height="34" rx="4" fill="#8b949c"/><rect x="44" y="24" width="32" height="52" rx="4" fill="var(--a15)"/><rect x="80" y="52" width="32" height="24" rx="4" fill="var(--a25)"/><g fill="#f1f3f4"><circle cx="24" cy="31" r="8"/><circle cx="60" cy="13" r="8"/><circle cx="96" cy="41" r="8"/></g>',
  evolucao: '<path d="M6 74h108" stroke="#5d666e" stroke-width="3"/><path d="M8 62l24-10 20 6 24-26 34-20" fill="none" stroke="var(--a10)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="110" cy="12" r="8" fill="var(--a10)"/>',
};
const linha = (d, t, p) => h`<li><svg viewBox="0 0 120 80" aria-hidden="true">${cru(D[d])}</svg><div><h3>${t}</h3><p>${p}</p></div></li>`;
const G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
export const comGoogle = () => temServidor && !!window.CARGA_CONFIG?.google;
export const botaoGoogle = () => !comGoogle() ? '' : h`<button class="bt claro largo google" type="button" data-a="google">${cru(G)} Continuar com o Google</button>`;
const botoes = () => temServidor
  ? h`${botaoGoogle()}<button class="bt largo" type="button" data-a="entrada" data-v="criar">Criar conta</button><button class="bt claro largo" type="button" data-a="entrada" data-v="entrar">Já tenho conta</button><button class="bt vazado largo" type="button" data-a="semConta">Usar sem conta neste aparelho</button>`
  : h`<button class="bt largo" type="button" data-a="entrada" data-v="local">Entrar no app</button><p class="nota centro">Os dados ficam só neste aparelho.</p>`;
export const telaCapa = () => ({ titulo: '', fora: true, noite: true, html: h`<div class="entrada"><section class="ent-1">
    <div class="ent-marca">${logo('viva')}<h1 aria-label="Iron Rats"><span>IRON</span><span>RATS</span></h1><p>Quem falta, fica para trás.</p></div><div class="ent-botoes">${botoes()}</div></section>
  <section class="ent-2"><h2>O que tem aqui dentro</h2><ul>
    ${linha('treino', 'Treino', 'Monte sua ficha, anote cada série e saiba quanto levantou da última vez.')}
    ${temServidor ? linha('ranking', 'Competição', 'Um ranking com quem usa o app: quem falta menos e quem treina mais.') : ''}
    ${linha('dieta', 'Dieta', 'Calorias e macros com comida brasileira e leitor de código de barras.')}
    ${linha('evolucao', 'Evolução', 'Recordes, medidas e gráficos do seu progresso, mesmo sem internet.')}
  </ul><div class="ent-botoes">${botoes()}</div>${rodape()}</section></div>` });
reg({
  entrada: ({ v }) => { passou = true; if (v !== 'local') definirModo(v); if (v !== 'local' && rota() !== 'entrar') ir('entrar'); else pintar(); scrollTo(0, 0); },
  voltarEntrada: () => { passou = false; pintar(); scrollTo(0, 0); },
});
export const pularEntrada = () => { passou = true; };
