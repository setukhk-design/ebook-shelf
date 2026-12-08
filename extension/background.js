// 電子本棚 更新:各サービスの購入済み一覧ページを最小化したウィンドウで開き、
// そのページの中で(取り込み用ボタンと同じ方法で)購入済みの本の一覧を取得して返す。
// ログイン状態は Chrome のものをそのまま使う。パスワードは扱わない。

// 開くページと、ログイン済みならそのページにいるはず、の判定
const SITES = {
  kindle: { url: 'https://www.amazon.co.jp/hz/mycd/digital-console/contentlist/booksPurchases/dateDsc/', ok: (u) => u.startsWith('https://www.amazon.co.jp/hz/mycd/') },
  kobo: { url: 'https://books.rakuten.co.jp/e-book/kobo/library/#ebs-update', ok: (u) => u.startsWith('https://books.rakuten.co.jp/e-book/kobo/library') },
  dmm: { url: 'https://book.dmm.com/shelf/', ok: (u) => u.startsWith('https://book.dmm.com/shelf') },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || msg.type !== 'ebs-update') return;
  const stores = (Array.isArray(msg.stores) ? msg.stores : []).filter((s) => SITES[s]);
  updateAll(stores).then(send, () => send({}));
  return true; // 非同期で返す
});

// ページの読み込みが終わるまで待つ
async function waitLoad(tabId) {
  const t0 = Date.now();
  await sleep(800);
  while (Date.now() - t0 < 45000) {
    const t = await chrome.tabs.get(tabId);
    if (t.status === 'complete') return t;
    await sleep(300);
  }
  throw new Error('timeout');
}

async function updateAll(stores) {
  const res = {};
  let win = null;
  try {
    for (const s of stores) {
      try {
        let tabId;
        if (!win) {
          win = await chrome.windows.create({ url: SITES[s].url, focused: false, state: 'minimized' });
          tabId = win.tabs[0].id;
        } else {
          tabId = win.tabs[0].id;
          await chrome.tabs.update(tabId, { url: SITES[s].url });
        }
        const tab = await waitLoad(tabId);
        // ログイン画面などに移動していたら、ログインが必要
        if (!SITES[s].ok(tab.url || '')) { res[s] = { ok: false, err: 'login', items: [] }; continue; }
        await sleep(1000); // ページ側の準備を少し待つ
        const [r] = await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func: grab, args: [s] });
        res[s] = (r && r.result) || { ok: false, err: 'fail', items: [] };
      } catch (e) {
        res[s] = { ok: false, err: 'fail', items: [] };
      }
    }
  } finally {
    if (win) { try { await chrome.windows.remove(win.id); } catch (e) { /* すでに閉じている */ } }
  }
  return res;
}

