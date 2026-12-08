// 楽天Kobo マイライブラリで、電子本棚から開いた本(#ebs-read=商品ID)を、そのまま「ブラウザで読む」の画面で開く。
// 「ブラウザで読む」は押すたびに使い捨てのURLを受け取る仕組みなので、ここでライブラリと同じ方法でURLを受け取る。
(function () {
  var KEY = 'ebsKoboPending';
  var LOGIN = 'https://login.account.rakuten.com/sso/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: 'rakuten_kobo_web', scope: 'openid',
    redirect_uri: 'https://books.rakuten.co.jp/e-book/kobo/library/',
  });

  // 「ストアから本を読み込む」で開いたページでは何もしない
  if (location.hash === '#ebs-update') return;

  var m = location.hash.match(/^#ebs-read=([\w-]+)$/);
  // 目印はアドレスから消しておく(再読み込みでまた開かないように)
  if (m) history.replaceState(history.state, '', location.pathname + location.search);

  chrome.storage.local.get(KEY, function (st) {
    var p = st && st[KEY];
    chrome.storage.local.remove(KEY);
    // ログイン画面を通ると目印が消えるので、電子本棚で押したときに覚えておいた本を使う(5分以内)
    var fresh = p && Date.now() - p.t < 5 * 60 * 1000;
    var id = m ? m[1] : (fresh ? p.id : '');
    if (id) read(id, m ? 0 : p.n || 0);
  });

  function read(id, tries) {
    fetch('/e-book/kobo/library/web-api/webreaderAuthLink', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ productId: id }),
    }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        var r = (d && d.result) || {};
        if (r.resultStatus === '01') {
          // ログインが切れている:ログインしたあと、もう一度この本を開く(1回まで)
          if (tries >= 1) return note('ログインが確認できなかったため、本を開けませんでした。');
          var v = {}; v[KEY] = { id: id, t: Date.now(), n: tries + 1 };
          chrome.storage.local.set(v, function () { location.href = LOGIN; });
          return;
        }
        if (r.resultCode === '00' && /^https:\/\//.test(r.url || '')) { location.replace(r.url); return; }
        note('この本はブラウザでは開けませんでした。アプリで読むか、一覧の「ブラウザで読む」を試してください。');
      })
      .catch(function () { note('本を開けませんでした。一覧の「ブラウザで読む」から開いてください。'); });
  }

  // 画面の上に短いお知らせを出す
  function note(msg) {
    function show() {
      var d = document.createElement('div');
      d.textContent = '電子本棚: ' + msg;
      d.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483647;background:#333;color:#fff;padding:10px 16px;border-radius:8px;font:14px sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3)';
      document.documentElement.appendChild(d);
      setTimeout(function () { d.remove(); }, 8000);
    }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  }
})();
