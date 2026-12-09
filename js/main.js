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
});
migrate();
render();
