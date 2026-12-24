// IRON RATS · Edge Function "lembretes": manda as notificações push.
// Cole este arquivo inteiro na função "lembretes" do Supabase e DESLIGUE "Verify JWT"
// (a função confere o login e o segredo por conta própria).
// As chaves de notificação são geradas aqui, uma única vez, e ficam só no servidor.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const URL_BASE = Deno.env.get('SUPABASE_URL')!;
const novas = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const adm = createClient(URL_BASE, novas.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Bytes = Uint8Array<ArrayBuffer>;
const txt = (s: string) => new TextEncoder().encode(s) as Bytes;
const b64u = (b: Uint8Array | ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) as Bytes;
const junta = (...p: Uint8Array[]) => { const r = new Uint8Array(p.reduce((a, b) => a + b.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r as Bytes; };

async function segredo(nome: string) {
  const { data, error } = await adm.from('segredos_servidor').select('valor').eq('nome', nome).maybeSingle();
  if (error) throw new Error('Rode o arquivo 2-lembretes.sql no Supabase. ' + error.message);
  return data?.valor as string | undefined;
}
async function chaves() {      // par VAPID (P-256), criado na primeira chamada
  let v = await segredo('vapid');
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    await adm.from('segredos_servidor').upsert({ nome: 'vapid', valor: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey)) }, { onConflict: 'nome', ignoreDuplicates: true });
    v = await segredo('vapid');
  }
  const jwk = JSON.parse(v!), publica = b64u(junta(new Uint8Array([4]), deB64u(jwk.x), deB64u(jwk.y)));
  return { publica, privada: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
}
async function hkdf(sal: Bytes, ikm: Bytes, info: Bytes, n: number) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8)) as Bytes;
}
// RFC 8291 (aes128gcm): só o aparelho da pessoa consegue ler a mensagem
export async function cifrar(p256dh: string, auth: string, corpo: string) {
  const deles = deB64u(p256dh), eu = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const minha = new Uint8Array(await crypto.subtle.exportKey('raw', eu.publicKey)) as Bytes;
  const pub = await crypto.subtle.importKey('raw', deles, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const comum = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, eu.privateKey, 256)) as Bytes;
  const ikm = await hkdf(deB64u(auth), comum, junta(txt('WebPush: info\0'), deles, minha), 32), sal = crypto.getRandomValues(new Uint8Array(16)) as Bytes;
  const cek = await hkdf(sal, ikm, txt('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(sal, ikm, txt('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, junta(txt(corpo), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, minha.length]), minha, c);
}
async function jwt(destino: string, privada: CryptoKey) {
  const p = b64u(txt(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64u(txt(JSON.stringify({ aud: new URL(destino).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: URL_BASE })));
  return p + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privada, txt(p)));
}
// só envia para os serviços oficiais de push dos navegadores
const SERVICOS = /^(fcm\.googleapis\.com|android\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;
type Insc = { user_id: string; endpoint: string; p256dh: string; auth: string };
type Msg = { titulo: string; texto: string; tag: string; rota: string };
async function enviar(i: Insc, m: Msg, v: { publica: string; privada: CryptoKey }) {
  try {
    const u = new URL(i.endpoint); if (u.protocol !== 'https:' || !SERVICOS.test(u.hostname)) return false;
    const r = await fetch(i.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000), body: await cifrar(i.p256dh, i.auth, JSON.stringify(m)),
      headers: { TTL: '3600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: `vapid t=${await jwt(i.endpoint, v.privada)}, k=${v.publica}` } });
    await r.body?.cancel();
    if (r.status === 404 || r.status === 410) await adm.from('inscricoes_push').delete().eq('user_id', i.user_id).eq('endpoint', i.endpoint);
    if (!r.ok) console.error('push recusado', u.hostname, r.status);
    return r.ok;
  } catch (e) { console.error('push falhou', (e as Error).message); return false; }
}
async function mandar(lista: [Insc, Msg][]) {
  const v = await chaves(); let ok = 0;
  for (let i = 0; i < lista.length; i += 25) ok += (await Promise.all(lista.slice(i, i + 25).map(([a, m]) => enviar(a, m, v)))).filter(Boolean).length;
  return ok;
}
function iguais(a: string, b: string) { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ erro: 'Use POST.' }, 405);
  try {
    const { acao } = await req.json().catch(() => ({}));
    if (acao === 'cron') {
      const s = await segredo('cron'); if (!s || !iguais(req.headers.get('x-cron-secret') || '', s)) return json({ erro: 'Não autorizado.' }, 401);
      const { data: l, error } = await adm.rpc('lembretes_vencidos'); if (error) throw error;
      if (!l.length) return json({ enviadas: 0 });
      const { data: ins, error: e2 } = await adm.from('inscricoes_push').select('user_id, endpoint, p256dh, auth').in('user_id', [...new Set(l.map((x: { user_id: string }) => x.user_id))]); if (e2) throw e2;
      const fila = l.flatMap((x: { user_id: string; id: string; texto: string; rota: string }) => ins.filter((i: Insc) => i.user_id === x.user_id).map((i: Insc) => [i, { titulo: x.texto || 'Lembrete', texto: 'Toque para abrir o app.', tag: 'l-' + x.id, rota: x.rota }]));
      return json({ enviadas: await mandar(fila) });
    }
    const { data: { user } } = await adm.auth.getUser((req.headers.get('authorization') || '').replace(/^Bearer /i, ''));
    if (!user) return json({ erro: 'Entre na sua conta de novo.' }, 401);
    if (acao === 'chave') {
      const { publica } = await chaves(); await adm.from('segredos_servidor').upsert({ nome: 'url', valor: `${URL_BASE}/functions/v1/lembretes` });
      return json({ chave: publica });
    }
    if (acao === 'teste') {
      const { data: ins, error } = await adm.from('inscricoes_push').select('user_id, endpoint, p256dh, auth').eq('user_id', user.id); if (error) throw error;
      return json({ enviadas: await mandar(ins.map((i: Insc) => [i, { titulo: 'Tudo certo', texto: 'Os lembretes vão chegar assim.', tag: 'teste', rota: 'lembretes' }])) });
    }
    return json({ erro: 'Ação desconhecida.' }, 400);
  } catch (e) { console.error(e); return json({ erro: e instanceof Error ? e.message : (e as { message?: string })?.message || 'Erro no servidor.' }, 500); }
});
