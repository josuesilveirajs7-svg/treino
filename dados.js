// Banco local (IndexedDB), fila offline e sincronização com o Firebase.
import * as F from './firebase.js';
import { reduzirFoto } from './ui.js';
export const COLECOES = ['perfil','ajustes','exercicios','exercicio_prefs','rotinas','programas','sessoes','cardios',
  'pesos','medidas','fotos','diario','alimentos','receitas','planos_alimentares','compras','agua','suplementos',
  'suplemento_tomadas','jejuns','habitos','desafios','conquistas','lembretes'];

const cfg = window.CARGA_CONFIG?.firebase || {};
export const temServidor = !!(cfg.apiKey && cfg.projectId);
export const app = temServidor ? F.initializeApp(cfg) : null;
export const auth = app && F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver });
export const nuvem = app && F.getFirestore(app);
if (auth) auth.languageCode = 'pt-BR';
if (app && cfg.emulador) { F.connectAuthEmulator(auth, `http://${cfg.emulador}:9099`, { disableWarnings: true }); F.connectFirestoreEmulator(nuvem, cfg.emulador, 8080); }   // só para testes
export { F };
const google = () => { const g = new F.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return g; };
export const entrarGoogle = () => F.signInWithPopup(auth, google());
export const temSenha = () => !auth?.currentUser || auth.currentUser.providerData.some(p => p.providerId === 'password');     // quem entrou só pelo Google não tem senha
const pasta = (u, nome) => F.collection(nuvem, 'usuarios', u, nome);
const chaveDoc = (col, id) => `${col}~${encodeURIComponent(id)}`;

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
  if (!uid || !auth?.currentUser || !navigator.onLine) return null;
  const g = await F.getDoc(F.doc(pasta(uid, 'fotos'), id));
  if (!g.exists()) return null;
  const bytes = g.data().b.toUint8Array().slice().buffer;
  await req(db.transaction('fotos', 'readwrite').objectStore('fotos').put({ bytes, tipo: 'image/jpeg' }, id));
  return new Blob([bytes], { type: 'image/jpeg' });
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
export function agendar(ms = 1500) { clearTimeout(relogio); if (uid && auth) relogio = setTimeout(() => sincronizar(), ms); }
export function sincronizar() { return emCurso ||= rodar().finally(() => { emCurso = null; }); }

const ehRede = e => !navigator.onLine || /network|unavailable|deadline|timeout|cancelled|aborted|internal/i.test(e?.code || '') || /failed to fetch|load failed|networkerror/i.test(e?.message || '');
const explicar = e => /resource-exhausted/.test(e.code) ? 'O limite gratuito do servidor acabou por hoje. Seus registros estão salvos aqui e sobem depois.'
  : /permission-denied/.test(e.code) ? 'O servidor recusou o acesso. Confira se as regras (firestore.rules) foram publicadas no Firebase.'
  : /not-found|failed-precondition/.test(e.code) ? 'O banco Firestore ainda não foi criado no Firebase.'
  : ehRede(e) ? 'Sem conexão com o servidor. Tento de novo sozinho.' : 'Erro ao sincronizar: ' + (e.message || e);

