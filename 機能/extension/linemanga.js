// LINE マンガの本の詳細ページで、電子本棚から開いた本(#ebs-read=本のID)を、そのまま読む画面で開く。
// 本棚で表紙を押したときと同じく、/api/buy/reserve/post に本のIDを送って読む画面のURL(result.dl_link)を受け取る
// (送るときは、クッキーの XSRF-TOKEN も付ける。ログインしていなければ開けない)。
// 受け取るのは読む画面のURLだけで、購入の画面(payment_url)には進まない
(function () {
  var m = location.hash.match(/^#ebs-read=(\w+)$/);
  if (!m) return;
  // 目印はアドレスから消しておく(再読み込みでまた開かないように)
  history.replaceState(history.state, '', location.pathname + location.search);
  var id = m[1],
    tk = (document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/) || [])[1] || '';

  fetch('/api/buy/reserve/post', {
    method: 'POST', credentials: 'include', cache: 'no-cache',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
    body: new URLSearchParams({ 'XSRF-TOKEN': tk, book_id: id, callback_type: '1' }),
  })
    .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(function (d) {
      var r = (d && d.result) || {};
      if (r.dl_link) {
        var u = new URL(r.dl_link, location.origin);
        if (u.protocol === 'https:') { location.replace(u.href); return; }
      }
      throw new Error(r.login_link ? 'login' : 'no url');
    })
    .catch(function (e) {
      note(e && e.message === 'login'
        ? 'LINE マンガにログインしてから、もう一度電子本棚から開いてください。'
        : '本を開けませんでした。LINE マンガにログインしてから、もう一度電子本棚から開くか、このページの「読む」から開いてください。');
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
