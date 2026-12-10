// 本棚の表示:本・フォルダのカード、初めての人向けの案内、二重購入チェック、購入一覧・ゴミ箱タブ、render()
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

// 左上の点線の枠。「＋ 空フォルダ」と「＋ 紙書籍」のボタン(kinds で選ぶ)。
// 開いているフォルダの中に作る。お気に入りタブで作ったものはお気に入りに入れる
function newTile(kinds){
  var t=el('div','book newf'),w=el('div','cover newfw');
  kinds.forEach(function(k){
    var b=el('button','newfb'+(k==='paper'?' paper':''));b.type='button';
    b.appendChild(el('b','','＋'));b.appendChild(el('span','',k==='paper'?'紙書籍':'空フォルダ'));
    b.title=k==='paper'?'紙書籍を追加':'空のフォルダを作成';
    b.onclick=k==='paper'?function(){openPd(curParent(),view==='fav')}:function(){openFd('',view==='fav'?'':folder,view==='fav')};
    w.appendChild(b);
  });
  t.appendChild(w);
  return t;
}
// 「同期」タブを開いて、入力欄にカーソルを置く(id:入力欄。閉じた欄(1回だけコピーする)の中なら開く)
function openBak(id){
  var m=$('#manage');
  m.open=true;
  var d=$(id).closest('details');if(d)d.open=true;
  document.querySelector('.seg [data-p=bak]').click();
  m.scrollIntoView({behavior:'smooth',block:'start'});
  setTimeout(function(){$(id).focus()},300)
}
// 初めての人向けの案内(本棚が空のとき)。拡張機能があれば「ストアから本を読み込む」へ、なければ取り込みの画面へ案内する。
// ほかの端末で使っている人向けに、「本棚を同期」もすすめる(スマホ・タブレットでは一番上、パソコンでは下)
function firstGuide(){
  var ext=!$('#updbar').hidden,w=el('div','empty guide');w.style.gridColumn='1/-1';
  var syncing=false;try{syncing=!!localStorage.getItem('ebookshelf:sync')}catch(e){}
  var syncBox=function(top){
    if(syncing)return;
    w.appendChild(el('p','',(navigator.standalone?'ホーム画面から開いた電子本棚は、ブラウザで開いたときとは本棚が別になります。':'')+'ほかの端末(パソコン・スマホなど)でも電子本棚を使っているなら、そちらで出した合言葉を「本棚を同期」に入れると、同じ本棚になり、これからもずっとそろいます。'));
    var bs=el('button',top?'btn':'btn ghost','ほかの本棚と同期する');bs.type='button';bs.style.marginBottom='16px';
    bs.onclick=function(e){e.stopPropagation();openBak('#saIn')};w.appendChild(bs);
  };
  w.appendChild(el('p','gt','まだ本がありません'));
  if(ext){
    w.appendChild(el('p','','まずは「ストアから本を読み込む」を押してください。Kindle・楽天Kobo・DMMブックス・honto・少年ジャンプ＋・ピッコマ・LINE マンガで買った本が、まとめて本棚に入ります。'));
    var b=el('button','btn','↻ ストアから本を読み込む');
    b.type='button';
    b.onclick=function(e){e.stopPropagation();$('#upd').click()};
    w.appendChild(b);
  }else{
    // スマホ・タブレット:ブックマークで取り込むのを一番にすすめ、ほかの端末と同期・コピーも案内する
    if(MOBILE){
      // Android の Chrome は取り込み用のブックマークが使いにくいので、ほかの端末で取り込んで同期するのをすすめる
      if(ANDROID){
        w.appendChild(el('p','','ストアで買った本は、パソコン(拡張機能)やタブレットで取り込み、「本棚を同期」でそろえると、このスマホにも入ります。'));
        syncBox(true);
      }else{
        w.appendChild(el('p','','ストアで買った本は、ブックマークを使って、購入済み一覧からまとめて取り込めます(ブックマークは最初に1回作るだけ)。'));
        var bb=el('button','btn','ブックマークで本を取り込む');bb.type='button';bb.style.marginBottom='16px';
        bb.onclick=function(e){e.stopPropagation();$('#bmOpen').click()};w.appendChild(bb);
        syncBox(false);
      }
      w.appendChild(el('p','','1回だけ同じにするなら、コピー元で「コードを発行」し、ここでそのコードを入力します。'));
      var bc=el('button','btn ghost','コードで本棚をコピー');bc.type='button';bc.style.marginBottom='16px';
      bc.onclick=function(e){e.stopPropagation();openBak('#syncIn')};w.appendChild(bc);
      w.appendChild(el('p','a','紙の本は、下の「＋ 紙書籍」で追加できます。'));
    }else{
      w.appendChild(el('p','','買った本は、各ストアの購入済み一覧から取り込めます。紙の本は、下の「＋ 紙書籍」で追加できます。'));
      var b2=el('button','btn','ストアから本を取り込む');b2.type='button';
      b2.onclick=function(e){e.stopPropagation();$('#bmOpen').click()};w.appendChild(b2);
      w.appendChild(el('p','a','拡張機能「電子本棚 更新」を入れると、ボタン1つでまとめて読み込めるようになります(入れ方は README を見てください)。'));
    }
  }
  if(!MOBILE){
    var hr=el('div','');
    hr.style.cssText='height:1px;background:var(--line);margin:18px auto;max-width:420px';
    if(!syncing)w.appendChild(hr);
    syncBox(false)
  }
  return w;
}
// 本・フォルダの上で長押ししたときの「画像を保存」などのメニューを出さない(並べ替えのドラッグのため)
$('#grid').addEventListener('contextmenu',function(e){if(e.target.closest('.book'))e.preventDefault()});
// お気に入りの星ボタン。押すとお気に入りに入れる/外す
function favBtn(on,name,toggle){
  var f=el('button','fav'+(on?' on':''),on?'★':'☆');f.type='button';f.draggable=false;
  f.title=on?'お気に入りから外す':'お気に入りに入れる';
  f.setAttribute('aria-label',name+' を'+f.title);
  f.setAttribute('aria-pressed',String(on));
  f.onclick=function(e){e.preventDefault();e.stopPropagation();toggle();save();render()};
  return f;
}
function bookCard(b){
  var lk=links(b)[0],card=el('div','book'),cv=(!selMode&&lk)?el('a','cover'):el('div','cover'+(sel[b.id]?' sel':''));
  if(!selMode&&lk){
    var al=lk[3],web=/^https?:/i.test(lk[1])&&!al;
    cv.href=lk[1];
    cv.draggable=false;
    cv.setAttribute('aria-label',al?b.title+' の'+lk[0]:(/読む$/.test(lk[0])?b.title+' を'+lk[0]:b.title+' を'+lk[0].replace(/で開く$/,'')+'で開く'));
    if(/^https?:/i.test(lk[1])){cv.target='_blank';cv.rel='noopener noreferrer'}
    cv.addEventListener('click',function(e){
      b.lastRead=Date.now();save();
      if(web)return;
      // アプリで開く本は、アプリの検索に貼り付けられるようにタイトルをコピーする
      try{navigator.clipboard.writeText(b.title)}catch(er){}
      if(!al){toast('Kindleアプリを起動します。タイトルをコピーしたので、アプリの検索欄に貼り付けてください。');return}
      var an=APPS[b.store].name,sn=ANDROID?'Google Play':'App Store';
      // アプリが入っているかはページから分からないので、起動用リンクを開き、お知らせにストアのボタンを出す(開かなかったときに押してもらう)
      // (自動でストアを開くと、アプリから戻ったときにストアが出てしまうので、iPhone・iPad では自動にしない)
      if(al.direct)toast(an+'アプリを起動します(タイトルはコピー済みなので、アプリの検索欄に貼り付けられます)。開かないときは、アプリを '+sn+' から入れてください。',null,[sn,al.store]);
      else toast(an+'アプリの '+sn+' のページが開きます。「開く」を押すとアプリが起動します(タイトルはコピー済みです)。');
    });
  }
  cv.style.background='hsl('+hue(b.title)+',35%,36%)';
  if(b.img){
    cv.style.background='var(--line)';
    var im=document.createElement('img');
    im.alt='';
    im.draggable=false;
    fitCover(cv,im);
    im.src=b.img;
    cv.appendChild(im)
  }else cv.appendChild(el('span','',b.title));
  cv.appendChild(el('div','tag',(NAMES[b.store]||'')+(isApp(b)?'・アプリ':'')));
  // 検索・お気に入りで、フォルダの中の本も並ぶときは、入っているフォルダ名も出す
  var fl=(b.fids.length&&(q||view==='fav'))?'フォルダ: '+b.fids.map(function(i){return fdata[i]?fdata[i].name:''}).filter(Boolean).join('、'):'';
  // タイトル・著者は、マウスを表紙に乗せたときだけ表紙の下側に重ねて出す(マウスのない端末では表紙の下に出す)
  var ov=el('div','ov');
  ov.appendChild(el('b','',b.title));
  if(b.author)ov.appendChild(el('small','',b.author));
  if(fl)ov.appendChild(el('small','',fl));
  cv.appendChild(ov);
  card.appendChild(cv);
  var info=el('div','info');
  info.appendChild(el('p','t',b.title));
  if(b.author)info.appendChild(el('p','a',b.author));
  if(fl)info.appendChild(el('p','a',fl));
  // リスト表示では、サービス名も出し、タイトルなどを押しても表紙と同じく開く
  info.appendChild(el('p','a sv',(NAMES[b.store]||'')+(isApp(b)?'・アプリで開く':'')));
  info.onclick=function(e){if(layout==='list'){e.stopPropagation();cv.click()}};
  card.appendChild(info);
  var meta=el('div','meta');
  // 読了の印。スマホの幅では「✓」だけにする(表紙の下の行に ☆・✎ と並べるため)
  if(b.done){var rd=el('span','a rd','✓');rd.appendChild(el('span','rdt',' 読了'));rd.title='読了';meta.appendChild(rd)}
  var dg=DUPS[dupKey(b.title)];
  if(dg){
    var ds=el('span','a','⚠ 重複');
    ds.style.color='var(--ko)';
    ds.title=dg.filter(function(x){return x!==b}).map(function(x){return NAMES[x.store]||''}).filter(Boolean).join('・')+'にも同じタイトルがあります';
    meta.appendChild(ds)
  }
  if(!lk&&b.store!=='paper')meta.appendChild(el('span','a','⚠ リンク未設定'));
  card.appendChild(meta);
  if(selMode){
    cv.tabIndex=0;
    cv.setAttribute('role','checkbox');
    cv.setAttribute('aria-checked',String(!!sel[b.id]));
    cv.style.cursor='pointer';
    var tg=function(){if(sel[b.id])delete sel[b.id];else sel[b.id]=1;render()};
    cv.onclick=tg;cv.onkeydown=function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();tg()}};
    return wrapCv(card);
  }
  // お気に入りの ☆ は表紙の左下、編集ボタンは表紙の右下(表紙の下の行の両端)
  meta.insertBefore(favBtn(!!b.fav,b.title,function(){if(b.fav)delete b.fav;else b.fav=true}),meta.firstChild);
  var e=el('button','ed','✎');
  e.type='button';
  e.title='編集';
  e.setAttribute('aria-label',b.title+' を編集');
  e.onclick=function(){openEd(b)};
  meta.appendChild(e);mkDnd(card,{t:'b',id:b.id});return wrapCv(card);
}

