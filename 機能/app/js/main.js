// 仕上げ:編集画面などを枠の外のクリックで閉じるようにし、古い形のデータを直してから本棚を表示する
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

// 編集画面などの白い枠の外(暗い部分)をクリックしたら、キャンセルと同じく閉じる。
// 枠の中で押して外で離した(文字の選択など)ときは閉じない
document.querySelectorAll('dialog').forEach(function(d){
  var downOut=false;
  function out(e){
    var r=d.getBoundingClientRect();
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
  }
  d.addEventListener('pointerdown',function(e){downOut=e.target===d&&out(e)});
  d.addEventListener('click',function(e){if(downOut&&e.target===d&&out(e))d.close();downOut=false});
  // 開いている間に出たお知らせ(枠の中に入れたもの)は、閉じたら画面に戻す
  d.addEventListener('close',function(){var t=$('#toast');if(t&&d.contains(t))document.body.appendChild(t)});
});
// ボタンで出したメニュー(並べ替え・表示・サービス・?・購入済み一覧)、
// ▶ で開いた欄(「同期・追加・取り込み」「完全に削除した本」など)も、枠の外を押したら閉じる。
// 合言葉のウィンドウと同じく、そのときの押した操作は閉じるだけにし、表紙などを押しても本は開かない
// (スクロールなどで押す操作にならなかったときは閉じない。▶ の欄の中の ▶ の欄は、外側の欄が閉じるときに一緒に隠れる)
(function(){
  var shut=null;
  function vis(x){return !!(x&&x.getClientRects().length)}
  // 開いているもの:[枠, 閉じる関数]。枠の中(メニューは開くボタンも含む)を押したときは閉じない
  function opened(){
    var r=[];
    [].forEach.call(document.querySelectorAll('.mw'),function(w){
      var m=w.querySelector('.menu');if(m&&!m.hidden)r.push([w,closeMenus])
    });
    [].forEach.call(document.querySelectorAll('details[open]'),function(d){
      if(vis(d)&&!d.parentNode.closest('dialog,details,.menu'))r.push([d,function(){d.open=false;if(d.classList.contains('gonebox'))goneOpen=false}])
    });
    return r
  }
  window.addEventListener('pointerdown',function(e){
    shut=null;
    if(!e.isTrusted||e.button>0||document.querySelector('dialog[open]'))return;
    var t=e.target;if(!t||!t.closest||t.closest('#toast'))return;
    var o=opened().filter(function(x){return !x[0].contains(t)&&!(x[2]&&x[2].contains(t))});
    if(o.length)shut=o
  },true);
  // 開いている間は、開いたもの(と開くボタン)以外を押せない・反応しない状態にする(表紙にカーソルを重ねてもタイトルを出さない)。
  // 外を押すと、押した先は画面の地(body)になり、上の処理で閉じる。開いたものには popact、画面には popopen を付ける
  var pend=false;
  function mark(){
    pend=false;
    var o=opened();
    [].forEach.call(document.querySelectorAll('.popact'),function(x){x.classList.remove('popact')});
    o.forEach(function(x){x[0].classList.add('popact');if(x[2])x[2].classList.add('popact')});
    document.documentElement.classList.toggle('popopen',o.length>0)
  }
  function later(){if(!pend){pend=true;Promise.resolve().then(mark)}}
  new MutationObserver(later).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
  document.addEventListener('toggle',later,true);
  // 閉じるときに押した指で、本のドラッグ(長押し)を始めない
  window.addEventListener('touchstart',function(e){if(shut)e.stopPropagation()},true);
  window.addEventListener('dragstart',function(e){if(shut){e.preventDefault();e.stopPropagation()}},true);
  window.addEventListener('click',function(e){
    if(!shut||!e.isTrusted)return;
    var o=shut;shut=null;
    e.preventDefault();e.stopPropagation();
    o.forEach(function(x){x[1]()})
  },true);
})();
migrate();
render();
histInit();
// 一手戻る:ボタンと Ctrl+Z(Mac は ⌘+Z)。文字の入力中・編集画面などが開いているときは、ブラウザの元に戻すに任せる
$('#undoBtn').onclick=stepBack;
document.addEventListener('keydown',function(e){
  if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||(e.key||'').toLowerCase()!=='z')return;
  var t=e.target;
  if(document.querySelector('dialog[open]')||(t&&t.closest&&t.closest('input,textarea,select,[contenteditable="true"]')))return;
  e.preventDefault();stepBack()
});