async function rodar() {
  if (!uid || !auth || !navigator.onLine) return false;
  const meuUid = uid, meuDb = db;
  await auth.authStateReady();
  if (auth.currentUser?.uid !== meuUid) { estado.precisaEntrar = true; avisar('sinc'); return false; }
  estado.precisaEntrar = false; estado.sincronizando = true; estado.erro = ''; avisar('sinc');
  try {
    await enviar(meuDb, meuUid); await enviarFotos(meuDb, meuUid);
    const mudou = await baixar(meuDb);
    if (db !== meuDb) return false;
    estado.ultima = new Date().toISOString(); await meta('ultima', estado.ultima);
    espera = 5000;
    if (mudou) avisar('dados');
    avisar('ok');
    return true;
  } catch (e) {
    if (/^auth\/(user-|invalid-user)/.test(e.code || '')) { estado.precisaEntrar = true; return false; }     // senha trocada ou conta apagada em outro lugar
    estado.erro = explicar(e);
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
      const linhas = lote.map(f => [f.id, mem[col].get(f.id)]).filter(x => x[1]);
      const mandar = ls => { const b = F.writeBatch(nuvem); for (const [id, r] of ls) b.set(F.doc(pasta(u, 'registros'), chaveDoc(col, id)), { c: col, i: id, d: JSON.stringify(r.dados), em: Date.parse(r.em), ex: r.ex, s: F.serverTimestamp() }); return b.commit(); };
      const saiu = ([id, r]) => ({ col, id, em: r.em });
      try { await mandar(linhas); await tirarDaFila(d, linhas.map(saiu)); }
      catch (e) {
        if (!/permission-denied|invalid-argument/.test(e.code)) throw e;
        await auth.currentUser.reload();        // conta excluída em outro aparelho: cai no pedido de login
        // um registro recusado não pode travar os outros
        for (const l of linhas) {
          try { await mandar([l]); await tirarDaFila(d, [saiu(l)]); }
          catch (e2) {
            if (!/permission-denied|invalid-argument/.test(e2.code)) throw e2;
            const g = await F.getDoc(F.doc(pasta(u, 'registros'), chaveDoc(col, l[0])));
            if (g.exists() && g.data().em > Date.parse(l[1].em)) await tirarDaFila(d, [saiu(l)]);   // o servidor já tem uma edição mais nova
            else estado.recusados.push(`${col}: ${e2.message}`);
          }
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
    const alvo = F.doc(pasta(u, 'fotos'), f.id);
    if (f.op === 'enviar') {
      const foto = await req(d.transaction('fotos').objectStore('fotos').get(f.id));
      if (foto) {
        let bytes = foto.bytes;                 // cada documento do Firestore aceita até 1 MB
        for (const [lado, q] of [[1280, .75], [1024, .7], [800, .6]]) { if (bytes.byteLength < 900000) break; bytes = await (await reduzirFoto(new Blob([foto.bytes], { type: foto.tipo }), lado, q)).arrayBuffer(); }
        await F.setDoc(alvo, { b: F.Bytes.fromUint8Array(new Uint8Array(bytes)), s: F.serverTimestamp() });
      }
    } else { const b = F.writeBatch(nuvem); b.delete(alvo); await b.commit(); }
    await req(d.transaction('fila_fotos', 'readwrite').objectStore('fila_fotos').delete(f.id));
  }
}
async function baixar(d) {
  const cursor = await req(d.transaction('meta').objectStore('meta').get('cursor')) || 0, reg = pasta(uid, 'registros');
  let mudou = false, ultimo = null;
  for (;;) {
    // volta 30 s para não perder gravações simultâneas de outro aparelho
    const { docs } = await F.getDocs(F.query(reg, F.orderBy('s'), F.startAfter(ultimo || F.Timestamp.fromMillis(Math.max(0, cursor - 30000))), F.limit(500)));
    if (d !== db) return false;
    if (docs.length) {
      const tx = d.transaction(['registros', 'meta', 'fila'], 'readwrite'), p = fim(tx);
      for (const x of docs) {
        const l = x.data(); if (!mem[l.c]) continue;
        const loc = mem[l.c].get(l.i); if (loc && Date.parse(loc.em) >= l.em) continue;
        const r = { dados: JSON.parse(l.d), em: new Date(l.em).toISOString(), ex: l.ex };
        mem[l.c].set(l.i, r); mudou = true;
        tx.objectStore('registros').put({ col: l.c, id: l.i, ...r });
        tx.objectStore('fila').delete([l.c, l.i]);
      }
      ultimo = docs.at(-1);
      tx.objectStore('meta').put(Math.max(cursor, ultimo.data().s.toMillis()), 'cursor');
      await p;
    }
    if (docs.length < 500) return mudou;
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
export async function excluirConta(senha) {
  if (uid && auth) {
    const eu = auth.currentUser; if (!eu || eu.uid !== uid) throw new Error('Entre na conta de novo para poder excluir.');
    // confirma quem é antes de apagar qualquer coisa
    if (temSenha()) await F.reauthenticateWithCredential(eu, F.EmailAuthProvider.credential(eu.email, senha));
    else { const g = google(); g.setCustomParameters({ login_hint: eu.email }); await F.reauthenticateWithPopup(eu, g); }
    // marca a conta como excluída: outro celular ainda aberto não consegue reenviar dados
    await F.setDoc(F.doc(nuvem, 'excluidas', uid), {}).catch(e => { if (e.code !== 'permission-denied') throw e; });     // já marcada em uma tentativa anterior
    const linha = F.doc(nuvem, 'competicao', uid), g = await F.getDoc(linha);
    if (g.exists()) { const b = F.writeBatch(nuvem); b.delete(linha); if (g.data().chave) b.delete(F.doc(nuvem, 'apelidos', g.data().chave)); await b.commit(); }
    for (const nome of ['fotos', 'registros']) for (;;) {
      const { docs } = await F.getDocs(F.query(pasta(uid, nome), F.limit(nome === 'fotos' ? 10 : 300)));
      if (!docs.length) break;
      const b = F.writeBatch(nuvem); docs.forEach(x => b.delete(x.ref)); await b.commit();
    }
    await F.deleteUser(eu);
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