// 二重購入チェック:タイトルを比べやすい形にする。空白・全角半角・大文字小文字の違いと、
// 数字を含まないかっこ書き(「(講談社現代新書)」「(Japanese Edition)」など)は無視する。「(1)」など巻数は残す
function dupKey(t){
  return (t||'').normalize('NFKC').toLowerCase().replace(/[(\[【〔<《][^)\]】〕>》]*[)\]】〕>》]/g,function(m){return /\d/.test(m)?m:''}).replace(/\s+/g,'');
}
// 別のサービスに同じタイトルがある本のまとまり(キー → 本の配列)
var DUPS={};
function dupGroups(){
  var m={},r={};
  books.forEach(function(b){var k=dupKey(b.title);if(!k)return;(m[k]=m[k]||[]).push(b)});
  Object.keys(m).forEach(function(k){
    var st={};
    m[k].forEach(function(b){st[b.store]=1});
    if(Object.keys(st).length>1)r[k]=m[k]
  });
  return r;
}
$('#dupbtn').onclick=function(){view=view==='dups'?'all':'dups';folder='';sel={};selF={};selMode=false;render()};
// 各サービスの購入済み一覧ページ(取り込み用ボタンが使えるページ)
var LISTS={
  kindle:[['コンテンツと端末の管理','https://www.amazon.co.jp/hz/mycd/digital-console/contentlist/booksPurchases/dateDsc/'],['ブラウザ版Kindleのライブラリ','https://read.amazon.co.jp/kindle-library']],
  kobo:[['マイライブラリ','https://books.rakuten.co.jp/e-book/kobo/library/']],
  dmm:[['本棚','https://book.dmm.com/shelf/']],
  ebookjapan:[['トップページ','https://ebookjapan.yahoo.co.jp/']],cmoa:[['トップページ','https://www.cmoa.jp/']],booklive:[['トップページ','https://booklive.jp/']],
  bookwalker:[['トップページ','https://bookwalker.jp/']],honto:[['My本棚','https://honto.jp/my/shelf.html?icl=2']],reader:[['トップページ','https://ebookstore.sony.jp/']],
  gplay:[['トップページ','https://play.google.com/store/books']],linemanga:[['本棚','https://manga.line.me/member/bookshelf']],piccoma:[['購入作品','https://piccoma.com/web/bookshelf/purchase']],
  mechacomic:[['トップページ','https://mechacomic.jp/']],kmanga:[['トップページ','https://comic.k-manga.jp/']],renta:[['トップページ','https://renta.papy.co.jp/']],
  unext:[['トップページ','https://video.unext.jp/book/genre/top']],dbook:[['トップページ','https://dbook.docomo.ne.jp/']],bookpass:[['トップページ','https://bookpass.auone.jp/']],
  kinoppy:[['トップページ','https://k-kinoppy.jp/']],ameba:[['トップページ','https://dokusho-ojikan.jp/']],jumpplus:[['購入済み雑誌','https://shonenjumpplus.com/my/bookshelf'],['購入済みコミックス','https://shonenjumpplus.com/my/bookshelf/volume']],magapoke:[['トップページ','https://pocket.shonenmagazine.com/']]
};
// ブックマークで購入済み一覧をまとめて読み取れるサービス
var BM_FULL=['kindle','kobo','dmm','honto','jumpplus','piccoma','linemanga'];
// 「購入一覧」タブ:本を取り込んだことのあるサービス(と「読み込むサービス選択」に選んだサービス)ごとに、購入済み一覧ページへのリンクを並べる
// ゴミ箱タブ:いちばん上(タブのすぐ下)に「完全に削除した本」(読み込んだときの扱いを本ごとに選ぶ)、
// その下に短い説明と「ゴミ箱を空にする」、その下にゴミ箱の本・フォルダ(新しく捨てた順)。UIの決まりは UIガイドライン.md
var goneOpen=false;
// 完全に削除した本の扱い(gone の mode)。表示名
var GMODE={ask:'見つかったら聞く',skip:'読み込まない',add:'次の読み込みで本棚に戻す'};
function renderTrash(g){
  // 空のときは、お気に入りタブなどと同じ枠で「空です」を出す(完全に削除した本の欄の下に)
  if(!trash.length){
    g.className='';
    if(gone.list.length)g.appendChild(goneBox());
    var em=el('div','empty','ゴミ箱は空です。本やフォルダの「ゴミ箱へ」を押すと、ここに入ります(自動では消えません)。');
    if(gone.list.length)em.style.marginTop='12px';
    g.appendChild(em);
    return
  }
  g.className=layout;
  if(gone.list.length)g.appendChild(goneBox());
  var head=el('div','trhead');head.style.gridColumn='1/-1';
  head.appendChild(el('p','a','ゴミ箱の本とフォルダは、自動では消えません。'));
  {
    var emp=el('button','btn ghost danger','ゴミ箱を空にする'),earm=false;emp.type='button';
    emp.onclick=function(){
      if(!earm){earm=true;emp.textContent='もう一度押すと'+trash.length+'件を完全に削除';return}
      var u=snap(),
        n=trash.length;
      trash.forEach(forgetTrash);
      trash=[];
      save();
      render();
      toast(n+'件を完全に削除しました。',u)
    };
    head.appendChild(emp)
  }
  g.appendChild(head);
  trash.slice().sort(function(a,b){return (b.at||0)-(a.at||0)}).forEach(function(x){
    var fo=x.t==='f',nm=fo?x.f.name:x.b.title,img=fo?x.f.img:x.b.img;
    if(q&&(nm+' '+(fo?'':x.b.author||'')).toLowerCase().indexOf(q)<0)return;
    var card=el('div','book'),cv=el('div','cover'+(fo?' folder':''));
    cv.style.background='hsl('+hue(nm)+','+(fo?'30%,30%':'35%,36%')+')';
    if(img){
      cv.style.background='var(--line)';
      var im=document.createElement('img');
      im.alt='';
      im.draggable=false;
      fitCover(cv,im);
      im.src=img;
      cv.appendChild(im)
    }else cv.appendChild(el('span','',nm));
    var sv=fo?'フォルダ・'+x.members.length+'冊':(NAMES[x.b.store]||'');
    cv.appendChild(el('div','tag',sv));
    var ov=el('div','ov');ov.appendChild(el('b','',nm));cv.appendChild(ov);card.appendChild(cv);
    var info=el('div','info');
    info.appendChild(el('p','t',nm));
    info.appendChild(el('p','a sv',sv));
    card.appendChild(info);
    // 「元に戻す」「完全に削除」は同じ形・同じ大きさのボタンにする(完全に削除は赤字・2回押し)
    var meta=el('div','meta trmeta');
    var rb=el('button','unh','元に戻す');rb.type='button';rb.setAttribute('aria-label',nm+' を本棚に戻す');
    rb.onclick=function(){
      var u=snap();
      restoreTrash(x);
      save();
      render();
      toast((fo?'フォルダ「'+nm+'」':'「'+nm+'」')+'を本棚に戻しました。',u)
    };
    var db=el('button','unh danger','完全に削除');db.type='button';db.setAttribute('aria-label',nm+' を完全に削除');var arm=false;
    db.onclick=function(){
      if(!arm){arm=true;db.textContent='もう一度押すと削除';db.setAttribute('aria-label','もう一度押すと '+nm+' を完全に削除');return}
      var u=snap();
      forgetTrash(x);
      trash=trash.filter(function(y){return y!==x});
      save();
      render();
      toast('「'+nm+'」を完全に削除しました。',u)
    };
    meta.appendChild(rb);meta.appendChild(db);card.appendChild(meta);
    g.appendChild(wrapCv(card));
  });
}
// 「完全に削除した本」:閉じた見出しにしておき、開くと本ごとに「読み込んだときの扱い」を選べる。
// フォルダに入っていた本(覚えていない本は、タイトルが同じシリーズの本)は、フォルダごとに1行にまとめて選ぶ(goneGroups)
function goneBox(){
  var gd=el('details','gonebox');
  gd.style.gridColumn='1/-1';
  gd.open=goneOpen;
  gd.ontoggle=function(){goneOpen=gd.open};
  gd.appendChild(el('summary','','完全に削除した本('+gone.list.length+'冊)'));
  gd.appendChild(el('p','a','ストアから読み込んだときに、それぞれの本をどうするか選べます。フォルダに入っていた本は、フォルダごとにまとめて選べます。'));
  // 選ぶ欄(本ごと・まとめて)。「本の開き方」と同じく、1回押すだけで選べるボタンの形のラジオボタン。選んだらすぐ保存する
  var GSHORT={ask:'見つかったら聞く',skip:'読み込まない',add:'本棚に戻す'},gi=0,grps=[];
  function pick(val,lab,on){
    var g=el('div','mopt'),nm='gm_'+(gi++);g.setAttribute('role','radiogroup');g.setAttribute('aria-label',lab);
    Object.keys(GMODE).forEach(function(k){
      var lb=el('label',''),r=document.createElement('input');
      r.type='radio';r.name=nm;r.value=k;r.checked=val===k;
      if(GSHORT[k]!==GMODE[k])lb.title=GMODE[k];
      r.onchange=function(){if(r.checked)on(k)};
      lb.appendChild(r);lb.appendChild(el('span','',GSHORT[k]));g.appendChild(lb)
    });
    return g
  }
  function check(g,v){[].forEach.call(g.querySelectorAll('input'),function(r){r.checked=r.value===v})}
  // 本がすべて同じ扱いならその扱い(違うものがあれば null。「まとめて変更」やフォルダの行は、そのときどれも選んでいない形にする)
  function modeOf(l){var m=l.length?l[0].mode:null;return l.every(function(x){return x.mode===m})?m:null}
  // 選んだら保存するだけで、画面は作り直さない(選ぶ欄からフォーカスが外れないように)。「元に戻す」で戻せる
  function setMode(list,m,msg){
    var u=snap();list.forEach(function(x){x.mode=m});save();
    grps.forEach(function(p){check(p[0],modeOf(p[1]))});check(as,modeOf(gone.list));
    toast(msg,u)
  }
  var all=el('div','gonerow goneall');
  all.appendChild(el('span','a','まとめて変更'));
  var as=pick(modeOf(gone.list),'完全に削除した本すべての扱い',function(m){setMode(gone.list,m,'すべての本を「'+GMODE[m]+'」にしました。')});
  all.appendChild(as);
  gd.appendChild(all);
  // 1行ずつ(フォルダの行は、中の本で一番新しく削除した日時で並べる)
  var ul=el('ul','gonelist'),last=function(g){return Math.max.apply(null,g.list.map(function(x){return x.at||0}))};
  goneGroups(gone.list,function(x){return x}).sort(function(a,b){return last(b)-last(a)}).forEach(function(gr){
    var li=el('li','gonerow'),nmw=el('span','gonenm'),n=gr.list.length,nm=gr.name||gr.list[0].title,sub=goneSub(gr.list);
    nmw.appendChild(el('span','',nm));
    if(sub)nmw.appendChild(el('small','',sub));
    li.appendChild(nmw);
    var ps=pick(modeOf(gr.list),nm+(gr.name?'('+n+'冊)':'')+' を読み込んだときの扱い',function(m){
      setMode(gr.list,m,'「'+nm+'」'+(gr.name?'の'+n+'冊':'')+'を「'+GMODE[m]+'」にしました。')
    });
    grps.push([ps,gr.list]);li.appendChild(ps);
    ul.appendChild(li)
  });
  gd.appendChild(ul);
  return gd
}
function render(){
  if(selMode&&!books.length&&!Object.keys(fdata).length){selMode=false;sel={};selF={}}
  // サービスの絞り込み:ボタン1つにまとめ、押すとメニューから選ぶ(本があるサービスだけ出す)
  var sm=$('#stMenu');sm.replaceChildren();
  var sts=[['all','すべてのサービス']].concat(Object.keys(NAMES).map(function(k){return [k,NAMES[k]]})).map(function(p){
    return [p[0],p[1],p[0]==='all'?books.length:books.filter(function(b){return b.store===p[0]}).length];
  }).filter(function(p){return p[0]==='all'||p[2]});
  if(!sts.some(function(p){return p[0]===store}))store='all';
  sts.forEach(function(p){
    var c=el('button','',p[1]);
    c.type='button';
    c.setAttribute('role','menuitemradio');
    c.setAttribute('aria-checked',String(store===p[0]));
    c.appendChild(el('small','',String(p[2])));
    c.onclick=function(e){e.stopPropagation();store=p[0];stMenu(false);render()};sm.appendChild(c);
  });
  var cur=sts.filter(function(p){return p[0]===store})[0];
  $('#stBtn').textContent=cur[1]+' '+cur[2]+' ▾';$('#stBtn').setAttribute('aria-pressed',String(store!=='all'));
  if(folder&&!fdata[folder])folder='';
  // 自分のタブがなくなっていたら「すべて」に戻る
  var ct=view.indexOf('c:')===0?ctab('tc_'+view.slice(2)):null;
  if(view.indexOf('c:')===0&&!ct)view='all';
  // 自分のタブでは、シリーズのフォルダを開いているときだけ「← 上へ」などを出す(上へ戻るとタブの一覧に戻る)。
  // 「フォルダ」タブ(ctf)は、すべてのフォルダを並べ、フォルダを開くと「すべて」と同じく階層をたどれる
  var ctf=!!ct&&ct.type==='folder';
  var lvl=view==='all'||ctf||(!!ct&&!!folder),inFold=lvl&&!!folder;
  $('#crumb').hidden=!inFold;
  $('#back').hidden=!inFold;$('#fedit').hidden=!inFold;$('#dis').hidden=!inFold;
  $('#view').className=inFold?'fold':'';
  var bc=$('#bc');bc.replaceChildren();
  if(lvl){
    var path=[],cc=folder;
    if(ct&&!ctf)path=[folder];
    else while(cc&&fdata[cc]&&path.length<12){path.unshift(cc);cc=fdata[cc].parent}
    var crumb=function(label,id,last){
      var x;
      if(last)x=el('b','',label);
      else{
        x=el('button','del',label);
        x.type='button';
        x.onclick=function(){folder=id;render()};
        outTarget(x,function(){return id})
      }
      return x
    };
    bc.appendChild(crumb(ct?tabName('tc_'+ct.id):'すべて','',!inFold));
    path.forEach(function(id,i){
      bc.appendChild(document.createTextNode(' › '));
      bc.appendChild(crumb(fdata[id].name,id,i===path.length-1))
    });
  }
  $('#selBtn').hidden=false;
  // タブの名前・数・選ばれているか・隠すか(tabs.js)。「ゴミ箱」タブは、隠していなければ空のときも出す
  tabsUi();
  $('#selbar').hidden=!selMode;$('#selBtn').setAttribute('aria-pressed',String(selMode));
  $('#sn').textContent=Object.keys(sel).length+'冊'+(Object.keys(selF).length?'・'+Object.keys(selF).length+'フォルダ':'')+'選択中';
  $('#sDel').textContent='ゴミ箱へ';
  $('#sDel').hidden=!Object.keys(sel).length&&!Object.keys(selF).length;
  $('#selBtn').textContent=selMode?'選択を終了':'選択';
  var al=$('#al');
  al.replaceChildren();
  var au={};
  books.forEach(function(b){if(b.author)au[b.author]=1});
  Object.keys(au).sort().forEach(function(n){addOpt(al,n,'')});
  var g=$('#grid');g.replaceChildren();
  DUPS=dupGroups();
  var dn=Object.keys(DUPS).length,db=$('#dupbar');
  db.hidden=!dn;
  if(dn){
    $('#dupmsg').textContent=view==='dups'?'別のサービスで同じタイトルの本('+dn+'組)':'⚠ 同じ本を別のサービスでも持っている可能性があります('+dn+'組)';
    $('#dupbtn').textContent=view==='dups'?'閉じる':'確認する'
  }
  if(view==='dups'&&!dn)view='all';
  if(view==='lists')view='all';
  if(view==='trash'){$('#selBtn').hidden=true;renderTrash(g);return}
  if(view==='dups'){
    // 二重購入の可能性がある本だけを、同じタイトルどうし並べて表示する
    $('#crumb').hidden=true;$('#selBtn').hidden=true;g.className=layout;
    Object.keys(DUPS).sort().forEach(function(k){DUPS[k].forEach(function(b){g.appendChild(bookCard(b))})});
    return;
  }
  var all=sorted(books.filter(visible)),tiles=[],items=[],ctCnt=null;
  var hit=function(i){return !q||fdata[i].name.toLowerCase().indexOf(q)>-1},
    byName=function(a,b){return fdata[a].name.localeCompare(fdata[b].name,'ja')};
  var list=all;
  if(view==='unfiled')items=list.filter(function(b){return !b.fids.length});
  else if(ct&&!ctf){
    // 自分のタブ:条件に合う本。取り込みでシリーズのフォルダにまとめた本は、そのフォルダにまとめて出す(検索中は本を1冊ずつ出す)。
    // フォルダを開くと、その中の、条件に合う本だけを出す
    var cb=list.filter(function(b){return ctabHit(ct,b)});
    if(folder)items=cb.filter(function(b){return inFolder(b,folder)});
    else if(q)items=cb;
    else{
      var sf=seriesFolders();ctCnt={};
      cb.forEach(function(b){
        var f=b.fids.filter(function(i){return sf[i]})[0];
        if(!f){items.push(b);return}
        if(!(f in ctCnt)){ctCnt[f]=0;tiles.push(f)}
        ctCnt[f]++
      });
      tiles.sort(byName)
    }
  }
  else if(view==='fav'){
    // お気に入り:お気に入りにしたフォルダと本
    tiles=Object.keys(fdata).filter(function(i){return fdata[i].fav&&hit(i)}).sort(byName);
    items=list.filter(function(b){return b.fav});
  }else if(folder){
    items=all.filter(function(b){return inFolder(b,folder)});
    tiles=fkids(folder).filter(hit);
  }else{
    tiles=(q?Object.keys(fdata).filter(hit):fkids('')).sort(byName);
    if(view==='all')items=q?list:list.filter(function(b){return !b.fids.length});
  }
  curTiles=tiles;curItems=items.map(function(b){return b.id});
  // 左上に「＋ 空フォルダ」「＋ 紙書籍」の枠を出す(フォルダなしタブは紙書籍だけ)
  var showNew=(view==='all'||ctf||view==='fav'||view==='unfiled')&&!selMode,
    newKinds=view==='unfiled'?['paper']:ctf&&!folder?['folder']:['folder','paper'];
  if(!tiles.length&&!items.length){
    g.className='';
    if(showNew){g.className=layout;g.appendChild(newTile(newKinds))}
    var msg;
    if(view==='unfiled')msg=books.some(function(b){return !b.fids.length})?'条件に合う本がありません。':'フォルダに入っていない本はありません。';
    else if(ct&&!ctf)msg='このタブの条件(「'+ctabDesc(ct)+'」)に合う本がありません。'+(ct.type==='kind'?'本の種類は、本の ✎ か「選択」→「まとめて編集」で付けられます。':'');
    else if(view==='fav')msg=(books.some(function(b){return b.fav})||Object.keys(fdata).some(function(i){return fdata[i].fav}))?'条件に合うお気に入りがありません。':'お気に入りはまだありません。本やフォルダの表紙の左下の ☆ を押すと、ここに入ります。';
    else if(view==='all'&&!folder)msg=(books.length||Object.keys(fdata).length)?'ここに表示できるものがありません。フォルダの中の本は、フォルダを開くと見られます。':'まだ本がありません。「購入済み一覧から取り込む」か「本を追加」で、最初の本を登録しましょう。';
    else if(folder)msg='このフォルダは空です。左上の「＋ 空フォルダ」でフォルダを作れます。本は、本の ✎ や「選択」から入れられます。';
    else msg=Object.keys(fdata).length?'条件に合うフォルダがありません。':'まだフォルダがありません。左上の「＋ 空フォルダ」で作れます。';
    var em=el('div','empty',msg);em.style.gridColumn='1/-1';
    // 本棚がまっさらなときは、最初にやることを案内する
    if(view==='all'&&!folder&&!books.length&&!Object.keys(fdata).length){g.insertBefore(firstGuide(),g.firstChild);return}
    g.appendChild(em);
    return;
  }
  g.className=layout;
  if(showNew)g.appendChild(newTile(newKinds));
  function folderCard(id){
    var d=fdata[id],t=el('div','book'),bt=el('button','cover folder'+(selMode&&selF[id]?' sel':''));bt.type='button';
    bt.style.background='hsl('+hue(d.name)+',30%,30%)';
    if(d.img){
      bt.style.background='var(--line)';
      var fi=document.createElement('img');
      fi.alt='';
      fi.draggable=false;
      fitCover(bt,fi);
      fi.src=d.img;
      bt.appendChild(fi)
    }else bt.appendChild(el('span','',d.name));
    // 自分のタブでは、中の本のうちタブの条件に合う冊数を出す
    var sub=ctCnt?0:fkids(id).length,bn=ctCnt?ctCnt[id]:bcount(id);
    bt.appendChild(el('div','tag',bn+'冊'+(sub?'・'+sub+'フォルダ':'')));
    bt.onclick=function(){
      if(selMode){if(selF[id])delete selF[id];else selF[id]=1;render()}else{if(view==='fav')view='all';folder=id;render()}
    };
    // 本と同じく、名前はマウスを乗せたときだけ表紙に重ねて出し、編集ボタンは右下に置く
    var pp=(q&&!folder&&d.parent&&fdata[d.parent])?fpath(d.parent):'';
    var ov=el('div','ov');ov.appendChild(el('b','',d.name));if(pp)ov.appendChild(el('small','',pp));bt.appendChild(ov);
    t.appendChild(bt);
    var info=el('div','info');info.appendChild(el('p','t',d.name));if(pp)info.appendChild(el('p','a',pp));
    info.appendChild(el('p','a sv','フォルダ・'+bn+'冊'+(sub?'・'+sub+'フォルダ':'')));
    info.onclick=function(e){if(layout==='list'){e.stopPropagation();bt.click()}};
    t.appendChild(info);
    var meta=el('div','meta');t.appendChild(meta);
    // 左下:フォルダの中(直下)の本のうち、読了済みの冊数(読了済みの本があるときだけ)
    var inb=books.filter(function(b){return inFolder(b,id)}),dn=inb.filter(function(b){return b.done}).length;
    if(dn){var rd=el('span','a rd','✓');rd.appendChild(el('span','rdt',' 読了'));rd.appendChild(document.createTextNode(' '+dn+'/'+inb.length));rd.title='読了 '+dn+'/'+inb.length;meta.appendChild(rd)}
    if(!selMode)meta.insertBefore(favBtn(!!d.fav,'フォルダ「'+d.name+'」',function(){if(d.fav)delete d.fav;else d.fav=true}),meta.firstChild);
    if(!selMode){
      var fe=el('button','ed','✎');
      fe.type='button';
      fe.title='編集';
      fe.setAttribute('aria-label','フォルダ「'+d.name+'」を編集');
      fe.onclick=function(){openFd(id)};
      meta.appendChild(fe)
    }
    mkDnd(t,{t:'f',id:id});return wrapCv(t);
  }
  // 表示する順番。ふだんはフォルダが先、自由な並びでは本とフォルダを ord の順に混ぜる
  var seq=tiles.map(function(id){return {t:'f',id:id}}).concat(items.map(function(b){return {t:'b',id:b.id,b:b}}));
  if(sort==='manual')seq=seq.map(function(x,i){return [x,i]}).sort(function(x,y){return cmpManual(itemObj(x[0]),itemObj(y[0]))||x[1]-y[1]}).map(function(x){return x[0]});
  curSeq=seq;
  seq.forEach(function(x){g.appendChild(x.t==='f'?folderCard(x.id):bookCard(x.b))});
}
