// 画面上の操作:検索、並べ替え・サービス・使い方・表示の切り替えのメニュー、画面の色、タブ
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

$('#q').oninput=function(e){q=e.target.value.trim().toLowerCase();render()};
// メニューを、外をクリック・Escキーで閉じる(menu・btn:メニューと開くボタンのセレクタ、show:開け閉めする関数)
function autoClose(menu,btn,show){
  document.addEventListener('click',function(e){if(!$(menu).hidden&&!e.target.closest('.mw'))show(false)});
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&!$(menu).hidden){show(false);$(btn).focus()}
  });
}
// 並べ替え:⇅ ボタンでメニューを開いて選ぶ
var SORTS={};
[].forEach.call(document.querySelectorAll('#sortMenu button'),function(b){SORTS[b.dataset.v]=b.textContent});
if(!SORTS[sort])sort='new';
function sortUi(){
  var t='並べ替え:'+SORTS[sort];$('#sortBtn').title=t;$('#sortBtn').setAttribute('aria-label',t);
  [].forEach.call(document.querySelectorAll('#sortMenu button'),function(b){b.setAttribute('aria-checked',String(b.dataset.v===sort))});
}
function sortMenu(open){$('#sortMenu').hidden=!open;$('#sortBtn').setAttribute('aria-expanded',String(open))}
$('#sortBtn').onclick=function(e){e.stopPropagation();var o=$('#sortMenu').hidden;closeMenus();sortMenu(o)};
[].forEach.call(document.querySelectorAll('#sortMenu button'),function(b){b.onclick=function(e){
  e.stopPropagation();
  sort=b.dataset.v;
  try{localStorage.setItem('ebookshelf:sort',sort)}catch(x){}
  sortUi();
  sortMenu(false);
  render();
}});
autoClose('#sortMenu','#sortBtn',sortMenu);
sortUi();
// 「同期・追加・取り込み」の中の切り替え
[].forEach.call(document.querySelectorAll('.seg button'),function(b){b.onclick=function(){
  [].forEach.call(document.querySelectorAll('.seg button'),function(x){x.setAttribute('aria-selected',String(x===b))});
  [].forEach.call(document.querySelectorAll('.mp'),function(m){m.hidden=m.dataset.p!==b.dataset.p});
}});
// スマホでの開き方の設定(スマホのときだけ出す)
if(MOBILE){
  // 開き方を一番左にして、開いたときに選ばれているようにする
  var sm=$('#segMob');sm.hidden=false;sm.parentNode.insertBefore(sm,sm.parentNode.firstChild);sm.click();
  $('#manSum').textContent='本の開き方・同期・追加・取り込み';
  var ml=$('#mobl');
  // サービスごとに「アプリを起動」「ブラウザで読む」の2つから選ぶ(1回押すだけで選べるボタンの形のラジオボタン)。
  // 選ぶとすぐ保存し、お知らせの「元に戻す」で戻せる
  Object.keys(APPS).forEach(function(k){
    var row=el('div','morow'),nm=el('span','mon',NAMES[k]);nm.id='mo_'+k;row.appendChild(nm);
    var g=el('div','mopt');g.setAttribute('role','radiogroup');g.setAttribute('aria-labelledby','mo_'+k);
    function setMo(v){
      var m=mOpen();m[k]=v;
      try{localStorage.setItem(MKEY,JSON.stringify(m))}catch(e){}
      [].forEach.call(g.querySelectorAll('input'),function(x){x.checked=x.value===v});
      render()
    }
    [['app','アプリを起動'],['web','ブラウザで読む']].forEach(function(o){
      var lb=el('label',''),r=document.createElement('input');
      r.type='radio';r.name='mo_'+k;r.value=o[0];r.checked=mMode(k)===o[0];
      r.onchange=function(){
        var old=this.value==='web'?'app':'web';setMo(this.value);
        toast(NAMES[k]+'の本を'+(this.value==='web'?'ブラウザで読む':'アプリを起動する')+'ようにしました。',function(){setMo(old)})
      };
      lb.appendChild(r);lb.appendChild(el('span','',o[1]));g.appendChild(lb)
    });
    row.appendChild(g);ml.appendChild(row);
  });
}
// 使い方(? ボタン)
function helpMenu(open){$('#helpBox').hidden=!open;$('#helpBtn').setAttribute('aria-expanded',String(open))}
function closeMenus(){sortMenu(false);helpMenu(false);layMenu(false);lsMenu(false)}
$('#helpBtn').onclick=function(e){e.stopPropagation();var o=$('#helpBox').hidden;closeMenus();helpMenu(o)};
autoClose('#helpBox','#helpBtn',helpMenu);
// 表示の切り替え:表紙を並べる(grid。大きさは小・中・大) / リスト(list)。ボタンを押すとメニューから選ぶ
function csGet(){return document.documentElement.getAttribute('data-cs')||'m'}
function layCur(){return layout==='list'?'list':csGet()}
function layUi(){
  var v=layCur(),nm={s:'表紙・小',m:'表紙・中',l:'表紙・大',list:'リスト'}[v],t='表示:'+nm;
  $('#layBtn').textContent=layout==='list'?'☰':'▦';$('#layBtn').title=t;$('#layBtn').setAttribute('aria-label',t);
  [].forEach.call(document.querySelectorAll('#layMenu button'),function(b){b.setAttribute('aria-checked',String(b.dataset.v===v))});
}
function layMenu(open){$('#layMenu').hidden=!open;$('#layBtn').setAttribute('aria-expanded',String(open))}
// 画面の色:自動(端末の設定に合わせる)→ライト→ダーク の順に切り替える
var THEMES=[['auto','◐ 自動'],['light','☀ ライト'],['dark','☾ ダーク']];
function thmGet(){
  try{
    var t=localStorage.getItem('ebookshelf:theme');
    return t==='light'||t==='dark'?t:'auto'
  }catch(e){return 'auto'}
}
function thmUi(){var t=thmGet(),l=THEMES.filter(function(x){return x[0]===t})[0];$('#thmBtn').textContent=l[1];$('#thmBtn').setAttribute('aria-label','画面の色:'+l[1].slice(2)+'(押すと切り替え)');
  if(t==='auto')document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme',t)}
$('#thmBtn').onclick=function(){
  var i=THEMES.map(function(x){return x[0]}).indexOf(thmGet()),
    n=THEMES[(i+1)%3][0];
  try{
    if(n==='auto')localStorage.removeItem('ebookshelf:theme');
    else localStorage.setItem('ebookshelf:theme',n)
  }catch(e){}
  thmUi()
};
thmUi();
$('#layBtn').onclick=function(e){e.stopPropagation();var o=$('#layMenu').hidden;closeMenus();layMenu(o)};
[].forEach.call(document.querySelectorAll('#layMenu button'),function(b){b.onclick=function(e){
  e.stopPropagation();var v=b.dataset.v;
  layout=v==='list'?'list':'grid';
  if(v!=='list'){
    if(v==='m')document.documentElement.removeAttribute('data-cs');
    else document.documentElement.setAttribute('data-cs',v);
    try{
      if(v==='m')localStorage.removeItem('ebookshelf:csize');
      else localStorage.setItem('ebookshelf:csize',v)
    }catch(x){}
  }
  try{localStorage.setItem('ebookshelf:layout',layout)}catch(x){}
  layMenu(false);layUi();render();
}});
autoClose('#layMenu','#layBtn',layMenu);
layUi();
// 自分のタブでシリーズのフォルダを開いているときは、タブの一覧に戻る
$('#back').onclick=function(){folder=(view.indexOf('c:')===0&&!ctFolderView()||!fdata[folder])?'':(fdata[folder].parent||'');render()};
// 押した瞬間にメニュー(並べ替え・表示など)が開いていたか(閉じる処理より先に調べる)
var menuWasOpen=false;
document.addEventListener('click',function(){menuWasOpen=[].some.call(document.querySelectorAll('.menu'),function(m){return !m.hidden})||!$('#tabset').hidden},true);
// 「タブの設定」の欄は、ほかのメニューと同じく、欄の外を押すと閉じる(Esc でも閉じる)。
// 中のボタンを押すと欄を描き直すので、押されたものが消える前(キャプチャ)に、欄の中かどうかを調べる
document.addEventListener('click',function(e){
  var t=e.target;
  if($('#tabset').hidden||!t||!t.closest||document.querySelector('dialog[open]'))return;
  if(t.closest('#tabset,#tabCfg,#toast'))return;
  tsOpen(false)
},true);
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&!$('#tabset').hidden&&!document.querySelector('dialog[open]')){tsOpen(false);$('#tabCfg').focus()}
});
// フォルダを開いているとき、ボタンや本・フォルダ以外のところ(余白)を押すと、「← 上へ」と同じく一つ上に戻る。
// 本と本のすきま・フォルダの枠の中の余白・ボタンの並びのすきまも含む。
// 押せるもの(ボタン・リンク・入力欄など)、本・フォルダのカード、開いている「同期・追加・取り込み」などの中は除く
document.addEventListener('click',function(e){
  if(!$('#view').classList.contains('fold')||document.querySelector('dialog[open]'))return;
  var t=e.target;if(!t||!t.closest)return;
  if(t.closest('button,a,input,select,textarea,label,summary,[contenteditable],[role=menu],[tabindex],dialog,details,.book,.cw,.menu,#toast,.outzone,#tabset,.updlogin'))return;
  // メニューが開いていたときの「外を押して閉じる」は、戻らずに閉じるだけにする
  if(menuWasOpen)return;
  if(String(window.getSelection?window.getSelection():'').length)return;
  $('#back').click();
});
Object.keys(TABVIEW).forEach(function(t){$('#'+t).onclick=function(){goView(TABVIEW[t])}});
// タブの並べ替え:ドラッグで入れ替える(マウスは少し動かすと、スマホ・タブレットは0.4秒長押ししてから)。
// 並びは端末ごとに ebookshelf:tabs に保存(タブのIDの一覧)。保存した並びにないタブ(あとで増えたものなど)は右端に置く
(function(){
  var TABKEY='ebookshelf:tabs',bar=document.querySelector('.tabs'),drag=null,timer=0,noClick=false;
  try{
    var ord=JSON.parse(localStorage.getItem(TABKEY)||'null');
    // 最初の並びを「すべて・フォルダなし…」に変えた(2026-12)。保存した並びでも、1回だけ「フォルダなし」を「すべて」の右に移す
    if(localStorage.getItem(TABKEY+'v')!=='3'){
      if(Array.isArray(ord)&&ord.indexOf('tabAll')>-1&&ord.indexOf('tabUnf')>-1){ord=ord.filter(function(x){return x!=='tabUnf'});ord.splice(ord.indexOf('tabAll')+1,0,'tabUnf');localStorage.setItem(TABKEY,JSON.stringify(ord))}
      localStorage.setItem(TABKEY+'v','3')
    }
    if(Array.isArray(ord)){
      var all=[].slice.call(bar.children),known=ord.map(function(id){return document.getElementById(id)}).filter(function(t){return t&&t.parentNode===bar});
      known.concat(all.filter(function(t){return known.indexOf(t)<0})).forEach(function(t){bar.appendChild(t)});
    }
  }catch(e){}
  function begin(st){st.on=true;st.t.classList.add('tabdrag');try{bar.setPointerCapture(st.id)}catch(e){}}
  bar.addEventListener('pointerdown',function(e){
    var t=e.target.closest('.tab');if(!t||e.button>0)return;
    var st={t:t,x:e.clientX,y:e.clientY,id:e.pointerId,on:false,touch:e.pointerType!=='mouse'};
    drag=st;clearTimeout(timer);
    if(st.touch)timer=setTimeout(function(){if(drag===st)begin(st)},400);
  });
  bar.addEventListener('pointermove',function(e){
    var st=drag;if(!st||e.pointerId!==st.id)return;
    if(!st.on){
      var d=Math.max(Math.abs(e.clientX-st.x),Math.abs(e.clientY-st.y));
      // スマホ・タブレットで長押しの前に動いたら、横スクロールとみなす
      if(st.touch){if(d>8){clearTimeout(timer);drag=null}return}
      if(d<6)return;
      begin(st);
    }
    e.preventDefault();
    // 指(マウス)の下のタブの、左半分なら前・右半分なら後ろに入れる
    var over=[].filter.call(bar.children,function(x){if(x.hidden||x===st.t)return false;var r=x.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right})[0];
    if(over){var r=over.getBoundingClientRect();bar.insertBefore(st.t,e.clientX<r.left+r.width/2?over:over.nextSibling)}
    // 端に来たら、タブの列をスクロール
    var br=bar.getBoundingClientRect();if(e.clientX<br.left+30)bar.scrollLeft-=12;else if(e.clientX>br.right-30)bar.scrollLeft+=12;
  });
  function end(e){
    var st=drag;if(!st||e.pointerId!==st.id)return;
    clearTimeout(timer);drag=null;if(!st.on)return;
    st.t.classList.remove('tabdrag');
    // ドラッグのあとのクリックで、タブが切り替わらないようにする
    noClick=true;setTimeout(function(){noClick=false},50);
    try{localStorage.setItem(TABKEY,JSON.stringify([].map.call(bar.children,function(x){return x.id})))}catch(x){}
  }
  bar.addEventListener('pointerup',end);
  bar.addEventListener('pointercancel',end);
  bar.addEventListener('click',function(e){if(noClick){e.stopPropagation();e.preventDefault()}},true);
  // ドラッグ中は、画面やタブの列がスクロールしないようにする
  bar.addEventListener('touchmove',function(e){if(drag&&drag.on)e.preventDefault()},{passive:false});
})();
// スマホ・タブレット:画面を横にスワイプすると、となりのタブへ移る(左へはらうと右のタブ、右へはらうと左のタブ)。
// 本棚(#view)は指について動き、離したとき、画面の幅の4分の1より多く動かしたか、速くはらっていたら、
// その向きにすべって出ていき、となりのタブの本棚がすべって入ってくる(そうでなければ元の位置に戻る)。
// 端のタブでは、少しだけ動いて戻る。端末の「動きを減らす」設定では、指についてこず、離したときにすぐ切り替える。
// 縦のスクロール・本の長押しドラッグ・タブの列の横スクロール・入力欄・開いたメニューや欄・編集画面・選択中・拡大中は除く。
// 画面の左右の端から始めたスワイプは、ブラウザの「戻る」などに任せる
if(MOBILE)(function(){
  var st=null,busy=false,V=$('#view'),H=document.documentElement,
      RM=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null;
  function still(){return !!(RM&&RM.matches)}
  // 見えているタブの中で、いまのタブのとなり(dir:1 は右、-1 は左)
  function nextTab(dir){
    var tabs=[].filter.call(document.querySelectorAll('.tabs .tab'),function(b){return !b.hidden}),i=-1;
    tabs.forEach(function(b,k){if(b.getAttribute('aria-selected')==='true')i=k});
    return i<0?null:tabs[i+dir]||null
  }
  // 本棚を横に x px ずらす(ms ミリ秒かけて。0 ならすぐ)。ずらすほど少し薄くする
  function setX(x,ms){
    var e='cubic-bezier(.2,.7,.3,1)';
    V.style.transition=ms?'transform '+ms+'ms '+e+',opacity '+ms+'ms '+e:'none';
    V.style.transform=x?'translateX('+x+'px)':'';
    V.style.opacity=x?String(Math.max(.3,1-Math.abs(x)/innerWidth*.7)):'';
  }
  function later(ms,f){setTimeout(f,ms+20)}
  function done(){V.style.transition=V.style.transform=V.style.opacity='';H.classList.remove('swp');busy=false}
  // タブを切り替える。移ったタブが見えるよう、タブの列を横にスクロールする。タブの列より下まで読んでいたら、タブの列まで戻す
  function go(n){
    n.click();
    var bar=n.parentNode,r=n.getBoundingClientRect(),br=bar.getBoundingClientRect();
    bar.scrollLeft+=r.left-br.left-(br.width-r.width)/2;
    var tr=$('.tabrow').getBoundingClientRect();if(tr.top<0)window.scrollTo(0,window.scrollY+tr.top-8);
  }
  function back(){busy=true;setX(0,200);later(200,done)}
  document.addEventListener('touchstart',function(e){
    st=null;
    if(busy||e.touches.length!==1||selMode||document.querySelector('dialog[open]')||H.classList.contains('popopen'))return;
    if(window.visualViewport&&visualViewport.scale>1.01)return;
    var t=e.touches[0],tg=e.target;
    if(t.clientX<24||t.clientX>innerWidth-24)return;
    if(!tg.closest||tg.closest('input,textarea,select,[contenteditable],.tabs,.menu,#tabset,details,dialog,#toast'))return;
    // lock:0 まだ決めていない、1 横(タブの切り替え)、-1 縦(スクロール。このあとは何もしない)
    st={x:t.clientX,y:t.clientY,lock:0,dx:0,v:0,px:0,pt:e.timeStamp};
  },{passive:true});
  // 本の長押しドラッグ(dnd.js)より先に動くので、ドラッグが始まっていたら(drag)やめる
  document.addEventListener('touchmove',function(e){
    var s=st;if(!s)return;
    if(e.touches.length!==1||drag){st=null;if(s.lock===1)back();return}
    var t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
    if(!s.lock){
      if(Math.abs(dx)<10&&Math.abs(dy)<10)return;
      s.lock=Math.abs(dx)>Math.abs(dy)*1.2?1:-1;
      if(s.lock===1)H.classList.add('swp');
    }
    if(s.lock<0)return;
    if(e.cancelable)e.preventDefault();
    // はらう速さ(px/ミリ秒)。直前の動きを重めに見る
    var dt=e.timeStamp-s.pt;if(dt>0)s.v=s.v*.3+(dx-s.px)/dt*.7;
    s.px=dx;s.pt=e.timeStamp;s.dx=dx;
    if(!still())setX(nextTab(dx<0?1:-1)?dx:dx*.25,0);
  },{passive:false});
  document.addEventListener('touchend',function(e){
    var s=st;st=null;
    if(!s||s.lock!==1||e.touches.length)return;
    if(drag){back();return}
    var dx=s.dx,w=innerWidth,n=nextTab(dx<0?1:-1),
        fast=Math.abs(dx)>30&&Math.abs(s.v)>.5&&(s.v<0)===(dx<0),
        ok=!!n&&(Math.abs(dx)>w/4||fast);
    if(still()){if(ok)go(n);done();return}
    if(!ok){back();return}
    // いまの本棚をその向きに出し、切り替えてから、反対側から少しだけすべらせて入れる
    var dir=dx<0?-1:1;busy=true;
    setX(dir*w,180);
    later(180,function(){
      go(n);
      setX(-dir*w*.3,0);V.style.opacity='0';V.getBoundingClientRect();
      setX(0,240);
      later(240,done);
    });
  },{passive:true});
  document.addEventListener('touchcancel',function(){var s=st;st=null;if(s&&s.lock===1)back()},{passive:true});
})();

