// 電子本棚の「コードで本棚をコピー」と「自動で同期」用の小さなサーバー(Cloudflare Workers)。
// 端末で暗号化したデータを預かる。暗号の鍵はコード・合言葉から端末側で作るので、ここでは中身を読めない。
// 使うもの:KV(名前空間)を変数名 SHELF でつなぐ。
//   /s/<64桁の16進数> … コードでのコピー。10分だけ預かる
//   /k/<64桁の16進数> … 自動で同期。最後に書き込んでから400日預かる。版(保存した時刻)を X-Ver で受け渡す。
//                         DELETE で消す(同期をやめて新しい合言葉ではじめ直したとき、前の合言葉の本棚を消す)
const TTL_COPY = 600; // コピー:預かる時間(秒)
const TTL_SYNC = 400 * 24 * 60 * 60; // 同期:最後の書き込みから預かる時間(秒)
const MAX = 10 * 1024 * 1024; // 1回に預かれる大きさ(10MB)
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Ver',
  'Access-Control-Expose-Headers': 'X-Ver',
  'Access-Control-Max-Age': '86400',
};

function res(body, status, extra) {
  return new Response(body, { status: status || 200, headers: Object.assign({}, CORS, extra || {}) });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return res(null, 204);
    // アドレスは /s/ か /k/ の後ろに、コード・合言葉から作った64文字の16進数。コード・合言葉そのものはサーバーに送られない
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/(s|k)\/([0-9a-f]{64})$/);
    if (!m) return res('not found', 404);
    const sync = m[1] === 'k';
    const key = (sync ? 'k:' : '') + m[2];
    if (req.method === 'PUT') {
      if ((+req.headers.get('Content-Length') || 0) > MAX) return res('too large', 413);
      const body = await req.arrayBuffer();
      if (!body.byteLength || body.byteLength > MAX) return res('bad size', 413);
      if (sync) {
        // 版は保存した時刻。時計が大きく進んだ端末(やいたずら)の版がずっと勝ち続けないよう、今より1分以上先にはしない
        const v = Math.min(Math.floor(+req.headers.get('X-Ver') || Date.now()), Date.now() + 60000);
        await env.SHELF.put(key, body, { expirationTtl: TTL_SYNC, metadata: { v } });
        return res('ok', 200, { 'X-Ver': String(v) });
      }
      await env.SHELF.put(key, body, { expirationTtl: TTL_COPY });
      return res('ok');
    }
    if (req.method === 'DELETE' && sync) {
      await env.SHELF.delete(key);
      return res('ok');
    }
    if (req.method === 'GET') {
      if (sync) {
        const r = await env.SHELF.getWithMetadata(key, 'arrayBuffer');
        if (!r || !r.value) return res('not found', 404);
        const v = String((r.metadata && r.metadata.v) || 0);
        // ?head=1 のときは版だけ返す(中身は送らない)
        if (url.searchParams.get('head')) return res('', 200, { 'X-Ver': v, 'Cache-Control': 'no-store' });
        return res(r.value, 200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Ver': v });
      }
      const v = await env.SHELF.get(key, 'arrayBuffer');
      if (!v) return res('not found', 404);
      return res(v, 200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' });
    }
    return res('method not allowed', 405);
  },
};
