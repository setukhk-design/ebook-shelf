// 電子本棚 更新:各サービスの購入済み一覧ページを最小化したウィンドウで開き、
// そのページの中で(取り込み用ボタンと同じ方法で)購入済みの本の一覧を取得して返す。
// ログイン状態は Chrome のものをそのまま使う。パスワードは扱わない。

// 開くページと、ログイン済みならそのページにいるはず、の判定
const SITES = {
  kindle: { url: 'https://www.amazon.co.jp/hz/mycd/digital-console/contentlist/booksPurchases/dateDsc/', ok: (u) => u.startsWith('https://www.amazon.co.jp/hz/mycd/') },
  kobo: { url: 'https://books.rakuten.co.jp/e-book/kobo/library/#ebs-update', ok: (u) => u.startsWith('https://books.rakuten.co.jp/e-book/kobo/library') },
  dmm: { url: 'https://book.dmm.com/shelf/', ok: (u) => u.startsWith('https://book.dmm.com/shelf') },
  honto: { url: 'https://honto.jp/my/shelf.html?icl=2', ok: (u) => u.startsWith('https://honto.jp/my/shelf') },
  // BOOK☆WALKER・Reader Store・コミックシーモアは、ログインしていなければログイン画面に移る(1.12.0 から)。
  // Reader Store・シーモアは、本棚の枠(dom)があるかも確かめる
  bookwalker: { url: 'https://bookwalker.jp/holdBooks/', ok: (u) => u.startsWith('https://bookwalker.jp/holdBooks') },
  reader: { url: 'https://ebookstore.sony.jp/mybook/list/', ok: (u) => u.startsWith('https://ebookstore.sony.jp/mybook/'), dom: '.searchResult__bookShelfTitle, .bookshelfList__mainBox' },
  cmoa: { url: 'https://www.cmoa.jp/mypage/mypage_top/?disp_type=2', ok: (u) => u.startsWith('https://www.cmoa.jp/mypage/mypage_top'), dom: '.selectMyshelfArea, .itemArea' },
  // ジャンプ＋は、ログインしていなくても同じアドレスのままのことがあるので、本棚の枠(.mypage-main)があるかも確かめる(dom)
  jumpplus: { url: 'https://shonenjumpplus.com/my/bookshelf', ok: (u) => u.startsWith('https://shonenjumpplus.com/my/bookshelf'), dom: '.mypage-main' },
  // ピッコマは、ページに埋め込まれた 'login': true でログインしているかを見る(html)
  piccoma: { url: 'https://piccoma.com/web/bookshelf/purchase', ok: (u) => u.startsWith('https://piccoma.com/web/bookshelf/purchase'), html: "'login':\\s*true" },
  // LINE マンガは、ページに埋め込まれた isLoggedIn: true でログインしているかを見る(html)
  linemanga: { url: 'https://manga.line.me/member/bookshelf', ok: (u) => u.startsWith('https://manga.line.me/member/bookshelf'), html: 'isLoggedIn:\\s*true' },
  // 小説家になろう(1.13.0 から):ログインしていなければログイン画面に移る。ブックマークの一覧の枠(dom)があるかも確かめる
  narou: { url: 'https://syosetu.com/favnovelmain/list/', ok: (u) => u.startsWith('https://syosetu.com/favnovelmain/list'), dom: '.c-up-panel__list, .c-up-hit-number, .js-bookmark_list_form_select' },
  // カクヨム(1.13.0 から):ページの <html data-is-guest="0"> でログインしているかを見る(dom)
  kakuyomu: { url: 'https://kakuyomu.jp/my/antenna/works/all', ok: (u) => u.startsWith('https://kakuyomu.jp/my/antenna'), dom: 'html[data-is-guest="0"]' },
  // ハーメルン(1.13.0 から):ログインしていなければお気に入りの一覧(#favo_list)が出ない(dom)
  hameln: { url: 'https://syosetu.org/?mode=favo', ok: (u) => u.startsWith('https://syosetu.org/'), dom: '#favo_list' },
  // pixiv(1.13.0 から):ブックマーク(bookmark.php は自分のブックマークのページに移る)。ページに埋め込まれた "isLoggedIn":true でログインしているかを見る(html)
  pixiv: { url: 'https://www.pixiv.net/bookmark.php', ok: (u) => u.startsWith('https://www.pixiv.net/'), html: '"isLoggedIn":\\s*true' },
  // ブックライブ(1.14.0 から):ログインしていなければログイン画面に移る
  booklive: { url: 'https://booklive.jp/my/book-shelf', ok: (u) => u.startsWith('https://booklive.jp/my/book-shelf') },
  // Google Play ブックス(1.14.0 から):ログインしていなければログイン画面に移る。ページは後から組み立てられるので、枠(dom)は確かめない(本が1冊も見つからなければ、読み取りのときにログインが必要と返す)
  gplay: { url: 'https://play.google.com/books', ok: (u) => u.startsWith('https://play.google.com/books') },
  // dブック(1.14.0 から):ログインしていなければログイン画面に移る。購入した本の枠(dom)があるかも確かめる
  dbook: { url: 'https://dbook.docomo.ne.jp/my/holdbooks/', ok: (u) => u.startsWith('https://dbook.docomo.ne.jp/my/holdbooks'), dom: '.o-mypage-page-header' },
  // 漫画全巻ドットコム(1.14.0 から):ログインしていなければログイン画面に移る
  mangazenkan: { url: 'https://www.mangazenkan.com/mypage/mybooks/', ok: (u) => u.startsWith('https://www.mangazenkan.com/mypage/mybooks') },
  // DLsite(1.14.0 から。1.14.1 から DLsite Play のライブラリ):ログインしていなければログイン画面に移る。ページは後から組み立てられるので、
  // 枠(dom)は確かめない(作品が1つも見つからなければ、読み取りのときにログインが必要と返す)
  dlsite: { url: 'https://play.dlsite.com/', ok: (u) => u.startsWith('https://play.dlsite.com/') },
};

// 購入済み一覧のページを開けている(ログインしている)か。アドレスで調べ、dom があればその枠がページにあるか、
// html があればページの HTML にその文字(正規表現)があるかも調べる
async function isOk(s, tabId, url) {
  if (!SITES[s].ok(url || '')) return false;
  if (!SITES[s].dom && !SITES[s].html) return true;
  try {
    const [r] = await chrome.scripting.executeScript({
      target: { tabId },
      func: (q, h) => (!q || !!document.querySelector(q)) && (!h || new RegExp(h).test(document.documentElement.innerHTML)),
      args: [SITES[s].dom || '', SITES[s].html || ''],
    });
    return !!(r && r.result);
  } catch (e) { return false; }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 前の版のページ向け:全部終わってからまとめて返す
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || msg.type !== 'ebs-update') return;
  const stores = (Array.isArray(msg.stores) ? msg.stores : []).filter((s) => SITES[s]);
  updateAll(stores, { cancelled: false, win: null }, () => {}).then(send, () => send({}));
  return true; // 非同期で返す
});

// 今の版のページ向け:接続(port)で、サービスごとに進み具合(step)と結果(progress)を送り、最後に done を送る。
// ページの「止める」(cancel)、ページを閉じる、読み込み用の小さいウィンドウを閉じる、のどれでも途中で止める
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'ebs-update') return;
  // ask:ログインしていないとき、ページに聞くか(1.7.0 から)。answer:ページの答えを受け取る関数(聞いているあいだだけ)
  const ctl = { cancelled: false, win: null, ask: false, answer: null };
  const send = (m) => { try { port.postMessage(m); } catch (e) { /* ページが閉じた */ } };
  const stop = () => {
    ctl.cancelled = true;
    if (ctl.answer) ctl.answer('skip');
    if (ctl.win) { const id = ctl.win.id; ctl.win = null; chrome.windows.remove(id).catch(() => {}); }
  };
  port.onDisconnect.addListener(stop);
  port.onMessage.addListener(async (m) => {
    if (!m) return;
    if (m.type === 'cancel') { stop(); return; }
    // ログインしていないときの答え(login:ログインして読み込む / done:ログインできた / skip:飛ばす)
    if (m.type === 'login') { if (ctl.answer) ctl.answer(m.act); return; }
    if (m.type !== 'start') return;
    ctl.ask = m.ask === true;
    const stores = (Array.isArray(m.stores) ? m.stores : []).filter((s) => SITES[s]);
    try { await updateAll(stores, ctl, send); } catch (e) { /* 結果は送り済み */ }
    send({ type: 'done', cancelled: ctl.cancelled });
  });
});

// ページの読み込みが終わるまで待つ。広告などでなかなか終わらないページもあるので、
// 20秒たったら、終わっていなくても先に進む(読み取りはページの表示を使わないので、たいてい大丈夫)
async function waitLoad(tabId) {
  const t0 = Date.now();
  await sleep(800);
  while (Date.now() - t0 < 20000) {
    const t = await chrome.tabs.get(tabId);
    if (t.status === 'complete') return t;
    await sleep(300);
  }
  return chrome.tabs.get(tabId);
}