// 「購入一覧 ▾」:各ストアの購入済み一覧ページを開くメニュー(前は「購入一覧」タブ)。
// 本棚に本があるサービスだけ出す
function lsStores(){return Object.keys(NAMES).filter(function(k){return LISTS[k]&&usedStores().indexOf(k)>-1})}
function lsMenu(open){
  var m=$('#lsMenu');
  if(open){
    var ss=lsStores();
    m.replaceChildren();
    if(!ss.length)m.appendChild(el('p','mnote','本棚にまだ本がありません。本を取り込むと、そのサービスの購入済み一覧がここに出ます。'));
    ss.forEach(function(k){
      LISTS[k].forEach(function(x){
        var a=el('a','',listName(k,x)+' ↗');
        a.href=x[1];a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('role','menuitem');
        a.onclick=function(){lsMenu(false)};
        m.appendChild(a)
      })
    })
  }
  m.hidden=!open;$('#lsBtn').setAttribute('aria-expanded',String(open))
}
$('#lsBtn').onclick=function(e){e.stopPropagation();var o=$('#lsMenu').hidden;closeMenus();lsMenu(o);if(o){var f=$('#lsMenu a');if(f)f.focus()}};
autoClose('#lsMenu','#lsBtn',lsMenu);
// メニューのボタンを、見えているほうのバー(拡張機能の「読み込む」か、ブックマークの「取り込む」)に置く。
// どちらも出ない Android では、このボタンだけで1行使わないよう、見出しの行(画面の色の左)に置く。それ以外(読み込みの判定の前)は専用のバー
function placeLs(){
  var w=$('#lsMw'),u=$('#updbar'),b=$('#bmbar'),l=$('#lsbar');
  if(!u.hidden){u.insertBefore(w,$('#updStop'));l.hidden=true}
  else if(!b.hidden){b.insertBefore(w,$('#bmOpen').nextSibling);l.hidden=true}
  else if(ANDROID){$('.hd').insertBefore(w,$('#thmBtn'));l.hidden=true}
  else{l.appendChild(w);l.hidden=false}
}
placeLs();
