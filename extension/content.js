// 電子本棚のページ(ebook-shelf.html)と拡張機能の橋渡し。
// ページからの「更新して」を拡張機能に伝え、結果をページに返す。
(function () {
  if (!document.querySelector('meta[name="app"][content="ebook-shelf"]')) return;

  // 読み込みは接続(port)を使い、サービスごとの進み具合(step)・結果(progress)・終わり(done)をページに伝える。
  // ページの「止める」(cancel)も、この接続で拡張機能に伝える
  var port = null, finished = false;
  window.addEventListener('message', function (e) {
    if (e.source !== window || !e.data || e.data.src !== 'ebs-page') return;
    if (e.data.type === 'cancel') { if (port) port.postMessage({ type: 'cancel' }); return; }
    // ログインしていないサービスを、ログインして読み込むか飛ばすか(1.7.0 から)
    if (e.data.type === 'login') { if (port) port.postMessage({ type: 'login', act: String(e.data.act || '') }); return; }
    // ログインしているサービスを確かめる(1.11.0 から)。結果 state は {サービス: true/false}(分からないサービスは入らない)
    if (e.data.type === 'logincheck') {
      var back = function (st, err) { window.postMessage({ src: 'ebs-ext', type: 'loginstate', state: st || {}, error: err || '' }, '*'); };
      try {
        chrome.runtime.sendMessage({ type: 'ebs-logincheck' }, function (r) {
          var err = chrome.runtime.lastError ? String(chrome.runtime.lastError.message || 'error') : '';
          back(r && r.state, err || (r && r.error));
        });
      } catch (x) { back({}, String(x && x.message || x)); }
      return;
    }
    if (e.data.type !== 'update' || port) return;
    var stores = Array.isArray(e.data.stores) ? e.data.stores : [];
    finished = false;
    try { port = chrome.runtime.connect({ name: 'ebs-update' }); } catch (x) {
      window.postMessage({ src: 'ebs-ext', type: 'done', cancelled: false, error: String(x && x.message || x) }, '*');
      return;
    }
    var my = port;
    port.onMessage.addListener(function (m) {
      if (!m || !m.type) return;
      if (m.type === 'done') finished = true;
      window.postMessage({ src: 'ebs-ext', type: m.type, store: m.store, i: m.i, n: m.n, result: m.result, cancelled: m.cancelled, again: !!m.again }, '*');
      // 終わったら接続を閉じる(閉じないと、次の「読み込む」を受け付けず、ずっと読み込み中になる。1.7.1 で修正)
      if (m.type === 'done') { try { my.disconnect(); } catch (x) { /* もう切れている */ } if (port === my) port = null; }
    });
    port.onDisconnect.addListener(function () {
      // 終わりの知らせがないまま切れたら、途中で終わったことにする
      if (!finished) {
        var err = chrome.runtime.lastError ? String(chrome.runtime.lastError.message || 'error') : '';
        window.postMessage({ src: 'ebs-ext', type: 'done', cancelled: true, error: err }, '*');
      }
      if (port === my) port = null;
    });
    port.postMessage({ type: 'start', stores: stores, ask: e.data.ask === true });
  });

  // 楽天Koboの本を開いたとき、どの本かを覚えておく。
  // ログインが切れていてログイン画面を通っても、ログイン後にその本を開けるようにするため(kobo.js が使う)
  function remember(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href*="#ebs-read="]');
    var m = a && a.href.match(/^https:\/\/books\.rakuten\.co\.jp\/e-book\/kobo\/library\/.*#ebs-read=([\w-]+)$/);
    if (m) chrome.storage.local.set({ ebsKoboPending: { id: m[1], t: Date.now(), n: 0 } });
  }
  document.addEventListener('click', remember, true);
  document.addEventListener('auxclick', remember, true);

  // 拡張機能が入っていることをページに知らせる(「ストアから本を読み込む」ボタンが出る)
  // caps:この版でできること(login:ログインしているかを確かめる。1.11.0 から)
  window.postMessage({ src: 'ebs-ext', type: 'ready', caps: ['login'] }, '*');
})();
