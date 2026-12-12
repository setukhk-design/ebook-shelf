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
  // 選ぶとすぐ保存し、お知らせの「元に戻す」で戻せる。
  // 本棚に本があるサービスだけを、ジャンルごと(byGenre。読み込むサービス選択と同じ分け方)に、ジャンルの中は本の多い順に出す(topStores)。
  // アプリがないサービス(なろう・カクヨム・ハーメルン)は「ブラウザで読む」だけ(「アプリなし」は押せない)。
  // 7つより多いときは、残りは枠の中のスクロールで見せる(capScroll)。本は増えたり減ったりするので、開くたびに作り直す
  var drawMob=function(){
    ml.replaceChildren();
    var ks=topStores(mobStores()),rows=[];
    $('#moq').hidden=ks.length<2;
    if(!ks.length){ml.appendChild(el('p','a','本棚にまだ本がありません。本を取り込むと、そのサービスの開き方をここで選べます。'));$('#mo_none').hidden=true;return}
    byGenre(ks).forEach(function(gr){
      var sec=el('div','mog');sec.appendChild(el('p','mogh',gr[0]));ml.appendChild(sec);
      gr[1].forEach(function(k){
        var row=el('div','morow'),nm=el('span','mon',NAMES[k]);nm.id='mo_'+k;row.appendChild(nm);
        var g=el('div','mopt');g.setAttribute('role','radiogroup');g.setAttribute('aria-labelledby','mo_'+k);
        rows.push(row);
        if(!APPS[k]){
          // アプリがないサービス:ブラウザで読むだけ
          [['app','アプリなし'],['web','ブラウザで読む']].forEach(function(o){
            var lb=el('label',''),r=document.createElement('input');
            r.type='radio';r.name='mo_'+k;r.value=o[0];r.checked=o[0]==='web';r.disabled=o[0]==='app';
            lb.appendChild(r);lb.appendChild(el('span','',o[1]));g.appendChild(lb)
          });
          row.appendChild(g);sec.appendChild(row);
          return
        }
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
        row.appendChild(g);sec.appendChild(row);
      });
    });
    $('#moq').value='';$('#mo_none').hidden=true;
    capScroll(ml,rows)
  };
  drawMob();
  $('#manage').addEventListener('toggle',function(){if(this.open)drawMob()});
  sm.addEventListener('click',drawMob);
  // サービス名で探す(ひらがなとカタカナ、大文字と小文字は同じとみなす)
  var kn=function(s){return String(s).toLowerCase().replace(/[\u3041-\u3096]/g,function(c){return String.fromCharCode(c.charCodeAt(0)+96)}).replace(/\s+/g,'')};
  $('#moq').oninput=function(){
    var q=kn(this.value),n=0;
    [].forEach.call(ml.querySelectorAll('.morow'),function(row){var k=row.querySelector('.mon').id.slice(3),hit=!q||kn(NAMES[k]+' '+k).indexOf(q)>-1;row.hidden=!hit;if(hit)n++});
    // 当てはまるサービスがないジャンルは、見出しごと隠す
    [].forEach.call(ml.querySelectorAll('.mog'),function(s){s.hidden=!s.querySelector('.morow:not([hidden])')});
    $('#mo_none').hidden=n>0
  };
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
document.addEventListener('click',function(){menuWasOpen=[].some.call(document.querySelectorAll('.menu'),function(m){return !m.hidden})},true);
// フォルダを開いているとき、ボタンや本・フォルダ以外のところ(余白)を押すと、「← 上へ」と同じく一つ上に戻る。
// 本と本のすきま・フォルダの枠の中の余白・ボタンの並びのすきまも含む。
// 押せるもの(ボタン・リンク・入力欄など)、本・フォルダのカード、開いている「同期・追加・取り込み」などの中は除く
document.addEventListener('click',function(e){
  if(!$('#view').classList.contains('fold')||document.querySelector('dialog[open]'))return;
  var t=e.target;if(!t||!t.closest)return;
  if(t.closest('button,a,input,select,textarea,label,summary,[contenteditable],[role=menu],[tabindex],dialog,details,.book,.cw,.menu,#toast,.outzone,.updlogin'))return;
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
// マウスでタブの列を横に動かす:タブの上でホイールを回すと横に動く(端まで来たら、ふつうに画面がスクロールする)。
// はみ出している側だけ、左右の端に ‹ › を出し、押すと列の幅の7割ずつ動く(本をドラッグして重ねても動く)
(function(){
  var bar=document.querySelector('.tabs'),L=$('#tabL'),R=$('#tabR');
  window.tabArrUi=function(){
    var max=bar.scrollWidth-bar.clientWidth;
    L.hidden=!(max>1&&bar.scrollLeft>1);R.hidden=!(max>1&&bar.scrollLeft<max-1)
  };
  function go(d){bar.scrollBy({left:d*bar.clientWidth*.7,behavior:'smooth'})}
  L.onclick=function(){go(-1)};R.onclick=function(){go(1)};
  [L,R].forEach(function(b,i){b.addEventListener('dragover',function(e){if(drag){e.preventDefault();bar.scrollLeft+=i?12:-12}})});
  $('.tabsw').addEventListener('wheel',function(e){
    var d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:0,max=bar.scrollWidth-bar.clientWidth;
    if(!d||max<=1||(d<0&&bar.scrollLeft<=0)||(d>0&&bar.scrollLeft>=max-1))return;
    e.preventDefault();bar.scrollLeft+=d*(e.deltaMode===1?16:1)
  },{passive:false});
  bar.addEventListener('scroll',tabArrUi,{passive:true});
  window.addEventListener('resize',tabArrUi);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(tabArrUi);
  tabArrUi()
})();
// スマホ・タブレット:画面を横にスワイプすると、となりのタブへ移る(左へはらうと右のタブ、右へはらうと左のタブ)。
// 本棚(#view)は指について動き、動かした側から、となりのタブの本棚が並んで見えてくる(となりの本棚は、動かし始めたときに
// 一度そのタブを描いて写しをとり、すぐ元のタブを描き直す。写しは押せない)。タブの下の線も、指の動きに合わせて
// となりのタブへ動き、タブの列も一緒にスクロールする。
// 離したとき、画面の幅の4分の1より多く動かしたか、速くはらっていたら、そのまま となりの本棚がすべって入り、タブが切り替わる
// (そうでなければ元の位置に戻る)。端のタブでは、少しだけ動いて戻る。端末の「動きを減らす」設定では、指についてこず、離したときにすぐ切り替える。
// 縦のスクロール・本の長押しドラッグ・タブの列の横スクロール・入力欄・開いたメニューや欄・編集画面・選択中・拡大中は除く。
// 画面の左右の端から始めたスワイプは、ブラウザの「戻る」などに任せる
if(MOBILE)(function(){
  var st=null,busy=false,V=$('#view'),H=document.documentElement,BAR=document.querySelector('.tabs'),G=16,
      RM=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null;
  function still(){return !!(RM&&RM.matches)}
  // 見えているタブの中で、いまのタブのとなり(dir:1 は右、-1 は左)
  function curTab(){return BAR.querySelector('.tab[aria-selected="true"]')}
  function nextTab(dir){
    var tabs=[].filter.call(BAR.querySelectorAll('.tab'),function(b){return !b.hidden}),i=tabs.indexOf(curTab());
    return i<0?null:tabs[i+dir]||null
  }
  function tx(e,x){e.style.transform=x?'translateX('+x+'px)':''}
  // タブ t が真ん中に来るときの、タブの列の横スクロールの位置
  function center(t){return Math.max(0,Math.min(BAR.scrollWidth-BAR.clientWidth,t.offsetLeft-(BAR.clientWidth-t.offsetWidth)/2))}
  function lerp(a,b,p){return a+(b-a)*p}
  // タブ n を切り替えたあと、本棚の上の端が画面のどこに来るか。下まで読んでいて、本棚の上の端が画面の上に残した
  // 検索〜タブ(#stick)の下に隠れているときは、そのすぐ下(ふだんと同じ 16px あけた位置)まで戻すため
  function topMin(){return $('#stick').getBoundingClientRect().bottom+16}
  function topAfter(){var t=V.getBoundingClientRect().top,m=topMin();return t<m?m:t}
  // となりのタブ n の本棚の写し(画面に固定した枠の中。本棚と同じ幅・位置)
  function mkPeek(n){
    var v0=view,f0=folder,y0=window.scrollY,x0=BAR.scrollLeft,top=topAfter(),vr=V.getBoundingClientRect();
    n.click();
    var c=V.cloneNode(true);
    view=v0;folder=f0;render();
    window.scrollTo(0,y0);BAR.scrollLeft=x0;
    c.removeAttribute('id');c.removeAttribute('role');
    [].forEach.call(c.querySelectorAll('[id]'),function(x){x.removeAttribute('id')});
    var p=document.createElement('div');
    p.className='swpeek';p.setAttribute('aria-hidden','true');p.setAttribute('inert','');
    p.style.cssText='position:fixed;left:'+vr.left+'px;top:'+top+'px;width:'+vr.width+'px;height:'+Math.max(0,innerHeight-top)+'px';
    p.appendChild(c);document.body.appendChild(p);
    return {el:p,n:n}
  }
  // 動かし始め:タブの下の線の代わりに動く線を出す
  function begin(s){
    H.classList.add('swp');
    s.cur=curTab();s.sc0=BAR.scrollLeft;s.w=V.getBoundingClientRect().width;
    var i=document.createElement('i');i.className='tabind';i.setAttribute('aria-hidden','true');
    BAR.appendChild(i);s.ind=i;
    if(s.cur){i.style.left=s.cur.offsetLeft+'px';i.style.width=s.cur.offsetWidth+'px'}
  }
  function done(s){
    if(s){[1,-1].forEach(function(k){var p=s.pk[k];if(p)p.el.remove()});s.pk={};if(s.ind)s.ind.remove();s.ind=null}
    V.style.transform='';H.classList.remove('swp');busy=false
  }
  // 本棚を dx だけずらした見た目にする(となりの写し・タブの下の線・タブの列のスクロールも合わせる)
  function paint(s,dx){
    var k=dx<0?1:-1,n=dx?nextTab(k):null,c=s.cur;
    [1,-1].forEach(function(j){var p=s.pk[j];if(p)p.el.hidden=!(n&&j===k)});
    if(!n){
      tx(V,dx*.25);
      if(c&&s.ind){s.ind.style.left=c.offsetLeft+'px';s.ind.style.width=c.offsetWidth+'px'}
      BAR.scrollLeft=s.sc0;return
    }
    if(!s.pk[k])s.pk[k]=mkPeek(n);
    var p=s.pk[k],q=Math.min(1,Math.abs(dx)/(s.w+G));
    tx(V,dx);tx(p.el,dx+k*(s.w+G));
    if(c&&s.ind){s.ind.style.left=lerp(c.offsetLeft,n.offsetLeft,q)+'px';s.ind.style.width=lerp(c.offsetWidth,n.offsetWidth,q)+'px'}
    BAR.scrollLeft=lerp(s.sc0,center(n),q);
  }
  // dx を to まで ms ミリ秒かけて動かし、終わったら fin(1コマずつ描く。指についていたときと同じ見た目のまま動く)
  function anim(s,to,ms,fin){
    busy=true;
    var from=s.dx,t0=0;
    function f(t){
      if(!t0)t0=t;
      var u=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-u,3);
      s.dx=lerp(from,to,e);paint(s,s.dx);
      if(u<1)requestAnimationFrame(f);else fin();
    }
    requestAnimationFrame(f);
  }
  function back(s){anim(s,0,220,function(){done(s)})}
  // タブを切り替える。移ったタブが見えるよう、タブの列を横にスクロールする。下まで読んでいたら、本棚の上の端まで戻す
  function go(n){
    n.click();
    BAR.scrollLeft=center(n);
    var t=V.getBoundingClientRect().top,m=topMin();if(t<m)window.scrollTo(0,window.scrollY+t-m);
  }
  // 写しをとるときに本棚を描き直すので、指を置いた本のカードは画面から外れ、そのあとの指の動き(touchmove・touchend)は
  // document まで届かなくなる。指を置いた要素にも同じ処理を付け、同じ動きを2回は扱わない(e._sw)
  function onMove(e){if(e._sw)return;e._sw=1;move(e)}
  function onEnd(e){if(e._sw)return;e._sw=1;end(e)}
  function onCancel(e){if(e._sw)return;e._sw=1;var s=st;st=null;unhook(s);if(s&&s.lock===1)back(s)}
  function unhook(s){
    if(!s||!s.tg)return;
    s.tg.removeEventListener('touchmove',onMove);s.tg.removeEventListener('touchend',onEnd);s.tg.removeEventListener('touchcancel',onCancel);
  }
  document.addEventListener('touchstart',function(e){
    // 前の動きの終わりが届かなかったときは、ここで元に戻す
    if(st){unhook(st);if(st.lock===1&&!busy)done(st)}
    st=null;
    if(busy||e.touches.length!==1||selMode||document.querySelector('dialog[open]')||H.classList.contains('popopen'))return;
    if(window.visualViewport&&visualViewport.scale>1.01)return;
    var t=e.touches[0],tg=e.target;
    if(t.clientX<24||t.clientX>innerWidth-24)return;
    if(!tg.closest||tg.closest('input,textarea,select,[contenteditable],.tabs,.menu,details,dialog,#toast'))return;
    // lock:0 まだ決めていない、1 横(タブの切り替え)、-1 縦(スクロール。このあとは何もしない)。pk:となりの写し(1 右、-1 左)
    st={x:t.clientX,y:t.clientY,lock:0,dx:0,v:0,px:0,pt:e.timeStamp,pk:{},tg:tg};
    tg.addEventListener('touchmove',onMove,{passive:false});tg.addEventListener('touchend',onEnd);tg.addEventListener('touchcancel',onCancel);
  },{passive:true});
  // 本の長押しドラッグ(dnd.js)より先に動くので、ドラッグが始まっていたら(drag)やめる
  function move(e){
    var s=st;if(!s)return;
    if(e.touches.length!==1||drag){st=null;unhook(s);if(s.lock===1)back(s);return}
    var t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
    if(!s.lock){
      // 本の長押し(dnd.js)は 10px より多く動くとやめるので、それと同じところで決める
      if(Math.abs(dx)<=10&&Math.abs(dy)<=10)return;
      s.lock=Math.abs(dx)>Math.abs(dy)*1.2?1:-1;
      if(s.lock===1&&!still())begin(s);
    }
    if(s.lock<0)return;
    if(e.cancelable)e.preventDefault();
    // はらう速さ(px/ミリ秒)。直前の動きを重めに見る
    var dt=e.timeStamp-s.pt;if(dt>0)s.v=s.v*.3+(dx-s.px)/dt*.7;
    s.px=dx;s.pt=e.timeStamp;s.dx=dx;
    if(!still())paint(s,dx);
  }
  function end(e){
    var s=st;if(!s||e.touches.length)return;
    st=null;unhook(s);
    if(s.lock!==1)return;
    if(drag){back(s);return}
    var dx=s.dx,k=dx<0?1:-1,n=nextTab(k),w=s.w||V.getBoundingClientRect().width,
        fast=Math.abs(dx)>30&&Math.abs(s.v)>.5&&(s.v<0)===(dx<0),
        ok=!!n&&(Math.abs(dx)>w/4||fast);
    if(still()){if(ok)go(n);done(s);return}
    if(!ok){back(s);return}
    // となりの写しが本棚の位置まで入ってから、本当にタブを切り替える(写しと同じ見た目になる)
    var ms=Math.round(Math.max(140,Math.min(300,(w+G-Math.abs(dx))/w*300)));
    anim(s,-k*(w+G),ms,function(){go(n);done(s)});
  }
  document.addEventListener('touchmove',onMove,{passive:false});
  document.addEventListener('touchend',onEnd,{passive:true});
  document.addEventListener('touchcancel',onCancel,{passive:true});
})();

// 「ストアの本棚 ▾」(前は「購入一覧 ▾」):各ストアの購入済み一覧ページを開くメニュー(前は「購入一覧」タブ)。
// 本棚に本があるサービスだけ、本の多い順に出す(topStores)。7つより多いときは、残りはメニューの中のスクロールで見せる(capScroll)
function lsStores(){return topStores(Object.keys(NAMES).filter(function(k){return LISTS[k]}))}
function lsMenu(open){
  var m=$('#lsMenu');
  if(open){
    var ss=lsStores();
    m.replaceChildren();
    if(!ss.length)m.appendChild(el('p','mnote','本棚にまだ本がありません。本を取り込むと、そのサービスの購入済み一覧がここに出ます。'));
    var firsts=[];
    ss.forEach(function(k){
      LISTS[k].forEach(function(x,i){
        var a=el('a','',listName(k,x)+' ↗');if(!i)firsts.push(a);
        a.href=x[1];a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('role','menuitem');
        a.onclick=function(){lsMenu(false)};
        m.appendChild(a)
      })
    })
  }
  m.hidden=!open;$('#lsBtn').setAttribute('aria-expanded',String(open));
  if(open)capScroll(m,firsts)
}
$('#lsBtn').onclick=function(e){e.stopPropagation();var o=$('#lsMenu').hidden;closeMenus();lsMenu(o);if(o){var f=$('#lsMenu a');if(f)f.focus()}};
autoClose('#lsMenu','#lsBtn',lsMenu);
// メニューのボタンを、見えているほうのバー(拡張機能の「読み込む」か、ブックマークの「取り込む」)に置く。
// どちらも出ない Android・読み込みの判定の前は、専用のバー(Android の見出しの行には、「重複を調べる」と2つ入りきらない)。
// 「重複を調べる」は、いつも「ストアの本棚」のすぐ右に置く
function placeLs(){
  var w=$('#lsMw'),u=$('#updbar'),b=$('#bmbar'),l=$('#lsbar');
  if(!u.hidden){u.insertBefore(w,$('#updStop'));l.hidden=true}
  else if(!b.hidden){b.insertBefore(w,$('#bmOpen').nextSibling);l.hidden=true}
  else{l.appendChild(w);l.hidden=false}
  w.parentNode.insertBefore($('#dupChk'),w.nextSibling)
}
placeLs();
