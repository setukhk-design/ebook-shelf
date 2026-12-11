// honto の作品ページで、電子本棚から開いた本(#ebs-read=商品ID)を、そのまま「ブラウザで読む」の画面で開く。
// 「ブラウザで読む」は押すたびに読む画面のURLを受け取る仕組みなので、シリーズの本棚と同じ方法でURLを受け取る
// (/view_interface.php に browserViewer=1・商品ID を送ると {url} が返る。ログインしていなければ開けない)
(function () {
  var m = location.hash.match(/^#ebs-read=(\d+)$/);
  if (!m) return;
  // 目印はアドレスから消しておく(再読み込みでまた開かないように)
  history.replaceState(history.state, '', location.pathname + location.search);
  var id = m[1];

  // 送り先と、送るときに必要な番号(シリーズの本棚のページに書いてある)
  fetch('/my/shelf/series.html', { credentials: 'include' })
    .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); })
    .then(function (t) {
      var u = t.match(/HC\.Ajax\.url\s*=\s*["']([^"']+)["']/),
        b = t.match(/HC\.Ajax\.blockData\[\d+\]\s*=\s*\{\s*blockId\s*:\s*(\d+)\s*,\s*className\s*:\s*'(MemMyBookShelfSeriesPc)'/);
      if (!u || !b || u[1].charAt(0) !== '/') throw new Error('format');
      return fetch(u[1], {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
        body: new URLSearchParams({ browserViewer: '1', prdId: id, isPart: 'true', noResponse: 'false', blockId: b[1], className: b[2] }),
      });
    })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && /^https:\/\//.test(d.url || '')) { location.replace(d.url); return; }
      throw new Error('no url');
    })
    .catch(function () {
      note('本を開けませんでした。honto にログインしてから、もう一度電子本棚から開くか、このページの「読む」から開いてください。');
    });

  // 画面の上に短いお知らせを出す
  function note(msg) {
    function show() {
      var d = document.createElement('div');
      d.textContent = '電子本棚: ' + msg;
      d.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483647;background:#333;color:#fff;padding:10px 16px;border-radius:8px;font:14px sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);max-width:90vw';
      document.documentElement.appendChild(d);
      setTimeout(function () { d.remove(); }, 10000);
    }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  }
})();
