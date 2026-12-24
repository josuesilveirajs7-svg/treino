// Logo do Iron Rats: um rato com anilhas no lugar das orelhas, presas em uma barra.
import { cru } from './ui.js';
const orelha = (x, lado) => `<g class="lg-orelha ${lado}"><circle cx="${x}" cy="62" r="47" fill="#e5484f"/><circle cx="${x}" cy="62" r="35" fill="none" stroke="#a92a33" stroke-width="5"/><circle cx="${x}" cy="62" r="13" fill="#8b949c"/><circle cx="${x}" cy="62" r="5.500" fill="#14171a"/></g>`;
export const LOGO = `<g class="lg-barra"><rect x="0" y="57" width="240" height="10" rx="5" fill="#8b949c"/><rect x="8" y="46" width="9" height="32" rx="3" fill="#c3c9ce"/><rect x="223" y="46" width="9" height="32" rx="3" fill="#c3c9ce"/></g>${orelha(66, 'esq')}${orelha(174, 'dir')}
<g class="lg-cara"><g stroke="#8b949c" stroke-width="4" stroke-linecap="round"><path d="M84 146 42 138M85 156 46 162M156 146l42-8M155 156l39 6"/></g>
<path d="M120 58c26 0 47 12 52 34 4 18-5 32-16 46l-18 30c-8 13-28 13-36 0l-18-30c-11-14-20-28-16-46 5-22 26-34 52-34z" fill="#f1f3f4" stroke="#14171a" stroke-width="7" paint-order="stroke"/>
<path d="M107 172h12v17a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3zM121 172h12v17a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z" fill="#e0a100" stroke="#14171a" stroke-width="3"/>
<path d="M120 178c-10 0-17-6-19-12l-3-7c8 5 14 6 22 6s14-1 22-6l-3 7c-2 6-9 12-19 12z" fill="#f1f3f4"/>
<g class="lg-olhos" fill="#14171a"><path d="M80 98l30 13c-2 10-11 14-19 11-8-3-12-12-11-24z"/><path d="M160 98l-30 13c2 10 11 14 19 11 8-3 12-12 11-24z"/></g><circle cx="96" cy="112" r="3.500" fill="#e5484f"/><circle cx="144" cy="112" r="3.500" fill="#e5484f"/>
<path d="M104 152c0-6 7-9 16-9s16 3 16 9-9 13-16 13-16-7-16-13z" fill="#14171a"/></g>`;
export const logo = (classe = '') => cru(`<svg class="logo ${classe}" viewBox="0 0 240 200" role="img" aria-label="Iron Rats">${LOGO}</svg>`);
