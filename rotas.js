// Navegação por endereço (#/tela/parametro).
let desenhar = () => {};
export const definirDesenho = f => { desenhar = f; };
export const rota = () => decodeURI(location.hash.replace(/^#\/?/, '')) || 'hoje';
export function ir(r) { if (rota() === r) pintar(); else location.hash = '#/' + r; }
export const trocar = r => { history.replaceState(null, '', '#/' + r); desenhar(true); };
export const pintar = () => desenhar(false);
