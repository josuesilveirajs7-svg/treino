// Banco local (IndexedDB), fila offline e sincronização com o Supabase.
export const COLECOES = ['perfil','ajustes','exercicios','exercicio_prefs','rotinas','programas','sessoes','cardios',
  'pesos','medidas','fotos','diario','alimentos','receitas','planos_alimentares','compras','agua','suplementos',
  'suplemento_tomadas','jejuns','habitos','desafios','conquistas','lembretes'];

const cfg = window.CARGA_CONFIG || {};
export const temServidor = /^https?:\/\//.test(cfg.supabaseUrl || '') && !!cfg.supabaseKey;
export const sb = temServidor && window.supabase
  ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } })
  : null;

let db = null, uid = null;
const mem = {};                       // colecao -> Map(id -> {dados, em, ex})
const ouvintes = new Set();
export const estado = { sincronizando: false, pendentes: 0, erro: '', ultima: null, precisaEntrar: false, recusados: [] };
export const aoMudar = f => { ouvintes.add(f); return () => ouvintes.delete(f); };
const avisar = oque => ouvintes.forEach(f => f(oque));
export const usuario = () => uid;
export const novoId = () => crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

// ---------- IndexedDB ----------
const nomeBanco = u => 'carga-' + (u || 'local');
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const fim = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error || new Error('Gravação interrompida')); });
function abrirBanco(nome) {
  return new Promise((ok, no) => {
    const r = indexedDB.open(nome, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('registros', { keyPath: ['col', 'id'] });
      d.createObjectStore('fila', { keyPath: ['col', 'id'] });
      d.createObjectStore('meta');
      d.createObjectStore('fotos');
      d.createObjectStore('fila_fotos', { keyPath: 'id' });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => no(r.error);
  });
}
export async function abrir(novoUid) {
  if (db) db.close();
  uid = novoUid || null;
  db = await abrirBanco(nomeBanco(uid));
  for (const c of COLECOES) mem[c] = new Map();
  for (const r of await req(db.transaction('registros').objectStore('registros').getAll()))
    mem[r.col]?.set(r.id, { dados: r.dados, em: r.em, ex: r.ex });
  estado.ultima = await meta('ultima');
  estado.precisaEntrar = false; estado.erro = ''; estado.recusados = [];
  await contarPendentes();
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}
export const meta = (k, v) => v === undefined
  ? req(db.transaction('meta').objectStore('meta').get(k))
  : req(db.transaction('meta', 'readwrite').objectStore('meta').put(v, k));
export const apagarMeta = k => req(db.transaction('meta', 'readwrite').objectStore('meta').delete(k));

// outras abas abertas recebem a mudança na hora
const canal = 'BroadcastChannel' in window ? new BroadcastChannel('carga') : null;
const contar = ids => canal?.postMessage({ uid, itens: ids.map(i => ({ ...i, r: mem[i.col].get(i.id) })) });
if (canal) canal.onmessage = e => { if (!db || e.data.uid !== uid) return; for (const i of e.data.itens) mem[i.col]?.set(i.id, i.r); avisar('dados'); };

// ---------- leitura e escrita (sempre local primeiro) ----------
export const um = (col, id) => { const r = mem[col].get(id); return r && !r.ex ? r.dados : undefined; };
export const todos = col => { const s = []; for (const r of mem[col].values()) if (!r.ex) s.push(r.dados); return s; };
async function gravar(itens) {               // itens: [{col,id,dados,ex}]
  const agora = Date.now();
  const tx = db.transaction(['registros', 'fila'], 'readwrite'), p = fim(tx);
  for (const i of itens) {
    const ant = mem[i.col].get(i.id);
    const em = new Date(Math.max(agora, ant ? Date.parse(ant.em) + 1 : 0)).toISOString();
    const r = { dados: i.dados, em, ex: !!i.ex };
    mem[i.col].set(i.id, r);
    tx.objectStore('registros').put({ col: i.col, id: i.id, ...r });
    if (uid) tx.objectStore('fila').put({ col: i.col, id: i.id, em });
  }
  try { await p; }
  catch (e) {
    estado.erro = 'Não consegui gravar neste aparelho: ' + (e?.name === 'QuotaExceededError' ? 'armazenamento cheio.' : (e?.message || e));
    avisar('erro'); throw e;
  }
  contar(itens.map(i => ({ col: i.col, id: i.id })));
  if (uid) { await contarPendentes(); agendar(1500); }
}
export async function salvar(col, obj) {
  const dados = structuredClone(obj);
  if (!dados.id) dados.id = novoId();
  await gravar([{ col, id: dados.id, dados }]);
  return dados;
}
export const salvarVarios = (col, lista) => gravar(lista.map(o => { const d = structuredClone(o); d.id ||= novoId(); return { col, id: d.id, dados: d }; }));
export const apagar = (col, id) => gravar([{ col, id, dados: {}, ex: true }]);
export const apagarVarios = (col, ids) => gravar(ids.map(id => ({ col, id, dados: {}, ex: true })));

// ---------- fotos ----------
export async function salvarFoto(id, blob) {
  // Safari antigo perde Blobs guardados no IndexedDB: guardamos os bytes.
  const bytes = await blob.arrayBuffer();
  const tx = db.transaction(['fotos', 'fila_fotos'], 'readwrite'), p = fim(tx);
  tx.objectStore('fotos').put({ bytes, tipo: blob.type || 'image/jpeg' }, id);
  if (uid) tx.objectStore('fila_fotos').put({ id, op: 'enviar' });
  await p; if (uid) agendar(1500);
}
export async function lerFoto(id) {
  const f = await req(db.transaction('fotos').objectStore('fotos').get(id));
  if (f) return new Blob([f.bytes], { type: f.tipo });
  if (!uid || !sb || !navigator.onLine) return null;
  const { data } = await sb.storage.from('fotos').download(`${uid}/${id}.jpg`);
  if (!data) return null;
  const bytes = await data.arrayBuffer();
  await req(db.transaction('fotos', 'readwrite').objectStore('fotos').put({ bytes, tipo: 'image/jpeg' }, id));
  return data;
}
export async function apagarFoto(id) {
  const tx = db.transaction(['fotos', 'fila_fotos'], 'readwrite'), p = fim(tx);
  tx.objectStore('fotos').delete(id);
  if (uid) tx.objectStore('fila_fotos').put({ id, op: 'apagar' });
  await p; await apagar('fotos', id);
}

// ---------- sincronização ----------
async function contarPendentes() {
  const tx = db.transaction(['fila', 'fila_fotos']);
  const [a, b] = await Promise.all([req(tx.objectStore('fila').count()), req(tx.objectStore('fila_fotos').count())]);
  estado.pendentes = a + b; avisar('sinc');
}
let relogio = null, espera = 5000, emCurso = null;
export function agendar(ms = 1500) { clearTimeout(relogio); if (uid && sb) relogio = setTimeout(() => sincronizar(), ms); }
export function sincronizar() { return emCurso ||= rodar().finally(() => { emCurso = null; }); }

const ehRede = e => !navigator.onLine || /fetch|network|load failed|timeout|abort/i.test(e?.message || '') || e?.status === 0 || e?.status >= 500 || e?.status === 429;

async function rodar() {
  if (!uid || !sb || !navigator.onLine) return false;
  const meuUid = uid, meuDb = db;
  const { data: { session } = {}, error } = await sb.auth.getSession();
  if (!session || session.user.id !== meuUid) {
    if (!ehRede(error)) { estado.precisaEntrar = true; avisar('sinc'); }
    return false;
  }
  estado.precisaEntrar = false; estado.sincronizando = true; estado.erro = ''; avisar('sinc');
  try {
    await enviar(meuDb, meuUid); await enviarFotos(meuDb, meuUid);
    const mudou = await baixar(meuDb);
    if (db !== meuDb) return false;
    estado.ultima = new Date().toISOString(); await meta('ultima', estado.ultima);
    espera = 5000;
    if (mudou) avisar('dados');
    return true;
  } catch (e) {
    estado.erro = ehRede(e) ? 'Sem conexão com o servidor. Tento de novo sozinho.' : 'Erro ao sincronizar: ' + (e.message || e);
    espera = Math.min(espera * 2, 300000); agendar(espera);
    return false;
  } finally {
    estado.sincronizando = false;
    if (db === meuDb) await contarPendentes();
  }
}
async function enviar(d, u) {
  const fila = await req(d.transaction('fila').objectStore('fila').getAll());
  const porCol = {};
  for (const f of fila) (porCol[f.col] ||= []).push(f);
  estado.recusados = [];
  for (const col in porCol) {
    for (let i = 0; i < porCol[col].length; i += 100) {
      const lote = porCol[col].slice(i, i + 100);
      const linhas = [];
      for (const f of lote) {
        const r = mem[col].get(f.id);
        if (r) linhas.push({ user_id: u, id: f.id, dados: r.dados, atualizado_em: r.em, excluido: r.ex });
      }
      const mandar = async ls => { const { error, status } = await sb.from(col).upsert(ls, { onConflict: 'user_id,id' }); if (error) throw Object.assign(new Error(error.message), { status }); };
      try { await mandar(linhas); await tirarDaFila(d, linhas.map(l => ({ col, id: l.id, em: l.atualizado_em }))); }
      catch (e) {
        if (ehRede(e) || e.status === 401 || e.status === 404) throw e;
        // um registro ruim não pode travar os outros
        for (const l of linhas) {
          try { await mandar([l]); await tirarDaFila(d, [{ col, id: l.id, em: l.atualizado_em }]); }
          catch (e2) { if (ehRede(e2)) throw e2; estado.recusados.push(`${col}: ${e2.message}`); }
        }
      }
    }
  }
}
async function tirarDaFila(d, itens) {
  const tx = d.transaction('fila', 'readwrite'), s = tx.objectStore('fila'), p = fim(tx);
  for (const i of itens) {
    const g = s.get([i.col, i.id]);
    g.onsuccess = () => { if (g.result && g.result.em === i.em) s.delete([i.col, i.id]); };  // se mudou no meio, fica na fila
  }
  await p;
}
async function enviarFotos(d, u) {
  for (const f of await req(d.transaction('fila_fotos').objectStore('fila_fotos').getAll())) {
    const caminho = `${u}/${f.id}.jpg`;
    if (f.op === 'enviar') {
      const foto = await req(d.transaction('fotos').objectStore('fotos').get(f.id));
      if (foto) {
        const { error } = await sb.storage.from('fotos').upload(caminho, new Blob([foto.bytes], { type: foto.tipo }), { upsert: true, contentType: foto.tipo });
        if (error) throw error;
      }
    } else { const { error } = await sb.storage.from('fotos').remove([caminho]); if (error) throw error; }
    await req(d.transaction('fila_fotos', 'readwrite').objectStore('fila_fotos').delete(f.id));
  }
}
async function baixar(d) {
  let cursor = await req(d.transaction('meta').objectStore('meta').get('cursor'));
  let mudou = false, primeira = true;
  for (;;) {
    // na primeira página volta 30 s para não perder gravações simultâneas de outro aparelho
    const desde = !cursor ? '1970-01-01T00:00:00Z' : primeira ? new Date(Date.parse(cursor) - 30000).toISOString() : cursor;
    const { data, error, status } = await sb.rpc('novidades', { desde, limite: 500 });
    if (error) throw Object.assign(new Error(error.message), { status });
    if (d !== db) return false;
    if (data.length) {
      const tx = d.transaction(['registros', 'meta', 'fila'], 'readwrite'), p = fim(tx);
      for (const l of data) {
        if (!mem[l.tabela]) continue;
        const loc = mem[l.tabela].get(l.id), em = new Date(l.atualizado_em).toISOString();
        if (loc && Date.parse(loc.em) >= Date.parse(em)) continue;
        const r = { dados: l.dados, em, ex: l.excluido };
        mem[l.tabela].set(l.id, r); mudou = true;
        tx.objectStore('registros').put({ col: l.tabela, id: l.id, ...r });
        tx.objectStore('fila').delete([l.tabela, l.id]);
      }
      const ult = data[data.length - 1].servidor_em;
      if (!cursor || Date.parse(ult) >= Date.parse(cursor)) cursor = ult;
      tx.objectStore('meta').put(cursor, 'cursor');
      await p;
      if (primeira && data.length === 500) { cursor = ult; }
    }
    primeira = false;
    if (data.length < 500) return mudou;
  }
}

// ---------- conta ----------
export async function dadosLocaisSemConta() {
  if (indexedDB.databases) { const l = await indexedDB.databases(); if (!l.some(b => b.name === nomeBanco(null))) return 0; }
  const d = await abrirBanco(nomeBanco(null));
  const n = await req(d.transaction('registros').objectStore('registros').count()); d.close(); return n;
}
export async function trazerDadosLocais() {     // copia o uso "sem conta" para a conta atual
  const d = await abrirBanco(nomeBanco(null));
  const regs = (await req(d.transaction('registros').objectStore('registros').getAll())).filter(r => !r.ex);
  const tx = d.transaction('fotos'), chaves = await req(tx.objectStore('fotos').getAllKeys());
  const fotos = []; for (const k of chaves) fotos.push([k, await req(d.transaction('fotos').objectStore('fotos').get(k))]);
  d.close();
  await gravar(regs.filter(r => !um(r.col, r.id)).map(r => ({ col: r.col, id: r.id, dados: r.dados })));
  for (const [k, f] of fotos) await salvarFoto(k, new Blob([f.bytes], { type: f.tipo }));
  await apagarBancoLocal(null);
}
export function apagarBancoLocal(u = uid) {
  if (u === uid && db) { db.close(); db = null; }
  return new Promise((ok, no) => { const r = indexedDB.deleteDatabase(nomeBanco(u)); r.onsuccess = () => ok(); r.onerror = () => no(r.error); r.onblocked = () => ok(); });
}
export async function excluirConta() {
  if (uid && sb) {
    for (;;) {                                  // apaga as fotos do servidor primeiro
      const { data, error } = await sb.storage.from('fotos').list(uid, { limit: 100 });
      if (error) throw error;
      if (!data.length) break;
      const { error: e2 } = await sb.storage.from('fotos').remove(data.map(f => `${uid}/${f.name}`));
      if (e2) throw e2;
    }
    const { error } = await sb.rpc('excluir_minha_conta');
    if (error) throw error;
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  }
  await apagarBancoLocal();
}
export function copiaCompleta() {
  const s = { app: 'Iron Rats', versao: 1, exportado_em: new Date().toISOString(), dados: {} };
  for (const c of COLECOES) s.dados[c] = todos(c);
  return s;
}
export async function restaurarCopia(o) {
  if (!['Iron Rats', 'Gym Rats'].includes(o?.app) || !o.dados) throw new Error('Este arquivo não é uma cópia do Iron Rats.');
  const itens = [];
  for (const c of COLECOES) for (const d of o.dados[c] || []) if (d && typeof d.id === 'string') itens.push({ col: c, id: d.id, dados: d });
  await gravar(itens); return itens.length;
}
addEventListener('online', () => { espera = 5000; agendar(300); avisar('sinc'); });
addEventListener('offline', () => avisar('sinc'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') agendar(500); });
setInterval(() => { if (document.visibilityState === 'visible') agendar(0); }, 300000);
