// 電子本棚の「コードで本棚をコピー」用の小さなサーバー(Cloudflare Workers)。
// 端末で暗号化したデータを10分だけ預かる。暗号の鍵はコードから端末側で作るので、ここでは中身を読めない。
// 使うもの:KV(名前空間)を変数名 SHELF でつなぐ。
const TTL = 600; // 預かる時間(秒)
const MAX = 10 * 1024 * 1024; // 1回に預かれる大きさ(10MB)
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function res(body, status, extra) {
  return new Response(body, { status: status || 200, headers: Object.assign({}, CORS, extra || {}) });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return res(null, 204);
    // アドレスは /s/<コードから作った64文字の16進数>。コードそのものはサーバーに送られない
    const m = new URL(req.url).pathname.match(/^\/s\/([0-9a-f]{64})$/);
    if (!m) return res('not found', 404);
    const key = m[1];
    if (req.method === 'PUT') {
      if ((+req.headers.get('Content-Length') || 0) > MAX) return res('too large', 413);
      const body = await req.arrayBuffer();
      if (!body.byteLength || body.byteLength > MAX) return res('bad size', 413);
      await env.SHELF.put(key, body, { expirationTtl: TTL });
      return res('ok');
    }
    if (req.method === 'GET') {
      const v = await env.SHELF.get(key, 'arrayBuffer');
      if (!v) return res('not found', 404);
      return res(v, 200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' });
    }
    return res('method not allowed', 405);
  },
};