// 決めた時間までに終わらなければ、エラーにする(ずっと読み込み中のままにならないように)
function limit(p, ms, why) {
  let tm;
  return Promise.race([p, new Promise((_, ng) => { tm = setTimeout(() => ng(new Error(why)), ms); })]).finally(() => clearTimeout(tm));
}

// ctl:{cancelled:止めたか, win:読み込み用のウィンドウ}。send:サービスごとの知らせを送る
async function updateAll(stores, ctl, send) {
  const res = {};
  // 読み込み用のウィンドウを閉じられたら、止めたことにする
  const onRm = (id) => { if (ctl.win && id === ctl.win.id) { ctl.win = null; ctl.cancelled = true; } };
  chrome.windows.onRemoved.addListener(onRm);
  try {
    for (let i = 0; i < stores.length; i++) {
      const s = stores[i];
      if (ctl.cancelled) break;
      send({ type: 'step', store: s, i, n: stores.length });
      try {
        let tabId;
        if (!ctl.win) {
          ctl.win = await chrome.windows.create({ url: SITES[s].url, focused: false, state: 'minimized' });
          tabId = ctl.win.tabs[0].id;
        } else {
          tabId = ctl.win.tabs[0].id;
          await chrome.tabs.update(tabId, { url: SITES[s].url });
        }
        const tab = await waitLoad(tabId);
        // ログイン画面などに移動していたら、ログインが必要。ページが聞いてほしいときは、ログインするか飛ばすか聞く
        let ok = await isOk(s, tabId, tab.url);
        if (!ok && ctl.ask && !ctl.cancelled) ok = await askLogin(s, tabId, ctl, send);
        if (!ok) res[s] = { ok: false, err: 'login', skipped: ctl.ask, items: [] };
        else {
          await sleep(1000); // ページ側の準備を少し待つ
          // 1つのサービスの読み取りは、長くても5分まで
          const [r] = await limit(chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func: grab, args: [s] }), 300000, '読み取りが5分で終わりませんでした');
          res[s] = (r && r.result) || { ok: false, err: 'fail', why: '読み取りの結果が返ってきませんでした', items: [] };
        }
      } catch (e) {
        res[s] = { ok: false, err: 'fail', why: String((e && e.message) || e).slice(0, 120), items: [] };
      }
      // 途中で止めたサービスの結果は送らない(ページでは「読み込んでいません」と出す)
      if (ctl.cancelled) { delete res[s]; break; }
      send({ type: 'progress', store: s, result: res[s] });
    }
  } finally {
    chrome.windows.onRemoved.removeListener(onRm);
    if (ctl.win) { const id = ctl.win.id; ctl.win = null; try { await chrome.windows.remove(id); } catch (e) { /* すでに閉じている */ } }
  }
  return res;
}

// ログインしているかだけを確かめる(1.11.0 から。「読み込むサービス選択」の「ログイン中のサービスをオンにする」)。
// すべてのサービスの購入済み一覧ページを、最小化した1つのウィンドウにタブで同時に開き、読み込みと同じ isOk で確かめる。
// 本は読み取らない。ページを開けなかったサービス(通信できないなど)は、分からないので結果に入れない
let loginRun = null;
async function checkLogin() {
  const ks = Object.keys(SITES), state = {};
  let win = null;
  try {
    win = await chrome.windows.create({ url: SITES[ks[0]].url, focused: false, state: 'minimized' });
    const tabs = [win.tabs[0].id];
    for (let i = 1; i < ks.length; i++) tabs.push((await chrome.tabs.create({ windowId: win.id, url: SITES[ks[i]].url, active: false })).id);
    await Promise.all(ks.map(async (s, i) => {
      try {
        const t = await waitLoad(tabs[i]);
        let href = '';
        try {
          const [r] = await chrome.scripting.executeScript({ target: { tabId: tabs[i] }, func: () => location.href });
          href = (r && typeof r.result === 'string' && r.result) || '';
        } catch (e) { /* ページの中を見られない */ }
        // 中を見られないとき:別のサイト(ログイン画面など。権限がないのでアドレスも見えない)に移っていれば未ログイン。
        // 一覧のアドレスのままなら、エラーのページ(通信できないなど)なので分からない
        if (!href) { if (!SITES[s].ok(t.url || '')) state[s] = false; return; }
        state[s] = await isOk(s, tabs[i], href);
      } catch (e) { /* 分からない */ }
    }));
  } finally {
    if (win) chrome.windows.remove(win.id).catch(() => {});
  }
  return state;
}
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || msg.type !== 'ebs-logincheck') return;
  // 確かめている途中にもう一度頼まれたら、同じ結果を返す
  if (!loginRun) loginRun = limit(checkLogin(), 60000, '60秒で終わりませんでした').finally(() => { loginRun = null; });
  loginRun.then((state) => send({ state }), (e) => send({ state: {}, error: String((e && e.message) || e) }));
  return true; // 非同期で返す
});

// ログインしていないとき:ページに「ログインして読み込む / 飛ばす」を聞く。
// ログインするなら、読み込み用のウィンドウを前に出してログインを待ち、終わったら小さく戻して true を返す
async function askLogin(s, tabId, ctl, send) {
  const ok = await askLogin1(s, tabId, ctl, send);
  // 飛ばす・止めるときも、前に出したウィンドウは小さく戻す(次のサービスを裏で読み込むため)
  if (!ok && ctl.shown && ctl.win) await chrome.windows.update(ctl.win.id, { state: 'minimized' }).catch(() => {});
  ctl.shown = false;
  return ok;
}
async function askLogin1(s, tabId, ctl, send) {
  const ask = () => new Promise((ok) => { ctl.answer = ok; });
  let again = false;
  while (!ctl.cancelled) {
    send({ type: 'needlogin', store: s, again });
    const act = await ask();
    ctl.answer = null;
    if (ctl.cancelled || act !== 'login') return false;
    if (ctl.win) await chrome.windows.update(ctl.win.id, { state: 'normal', focused: true }).catch(() => {});
    ctl.shown = true;
    send({ type: 'loginwait', store: s });
    // ログインが終わって一覧のページに戻るか、ページの「ログインできた」「飛ばす」を待つ(長くても15分)
    let ans = null;
    ctl.answer = (a) => { ans = a; };
    let r = 'skip';
    const t0 = Date.now();
    try {
      while (!ctl.cancelled && Date.now() - t0 < 900000) {
        const t = await chrome.tabs.get(tabId).catch(() => null);
        if (!t) break;
        if (t.status === 'complete' && await isOk(s, tabId, t.url)) { r = 'ok'; break; }
        if (ans === 'skip') break;
        if (ans === 'done') {
          // 「ログインできた」:一覧のページを開き直して確かめる
          ans = null;
          await chrome.tabs.update(tabId, { url: SITES[s].url });
          const t2 = await waitLoad(tabId);
          r = (await isOk(s, tabId, t2.url)) ? 'ok' : 'again';
          break;
        }
        await sleep(1000);
      }
    } finally { ctl.answer = null; }
    if (r === 'ok') {
      if (ctl.win) await chrome.windows.update(ctl.win.id, { state: 'minimized' }).catch(() => {});
      return true;
    }
    if (r !== 'again') return false;
    again = true; // まだログインできていない。もう一度聞く
  }
  return false;
}

