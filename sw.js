// Deixa o app abrir sem internet. Ao publicar arquivos novos, mude o número da versão.
const VERSAO = 'carga-3';
const FOTOS = 'carga-fotos-1', MAX_FOTOS = 300;
const ARQUIVOS = ['./', './index.html', './estilo.css', './app.js', './conta.js', './inicio.js', './dados.js', './calculos.js', './ui.js', './comum.js', './rotas.js', './registros.js', './exercicios.js', './gerador.js', './planos.js', './sessao.js', './cardio.js', './evolucao.js', './relatorios.js', './imagem.js', './pdf.js', './alimentos.js', './dieta.js', './ia.js', './cardapio.js', './habitos.js', './lembretes.js', './marca.js', './entrada.js', './ranking.js', './config.js', './supabase.js', './zxing.js', './zxing_reader.wasm', './exercicios.json', './taco.json', './archivo.woff2', './manifest.webmanifest', './icone-180.png', './icone-192.png', './icone-512.png', './icone-mascara-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('carga-') && k !== VERSAO && k !== FOTOS) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (r.mode === 'navigate') return e.respondWith(caches.match('./index.html', { cacheName: VERSAO }).then(c => c || fetch(r)));
    if (u.pathname.endsWith('/config.js')) return e.respondWith((async () => {      // muda sem trocar a versão do app
      const c = await caches.open(VERSAO), g = await c.match('./config.js');
      const rede = fetch(r, { cache: 'no-cache' }).then(n => { if (n.ok) c.put('./config.js', n.clone()); return n.ok ? n : g || n; });
      return g ? Promise.race([rede.catch(() => g), new Promise(ok => setTimeout(() => ok(g), 2500))]) : rede;
    })());
    return e.respondWith(caches.match(r, { cacheName: VERSAO, ignoreSearch: true }).then(c => c || fetch(r)));
  }
  // fotos dos exercícios: guardadas só neste aparelho, depois de vistas
  if (u.pathname.includes('free-exercise-db') && r.destination === 'image') e.respondWith((async () => {
    const c = await caches.open(FOTOS), g = await c.match(r); if (g) return g; const n = await fetch(r);
    if (n.ok) { await c.put(r, n.clone()); const k = await c.keys(); if (k.length > MAX_FOTOS) await Promise.all(k.slice(0, k.length - MAX_FOTOS).map(x => c.delete(x))); } return n;
  })());
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { d = { texto: e.data?.text() }; } e.waitUntil(self.registration.showNotification(d.titulo || 'Iron Rats', { body: d.texto || '', tag: d.tag || 'lembrete', icon: './icone-192.png', badge: './icone-192.png', data: { rota: d.rota || 'hoje' } })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const alvo = new URL('./index.html#/' + (e.notification.data?.rota || 'sessao'), self.registration.scope).href;
  e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (l[0]) { await l[0].focus(); if (e.notification.data?.rota) l[0].navigate?.(alvo).catch(() => {}); } else await self.clients.openWindow(alvo); })()); });