// 各サービスのページの中で実行する関数(取り込み用ボタンと同じ処理)。
// ページに注入して動かすため、この関数の外の変数は使えない。
async function grab(s) {
  const o = [];
  const de = (x) => { const e = document.createElement('textarea'); e.innerHTML = x || ''; return e.value; };
  const au = (x) => Array.isArray(x)
    ? x.map((y) => (typeof y === 'string' ? y : (y && (y.name || y.contributorName)) || '')).filter(Boolean).join(', ')
    : (typeof x === 'string' ? x : '');
  const im = (x) => {
    if (typeof x === 'string') return /^https:\/\//.test(x) ? x : '';
    if (x && typeof x === 'object') { for (const k in x) { const v = im(x[k]); if (v) return v; } }
    return '';
  };
  const tt = (x) => de(x).replace(/\s+/g, ' ').trim().replace(/\s*\((Japanese|English) Edition\)$/, '');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (r) => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
  try {
    if (s === 'kindle') {
      // コンテンツと端末の管理:購入した本を25冊ずつ
      if (!window.csrfToken) return { ok: false, err: 'login', items: o };
      let n = 0;
      for (let i = 0; i < 400; i++) {
        const q = { contentType: 'Ebook', contentCategoryReference: 'booksPurchases', itemStatusList: ['Active'], originTypes: ['Purchase', 'Pottermore'], fetchCriteria: { sortOrder: 'DESCENDING', sortIndex: 'DATE', startIndex: n, batchSize: 25 }, surfaceType: window.surfaceType || 'Desktop' };
        const d = await fetch('/hz/mycd/digital-console/ajax', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ activity: 'GetContentOwnershipData', activityInput: JSON.stringify(q), csrfToken: window.csrfToken, clientId: 'MYCD_WebService' }),
        }).then(js);
        const r = d && d.GetContentOwnershipData, it = r && r.items;
        if (!Array.isArray(it)) throw new Error('format');
        it.forEach((b) => {
          const u = b.productImage || '', p = u.lastIndexOf('.');
          o.push({ title: tt(b.title), asin: b.asin, url: '', author: de(au(b.authors)), img: /^https:\/\//.test(u) && p > 0 ? u.slice(0, p) + '.SY400.' + u.slice(p + 1) : '' });
        });
        n += it.length;
        if (!it.length || n >= (+r.numberOfItems || 0)) break;
        await sleep(400);
      }
    } else if (s === 'kobo') {
      // マイライブラリ:購入した本を100冊ずつ
      let hv = '';
      try {
        const t = await fetch('/e-book/kobo/library/', { credentials: 'include' }).then((r) => r.text());
        const m = t.match(/id=["']rkhrv["'][^>]*value=["']([^"']+)/) || t.match(/value=["']([^"']+)["'][^>]*id=["']rkhrv["']/);
        hv = m ? m[1] : '';
      } catch (e) { /* なくても試す */ }
      let n = 0;
      for (let pg = 1; pg <= 50; pg++) {
        const d = await fetch('/e-book/kobo/library/web-api?' + new URLSearchParams({ kw: '', sort: '4', pn: String(pg), pc: '100', sync: '0', pv: '1', _: String(Date.now()) }), { credentials: 'include', headers: hv ? { rkhrv: hv } : {} }).then(js);
        const r = d && d.result, it = r && r.items;
        if (r && r.resultStatus === '01') return { ok: false, err: 'login', items: o };
        if (!r || r.resultStatus !== '00' || !Array.isArray(it)) throw new Error('format');
        it.forEach((b) => {
          const t = tt(b.title);
          // ブラウザで読める本(wrFlg=1)は、拡張機能がすぐ読む画面を開けるように商品IDを付ける
          const w = b.wrFlg === '1' && /^[\w-]+$/.test(b.productId || '') ? '#ebs-read=' + b.productId : '';
          o.push({ title: t, asin: '', url: 'https://books.rakuten.co.jp/e-book/kobo/library/?kw=' + encodeURIComponent(t) + w, author: de(au(b.contributors)), img: im(b.imageUrl) });
        });
        n += it.length;
        if (!it.length || n >= (+(r.meta && r.meta.sumCount) || 0)) break;
        await sleep(400);
      }
    } else if (s === 'dmm') {
      // 本棚:シリーズ単位で返る。巻のあるシリーズは、購入済みの巻を1冊ずつ取り出す
      const ser = [];
      let n = 0;
      for (let pg = 1; pg <= 50; pg++) {
        const d = await fetch('/ajax/bff/library/?' + new URLSearchParams({ shop_name: 'general', page: String(pg), order: 'added_desc', show_expired: '0', format_webp: '1' }), { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' } }).then(js);
        const it = d && d.series_books;
        if (!Array.isArray(it)) throw new Error('format');
        ser.push(...it);
        n += it.length;
        if (!it.length || n >= (+(d.pager && d.pager.total_count) || 0)) break;
        await sleep(400);
      }
      // 表紙は大きい画像(pl)
      const big = (iu) => im((iu || {}).pl) || im(iu || {}).replace(/(ps|pt)\.(webp|jpg)/, 'pl.$2');
      for (const b of ser) {
        const st = tt(b.title), sa = de(au(b.author)), si = big(b.image_urls);
        let vols = [];
        if (b.has_volumes && b.series_id) {
          // シリーズの購入済みの巻(単行本一覧の「購入済み」と同じ)
          try {
            for (let pg = 1; pg <= 20; pg++) {
              const v = await fetch('/ajax/bff/contents_book/?' + new URLSearchParams({ shop_name: 'general', series_id: String(b.series_id), page: String(pg), per_page: '100', last_read_position: '0', order: 'asc', purchase_status: 'purchased', format_webp: '1' }), { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' } }).then(js);
              const vb = v && v.volume_books;
              if (!Array.isArray(vb)) throw new Error('format');
              vols.push(...vb.filter((y) => y && y.content_id && y.purchased));
              if (!vb.length || pg * 100 >= (+(v.pager && v.pager.total_count) || 0)) break;
              await sleep(300);
            }
          } catch (e) { vols = []; }
          await sleep(300);
        }
        if (vols.length) {
          // 巻ごとに追加。series(シリーズ名)と simg(本棚でのシリーズの表紙)は、本棚側でフォルダにまとめるのに使う
          vols.forEach((y) => o.push({ title: tt(y.title), asin: '', url: 'https://book.dmm.com/product/' + b.series_id + '/' + y.content_id + '/', author: sa, img: big(y.image_urls), series: st, simg: si }));
        } else {
          o.push({ title: st, asin: '', url: b.product_url || '', author: sa, img: si });
        }
      }
    }
    return { ok: true, items: o };
  } catch (e) {
    return { ok: false, err: 'fail', items: o };
  }
}