// 各サービスのページの中で実行する関数(取り込み用ボタンと同じ処理)。
// ページに注入して動かすため、この関数の外の変数は使えない。
async function grab(s) {
  const o = [];
  let note = '';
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
  // ページの HTML を取ってくる(30秒で返ってこなければやめる)。BOOK☆WALKER・Reader Store・シーモア・なろう・カクヨム・ハーメルンで使う
  const getDoc = async (u) => {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 30000);
    try {
      const r = await fetch(u, { credentials: 'include', signal: ac.signal });
      if (!r.ok) throw new Error(u.split('?')[0] + ' が ' + r.status + ' を返しました');
      return new DOMParser().parseFromString(await r.text(), 'text/html');
    } catch (e) {
      throw new Error(ac.signal.aborted ? u.split('?')[0] + ' が30秒で返ってきませんでした' : (e && e.message) || String(e));
    } finally { clearTimeout(tm); }
  };
  const abs = (h) => { try { return new URL(h, location.origin).href; } catch (e) { return ''; } };
  // 画像のアドレス(後から読み込む画像は data-src・data-original にある)
  const pic = (e) => (e ? im(abs(e.getAttribute('data-src') || e.getAttribute('data-original') || e.getAttribute('src') || '')) : '');
  // ページ送りのリンク(…page=N)の、いちばん大きい番号
  const lastPg = (d, q) => {
    let n = 1;
    d.querySelectorAll(q).forEach((a) => { const m = (a.getAttribute('href') || '').match(/[?&]page=(\d+)/); if (m && +m[1] > n) n = +m[1]; });
    return n;
  };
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
    } else if (s === 'linemanga') {
      // LINE マンガ:本棚(単行本)。/api/member/bookshelf からページごとに読む(result.history・result.pager.hasNext)。
      // 本のリンクは本の詳細ページ(/book/detail?id=本のID)に、すぐ読むための目印(#ebs-read=本のID)を付けたもの(linemanga.js が読む画面を開く)。
      // アプリでしか読めない本(is_viewer_support が 0)は目印を付けない
      if (window.OPTION && window.OPTION.isLoggedIn === false) return { ok: false, err: 'login', items: o };
      const lu = (id, ap) => 'https://manga.line.me/book/detail?id=' + id + (ap ? '' : '#ebs-read=' + id);
      let how = '';
      try {
        for (let pg = 1; pg <= 300; pg++) {
          const d = await fetch('/api/member/bookshelf?word=&sort_type=0&sort=0&page=' + pg, { credentials: 'include', cache: 'no-cache' }).then(js);
          const r = d && d.result, it = r && r.history;
          if (!Array.isArray(it)) throw new Error('format');
          it.forEach((b) => {
            if (!b || !/^\w+$/.test(String(b.id || '')) || !(b.name || b.product_name)) return;
            if (b.type !== undefined && +b.type !== 0) return;
            o.push({ title: tt(b.name || b.product_name), asin: '', url: lu(b.id, +b.is_viewer_support === 0), author: tt(au(b.author_name)), img: im(b.thumbnail) });
          });
          if (!it.length || !(r.pager && r.pager.hasNext)) break;
          await sleep(400);
        }
        how = '本棚の一覧から';
      } catch (e) {
        // 読めなかったときは、ページに並んでいる本(表示されている分)から読み取る
        o.length = 0;
        document.querySelectorAll('a[data-book_id]').forEach((a) => {
          const id = a.getAttribute('data-book_id') || '', ie = a.querySelector('img');
          if (/^\w+$/.test(id)) o.push({ title: tt(a.getAttribute('data-title') || a.getAttribute('title') || (ie && ie.alt)), asin: '', url: lu(id), author: '', img: im(ie ? ie.getAttribute('src') || '' : '') });
        });
        how = '画面に出ている本から(' + String((e && e.message) || e).slice(0, 60) + ')';
      }
      return { ok: true, items: o, note: how + ' ' + o.length + '冊' };
    } else if (s === 'piccoma') {
      // ピッコマ:購入作品。作品のIDはページに埋め込まれていて(_init_.data.purchase)、題名・作者・表紙は /web/bookshelf/product にまとめて聞く。
      // 話読み・巻読みが混ざるので、本のリンクは作品ページ(/web/product/作品ID)にする
      let ini = window._init_;
      if (!ini || !ini.data) {
        const t = await fetch('/web/bookshelf/purchase', { credentials: 'include' }).then((r) => r.text());
        const lm = t.match(/'login':\s*(true|false)/), pm = t.match(/purchase:\s*(\[[^\]]*\])/);
        ini = { login: !!lm && lm[1] === 'true', data: { purchase: pm ? JSON.parse(pm[1]) : [] } };
      }
      if (!ini.login) return { ok: false, err: 'login', items: o };
      const ids = (ini.data.purchase || []).map((x) => String((x && x.id) || '')).filter((x) => /^\d+$/.test(x));
      const pu = (id) => 'https://piccoma.com/web/product/' + id;
      const ck = (document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/) || [])[1] || '';
      let how = '';
      try {
        for (let i = 0; i < ids.length; i += 50) {
          const fd = new FormData();
          fd.append('products', ids.slice(i, i + 50).join(','));
          const d = await fetch('/web/bookshelf/product', { method: 'POST', credentials: 'same-origin', cache: 'no-cache', headers: ck ? { 'X-CSRFToken': ck } : {}, body: fd }).then(js);
          const ps = d && d.status === 0 && d.data && d.data.products;
          if (!Array.isArray(ps)) throw new Error('format');
          ps.forEach((b) => {
            if (!b || !/^\d+$/.test(String(b.id || '')) || !b.title) return;
            const g = typeof b.img === 'string' ? (b.img.indexOf('//') === 0 ? 'https:' + b.img : b.img) : '';
            o.push({ title: tt(b.title), asin: '', url: pu(b.id), author: tt(b.author || ''), img: im(g) });
          });
          if (i + 50 < ids.length) await sleep(400);
        }
        how = '作品の情報から';
      } catch (e) {
        // 聞けなかったときは、ページに並んでいる作品(表示されている分)から読み取る
        o.length = 0;
        document.querySelectorAll('a.PCM-product[href*="/web/product/"]').forEach((a) => {
          const m = (a.getAttribute('href') || '').match(/\/web\/product\/(\d+)/), sp = a.querySelector('.PCOM-prdList_title span'), ie = a.querySelector('img');
          const g = ie ? (ie.getAttribute('data-original') || '') : '';
          if (m && (sp || ie)) o.push({ title: tt((sp && sp.textContent) || (ie && ie.alt)), asin: '', url: pu(m[1]), author: '', img: im(g.indexOf('//') === 0 ? 'https:' + g : g) });
        });
        how = '画面に出ている作品から(' + String((e && e.message) || e).slice(0, 60) + ')';
      }
      const all = +((ini.purchase_cnt || {}).all) || ids.length;
      return { ok: true, items: o, note: how + ' ' + o.length + '/' + all + '作品' + (all > ids.length ? '(ページに載っている' + ids.length + '作品まで)' : '') };
    } else if (s === 'jumpplus') {
      // 少年ジャンプ＋:購入済み雑誌(雑誌ごとの棚 → 号)と、購入済みコミックス。ページの HTML から読み取る
      const doc = async (u) => {
        const r = await fetch(u, { credentials: 'include' });
        if (!r.ok) throw new Error(u.split('?')[0] + ' が ' + r.status + ' を返しました');
        return new DOMParser().parseFromString(await r.text(), 'text/html');
      };
      const abs = (h) => { try { return new URL(h, location.origin).href; } catch (e) { return ''; } };
      const pic = (e) => (e ? im(e.getAttribute('data-src') || '') || im(e.getAttribute('src') || '') : '');
      const notes = [];
      const top = await doc('/my/bookshelf');
      if (!top.querySelector('.mypage-main')) return { ok: false, err: 'login', items: o };
      // 雑誌ごとの棚(週刊少年ジャンプなど)。号は、雑誌の名前のフォルダにまとめる(series・simg)
      const labels = [...top.querySelectorAll('.mypage-main a[href*="/my/bookshelf/magazine/"]')];
      for (const a of labels) {
        const ln = tt((a.querySelector('.magazine-title') || a).textContent), li = pic(a.querySelector('img'));
        let n = 0;
        try {
          const d = await doc(abs(a.getAttribute('href')));
          d.querySelectorAll('.mypage-main li a[href]').forEach((x) => {
            const u = abs(x.getAttribute('href'));
            if (!/^https:\/\/shonenjumpplus\.com\/magazine\/\d+/.test(u)) return;
            const t = tt((x.querySelector('.magazine-title') || x).textContent);
            if (!t) return;
            o.push({ title: t, asin: '', url: u, author: '', img: pic(x.querySelector('img')), series: ln, simg: li });
            n++;
          });
        } catch (e) { notes.push(ln + ':' + ((e && e.message) || e)); }
        notes.push(ln + ' ' + n + '冊');
        await sleep(400);
      }
      // 購入済みコミックス(巻)。購入がなく実際のページで確かめられていないので、本棚の中の「表紙画像の入ったリンク」を広く拾う
      // (マイページ /my/… へのリンクは除く)。題名は title の付いた枠か画像の alt。次のページがあればたどる
      let vu = '/my/bookshelf/volume', vn = 0;
      for (let pg = 0; vu && pg < 50; pg++) {
        const d = await doc(vu);
        const seen = {};
        d.querySelectorAll('.mypage-main a[href]').forEach((x) => {
          const u = abs(x.getAttribute('href'));
          if (!/^https:\/\/shonenjumpplus\.com\/(?!my\/)/.test(u) || seen[u]) return;
          const te = x.querySelector('[class*="title"]'), ie = x.querySelector('img'), ae = x.querySelector('[class*="author"]');
          if (!ie) return;
          const t = tt((te && te.textContent) || (ie && ie.alt) || x.textContent);
          if (!t) return;
          seen[u] = 1;
          o.push({ title: t, asin: '', url: u, author: ae ? tt(ae.textContent) : '', img: pic(ie) });
          vn++;
        });
        const nx = d.querySelector('.mypage-main a[rel="next"], .mypage-main a[class*="next"]');
        vu = nx ? abs(nx.getAttribute('href')) : '';
        if (vu) await sleep(400);
      }
      notes.push('コミックス ' + vn + '冊');
      return { ok: true, items: o, note: notes.join('・') };
    } else if (s === 'honto') {
      // My本棚(電子):ページの HTML から読み取る。本棚にはシリーズごとに表紙が1つだけ出るので、
      // シリーズの本棚(series.html)から巻を1冊ずつ取り出す
      // ページを取ってくる。30秒で返ってこなければやめる
      const doc = async (u) => {
        const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 30000);
        try {
          const r = await fetch(u, { credentials: 'include', signal: ac.signal });
          if (!r.ok) throw new Error(u.split('?')[0] + ' が ' + r.status + ' を返しました');
          return new DOMParser().parseFromString(await r.text(), 'text/html');
        } catch (e) {
          throw new Error(ac.signal.aborted ? u.split('?')[0] + ' が30秒で返ってきませんでした' : (e && e.message) || String(e));
        } finally { clearTimeout(tm); }
      };
      // 作品ページ。#ebs-read= を付けておくと、拡張機能(honto.js)がそのまま読む画面を開く
      const pd = (id) => 'https://honto.jp/ebook/pd_' + id + '.html#ebs-read=' + id;
      const cover = (id) => 'https://img.honto.jp/item/7/400/0/' + id + '_1.jpg';
      // シリーズの本棚(series.html。巻数順 srt=0)から、持っている巻を取り出す。持っていない巻も「未購入」と灰色(…--gray)で並ぶので除く。
      // ページの HTML に巻がなければ、見えない枠(iframe)で実際に開き、巻が並ぶのを待って読み取る(1ページ目だけ。長くても1分)
      var hf=function(sr,cb){
        var r=[],
          z={},
          sp=1,
          I='';
        var U=function(p){return '/my/shelf/series.html?srsid='+encodeURIComponent(sr)+'&srt=0&pgno='+p};
        var rd=function(d){
          var its=d.querySelectorAll('[id^="myShelfModalTooltip"]');
          [].forEach.call(its,function(it){
            if(/--gray/.test(it.className||'')||/未購入/.test(it.textContent||''))return;
            var h=it.outerHTML,
              m=h.match(/readBookInShelf\w*\(\s*'?\d*'?\s*,\s*'?(\d+)/)||h.match(/img\.honto\.jp\/item\/[\d\/]+\/(\d+)_\d+\./),
              k=it.querySelector('.my-shelf-series-box__title'),
              e=it.querySelector('img[alt]'),
              t=tt(k&&k.textContent)||tt(e&&e.alt);
            if(m&&t&&!z[m[1]]){z[m[1]]=1;r.push({id:m[1],t:t})}
          });
          return its.length
        };
        var fr=function(){
          var f=document.createElement('iframe'),
            t0=Date.now(),
            last=-1,
            same=0,
            done=false,
            iv;
          var end=function(){
            if(done)return;
            done=true;
            clearInterval(iv);
            if(f.parentNode)f.parentNode.removeChild(f);
            cb(r,I)
          };
          iv=setInterval(function(){
            var d=null;
            try{d=f.contentDocument}catch(e){end();return}
            if(Date.now()-t0>60000){I='枠で時間切れ';end();return}
            if(!d||d.readyState!=='complete')return;
            var n=d.querySelectorAll('[id^="myShelfModalTooltip"]').length;
            if(n!==last){last=n;same=0;return}
            if(++same<3||!n&&Date.now()-t0<20000)return;
            I='枠で'+rd(d)+'件';
            end()
          },500);
          f.style.cssText='position:fixed;left:-3000px;top:0;width:1000px;height:800px;border:0;visibility:hidden';
          f.src=U(1);
          document.body.appendChild(f)
        };
        var nx=function(){
          doc(U(sp)).then(function(d){
            var n=rd(d),
              tot=d.getElementById('paginationTotal'),
              to=d.getElementById('paginationTo'),
              T=+((tot&&tot.textContent)||'').replace(/\D/g,'')||0,
              E=+((to&&to.textContent)||'').replace(/\D/g,'')||0;
            if(!n){if(sp===1)fr();else cb(r,I);return}
            I='HTMLで'+n+'件';
            if(T&&E&&E<T&&sp<20){sp++;setTimeout(nx,300)}else cb(r,I)
          },function(e){I='HTML失敗 '+((e&&e.message)||'');if(sp===1)fr();else cb(r,I)})
        };
        nx()
      };
      // 著者名の後ろの(著)などは取る
      const ha = (x) => tt(x).replace(/\s*[（(](?:著|作|画|絵|文|漫画|原作|作画|イラスト|訳|編|著者|監修|原案|キャラクター原案)[)）]/g, '');
      const sh = [], seen = {}, notes = [];
      for (let pg = 1; pg <= 50; pg++) {
        const d = await doc('/my/shelf.html?icl=2&dsptp=1&srt=1&pgno=' + pg);
        const lis = d.querySelectorAll('li.stShelfList'), tot = d.getElementById('paginationTotal');
        // 本棚のページでなければ、ログインが必要
        if (pg === 1 && !lis.length && !tot && !d.getElementById('stShelf')) return { ok: false, err: 'login', items: o };
        let nw = 0;
        lis.forEach((li) => {
          const id = li.id, im = li.querySelector('img');
          if (!/^\d+$/.test(id) || seen[id] || !im) return;
          seen[id] = 1;
          nw++;
          // 表紙を押すと出る小窓(#tooltipN)に、シリーズ名・著者・シリーズの本棚へのリンクがある
          const a = li.querySelector('a[href*="#tooltip"]');
          const tip = a && d.getElementById((a.getAttribute('href') || '').split('#')[1] || '');
          const h = tip && tip.querySelector('h2 a'), w = tip && tip.querySelector('.stAuthor');
          const sl = tip && tip.querySelector('a[href*="series.html?"][href*="srsid="]');
          const m = sl && (sl.getAttribute('href') || '').match(/[?&]srsid=([^&#]+)/);
          sh.push({ id, title: tt(im.alt), series: h ? tt(h.textContent) : '', author: w ? ha(w.textContent) : '', srsid: m ? decodeURIComponent(m[1]) : '' });
        });
        if (!nw || sh.length >= (+((tot && tot.textContent) || '').replace(/\D/g, '') || 0)) break;
        await sleep(400);
      }
      for (const b of sh) {
        let info = 'シリーズなし';
        const vols = b.srsid ? await new Promise((r) => hf(b.srsid, (v, i) => { info = i; r(v); })) : [];
        notes.push((b.series || b.title).slice(0, 15) + ':' + info + '→' + vols.length + '冊');
        if (vols.length) vols.forEach((y) => o.push({ title: y.t, asin: '', url: pd(y.id), author: b.author, img: cover(y.id), series: b.series, simg: cover(b.id) }));
        else if (b.title) o.push({ title: b.title, asin: '', url: pd(b.id), author: b.author, img: cover(b.id) });
      }
      note = '本棚' + sh.length + '件 / ' + notes.join(' / ');
    } else if (s === 'bookwalker') {
      // BOOK☆WALKER:購入済み書籍一覧(/holdBooks/)。画面と同じく /prx/holdBooks-api/hold-book-list/ に、ページ番号(page)・
      // いまのページのアドレス(backUrl)・csrfToken を送り、1ページずつ読む(holdBookList.entities・totalPage)。
      // 本のリンクは「この本を読む」と同じ読む画面のリンク(viewerUrl。なければ作品ページ)。読める期限が切れた本(isExpired)は除く
      const ce = document.getElementById('bw-csrf-token');
      const tk = window.BW_CSRF_TOKEN || (ce && ce.getAttribute('data-token')) || '';
      if (!tk) return { ok: false, err: 'login', items: o };
      const one = (b) => {
        if (!b || !b.title || b.isExpired) return;
        const du = /^https:\/\//.test(b.detailUrl || '') ? b.detailUrl : (/^[\w-]+$/.test(b.uuid || '') ? 'https://bookwalker.jp/de' + b.uuid + '/' : '');
        const vu = /^https:\/\/member\.bookwalker\.jp\//.test(b.viewerUrl || '') ? b.viewerUrl : '';
        if (!du && !vu) return;
        const r = { title: tt(b.title), asin: '', url: vu || du, author: tt((Array.isArray(b.authors) ? b.authors : []).map((a) => (a && a.authorName) || '').filter(Boolean).join(', ')), img: im(b.imageUrl) };
        // シリーズ名が付いていれば、フォルダにまとめるのに使う
        if (typeof b.seriesName === 'string' && b.seriesName) r.series = tt(b.seriesName);
        o.push(r);
      };
      let tp = 1, all = 0;
      for (let pg = 1; pg <= tp && pg <= 200; pg++) {
        const fd = new FormData();
        fd.set('page', String(pg));
        fd.set('backUrl', /^https:\/\/bookwalker\.jp\/holdBooks/.test(location.href) ? location.href : 'https://bookwalker.jp/holdBooks/');
        fd.set('csrfToken', tk);
        const r = await fetch('/prx/holdBooks-api/hold-book-list/', { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: fd });
        if (r.status === 401 || r.status === 403) return { ok: false, err: 'login', items: o };
        const d = await js(r);
        const l = d && d.holdBookList, it = l && l.entities;
        if (!Array.isArray(it)) throw new Error('format');
        // シリーズにまとめた表示のときは、シリーズの中の本(booksInSeries)を1冊ずつ
        it.forEach((b) => { if (b && b.type === 'series' && Array.isArray(b.booksInSeries)) b.booksInSeries.forEach(one); else one(b); });
        tp = +l.totalPage || 1;
        all = +l.total || all;
        if (!it.length) break;
        await sleep(400);
      }
      note = o.length + '/' + (all || o.length) + '冊(期限切れの本は除く)';
    } else if (s === 'reader') {
      // Reader Store:本棚(/mybook/list/)。ページの HTML から読み取る(APIは使わない)。
      // 本の情報は、表紙のリンクの name(/mybook/list?…&aid=本の番号&titleName=題名&authorNm=著者&hasBrowserContents=true …)に入っている。
      // シリーズ(2冊以上)は、シリーズの本棚(/mybook/series/list?titleId=…)から巻を1冊ずつ取り出す。
      // 本のリンクは、ブラウザで読める本なら「ブラウザで読む」と同じ読む画面(/mybook/read?aid=…)、読めない本は作品ページ(/item/本の番号/)
      const qs = (n) => {
        const r = {};
        ((n || '').split('?')[1] || '').split(/&(?=[A-Za-z]+=)/).forEach((p) => {
          const i = p.indexOf('=');
          if (i < 1) return;
          let v = p.slice(i + 1);
          try { v = decodeURIComponent(v); } catch (e) { /* そのまま */ }
          r[p.slice(0, i)] = v;
        });
        return r;
      };
      const rows = (d) => {
        const r = [], z = {};
        d.querySelectorAll('a[name*="aid="]').forEach((a) => {
          const p = qs(a.getAttribute('name')), h = a.getAttribute('href') || '', bx = a.closest('li') || a.parentNode;
          if (!/^\w+$/.test(p.aid || '') || z[p.aid]) return;
          z[p.aid] = 1;
          const tl = bx && bx.querySelector('.bookshelfList__itemTitle');
          r.push({
            aid: p.aid, t: p.titleName || '', au: p.authorNm || '', br: p.hasBrowserContents === 'true',
            // シリーズの本棚は、このサイトの中のアドレス(/mybook/series/list?…)で取りに行く
            ser: /\/mybook\/series\/list/.test(h) && a.getAttribute('data-checkseriesisone') !== 'true' ? abs(h).replace(/^https?:\/\/[^/]+/, '') : '',
            sn: tl ? tt(tl.textContent) : '', img: pic(bx && bx.querySelector('img')),
          });
        });
        return r;
      };
      const bu = (x) => (x.br ? 'https://ebookstore.sony.jp/mybook/read?aid=' : 'https://ebookstore.sony.jp/item/') + x.aid + (x.br ? '' : '/');
      const top = [], seen = {}, notes = [];
      let lp = 1;
      for (let pg = 1; pg <= lp && pg <= 100; pg++) {
        const d = await getDoc('/mybook/list/?displayStatus=true&page=' + pg);
        const rs = rows(d);
        // 本棚のページでなければ、ログインが必要
        if (pg === 1 && !rs.length && !d.querySelector('.searchResult__bookShelfTitle')) return { ok: false, err: 'login', items: o };
        lp = lastPg(d, '.pager a[href*="page="]');
        let nw = 0;
        rs.forEach((x) => { const k = x.ser || x.aid; if (seen[k]) return; seen[k] = 1; top.push(x); nw++; });
        if (!nw) break;
        await sleep(400);
      }
      for (const x of top) {
        const vs = [], vz = {};
        let info = '';
        if (x.ser) {
          try {
            let sp = 1;
            for (let p = 1; p <= sp && p <= 30; p++) {
              const d = await getDoc(x.ser + '&page=' + p);
              let nw = 0;
              rows(d).forEach((y) => { if (y.ser || vz[y.aid]) return; vz[y.aid] = 1; vs.push(y); nw++; });
              sp = lastPg(d, '.pager a[href*="page="]');
              if (!nw) break;
              await sleep(300);
            }
          } catch (e) { info = '(' + ((e && e.message) || e) + ')'; }
          notes.push((x.sn || x.t).slice(0, 15) + ':' + vs.length + '冊' + info);
          await sleep(300);
        }
        if (vs.length) vs.forEach((y) => o.push({ title: tt(y.t), asin: '', url: bu(y), author: tt(y.au), img: y.img, series: x.sn, simg: x.img }));
        else o.push({ title: tt(x.t || x.sn), asin: '', url: bu(x), author: tt(x.au), img: x.img });
      }
      note = '本棚' + top.length + '件' + (notes.length ? ' / ' + notes.join(' / ') : '');
    } else if (s === 'cmoa') {
      // コミックシーモア:MY本棚(/mypage/mypage_top/)。ページの HTML から読み取る(APIは使わない)。本棚(本棚1・本棚2…)ごとに、
      // ?bookshelf_id=番号&disp_type=2&page=N でページを送る。本棚には作品ごとに表紙が1つ出るので(.itemArea の /mypage/mypage_top/title/作品ID/)、
      // 作品の本棚の「購入済」(/mypage/mypage_top/title/作品ID/?cont_tab=1&order=up&page=N。1巻から)に並ぶ巻(.title_vol_vox_vols の li)を1冊ずつ取り出す。
      // 巻の番号は、読むボタンのリンク(/reader/browserviewer/?content_id=…)か表紙画像の名前の番号(1 + 作品ID 10けた + 巻 4けた)から取る。
      // 巻のリンクは、読むボタンと同じ読む画面(https://www.cmoa.jp/reader/browserviewer/?content_id=…)。読むボタンがない巻は巻のページ(/title/作品ID/vol/巻/)。
      // 巻が取れなければ、作品を1冊として作品ページ(/title/作品ID/)で入れる
      const ten = (id) => ('0000000000' + id).slice(-10);
      const ts = [], tz = {};
      const rd = (d) => {
        let nw = 0;
        d.querySelectorAll('.itemArea a[href*="/mypage/mypage_top/title/"]').forEach((a) => {
          const m = (a.getAttribute('href') || '').match(/\/mypage\/mypage_top\/title\/(\d+)/);
          if (!m || tz[m[1]]) return;
          tz[m[1]] = 1;
          nw++;
          const te = a.querySelector('.title_name'), ae = a.querySelector('.author_name'), ie = a.querySelector('img');
          ts.push({ id: m[1], t: tt((te && te.textContent) || (ie && ie.alt)), au: ae ? tt(ae.textContent).replace(/\s*\/\s*/g, ', ') : '', img: pic(ie) });
        });
        return nw;
      };
      const d0 = await getDoc('/mypage/mypage_top/?disp_type=2');
      // 本棚のページでなければ、ログインが必要
      if (!d0.querySelector('.selectMyshelfArea, .itemArea')) return { ok: false, err: 'login', items: o };
      const sids = [...d0.querySelectorAll('select.selectMyshelfName option')].map((x) => x.value).filter((v) => /^\d+$/.test(v));
      if (!sids.length) rd(d0);
      for (const sid of sids) {
        for (let pg = 1; pg <= 100; pg++) {
          const d = await getDoc('/mypage/mypage_top/?bookshelf_id=' + sid + '&disp_type=2&page=' + pg);
          if (!rd(d)) break;
          await sleep(400);
        }
      }
      let nv = 0;
      for (const x of ts) {
        let vs = [];
        try {
          const re = new RegExp('1' + ten(x.id) + '(\\d{4})'), z = {};
          for (let pg = 1; pg <= 50; pg++) {
            const d = await getDoc('/mypage/mypage_top/title/' + x.id + '/?cont_tab=1&order=up&page=' + pg);
            let nw = 0;
            d.querySelectorAll('.title_vol_vox_vols > li').forEach((li) => {
              const ra = li.querySelector('a[href*="content_id="]'), ie = li.querySelector('img');
              const m = ((ra && ra.getAttribute('href')) || '').match(re) || pic(ie).match(re);
              if (!m || z[m[0]] || /未購入/.test(li.textContent || '')) return;
              z[m[0]] = 1;
              nw++;
              // 題名は表紙の alt(「作品名 1巻」)。なければ見出し(「NEW」の印は除く)
              const h = li.querySelector('.title_details_title_name_h2'), hc = h && h.cloneNode(true);
              if (hc) hc.querySelectorAll('.new_m_b').forEach((e) => e.remove());
              vs.push({ v: +m[1], cid: m[0], rd: !!ra, t: tt((ie && ie.alt) || (hc && hc.textContent) || x.t), img: pic(ie) });
            });
            if (!nw || !d.querySelector('a[href*="page=' + (pg + 1) + '"]')) break;
            await sleep(300);
          }
        } catch (e) { vs = []; }
        // 巻の題名が同じ(作品名だけ)ときは、巻の番号を付けて別の本にする
        const cnt = {};
        vs.forEach((y) => { cnt[y.t] = (cnt[y.t] || 0) + 1; });
        vs.forEach((y) => { if (cnt[y.t] > 1) y.t += ' ' + y.v; });
        if (vs.length) {
          nv++;
          vs.forEach((y) => o.push({ title: y.t, asin: '', url: y.rd ? 'https://www.cmoa.jp/reader/browserviewer/?content_id=' + y.cid : 'https://www.cmoa.jp/title/' + x.id + '/vol/' + y.v + '/', author: x.au, img: y.img || x.img, series: x.t, simg: x.img }));
        } else o.push({ title: x.t, asin: '', url: 'https://www.cmoa.jp/title/' + x.id + '/', author: x.au, img: x.img });
        await sleep(300);
      }
      note = '本棚' + ts.length + '作品(巻を取り出せた作品 ' + nv + ')';
    } else if (s === 'narou') {
      // 小説家になろう:ブックマーク(/favnovelmain/list/)。ページの HTML から読み取る(APIは使わない)。
      // カテゴリ(カテゴリ1〜)は一覧の上の選ぶ欄(select.js-bookmark_list_form_select)の選択肢。カテゴリごとに …&p=N でページを送る
      // (ページ送りのリンクがあるか、「全N件中」より少ないあいだ。新しい作品が出なくなったら次のカテゴリへ)。
      // 作品(.p-up-bookmark-item)ごとに、題名のリンク(作品のページ https://ncode.syosetu.com/nコード/)と著者(最初の .p-up-bookmark-item__data-item)を取る
      const z = {};
      const rd = (d) => {
        let nw = 0;
        d.querySelectorAll('.p-up-bookmark-item').forEach((li) => {
          const a = li.querySelector('.p-up-bookmark-item__title a[href]');
          const m = a && (a.getAttribute('href') || '').match(/^https?:\/\/((?:ncode|novel18)\.syosetu\.com)\/(n\d+[a-z]+)\/?/i);
          if (!m) return;
          const u = 'https://' + m[1].toLowerCase() + '/' + m[2].toLowerCase() + '/';
          if (z[u]) return;
          z[u] = 1;
          nw++;
          const c = a.cloneNode(true);
          c.querySelectorAll('.c-up-label').forEach((e) => e.remove());
          const w = li.querySelector('.p-up-bookmark-item__data-item'), wt = w ? tt(w.textContent) : '';
          o.push({ title: tt(c.textContent), asin: '', url: u, author: /^全\d+エピソード$|^完結/.test(wt) ? '' : wt, img: '' });
        });
        return nw;
      };
      const cats = [...new Set([...document.querySelectorAll('select.js-bookmark_list_form_select option')].map((x) => (x.getAttribute('value') || '').replace(/&p=\d+/, '')).filter((v) => /nowcategory=\d+/.test(v)))];
      if (!cats.length) {
        if (!document.querySelector('.c-up-panel__list, .c-up-hit-number')) return { ok: false, err: 'login', items: o };
        cats.push('/favnovelmain/list/?nowcategory=1');
      }
      for (const c of cats) {
        let k = 0;
        for (let pg = 1; pg <= 100; pg++) {
          const d = await getDoc(c + (pg > 1 ? '&p=' + pg : ''));
          const nw = rd(d);
          k += nw;
          const tm = tt((d.querySelector('.c-up-hit-number') || {}).textContent).match(/全\s*(\d+)\s*件/);
          const nl = !!d.querySelector('a[href*="favnovelmain"][href*="p=' + (pg + 1) + '"]');
          if (!nw || !(nl || (tm && k < +tm[1]))) break;
          await sleep(400);
        }
      }
      note = 'カテゴリ' + cats.length + '件';
    } else if (s === 'kakuyomu') {
      // カクヨム:フォロー中の小説(/my/antenna/works/all)。一覧の続きを読むときに画面が使うアドレス
      // (/my/antenna/works/page?genre_name=all&serial_status=all&order=last_read_at&page=N)を、ページの HTML として読む。
      // 作品のリンク(a.widget-antennaList-itemDefault の /works/作品ID)・題名(.widget-antennaList-title)・著者(.widget-antennaList-author)を取る。
      // 作品のページは https://kakuyomu.jp/works/作品ID。開いたページの作品も先に読む
      if (document.documentElement.getAttribute('data-is-guest') === '1') return { ok: false, err: 'login', items: o };
      const z = {};
      const rd = (d) => {
        let n = 0, nw = 0;
        d.querySelectorAll('a.widget-antennaList-itemDefault[href*="/works/"]').forEach((a) => {
          const m = (a.getAttribute('href') || '').match(/\/works\/(\d+)/);
          if (!m) return;
          n++;
          if (z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          const t = a.querySelector('.widget-antennaList-title'), w = a.querySelector('.widget-antennaList-author');
          o.push({ title: tt(t ? t.textContent : ''), asin: '', url: 'https://kakuyomu.jp/works/' + m[1], author: w ? tt(w.textContent) : '', img: '' });
        });
        return [n, nw];
      };
      rd(document);
      for (let pg = 1; pg <= 200; pg++) {
        let c;
        try { c = rd(await getDoc('/my/antenna/works/page?genre_name=all&serial_status=all&order=last_read_at&page=' + pg)); } catch (e) { if (o.length) break; throw e; }
        if (!c[0] || (pg > 1 && !c[1])) break;
        await sleep(400);
      }    } else if (s === 'hameln') {
      // ハーメルン:お気に入り(/?mode=favo)。ページの HTML から読み取る(APIは使わない)。作品(#favo_list の div[id^=favo-id])ごとに、
      // 見出し(h3)の題名のリンク(作品のページ https://syosetu.org/novel/作品ID/)と「（作者：…）」を取る。
      // 次のページは、ページ送りのリンク(…page=2)。見つからなくても「一覧：N件」より少なければ &page= を付けて読む。新しい作品が出なくなったら終わり
      const z = {};
      const rd = (d) => {
        let nw = 0;
        d.querySelectorAll('#favo_list [id^="favo-id"] h3').forEach((h) => {
          const a = h.querySelector('a[href*="/novel/"]');
          const m = a && (a.getAttribute('href') || '').match(/\/novel\/(\d+)/);
          if (!m || z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          const w = (h.textContent || '').match(/（作者：([^）]*)）/);
          o.push({ title: tt(a.textContent), asin: '', url: 'https://syosetu.org/novel/' + m[1] + '/', author: w ? tt(w[1]) : '', img: '' });
        });
        return nw;
      };
      let u = '/?mode=favo';
      for (let pg = 1; pg <= 200; pg++) {
        const d = await getDoc(u);
        if (pg === 1 && !d.getElementById('favo_list')) return { ok: false, err: 'login', items: o };
        const nw = rd(d);
        const tm = ((d.body && d.body.textContent) || '').match(/一覧：\s*(\d+)\s*件/);
        const nl = d.querySelector('a[href*="mode=favo"][href*="page=' + (pg + 1) + '"]');
        if (!nw || !(nl || (tm && o.length < +tm[1]))) break;
        u = nl ? nl.getAttribute('href') : '/?mode=favo&page=' + (pg + 1);
        await sleep(400);
      }
    } else if (s === 'pixiv') {
      // pixiv:ブックマーク。画面と同じく /ajax/user/ユーザーID/novels/bookmarks(小説)と /ajax/user/ユーザーID/illusts/bookmarks(イラスト・漫画)を、
      // 公開(rest=show)・非公開(rest=hide)ごとに offset をずらして読む。ユーザーIDは、ページに埋め込まれたログイン中の人の ID(なければアドレスの /users/ID/)。
      // 漫画(illustType 1)だけを入れ、イラストは入れない。消された作品・見られない作品(isMasked)は除く。
      // 小説のリンクは https://www.pixiv.net/novel/show.php?id=作品ID、漫画は https://www.pixiv.net/artworks/作品ID。シリーズの小説はシリーズ名を付ける(フォルダにまとまる)。
      // 表紙の画像は、pixiv 以外のページからは表示できないので入れない
      const xn = document.getElementById('__NEXT_DATA__');
      const xg = xn && (xn.textContent || '').match(/"gaUserData":\{[^}]*"userId":"(\d+)"/);
      const xm = location.pathname.match(/^\/(?:en\/)?users\/(\d+)\//);
      const uid = xg ? xg[1] : xm ? xm[1] : '';
      if (!uid) return { ok: false, err: 'login', items: o };
      const z = {};
      let nn = 0, nm = 0;
      for (const [k, rest] of [['novels', 'show'], ['novels', 'hide'], ['illusts', 'show'], ['illusts', 'hide']]) {
        for (let off = 0; off < 20000;) {
          let d;
          try {
            d = await js(await fetch('/ajax/user/' + uid + '/' + k + '/bookmarks?tag=&offset=' + off + '&limit=' + (k === 'novels' ? 24 : 48) + '&rest=' + rest + '&lang=ja', { credentials: 'include' }));
          } catch (e) { if (k === 'novels' && rest === 'show') throw e; break; }
          const b = d && !d.error && d.body, it = b && b.works;
          if (!Array.isArray(it)) { if (k === 'novels' && rest === 'show') throw new Error('ブックマークを読み取れませんでした'); break; }
          it.forEach((w) => {
            if (!w || w.isMasked || !/^\d+$/.test(String(w.id || '')) || z[k + w.id]) return;
            z[k + w.id] = 1;
            if (k === 'novels') { nn++; o.push({ title: tt(w.title), asin: '', url: 'https://www.pixiv.net/novel/show.php?id=' + w.id, author: tt(w.userName || ''), img: '', series: typeof w.seriesTitle === 'string' && w.seriesTitle ? tt(w.seriesTitle) : undefined }); }
            else if (+w.illustType === 1) { nm++; o.push({ title: tt(w.title), asin: '', url: 'https://www.pixiv.net/artworks/' + w.id, author: tt(w.userName || ''), img: '' }); }
          });
          off += it.length;
          if (!it.length || off >= (+b.total || 0)) break;
          await sleep(400);
        }
      }
      note = '小説' + nn + '件・漫画' + nm + '件(イラストは除く)';
    } else if (s === 'booklive') {
      // ブックライブ(1.14.0 から):My本棚(/my/book-shelf)をページの HTML から読み取る。作品(ul.search_item_list の li.item)ごとに、
      // 題名のリンク(.title_ellipsis a。作品のページ /product/index/title_id/作品ID/vol_no/巻)・著者(.author_ellipsis a)・表紙(.picture img)を取る。
      // 次のページは、ページ送りの番号のリンク(.page_nav)。見つからなくても「1～N件目 / M件」の M より少なければ ?page= を付けて読む
      const z = {};
      const rd = (d) => {
        let nw = 0;
        d.querySelectorAll('ul.search_item_list > li.item').forEach((li) => {
          const a = li.querySelector('.title_ellipsis a[href*="/product/index/title_id/"]');
          const m = a && (a.getAttribute('href') || '').match(/title_id\/(\d+)/);
          if (!m || z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          const w = [...li.querySelectorAll('.author_ellipsis a')].map((x) => tt(x.textContent)).filter(Boolean).join(', ');
          o.push({ title: tt(a.textContent), asin: '', url: location.origin + a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), author: w, img: pic(li.querySelector('.picture img')) });
        });
        return nw;
      };
      let u = '/my/book-shelf';
      for (let pg = 1; pg <= 200; pg++) {
        const d = await getDoc(u);
        if (pg === 1 && !d.getElementById('bookshelf-hidden_form') && !d.querySelector('.page_nav')) return { ok: false, err: 'login', items: o };
        const nw = rd(d);
        const tm = ((d.querySelector('.page_nav p') || {}).textContent || '').match(/\/\s*(\d+)\s*件/);
        const nl = [...d.querySelectorAll('.page_nav li:not(.page_stop) a[href]')].find((a) => a.textContent.trim() === String(pg + 1));
        if (!nw || !(nl || (tm && o.length < +tm[1]))) break;
        u = nl ? nl.getAttribute('href') : '/my/book-shelf?page=' + (pg + 1);
        await sleep(400);
      }
    } else if (s === 'gplay') {
      // Google Play ブックス(1.14.0 から):ライブラリ(/books)。ページを後から組み立てるので、本の枠(gpb-volume-card の .card.ebook)が出るのを待って読む。
      // 題名(a.title)・著者(a.author)・表紙(img.refresh-cover-image)・リンク(読む画面 /books/reader?id=本のID)を取る。
      // 続きは、いちばん下の本までスクロールすると出る。ページ送りの「次」のボタンがあれば押す。画面が使うデータの取り出し口は、ログインの署名つきなので使わない
      const z = {};
      const rd = () => {
        let nw = 0;
        document.querySelectorAll('gpb-volume-card .card.ebook').forEach((c) => {
          const a = c.querySelector('a.title[href*="id="]') || c.querySelector('a.card-link[href*="id="]');
          const m = a && (a.getAttribute('href') || '').match(/[?&]id=([^&]+)/);
          if (!m || z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          const w = c.querySelector('a.author');
          o.push({ title: tt(a.getAttribute('title') || a.textContent), asin: '', url: 'https://play.google.com/books/reader?id=' + m[1], author: w ? tt(w.textContent) : '', img: pic(c.querySelector('img.refresh-cover-image, .cover img')) });
        });
        return nw;
      };
      let quiet = 0;
      for (let i = 0; i < 300; i++) {
        if (rd()) quiet = 0; else quiet++;
        if (quiet >= (o.length ? 3 : 16)) {
          const nb = [...document.querySelectorAll('.page-controls button')].find((b) => /次|Next/i.test((b.getAttribute('aria-label') || '') + ' ' + b.textContent) && !b.disabled && b.getAttribute('aria-disabled') !== 'true');
          if (nb && o.length) { nb.click(); quiet = 0; await sleep(1500); continue; }
          break;
        }
        const cs = document.querySelectorAll('gpb-volume-card');
        if (cs.length) cs[cs.length - 1].scrollIntoView();
        await sleep(o.length ? 700 : 500);
      }
      if (!o.length) return { ok: false, err: 'login', items: o };
    } else if (s === 'dbook') {
      // dブック(1.14.0 から):購入した本(/my/holdbooks/)をページの HTML から読み取る。作品(.m-basic-card)ごとに、
      // 題名(.m-basic-card__title)・著者(.m-basic-card__author)・表紙・作品の本棚(/my/holdbooks/ID/)を取る。次のページは、ページ送りの番号のリンク(.m-pager)。番号のリンクがなく、ほかのページへのリンクだけあるときは ?page= を付ける。リンクがなければ(1ページだけ)終わり
      // 1.14.1 から:作品ごとに作品の本棚(/my/holdbooks/ID/?order=a。1巻から)を開いて、巻(.m-basic-card)を1冊ずつ取り出す。巻のリンクは本のページ(/item/…/)。
      // 2冊以上ならシリーズ名(見出し .o-mypage-page-header__title)を付けてフォルダにまとめる。著者は見出しの下(__subtext)。前に作品の本棚のリンクで取り込んだ本(was)は、巻の本に置き換える
      const z = {}, ws = [];
      const pn = (d, n) => { const a = [...d.querySelectorAll('.m-pager__list a[href]')].find((x) => x.textContent.trim() === String(n)); return a ? a.getAttribute('href') : null; };
      const rd = (d) => {
        let nw = 0;
        d.querySelectorAll('.o-basic-card-list__item .m-basic-card').forEach((c) => {
          const a = c.querySelector('a[href*="/my/holdbooks/"]');
          const te = c.querySelector('.m-basic-card__title'), ae = c.querySelector('.m-basic-card__author');
          const m = a && (a.getAttribute('href') || '').match(/\/my\/holdbooks\/([^/?#]+)/);
          if (!m || !te || z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          ws.push({ t: tt(te.textContent), u: 'https://dbook.docomo.ne.jp/my/holdbooks/' + m[1] + '/', au: ae ? tt(ae.textContent) : '', img: pic(c.querySelector('.m-basic-card__image img')) });
        });
        return nw;
      };
      let u = '/my/holdbooks/';
      for (let pg = 1; pg <= 200; pg++) {
        const d = await getDoc(u);
        if (pg === 1 && !d.querySelector('.p-card-list, .o-mypage-page-header')) return { ok: false, err: 'login', items: o };
        const nw = rd(d);
        if (!nw || !d.querySelector('.m-pager__list a[href]')) break;
        u = pn(d, pg + 1) || '/my/holdbooks/?page=' + (pg + 1);
        await sleep(400);
      }
      let nser = 0;
      for (const x of ws) {
        const vs = [], vz = {};
        let sn = '', sa = '', vu = x.u + '?order=a';
        try {
          for (let sp = 1; sp <= 30 && vu; sp++) {
            const d = await getDoc(vu);
            const h = d.querySelector('.o-mypage-page-header__title'), b = d.querySelector('.o-mypage-page-header__subtext');
            if (h && !sn) sn = tt(h.textContent);
            if (b && !sa) sa = tt(b.textContent);
            let nw = 0;
            d.querySelectorAll('.o-basic-card-list__item .m-basic-card').forEach((c) => {
              const a = c.querySelector('a[href*="/item/"]'), te = c.querySelector('.m-basic-card__title');
              const iu = a ? abs(a.getAttribute('href')) : '';
              if (!iu || !te || vz[iu]) return;
              vz[iu] = 1;
              nw++;
              vs.push({ t: tt(te.textContent), u: iu, img: pic(c.querySelector('.m-basic-card__image img')) });
            });
            vu = nw ? pn(d, sp + 1) : null;
            await sleep(300);
          }
        } catch (e) { /* 作品の本棚が読めなければ、読めた巻まで(1冊も読めなければ作品のまま)にする */ }
        if (vs.length > 1) { nser++; vs.forEach((y) => o.push({ title: y.t, asin: '', url: y.u, author: sa || x.au, img: y.img, series: sn || x.t, simg: x.img, was: x.u })); }
        else if (vs.length) o.push({ title: vs[0].t, asin: '', url: vs[0].u, author: sa || x.au, img: vs[0].img || x.img, was: x.u });
        else o.push({ title: x.t, asin: '', url: x.u, author: x.au, img: x.img });
      }
      note = ws.length + '作品・' + o.length + '冊(シリーズ' + nser + '作品は巻ごと)';
    } else if (s === 'mangazenkan') {
      // 漫画全巻ドットコム(1.14.0 から):電子書籍本棚。画面が使う /api/v2/ebook/titles/?hide_hidden=1&page=N を読む
      // (contents.object_list に作品ごとの title_id・title_name・thumbnail_url、contents.max_page が最後のページ)。作品のページは /mypage/mybooks/title/作品ID/。著者は一覧にない
      // 1.14.1 から:作品ごとに、作品のページが使う /api/v2/ebook/title/作品ID/ を読んで、巻(contents.object_list の content_name・thumbnail_url・product_id・order_in_title)を1冊ずつ取り出す。
      // 巻のリンクは、作品のページに巻の商品ID を付けたもの(…/title/作品ID/?vol=商品ID)。2冊以上ならシリーズ名(contents.title.title_name)を付けてフォルダにまとめる。前に作品のページのリンクで取り込んだ本(was)は、巻の本に置き換える
      const ws = [], z = {};
      for (let pg = 1; pg <= 200; pg++) {
        let d;
        try { d = await js(await fetch('/api/v2/ebook/titles/?hide_hidden=1&page=' + pg, { credentials: 'include' })); } catch (e) { if (pg === 1) return { ok: false, err: 'login', items: o }; throw e; }
        const c = d && d.contents, it = c && c.object_list;
        if (!Array.isArray(it)) { if (pg === 1) return { ok: false, err: 'login', items: o }; throw new Error('本棚を読み取れませんでした'); }
        it.forEach((b) => {
          const id = String((b && b.title_id) || '');
          if (!/^\d+$/.test(id) || z[id]) return;
          z[id] = 1;
          ws.push({ id, t: tt(b.title_name), u: 'https://www.mangazenkan.com/mypage/mybooks/title/' + id + '/', img: pic({ getAttribute: () => b.thumbnail_url || '' }) });
        });
        if (!it.length || pg >= (+c.max_page || 1)) break;
        await sleep(400);
      }
      let nser = 0;
      for (const x of ws) {
        const vs = [], vz = {};
        let sn = '';
        try {
          const d = await js(await fetch('/api/v2/ebook/title/' + x.id + '/', { credentials: 'include' }));
          const c = d && d.contents;
          const it = c && Array.isArray(c.object_list) ? c.object_list.slice() : [];
          it.sort((a, b) => (+(a && a.order_in_title) || 0) - (+(b && b.order_in_title) || 0));
          it.forEach((v) => {
            const pid = String((v && v.product_id) || '');
            if (!/^\w+$/.test(pid) || vz[pid]) return;
            vz[pid] = 1;
            vs.push({ t: tt(v.content_name || v.product_name || ''), u: x.u + '?vol=' + pid, img: pic({ getAttribute: () => v.thumbnail_url || '' }) });
          });
          if (c && c.title && c.title.title_name) sn = tt(c.title.title_name);
        } catch (e) { /* 巻が読めなければ作品のままにする */ }
        if (vs.length > 1) { nser++; vs.forEach((y) => o.push({ title: y.t, asin: '', url: y.u, author: '', img: y.img, series: sn || x.t, simg: x.img, was: x.u })); }
        else if (vs.length) o.push({ title: vs[0].t, asin: '', url: vs[0].u, author: '', img: vs[0].img || x.img, was: x.u });
        else o.push({ title: x.t, asin: '', url: x.u, author: '', img: x.img });
        await sleep(300);
      }
      note = ws.length + '作品・' + o.length + '冊(シリーズ' + nser + '作品は巻ごと)';
    } else if (s === 'dlsite' && location.hostname === 'play.dlsite.com') {
      // DLsite(1.14.1 から DLsite Play のライブラリ play.dlsite.com を開く):ページを後から組み立て、見えている作品の行(data-index)だけを出すので、いちばん下の行までスクロールしながら読む。
      // 作品(a[href*="/work/作品番号"] の中に作品名 [class*="_workName_"] があるもの)ごとに、題名・作者(_authorName_。空ならサークル _makerName_)・表紙・リンク(https://play.dlsite.com/work/作品番号)を取る。
      // 取り込むのは本として読むもの(ジャンルの札 [class*="_label_"] が data-variant="books" か、マンガ・ノベルなど)だけ。札がない作品は入れる。新しい作品が出なくなったら終わり
      const z = {};
      let skip = 0, quiet = 0;
      const rd = () => {
        let nw = 0;
        document.querySelectorAll('a[href*="/work/"]').forEach((a) => {
          const m = (a.getAttribute('href') || '').match(/\/work\/([A-Z]{2}\d+)/), ne = a.querySelector('[class*="_workName_"]');
          if (!m || !ne || z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          const lb = [...a.querySelectorAll('[class*="_label_"]')];
          if (lb.length && !lb.some((x) => x.getAttribute('data-variant') === 'books' || /マンガ|ノベル|小説|書籍|コミック|劇画/.test(x.textContent))) { skip++; return; }
          const ae = a.querySelector('[class*="_authorName_"]'), me = a.querySelector('[class*="_makerName_"]');
          o.push({ title: tt(ne.textContent), asin: '', url: 'https://play.dlsite.com/work/' + m[1], author: tt((ae && ae.textContent.trim()) || (me && me.textContent) || ''), img: pic(a.querySelector('img[class*="_image_"]') || a.querySelector('img')) });
        });
        return nw;
      };
      for (let i = 0; i < 600; i++) {
        if (rd()) quiet = 0; else quiet++;
        if (quiet >= ((o.length || skip) ? 4 : 16)) break;
        const cs = document.querySelectorAll('[data-index]');
        if (cs.length) cs[cs.length - 1].scrollIntoView();
        await sleep((o.length || skip) ? 700 : 500);
      }
      if (!o.length && !skip) return { ok: false, err: 'login', items: o };
      note = '本のみ(マンガ・ノベル)。音声・ゲームなど' + skip + '件は除く';
    } else if (s === 'dlsite') {
      // DLsite(1.14.0 から):購入履歴(/mypage/userbuy)・注文ごとのダウンロード(/download/productlist/=/order_no/…)。作品の行から読み取る。開いたページを先に読む。
      // 行は、作品の表(table.work_list_main)の行。なければ、作品のページへのリンク(/work/=/product_id/)を含む行(tr・li)。
      // 取り込むのは本として読むもの(ジャンルのアイコンが マンガ icon_MNG・ノベル icon_NRE)だけ。ゲーム・音声・動画・CG集などは入れない(ジャンルのアイコンがない行は入れる)。
      // 題名(.work_name a)・サークル(.maker_name)・作品のページ(/work/=/product_id/RJ番号.html)・表紙を取る。次のページは、/page/N のリンク
      const z = {};
      let skip = 0;
      const rows = (d) => {
        const r = [...d.querySelectorAll('table.work_list_main tr')];
        if (!r.length) d.querySelectorAll('a[href*="/work/=/product_id/"]').forEach((a) => { const x = a.closest('tr') || a.closest('li'); if (x && !r.includes(x)) r.push(x); });
        return r;
      };
      const rd = (d) => {
        let nw = 0;
        rows(d).forEach((tr) => {
          const a = tr.querySelector('.work_name a[href*="/work/"]') || [...tr.querySelectorAll('a[href*="/work/=/product_id/"]')].find((y) => y.textContent.trim());
          const m = a && (a.getAttribute('href') || '').match(/product_id\/([A-Z]{2}\d+)/);
          if (!m || !a.textContent.trim() || z[m[1]]) return;
          z[m[1]] = 1;
          nw++;
          const gs = [...tr.querySelectorAll('[class^="icon_"], [class*=" icon_"]')].map((x) => (x.className.match(/(?:^|\s)icon_([A-Z]{3})(?:\s|$)/) || [])[1]).filter(Boolean);
          const ok = !gs.length || gs.some((g) => g === 'MNG' || g === 'NRE');
          if (!ok) { skip++; return; }
          const so = tr.querySelector('.work_thumb source[srcset]'), ie = tr.querySelector('.work_thumb img');
          const iu = so ? so.getAttribute('srcset').split(' ')[0] : ie ? ie.getAttribute('src') : '';
          const we = tr.querySelector('.maker_name');
          o.push({ title: tt(a.textContent), asin: '', url: 'https://www.dlsite.com' + a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), author: we ? tt(we.textContent) : '', img: pic({ getAttribute: () => iu || '' }) });
        });
        return nw;
      };
      let d = document;
      for (let pg = 1; pg <= 200; pg++) {
        const nw = rd(d);
        const nl = d.querySelector('a[href*="/page/' + (pg + 1) + '"]');
        if (!nw || !nl) break;
        await sleep(400);
        d = await getDoc(nl.getAttribute('href'));
      }
      note = '本のみ(マンガ・ノベル)。ゲーム・音声など' + skip + '件は除く';
    }
    return { ok: true, items: o, note };
  } catch (e) {
    return { ok: false, err: 'fail', why: String((e && e.message) || e).slice(0, 120), items: o };
  }
}
