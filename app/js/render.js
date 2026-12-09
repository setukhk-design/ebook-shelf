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
    if(view==='hidden')b.disabled=true;
    w.appendChild(b);
  });
  t.appendChild(w);
  // 枠そのものを隠す(右上の ✕)。「隠したもの」タブでは下に「表示する」
  if(view==='hidden'){
    var m=el('div','meta');
    m.appendChild(unhideBtn('追加の枠',function(){try{localStorage.removeItem('ebookshelf:hidetile')}catch(e){}}));
    t.appendChild(m)
  }
  else{var x=el('button','newfx','✕');x.type='button';x.title='この枠を隠す(「隠したもの」タブから戻せます)';x.setAttribute('aria-label',x.title);
    x.onclick=function(e){
      e.stopPropagation();
      var u=snap();
      try{localStorage.setItem('ebookshelf:hidetile','1')}catch(er){}
      render();
      toast('追加の枠を隠しました。「隠したもの」タブから戻せます。',u)
    };
    t.appendChild(x)}
  return t;
}
// 「隠したもの」タブで出す「表示する」ボタン
function unhideBtn(name,fn){
  var b=el('button','unh','表示する');b.type='button';b.title=name+' を本棚に表示する';b.setAttribute('aria-label',b.title);
  b.onclick=function(e){e.stopPropagation();var u=snap();fn();save();render();toast(name+' を本棚に表示しました。',u)};return b;
}
// 「同期」タブを開いて、入力欄にカーソルを置く(id:入力欄)
function openBak(id){
  var m=$('#manage');
  m.open=true;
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
    w.appendChild(el('p','','まずは「ストアから本を読み込む」を押してください。Kindle・楽天Kobo・DMMブックス・hontoで買った本が、まとめて本棚に入ります。'));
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
// 右上の「隠す」ボタン。隠したものは「隠したもの」タブから戻せる
function hideBtn(name,fn){
  var b=el('button','hidx','隠す');
  b.type='button';
  b.draggable=false;
  b.title='隠す(「隠したもの」タブから戻せます)';
  b.setAttribute('aria-label',name+' を隠す');
  b.onclick=function(e){
    e.preventDefault();
    e.stopPropagation();
    var u=snap();
    fn();
    save();
    render();
    toast(name+' を隠しました。「隠したもの」タブから戻せます。',u)
  };
  return b;
}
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
  var fl=(b.fids.length&&view==='books')?'フォルダ: '+b.fids.map(function(i){return fdata[i]?fdata[i].name:''}).filter(Boolean).join('、'):'';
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
  if(b.done)meta.appendChild(el('span','a','✓ 読了'));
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
  card.appendChild(favBtn(!!b.fav,b.title,function(){if(b.fav)delete b.fav;else b.fav=true}));
  if(view!=='hidden')card.appendChild(hideBtn(b.title,function(){b.hid=true}));
  if(view==='hidden')meta.appendChild(unhideBtn(b.title,function(){delete b.hid}));
  // 編集ボタンは表紙の右下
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
$('#dupbtn').onclick=function(){view=view==='dups'?'books':'dups';folder='';sel={};selF={};selMode=false;render()};
// 各サービスの購入済み一覧ページ(取り込み用ボタンが使えるページ)
var LISTS={
  kindle:[['コンテンツと端末の管理','https://www.amazon.co.jp/hz/mycd/digital-console/contentlist/booksPurchases/dateDsc/'],['ブラウザ版Kindleのライブラリ','https://read.amazon.co.jp/kindle-library']],
  kobo:[['マイライブラリ','https://books.rakuten.co.jp/e-book/kobo/library/']],
  dmm:[['本棚','https://book.dmm.com/shelf/']],
  ebookjapan:[['トップページ','https://ebookjapan.yahoo.co.jp/']],cmoa:[['トップページ','https://www.cmoa.jp/']],booklive:[['トップページ','https://booklive.jp/']],
  bookwalker:[['トップページ','https://bookwalker.jp/']],honto:[['My本棚','https://honto.jp/my/shelf.html?icl=2']],reader:[['トップページ','https://ebookstore.sony.jp/']],
  gplay:[['トップページ','https://play.google.com/store/books']],linemanga:[['トップページ','https://manga.line.me/']],piccoma:[['トップページ','https://piccoma.com/web/']],
  mechacomic:[['トップページ','https://mechacomic.jp/']],kmanga:[['トップページ','https://comic.k-manga.jp/']],renta:[['トップページ','https://renta.papy.co.jp/']],
  unext:[['トップページ','https://video.unext.jp/book/genre/top']],dbook:[['トップページ','https://dbook.docomo.ne.jp/']],bookpass:[['トップページ','https://bookpass.auone.jp/']],
  kinoppy:[['トップページ','https://k-kinoppy.jp/']],ameba:[['トップページ','https://dokusho-ojikan.jp/']],jumpplus:[['トップページ','https://shonenjumpplus.com/']],magapoke:[['トップページ','https://pocket.shonenmagazine.com/']]
};
// ブックマークで購入済み一覧をまとめて読み取れるサービス
var BM_FULL=['kindle','kobo','dmm','honto'];
// 「購入一覧」タブ:本を取り込んだことのあるサービス(と「読み込むサービス選択」に選んだサービス)ごとに、購入済み一覧ページへのリンクを並べる
function renderLists(g,ls){
  g.className='';
  $('#crumb').hidden=true;$('#selBtn').hidden=true;
  if(!ls.length){
    g.appendChild(el('div','empty','まだ取り込んだサービスがありません。「購入済み一覧から取り込む」で本を取り込むと、ここにそのサービスの購入済み一覧ページへのリンクが出ます。'));
    return
  }
  g.appendChild(el('p','a','開いたページで取り込み用ボタン(方法B)を押すと、新しく買った本をまとめて取り込めます。'));
  ls.forEach(function(k){
    var box=el('div','');
    box.style.cssText='border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:10px 0;background:var(--panel)';
    box.appendChild(el('p','t',NAMES[k]+'(本棚に'+books.filter(function(b){return b.store===k}).length+'冊)'));
    var row=el('div','');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    LISTS[k].forEach(function(p){
      var a=el('a','btn ghost',p[0]+' を開く');
      a.href=p[1];
      a.target='_blank';
      a.rel='noopener noreferrer';
      a.style.textDecoration='none';
      row.appendChild(a)
    });
    box.appendChild(row);g.appendChild(box);
  });
}
// ゴミ箱タブ:新しく捨てた順に並べ、「元に戻す」「完全に削除」を付ける
var goneOpen=false;
function renderTrash(g){
  g.className=layout;
  var head=el('div','trhead');head.style.gridColumn='1/-1';
  head.appendChild(el('p','a','削除した本とフォルダです。「元に戻す」で本棚に戻せます。ゴミ箱にある本は、「ストアから本を読み込む」や取り込みでも追加されません。'));
  // 完全に削除した本も、今後読み込まないか(ほかの端末とも同期・コピーでそろう)
  var kl=el('label','a'),kc=document.createElement('input');
  kc.type='checkbox';
  kc.checked=gone.on;
  kc.onchange=function(){gone.on=kc.checked;save()};
  kl.appendChild(kc);
  kl.appendChild(document.createTextNode(' 完全に削除した本は、今後も「ストアから本を読み込む」や取り込みで追加しない'));
  kl.style.cssText='flex:1 1 100%;cursor:pointer';
  var emp=el('button','btn ghost','ゴミ箱を空にする'),earm=false;emp.type='button';
  emp.onclick=function(){
    if(!earm){earm=true;emp.textContent='もう一度押すとゴミ箱を空にします';return}
    var u=snap(),
      n=trash.length;
    trash.forEach(forgetTrash);
    trash=[];
    save();
    render();
    toast(n+'件を完全に削除しました。'+(gone.on?'今後は読み込みません。':''),u)
  };
  head.appendChild(emp);
  head.appendChild(kl);
  // 読み込まない本の一覧。「読み込めるようにする」で外す
  if(gone.list.length){
    var gd=el('details',''),gl=el('div','');
    gd.open=goneOpen;
    gd.ontoggle=function(){goneOpen=gd.open};
    gd.style.cssText='flex:1 1 100%;margin:4px 0 0';
    gd.appendChild(el('summary','','読み込まない本 '+gone.list.length+'冊'));
    gd.appendChild(el('p','a','完全に削除したため、読み込んでも追加しない本です。「読み込めるようにする」を押すと、次に読み込んだときに、また本棚に追加されます。'));
    var ga=el('button','btn ghost','すべて読み込めるようにする');
    ga.type='button';
    ga.onclick=function(){var u=snap(),n=gone.list.length;gone.list=[];save();render();toast(n+'冊を、また読み込めるようにしました。',u)};
    gd.appendChild(ga);
    gone.list.slice().sort(function(a,b){return (b.at||0)-(a.at||0)}).forEach(function(x){
      var row=el('div','');
      row.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px;font-size:14px';
      row.appendChild(el('span','',x.title));
      var sv=el('span','',NAMES[x.store]||'');sv.style.color='var(--mute)';row.appendChild(sv);
      var rb=el('button','btn ghost','読み込めるようにする');
      rb.type='button';
      rb.style.cssText='padding:4px 12px;font-size:13px';
      rb.onclick=function(){var u=snap();gone.list=gone.list.filter(function(y){return y!==x});save();render();toast('「'+x.title+'」を、また読み込めるようにしました。',u)};
      row.appendChild(rb);
      gl.appendChild(row)
    });
    gd.appendChild(gl);
    head.appendChild(gd)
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
    var meta=el('div','meta');
    var rb=el('button','unh','元に戻す');rb.type='button';rb.setAttribute('aria-label',nm+' を本棚に戻す');
    rb.onclick=function(){
      var u=snap();
      restoreTrash(x);
      save();
      render();
      toast((fo?'フォルダ「'+nm+'」':'「'+nm+'」')+'を本棚に戻しました。',u)
    };
    var db=el('button','del','完全に削除');db.type='button';db.setAttribute('aria-label',nm+' を完全に削除');var arm=false;
    db.onclick=function(){
      if(!arm){arm=true;db.textContent='もう一度押すと完全に削除';return}
      var u=snap();
      forgetTrash(x);
      trash=trash.filter(function(y){return y!==x});
      save();
      render();
      toast('「'+nm+'」を完全に削除しました。'+(gone.on?'今後は読み込みません。':''),u)
    };
    meta.appendChild(rb);meta.appendChild(db);card.appendChild(meta);
    g.appendChild(wrapCv(card));
  });
}
function render(){
  // 隠したものがなくなったら「隠したもの」タブから「すべて」へ
  if(view==='hidden'&&!nHidden())view='all';
  if(view==='trash'&&!trash.length&&!gone.list.length)view='all';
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
  var lvl=view==='all'||view==='folders',inFold=lvl&&!!folder,inList=view==='folders'&&!folder;
  $('#crumb').hidden=!inFold;
  $('#back').hidden=!inFold;$('#fedit').hidden=!inFold;$('#dis').hidden=!inFold;
  $('#view').className=inFold?'fold':'';
  var bc=$('#bc');bc.replaceChildren();
  if(lvl){
    var path=[],cc=folder;while(cc&&fdata[cc]&&path.length<12){path.unshift(cc);cc=fdata[cc].parent}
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
    bc.appendChild(crumb(view==='all'?'すべて':'フォルダ一覧','',!inFold));
    path.forEach(function(id,i){
      bc.appendChild(document.createTextNode(' › '));
      bc.appendChild(crumb(fdata[id].name,id,i===path.length-1))
    });
  }
  $('#selBtn').hidden=false;
  $('#tabAll').setAttribute('aria-selected',String(view==='all'));
  $('#tabBooks').setAttribute('aria-selected',String(view==='books'));
  $('#tabFolders').setAttribute('aria-selected',String(view==='folders'));
  $('#tabUnf').setAttribute('aria-selected',String(view==='unfiled'));
  $('#tabFav').setAttribute('aria-selected',String(view==='fav'));
  var vb=books.filter(function(b){return !bHid(b)}),vf=Object.keys(fdata).filter(function(i){return !fHid(i)});
  $('#tabAll').textContent='すべて '+(fkids('').filter(function(i){return !fdata[i].hid}).length+vb.filter(function(b){return !b.fids.length}).length);
  $('#tabBooks').textContent='本 '+vb.length;
  $('#tabFolders').textContent='フォルダ '+vf.length;
  $('#tabUnf').textContent='未分類 '+vb.filter(function(b){return !b.fids.length}).length;
  // 未読了:「読了済み」にしていない本。読了済み:「読了済み」にした本(どちらもフォルダには関係なく、全部の本から)
  $('#tabUnread').textContent='未読了 '+vb.filter(function(b){return !b.done}).length;
  $('#tabUnread').setAttribute('aria-selected',String(view==='unread'));
  $('#tabDone').textContent='読了済み '+vb.filter(function(b){return b.done}).length;
  $('#tabDone').setAttribute('aria-selected',String(view==='done'));
  $('#tabFav').textContent='★ お気に入り '+(vb.filter(function(b){return b.fav}).length+vf.filter(function(i){return fdata[i].fav}).length);
  // 隠したものがあるときだけ「隠したもの」タブを出す
  // ゴミ箱に何かあるとき(か、読み込まない本があるとき)だけ「ゴミ箱」タブを出す
  $('#tabTrash').hidden=!trash.length&&!gone.list.length;
  $('#tabTrash').textContent='ゴミ箱 '+trash.length;
  $('#tabTrash').setAttribute('aria-selected',String(view==='trash'));
  var nh=nHidden();
  $('#tabHid').hidden=!nh;
  $('#tabHid').textContent='隠したもの '+nh;
  $('#tabHid').setAttribute('aria-selected',String(view==='hidden'));
  $('#selbar').hidden=!selMode;$('#selBtn').setAttribute('aria-pressed',String(selMode));
  $('#sn').textContent=Object.keys(sel).length+'冊'+(Object.keys(selF).length?'・'+Object.keys(selF).length+'フォルダ':'')+'選択中';
  $('#sDel').textContent='削除';
  sdArm=false;
  $('#sDel').hidden=!Object.keys(sel).length&&!Object.keys(selF).length;
  $('#sHide').textContent=view==='hidden'?'表示する':'隠す';
  $('#sHide').hidden=!Object.keys(sel).length&&!Object.keys(selF).length;
  $('#selBtn').textContent=selMode?'選択を終了':'選択';
  var al=$('#al');
  al.replaceChildren();
  var au={};
  books.forEach(function(b){if(b.author)au[b.author]=1});
  Object.keys(au).sort().forEach(function(n){addOpt(al,n,'')});
  var g=$('#grid');g.replaceChildren();
  $('#tabLists').setAttribute('aria-selected',String(view==='lists'));
  var us=updSel()||[],
    ls=Object.keys(NAMES).filter(function(k){return LISTS[k]&&(usedStores().indexOf(k)>-1||us.indexOf(k)>-1)});
  $('#tabLists').textContent='購入一覧 '+ls.length;
  DUPS=dupGroups();
  var dn=Object.keys(DUPS).length,db=$('#dupbar');
  db.hidden=!dn||view==='lists';
  if(dn){
    $('#dupmsg').textContent=view==='dups'?'別のサービスで同じタイトルの本('+dn+'組)':'⚠ 同じ本を別のサービスでも持っている可能性があります('+dn+'組)';
    $('#dupbtn').textContent=view==='dups'?'閉じる':'確認する'
  }
  if(view==='dups'&&!dn)view='books';
  if(view==='lists'){renderLists(g,ls);return}
  if(view==='trash'){$('#selBtn').hidden=true;renderTrash(g);return}
  if(view==='dups'){
    // 二重購入の可能性がある本だけを、同じタイトルどうし並べて表示する
    $('#crumb').hidden=true;$('#selBtn').hidden=true;g.className=layout;
    Object.keys(DUPS).sort().forEach(function(k){DUPS[k].forEach(function(b){g.appendChild(bookCard(b))})});
    return;
  }
  var all=sorted(books.filter(visible)),tiles=[],items=[];
  var hit=function(i){return !q||fdata[i].name.toLowerCase().indexOf(q)>-1},
    byName=function(a,b){return fdata[a].name.localeCompare(fdata[b].name,'ja')};
  // 隠したものは、「隠したもの」タブとフォルダの中(隠したフォルダを開いたとき)以外には出さない
  var list=all.filter(function(b){return !bHid(b)});
  if(view==='hidden'){
    tiles=Object.keys(fdata).filter(function(i){return fdata[i].hid&&hit(i)}).sort(byName);
    items=all.filter(function(b){return b.hid});
  }else if(view==='books')items=list;
  else if(view==='unfiled')items=list.filter(function(b){return !b.fids.length});
  else if(view==='unread')items=list.filter(function(b){return !b.done});
  else if(view==='done')items=list.filter(function(b){return b.done});
  else if(view==='fav'){
    // お気に入り:お気に入りにしたフォルダと本
    tiles=Object.keys(fdata).filter(function(i){return fdata[i].fav&&!fHid(i)&&hit(i)}).sort(byName);
    items=list.filter(function(b){return b.fav});
  }else if(folder){
    items=all.filter(function(b){return inFolder(b,folder)&&!b.hid});
    tiles=fkids(folder).filter(function(i){return !fdata[i].hid&&hit(i)});
  }else{
    tiles=(q?Object.keys(fdata).filter(function(i){return !fHid(i)&&hit(i)}):fkids('').filter(function(i){return !fdata[i].hid})).sort(byName);
    if(view==='all')items=q?list:list.filter(function(b){return !b.fids.length});
  }
  curTiles=tiles;curItems=items.map(function(b){return b.id});
  // 左上に「＋ 空フォルダ」「＋ 紙書籍」の枠を出す(本・未分類タブは紙書籍だけ)
  var showNew=((view==='all'||view==='folders'||view==='fav'||view==='books'||view==='unfiled')&&!tileHid()||view==='hidden'&&tileHid())&&!selMode,
    newKinds=(view==='books'||view==='unfiled')?['paper']:['folder','paper'];
  if(!tiles.length&&!items.length){
    g.className='';
    if(showNew){g.className=layout;g.appendChild(newTile(newKinds))}
    var msg;
    if(view==='books')msg=books.length?'条件に合う本がありません。':'まだ本がありません。「購入済み一覧から取り込む」か「本を追加」で、最初の本を登録しましょう。';
    else if(view==='unread')msg=books.some(function(b){return !b.done})?'条件に合う未読了の本がありません。':'未読了の本はありません。';
    else if(view==='done')msg=books.some(function(b){return b.done})?'条件に合う読了済みの本がありません。':'読了済みの本はありません。本の編集画面で「読了済み」にすると、ここに出ます。';
    else if(view==='unfiled')msg=books.some(function(b){return !b.fids.length})?'条件に合う本がありません。':'フォルダに入っていない本はありません。';
    else if(view==='hidden')msg='条件に合う隠したものがありません。';
    else if(view==='fav')msg=(books.some(function(b){return b.fav})||Object.keys(fdata).some(function(i){return fdata[i].fav}))?'条件に合うお気に入りがありません。':'お気に入りはまだありません。本やフォルダの表紙の左上の ☆ を押すと、ここに入ります。';
    else if(view==='all'&&!folder)msg=(books.length||Object.keys(fdata).length)?'ここに表示できるものがありません。フォルダの中の本は、フォルダを開くと見られます。':'まだ本がありません。「購入済み一覧から取り込む」か「本を追加」で、最初の本を登録しましょう。';
    else if(folder)msg='このフォルダは空です。左上の「＋ 空フォルダ」でフォルダを、「本」タブの「編集」や「選択」から本を追加できます。';
    else msg=Object.keys(fdata).length?'条件に合うフォルダがありません。':'まだフォルダがありません。左上の「＋ 空フォルダ」で作れます。';
    var em=el('div','empty',msg);em.style.gridColumn='1/-1';
    // 本棚がまっさらなときは、最初にやることを案内する
    if((view==='all'||view==='books')&&!folder&&!books.length&&!Object.keys(fdata).length){g.insertBefore(firstGuide(),g.firstChild);return}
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
    var sub=fkids(id).length;
    bt.appendChild(el('div','tag',bcount(id)+'冊'+(sub?'・'+sub+'フォルダ':'')));
    bt.onclick=function(){
      if(selMode){if(selF[id])delete selF[id];else selF[id]=1;render()}else{if(view==='fav'||view==='hidden')view='all';folder=id;render()}
    };
    // 本と同じく、名前はマウスを乗せたときだけ表紙に重ねて出し、編集ボタンは右下に置く
    var pp=(q&&!folder&&d.parent&&fdata[d.parent])?fpath(d.parent):'';
    var ov=el('div','ov');ov.appendChild(el('b','',d.name));if(pp)ov.appendChild(el('small','',pp));bt.appendChild(ov);
    t.appendChild(bt);
    var info=el('div','info');info.appendChild(el('p','t',d.name));if(pp)info.appendChild(el('p','a',pp));
    info.appendChild(el('p','a sv','フォルダ・'+bcount(id)+'冊'+(sub?'・'+sub+'フォルダ':'')));
    info.onclick=function(e){if(layout==='list'){e.stopPropagation();bt.click()}};
    t.appendChild(info);
    var meta=el('div','meta');t.appendChild(meta);
    // 左下:フォルダの中(直下)の本のうち、読了済みの冊数(読了済みの本があるときだけ)
    var inb=books.filter(function(b){return inFolder(b,id)}),dn=inb.filter(function(b){return b.done}).length;
    if(dn)meta.appendChild(el('span','a','✓ 読了 '+dn+'/'+inb.length));
    if(!selMode)t.appendChild(favBtn(!!d.fav,'フォルダ「'+d.name+'」',function(){if(d.fav)delete d.fav;else d.fav=true}));
    if(!selMode&&view!=='hidden')t.appendChild(hideBtn('フォルダ「'+d.name+'」',function(){d.hid=true}));
    if(!selMode&&view==='hidden')meta.appendChild(unhideBtn('フォルダ「'+d.name+'」',function(){delete d.hid}));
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
