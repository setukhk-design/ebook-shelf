// 電子本棚のページ(ebook-shelf.html)と拡張機能の橋渡し。
// ページからの「更新して」を拡張機能に伝え、結果をページに返す。
(function () {
  if (!document.querySelector('meta[name="app"][content="ebook-shelf"]')) return;

  window.addEventListener('message', function (e) {
    if (e.source !== window || !e.data || e.data.src !== 'ebs-page') return;
    if (e.data.type !== 'update') return;
    var stores = Array.isArray(e.data.stores) ? e.data.stores : [];
    chrome.runtime.sendMessage({ type: 'ebs-update', stores: stores }, function (res) {
      var err = chrome.runtime.lastError ? String(chrome.runtime.lastError.message || 'error') : '';
      window.postMessage({ src: 'ebs-ext', type: 'result', results: res || {}, error: err }, '*');
    });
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
  window.postMessage({ src: 'ebs-ext', type: 'ready' }, '*');
})();
