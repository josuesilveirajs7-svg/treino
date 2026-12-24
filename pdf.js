// Gerador mínimo de PDF (A4, fontes padrão Helvetica, acentos do português).
const EXTRA = { '€': 128, '…': 133, '–': 150, '—': 151, '“': 147, '”': 148, '‘': 145, '’': 146, '•': 149 };
const cod = c => { const n = c.codePointAt(0); return EXTRA[c] ?? (n === 0x2212 ? 45 : n < 256 ? n : 63); };
// larguras da Helvetica (AFM), milésimos do corpo, do código 32 ao 126
const L = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const larg = c => { const b = c.normalize('NFD')[0], n = b.charCodeAt(0); return n >= 32 && n < 127 ? L[n - 32] : 556; };
export const medir = (t, s, neg) => [...t].reduce((a, c) => a + larg(c), 0) * s / 1000 * (neg ? 1.07 : 1);
const cor = c => c.match(/\w\w/g).map(x => (parseInt(x, 16) / 255).toFixed(3)).join(' ');
export class Pdf {
  constructor() { this.pg = []; this.M = 48; this.W = 595; this.H = 842; this.nova(); }
  nova() { this.c = []; this.pg.push(this.c); this.y = this.H - 56; }
  cabe(h) { if (this.y - h < 60) this.nova(); }
  txt(t, x, y, s = 10, neg = false, k = '14171a') { const e = [...String(t)].map(c => { const n = cod(c); return n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : String.fromCharCode(n); }).join(''); this.c.push(`BT ${cor(k)} rg /F${neg ? 2 : 1} ${s} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${e}) Tj ET`); }
  ret(x, y, w, h, k) { this.c.push(`${cor(k)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`); }
  corta(t, w, s, neg) { t = String(t); if (medir(t, s, neg) <= w) return t; while (t.length > 1 && medir(t + '…', s, neg) > w) t = t.slice(0, -1); return t.trimEnd() + '…'; }
  par(t, s = 10, k = '59626a') { const ps = String(t).split(/\s+/); let l = ''; const w = this.W - 2 * this.M; const sai = () => { this.cabe(s * 1.45); this.txt(l, this.M, this.y - s, s, false, k); this.y -= s * 1.45; }; for (const p of ps) { const n = l ? l + ' ' + p : p; if (medir(n, s) > w && l) { sai(); l = p; } else l = n; } if (l) sai(); this.y -= 4; }
  titulo(t, s = 14) { this.cabe(s + 60); this.y -= 14; this.txt(t, this.M, this.y - s, s, true); this.y -= s + 10; }
  numeros(l) { const w = (this.W - 2 * this.M) / 4; for (let i = 0; i < l.length; i += 4) { this.cabe(46); l.slice(i, i + 4).forEach(([v, n], j) => { this.txt(this.corta(v, w - 8, 17, true), this.M + j * w, this.y - 17, 17, true); this.txt(this.corta(n, w - 8, 9), this.M + j * w, this.y - 31, 9, false, '59626a'); }); this.y -= 46; } }
  barras(l, k = '1f6fd6') { const mx = Math.max(...l.map(x => x[1]), 1); for (const [n, v, t] of l) { this.cabe(17); this.txt(this.corta(n, 130, 10), this.M, this.y - 11, 10); this.ret(this.M + 140, this.y - 12, Math.max(1, v / mx * 290), 9, k); this.txt(t, this.M + 146 + v / mx * 290, this.y - 11, 9, false, '59626a'); this.y -= 17; } }
  tabela(cab, lin, ws) { const T = this.W - 2 * this.M, s = ws.reduce((a, b) => a + b), W = ws.map(w => w / s * T); const linha = (l, neg) => { this.cabe(18); let x = this.M; l.forEach((c, i) => { const t = this.corta(c ?? '', W[i] - 8, 9.5, neg); this.txt(t, i === l.length - 1 ? x + W[i] - medir(t, 9.5, neg) : x, this.y - 11, 9.5, neg, neg ? '59626a' : '14171a'); x += W[i]; }); this.ret(this.M, this.y - 17, T, .5, 'dde1e4'); this.y -= 18; }; linha(cab, true); lin.forEach(l => linha(l)); }
  blob(rod = '') {
    const o = [], add = s => o.push(s); const np = this.pg.length; add('<< /Type /Catalog /Pages 2 0 R >>'); add(`<< /Type /Pages /Count ${np} /Kids [${this.pg.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`);
    for (const f of ['Helvetica', 'Helvetica-Bold']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
    this.pg.forEach((c, i) => { this.c = c; this.txt(rod, this.M, 30, 8.5, false, '59626a'); this.txt(`${i + 1} de ${np}`, this.W - this.M - 30, 30, 8.5, false, '59626a'); const s = c.join('\n'); add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`); add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`); });
    let t = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const off = []; o.forEach((x, i) => { off.push(t.length); t += `${i + 1} 0 obj\n${x}\nendobj\n`; }); const ini = t.length; t += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${off.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${o.length + 1} /Root 1 0 R >>\nstartxref\n${ini}\n%%EOF`;
    return new Blob([Uint8Array.from(t, c => c.charCodeAt(0))], { type: 'application/pdf' });
  }
}
