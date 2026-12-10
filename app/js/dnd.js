// フォルダの解除と、ドラッグ&ドロップ(パソコンはマウス、スマホ・タブレットは長押し)・自由な並び替え
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

function disbandQuiet(id){
  var p=fdata[id].parent||'';if(p&&!fdata[p])p='';
  fkids(id).forEach(function(k){fdata[k].parent=p});
  books.forEach(function(b){b.fids=b.fids.filter(function(x){return x!==id})});
  delete fdata[id];return p;
}
function disband(id){
  var u=snap(),
    nm=fdata[id]?fdata[id].name:'';
  folder=disbandQuiet(id);
  save();
  render();
  toast('フォルダ「'+nm+'」を解除しました。',u)
}
$('#dis').onclick=function(){disband(folder)};
function curParent(){return ((view==='all'||ctFolderView())&&folder)?folder:''}
function dndOk(){return !selMode}
function clearDrop(){
  document.querySelectorAll('.dropt,.ins-a,.ins-b').forEach(function(x){x.classList.remove('dropt','ins-a','ins-b')})
}
// 外に出す枠(画面の上と下)
function outZones(on){document.querySelectorAll('.outzone').forEach(function(z){z.hidden=!on})}
function endDrag(){drag=null;outZones(false);clearDrop()}
// フォルダの中から外(fid のフォルダ、'' なら一番上)へ出す
function outTo(it,fid){
  var cp=curParent();if(!cp)return;
  if(it.t==='b'){
    var b=books.filter(function(x){return x.id===it.id})[0];if(!b)return;
    b.fids=b.fids.filter(function(x){return x!==cp});if(fid&&b.fids.indexOf(fid)<0)b.fids.push(fid);
  }else if(fdata[it.id])fdata[it.id].parent=fid;
}
// 要素を「外に出す」ドロップ先にする。getFid は出し先のフォルダID('' なら一番上)を返す
function outTarget(elm,getFid){
  var h={
    over:function(e){if(drag&&curParent()){e.preventDefault();elm.classList.add('dropt')}},
    leave:function(){elm.classList.remove('dropt')},
    drop:function(e){
      if(!drag||!curParent())return;e.preventDefault();
      var it=drag,fid=getFid(),nm=nameOf(it),u=snap();endDrag();outTo(it,fid);save();render();
      toast('「'+nm+'」を'+(fid&&fdata[fid]?'「'+fdata[fid].name+'」に':'フォルダの外に')+'出しました。',u);
    }
  };
  elm._dnd=h;
  elm.addEventListener('dragover',h.over);elm.addEventListener('dragleave',h.leave);elm.addEventListener('drop',h.drop);
}
function upFid(){return fdata[folder]?(fdata[folder].parent||''):''}
outTarget($('#outzone'),upFid);
outTarget($('#outzone2'),upFid);
outTarget($('#back'),upFid);
function startDrag(card,item){
  drag=item;card.classList.add('dragging');
  // フォルダの中にいるときは「外に出す」枠を画面の上と下に出す(ドラッグ開始と同時に画面を変えると止まることがあるので少し遅らせる)
  if(curParent())setTimeout(function(){if(drag)outZones(true)},0);
}
function mkDnd(card,item){
  if(!dndOk())return;
  var h={
    over:function(e){
      if(!drag||(drag.t===item.t&&drag.id===item.id))return;e.preventDefault();
      var z=dropZone(e,card);
      card.classList.toggle('dropt',z==='c');
      card.classList.toggle('ins-b',z==='b');
      card.classList.toggle('ins-a',z==='a');
    },
    leave:function(){card.classList.remove('dropt','ins-a','ins-b')},
    drop:function(e){
      e.preventDefault();card.classList.remove('dropt','ins-a','ins-b');
      if(!drag||(drag.t===item.t&&drag.id===item.id))return;
      var z=dropZone(e,card);
      // 端なら並び替え、真ん中ならフォルダに入れる/まとめる
      if(z!=='c'){var it=drag;endDrag();reorder(it,item,z==='a')}else dropOn(item);
    }
  };
  card._dnd=h;
  // スマホ・iPad は長押しで動かす(下の touchDnd)。ブラウザのドラッグは使わない
  if(MOBILE){card._item=item;return}
  card.draggable=true;
  card.addEventListener('dragstart',function(e){
    startDrag(card,item);
    try{
      e.dataTransfer.setData('text/plain',item.t+':'+item.id);
      e.dataTransfer.effectAllowed='move'
    }catch(x){}
  });
  card.addEventListener('dragend',function(){endDrag();card.classList.remove('dragging')});
  card.addEventListener('dragover',h.over);
  card.addEventListener('dragleave',h.leave);
  card.addEventListener('drop',h.drop);
}
// スマホ・iPad:本やフォルダを長押し(0.4秒)すると持ち上がり、指を動かして離したところに移す。
// (iPad の Safari などはブラウザのドラッグがうまく動かないので、指の動きを自分で追う)
(function touchDnd(){
  if(!MOBILE)return;
  var timer=0,card=null,sx=0,sy=0,lx=0,ly=0,cur=null,moved=false,justDragged=0,ghost=null,gx=0,gy=0;
  // 指に付いて動く表紙のコピー(パソコンのドラッグで表紙がカーソルに付いてくるのと同じ見え方にする)
  function makeGhost(c){
    var cv=c.querySelector('.cover');if(!cv)return;var r=cv.getBoundingClientRect();
    // 本棚と同じ見た目にするため、本棚と同じクラスの枠 > .book で包む。
    // iPad の Safari が触っている本棚の中身の変化やリンクに反応しないよう、本棚の外(body)に置き、表紙はリンクではない div で作る
    var g=document.createElement('div');
    g.className=cv.className;
    g.setAttribute('style',cv.getAttribute('style')||'');
    g.innerHTML=cv.innerHTML;
    [].forEach.call(g.querySelectorAll('a,button'),function(x){x.removeAttribute('href');x.tabIndex=-1});
    var bk=document.createElement('div');bk.className='book';bk.appendChild(g);
    ghost=document.createElement('div');
    ghost.className=c.parentNode.className;
    ghost.setAttribute('aria-hidden','true');
    ghost.appendChild(bk);
    gx=sx-r.left;
    gy=sy-r.top;
    ghost.style.cssText='display:block;position:fixed;margin:0;padding:0;left:0;top:0;width:'+r.width+'px;z-index:1000;pointer-events:none;opacity:.9;filter:drop-shadow(0 10px 14px rgba(0,0,0,.35));transition:none';
    document.body.appendChild(ghost);moveGhost(sx,sy);
  }
  function moveGhost(x,y){if(ghost)ghost.style.transform='translate('+(x-gx)+'px,'+(y-gy)+'px) scale(1.05)'}
  function fake(t){return {clientX:t.clientX,clientY:t.clientY,preventDefault:function(){}}}
  function targetAt(x,y){
    var e=document.elementFromPoint(x,y);
    while(e&&!e._dnd)e=e.parentElement;
    return e;
  }
  function cancel(){clearTimeout(timer);timer=0}
  function finish(){if(card)card.classList.remove('dragging');if(ghost)ghost.remove();ghost=null;card=null;cur=null}
  $('#grid').addEventListener('touchstart',function(e){
    if(e.touches.length!==1||selMode){cancel();return}
    var c=e.target.closest('.book');
    // 表紙の上の ☆・✎ などのボタンでは動かさない(フォルダの表紙は button なので、表紙そのものは除く)
    var ctl=e.target.closest('button,input,select,textarea,label');
    if(!c||!c._item||(ctl&&!ctl.classList.contains('cover')))return;
    var t=e.touches[0];sx=t.clientX;sy=t.clientY;moved=false;cancel();
    timer=setTimeout(function(){
      timer=0;
      card=c;
      startDrag(c,c._item);
      makeGhost(c);
      if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}
    },400);
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    var t=e.touches[0];if(!t)return;
    if(timer){if(Math.abs(t.clientX-sx)>10||Math.abs(t.clientY-sy)>10)cancel();return}
    if(!drag||!card)return;
    e.preventDefault();moved=true;lx=t.clientX;ly=t.clientY;moveGhost(lx,ly);
    var tg=targetAt(t.clientX,t.clientY);
    if(cur&&cur!==tg)cur._dnd.leave();
    cur=tg;if(tg)tg._dnd.over(fake(t));
    // 画面の上下の端では少しずつスクロールする
    if(t.clientY<60)window.scrollBy(0,-12);else if(t.clientY>innerHeight-60)window.scrollBy(0,12);
  },{passive:false});
  function up(e){
    if(timer){cancel();return}
    if(!drag||!card)return;
    e.preventDefault();justDragged=Date.now();
    var t=e.changedTouches[0],tg=t?targetAt(t.clientX,t.clientY):null;
    finish();
    if(tg&&moved)tg._dnd.drop(fake(t));
    if(drag)endDrag();
  }
  document.addEventListener('touchend',up,{passive:false});
  // ブラウザが途中で指の動きの追跡をやめたとき(iPad の Safari で起きることがある)は、最後に指があった場所に置く
  document.addEventListener('touchcancel',function(){
    cancel();if(!drag||!card)return;
    var tg=moved?targetAt(lx,ly):null;justDragged=Date.now();finish();
    if(tg)tg._dnd.drop({clientX:lx,clientY:ly,preventDefault:function(){}});
    if(drag)endDrag();
  });
  // 長押しで動かしたあとに、表紙のリンクなどが開かないようにする
  document.addEventListener('click',function(e){
    if(Date.now()-justDragged<600){e.preventDefault();e.stopPropagation()}
  },true);
})();
// 自由な並び替え
var curSeq=[];
function itemObj(x){return x.t==='b'?(x.b||books.filter(function(b){return b.id===x.id})[0]):fdata[x.id]}
// ドロップした位置:'b'(前)・'a'(後)・'c'(真ん中:フォルダに入れる/まとめる)。左右(リストは上下)の端の3割ずつを前後とする
function dropZone(e,card){
  if(view==='dups')return 'c';
  var r=card.getBoundingClientRect();
  if(layout==='list'){var y=(e.clientY-r.top)/r.height;return y<.3?'b':y>.7?'a':'c'}
  var x=(e.clientX-r.left)/r.width;return x<.3?'b':x>.7?'a':'c';
}
// src を tgt の前(after=false)か後ろに移す。表示中の並びの中で、ord の値を付け直す
function reorder(src,tgt,after){
  var u=snap();
  var same=function(a,b){return a.t===b.t&&a.id===b.id};
  var S=curSeq.filter(function(x){return itemObj(x)});
  if(!S.some(function(x){return same(x,src)})||!S.some(function(x){return same(x,tgt)}))return;
  // 使える ord の値(足りない分は、今いちばん小さい値より前に作る)
  var os=S.map(function(x){return itemObj(x).ord}).filter(function(v){return typeof v==='number'}).sort(function(a,b){return a-b});
  var m=os.length?os[0]:0;while(os.length<S.length)os.unshift(--m);
  for(var i=1;i<os.length;i++)if(os[i]<=os[i-1])os[i]=os[i-1]+0.001;
  var mv=S.filter(function(x){return same(x,src)})[0],N=S.filter(function(x){return !same(x,src)});
  var k=N.findIndex(function(x){return same(x,tgt)})+(after?1:0);N.splice(k,0,mv);
  N.forEach(function(x,i){itemObj(x).ord=os[i]});
  if(sort!=='manual'){
    sort='manual';
    try{localStorage.setItem('ebookshelf:sort',sort)}catch(e){}
    sortUi();
    toast('並べ替えを「自由な並び」にしました。',u)
  }
  save();render();
}
var dd=$('#dd'),ddSrc=null,ddTgt=null;
function nameOf(it){
  return it.t==='b'?((books.filter(function(b){return b.id===it.id})[0]||{}).title||''):(fdata[it.id]?fdata[it.id].name:'')
}
function dropOn(tgt){
  ddSrc=drag;ddTgt=tgt;
  // フォルダの上にドロップしたときは、確認なしでそのフォルダの中に入れる
  if(tgt.t==='f'&&fdata[tgt.id]&&!(ddSrc.t==='f'&&(ddSrc.id===tgt.id||descendants(ddSrc.id)[tgt.id]))){
    var u=snap();
    endDrag();
    moveItem(ddSrc,tgt.id);
    save();
    render();
    toast('「'+nameOf(ddSrc)+'」を「'+nameOf(tgt)+'」に入れました。',u);
    return;
  }
  $('#dd_t').textContent='「'+nameOf(ddSrc)+'」を「'+nameOf(tgt)+'」の上にドロップしました。';
  $('#dd_n').value='';$('#dd_err').textContent='';
  var can=tgt.t==='f'&&!(ddSrc.t==='f'&&(ddSrc.id===tgt.id||descendants(ddSrc.id)[tgt.id]));
  $('#dd_in').hidden=!can;$('#dd_in').textContent='「'+nameOf(tgt)+'」の中に入れる';
  dd.showModal();
}
function moveItem(it,fid){
  if(it.t==='b'){
    var b=books.filter(function(x){return x.id===it.id})[0];if(!b)return;
    var cp=curParent();if(cp)b.fids=b.fids.filter(function(x){return x!==cp});
    if(b.fids.indexOf(fid)<0)b.fids.push(fid);
  }else if(fdata[it.id])fdata[it.id].parent=fid;
}
$('#dd_x').onclick=function(){dd.close()};
$('#dd_new').onclick=function(){
  var nv=$('#dd_n').value.trim();if(!nv){$('#dd_err').textContent='新しいフォルダの名前を入力してください。';return}
  var id=mkFolder(nv,curParent(),'');moveItem(ddSrc,id);moveItem(ddTgt,id);dd.close();save();render();
};
$('#dd_in').onclick=function(){moveItem(ddSrc,ddTgt.id);dd.close();save();render()};
