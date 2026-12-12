// データと共通の部品:本・フォルダ・ゴミ箱の読み書き、サービスの見分け、並べ替え、スマホのアプリ起動、お知らせ(トースト)と元に戻す、フォルダの道具
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

var KEY='ebookshelf:v1',
  FKEY='ebookshelf:folders:v2',
  OLDF='ebookshelf:folders:v1',
  books=[],
  fdata={},
  q='',
  folder='',
  view='all',
  sort=(function(){
    try{return localStorage.getItem('ebookshelf:sort')||'new'}catch(e){return 'new'}
  })(),
  selMode=false,
  sel={},
  cand=[],
  candImg={},
  candSer={},
  layout=(function(){
    try{
      return localStorage.getItem('ebookshelf:layout')==='list'?'list':'grid'
    }catch(e){return 'grid'}
  })(),
  editId=null,
  rmImg=false,
  origStore='',
  drag=null,
  selF={},
  curTiles=[],
  curItems=[];
try{books=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){books=[]}
if(!Array.isArray(books))books=[];
try{fdata=JSON.parse(localStorage.getItem(FKEY)||'{}')||{}}catch(e){fdata={}}
// 日本で使える主な電子書籍サービス(本のURLのアドレスで見分ける)
var NAMES={
  kindle:'Kindle',
  kobo:'楽天Kobo',
  dmm:'DMMブックス',
  ebookjapan:'ebookjapan',
  cmoa:'コミックシーモア',
  booklive:'ブックライブ',
  bookwalker:'BOOK☆WALKER',
  honto:'honto',
  reader:'Reader Store',
  gplay:'Google Play ブックス',
  apple:'Apple Books',
  linemanga:'LINEマンガ',
  piccoma:'ピッコマ',
  mechacomic:'めちゃコミック',
  kmanga:'まんが王国',
  renta:'Renta!',
  unext:'U-NEXT',
  dbook:'dブック',
  bookpass:'auブックパス',
  kinoppy:'紀伊國屋書店',
  ameba:'Amebaマンガ',
  jumpplus:'少年ジャンプ＋',
  magapoke:'マガポケ',
  narou:'小説家になろう',
  kakuyomu:'カクヨム',
  hameln:'ハーメルン',
  pixiv:'pixiv',
  mangazenkan:'漫画全巻ドットコム',
  dlsite:'DLsite',
  paper:'紙書籍',
  other:'その他'
};
// 本の種類(項目 kind)。決めていない本は、サービスとタイトルから自動で見分ける(autoKind)。
// 上の決まりから順に調べ、最初に当てはまった種類にする(漫画のレーベル名が入っていれば、ほかの決まりより先に漫画)
var KINDS=['漫画','小説','ライトノベル','雑誌','実用書','写真集','その他'],
  // 漫画のサービス
  KAUTO={linemanga:1,piccoma:1,mechacomic:1,kmanga:1,ameba:1,jumpplus:1,magapoke:1,mangazenkan:1},
  // 小説のサービス(Web小説の投稿サイト)
  KNOVS={narou:1,kakuyomu:1,hameln:1},
  // ライトノベルのレーベル名
  KLN='電撃文庫|MF文庫J|スニーカー文庫|ファミ通文庫|GA文庫|HJ文庫|HJノベルス|ファンタジア文庫|ダッシュエックス文庫|ガガガ文庫|オーバーラップ文庫|オーバーラップノベルス|ラノベ|ライトノベル|ビーンズ文庫|コバルト文庫|ルルル文庫|一迅社文庫|ビーズログ文庫|ヒーロー文庫|モンスター文庫|ブレイブ文庫|GCN文庫|GCノベルズ|電撃の新文芸|カドカワBOOKS|MFブックス|アース・スター\s*ノベル|Mノベルス|SQEXノベル|ドラゴンノベルス|PASH!\s*ブックス|ツギクルブックス|サーガフォレスト|BKブックス|レジーナブックス|アルファライト文庫|ノベルゼロ|LINE文庫|ぽにきゃんBOOKS',
  // 小説が多いレーベル名
  KNOV='新潮文庫|文春文庫|講談社文庫|角川文庫|集英社文庫|幻冬舎文庫|光文社文庫|徳間文庫|双葉文庫|小学館文庫|ハヤカワ文庫|創元推理文庫|創元SF文庫|中公文庫|実業之日本社文庫|宝島社文庫|祥伝社文庫|メディアワークス文庫|角川ホラー文庫|ポプラ文庫|朝日文庫|講談社タイガ|富士見L文庫|オレンジ文庫|河出文庫|PHP文芸文庫|ハルキ文庫|講談社ノベルス|カッパ・ノベルス|新潮文庫nex|二見文庫|竹書房文庫',
  // 実用書が多いレーベル名(新書など)
  KPRA='新書|ブルーバックス|日経プレミアシリーズ|ディスカヴァー携書|日経文庫|講談社\\+α文庫|知的生きかた文庫|だいわ文庫|知恵の森文庫|PHP文庫|PHPビジネス|日経ビジネス人文庫|角川oneテーマ21',
  // 実用書によく出ることば(レーベル名がないとき。小説などの決まりのあとに調べる)
  KPRW='入門|教科書|図解|ハンドブック|ガイドブック|完全ガイド|問題集|参考書|過去問|辞典|事典|用語集|検定|資格|試験対策|TOEIC|英検|英会話|英単語|仕事術|勉強法|読書術|整理術|話し方|伝え方|聞き方|習慣|レシピ|(で|が|を|と|よく)わかる|改訂(第\\d+)?版|第\\d+版|プログラミング|Python|JavaScript|Excel|エクセル|投資|株式|資産|副業|節約|家計|ダイエット|筋トレ|子育て|マネジメント|マーケティング|ビジネス|経営|会計|簿記|税金|相続|心理学|統計学|自己啓発|ノウハウ|やり方|コツ',
  KRULES=[
    // 漫画:かっこの中の漫画のレーベル名(「(ジャンプコミックスDIGITAL)」「(モーニングKC)」など)と、「フルカラー」「単話」など
    ['漫画',/[(（【\[［]([^)）】\]］]*?)(コミック|COMI[CX]|まんが|マンガ|漫画|ﾏﾝｶﾞ|\bKCx?\b|\bMFC\b)/i],
    ['漫画',/フルカラー|モノクロ版|カラー版|コミカライズ|単話|分冊版\s*[】\]］]?\s*第?\d+話/],
    // 雑誌:「2024年1月号」「1月25日号」「2024年5号」「2024/01/24号」「1088号」(3けた以上の号)など
    ['雑誌',/\d+\s*月\s*(\d+\s*日\s*)?(合併)?号|\d{4}\s*年\s*\d+(\s*[-・]\s*\d+)?\s*(合併)?号|\d{4}\s*\/\s*\d+(\s*\/\s*\d+)?\s*号|\d{3,}\s*号/],
    ['写真集',/写真集|フォトブック|PHOTO\s*BOOK|グラビア/i],
    ['ライトノベル',new RegExp(KLN,'i')],
    ['実用書',new RegExp(KPRA,'i')],
    ['小説',new RegExp(KNOV,'i')],
    ['実用書',new RegExp(KPRW,'i')]
  ];
function autoKind(b){
  // 自動では、分からないものはどの種類にもしない(「その他」にもしない)。
  // ジャンプ＋の「定期購読者限定コンテンツ」は中身が分からないので種類なし(漫画のサービスでも漫画にしない)。雑誌の号(読む画面が /magazine/…)は雑誌
  if(b.store==='jumpplus'&&b.ser==='定期購読者限定コンテンツ')return '';
  if(b.store==='jumpplus'&&/^https:\/\/shonenjumpplus\.com\/magazine\//.test(b.url||''))return '雑誌';
  if(KAUTO[b.store])return '漫画';
  if(KNOVS[b.store])return '小説';
  // pixiv:小説(/novel/)は小説。作品(/artworks/。取り込むのは漫画だけ)と pixivコミック(comic.pixiv.net)は漫画
  if(b.store==='pixiv'){var pu=b.url||'';if(/^https?:\/\/[^\/]*pixiv\.net\/novel\//i.test(pu))return '小説';if(/^https?:\/\/(comic\.pixiv\.net\/|[^\/]*pixiv\.net\/(en\/)?artworks\/)/i.test(pu))return '漫画'}
  var t=String(b.title||'');
  for(var i=0;i<KRULES.length;i++)if(KRULES[i][1].test(t))return KRULES[i][0];
  return ''
}
function bookKind(b){return KINDS.indexOf(b.kind)>-1?b.kind:autoKind(b)}
// 種類を選ぶ欄の選択肢(先頭は「自動」。本 b を渡すと、自動で見分けた結果も出す)
function kindOpts(sl,b){
  var a=b?autoKind(b):'';
  addOpt(sl,'',b?'自動(いまは「'+(a||'なし')+'」)':'自動(サービス・タイトルから見分ける)');
  KINDS.forEach(function(k){addOpt(sl,k,k)})
}
var HOSTS=[[/kobo\./i,'kobo'],[/books\.rakuten\.co\.jp\/(e-book\/kobo|rk)\//i,'kobo'],[/bookwalker\./i,'bookwalker'],[/ebookjapan\./i,'ebookjapan'],[/honto\./i,'honto'],[/cmoa\./i,'cmoa'],[/dmm\./i,'dmm'],
  [/^https?:\/\/([\w-]+\.)*booklive\.jp\//i,'booklive'],[/^https?:\/\/([\w-]+\.)*ebookstore\.sony\.jp\//i,'reader'],[/^https?:\/\/(play\.google\.com\/(store\/)?books|books\.google\.)/i,'gplay'],[/^https?:\/\/books\.apple\.com\//i,'apple'],
  [/^https?:\/\/manga\.line\.me\//i,'linemanga'],[/^https?:\/\/([\w-]+\.)*piccoma\.com\//i,'piccoma'],[/^https?:\/\/([\w-]+\.)*mechacomic\.jp\//i,'mechacomic'],[/^https?:\/\/comic\.k-manga\.jp\//i,'kmanga'],
  [/^https?:\/\/([\w-]+\.)*papy\.co\.jp\//i,'renta'],[/^https?:\/\/([\w-]+\.)*unext\.jp\//i,'unext'],[/^https?:\/\/dbook\.docomo\.ne\.jp\//i,'dbook'],[/^https?:\/\/bookpass\.auone\.jp\//i,'bookpass'],
  [/^https?:\/\/([\w-]+\.)*(k-kinoppy\.jp|kinokuniya\.co\.jp\/f\/dsg-08-EK)/i,'kinoppy'],[/^https?:\/\/([\w-]+\.)*dokusho-ojikan\.jp\//i,'ameba'],[/^https?:\/\/([\w-]+\.)*shonenjumpplus\.com\//i,'jumpplus'],[/^https?:\/\/pocket\.shonenmagazine\.com\//i,'magapoke'],
  [/^https?:\/\/([\w-]+\.)*syosetu\.com\//i,'narou'],[/^https?:\/\/([\w-]+\.)*kakuyomu\.jp\//i,'kakuyomu'],[/^https?:\/\/([\w-]+\.)*syosetu\.org\//i,'hameln'],[/^https?:\/\/([\w-]+\.)*pixiv\.net\//i,'pixiv'],
  [/^https?:\/\/([\w-]+\.)*mangazenkan\.com\//i,'mangazenkan'],[/^https?:\/\/([\w-]+\.)*dlsite\.com\//i,'dlsite'],
  [/amazon\./i,'kindle']];
// 前は「その他」になっていた本も、新しく見分けられるようになったサービスにする(自分で選んだものはそのまま)
books.forEach(function(b){if(b&&b.store==='other'&&!b.manual&&b.url)b.store=storeOf(b)});
var $=function(s){return document.querySelector(s)};
// ゴミ箱:削除した本・フォルダ。{t:'b',b:本,at:日時}
// フォルダ:{t:'f',id,f:フォルダ,subs:{ID:中のフォルダ},bks:[一緒にゴミ箱に入れた本],keep:{本のID:[外したフォルダのID]},members:[入っていた本のID],at}
// (前の形式 {t:'f',id,f,members,kids,at} は、中の本を本棚に残したもの)
var TKEY='ebookshelf:trash',
  trash=[];
try{trash=JSON.parse(localStorage.getItem(TKEY)||'[]')}catch(e){trash=[]}
// 壊れたデータ(null の本、名前のないフォルダ、一覧のないゴミ箱のフォルダなど)で止まらないように、
// 使えない本・フォルダ・ゴミ箱の項目を除き、足りない一覧は空にする。開いたときと、同期・コピーで受け取ったときに使う
function okBook(b){
  if(!b||typeof b.title!=='string')return false;
  if(!Array.isArray(b.fids))b.fids=[];
  return true
}
// フォルダの一覧(ID → フォルダ)。オブジェクトでなければ {}
function okFolders(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return {};
  Object.keys(o).forEach(function(k){if(!o[k]||typeof o[k].name!=='string')delete o[k]});
  return o
}
function cleanData(){
  books=Array.isArray(books)?books.filter(okBook):[];
  fdata=okFolders(fdata);
  trash=Array.isArray(trash)?trash.filter(function(x){
    if(!x)return false;
    if(x.t==='b')return okBook(x.b);
    if(x.t!=='f'||!x.f||typeof x.f.name!=='string'||typeof x.id!=='string')return false;
    if(!Array.isArray(x.members))x.members=[];
    if(x.bks){
      x.bks=Array.isArray(x.bks)?x.bks.filter(okBook):[];
      x.subs=okFolders(x.subs);
      if(!x.keep||typeof x.keep!=='object')x.keep={};
      Object.keys(x.keep).forEach(function(k){if(!Array.isArray(x.keep[k]))delete x.keep[k]});
    }else if(!Array.isArray(x.kids))x.kids=[];
    return true
  }):[];
}
cleanData();
// 追加した日がない本(前の版のデータ)には、いまの並び順のまま付ける
var base0=Date.now();books.forEach(function(b,i){if(!b.added)b.added=base0-i});
// 完全に削除した本:ゴミ箱から完全に削除した本を覚えておき、「ストアから本を読み込む」や取り込みで見つかったときの扱いを決める。
// mode:'skip'(読み込まない。完全に削除したときはこれ)・'add'(次の読み込みで本棚に戻し、一覧から外す)。
// list:[{asin,url,store,title,at,mode,grp}]。grp:入っていたフォルダの名前(一覧ではフォルダごとにまとめて扱う。goneGroups)。
// 同期・コピー・バックアップでもそろえる。本棚にある本は一覧に残さない(「本を追加」で入れ直したときなど、本棚に戻ったら外す。pruneGone)
var GKEY='ebookshelf:gone',
  gone={list:[]};
// 取り込んだデータの値を確かめる(形が違えば '')
function okAsin(a){return /^[A-Z0-9]{10}$/.test(a||'')?a:''}
function okUrl(u){return /^https?:\/\//i.test(u||'')?u:''}
function okImg(s){return /^(data:image\/|https:\/\/)/.test(s||'')?s:''}
function normGone(g){
  var o={list:[]};
  if(g&&Array.isArray(g.list))g.list.forEach(function(x){
    if(!x||typeof x.title!=='string')return;
    var y={
      asin:okAsin(x.asin),
      url:okUrl(x.url),
      store:typeof x.store==='string'?x.store:'',
      title:x.title.slice(0,200),
      at:+x.at||0,
      // 「次の読み込みで本棚に戻す」のほかは「読み込まない」(前の版の「見つかったら聞く」(ask)も)
      mode:x.mode==='add'?'add':'skip'
    };
    if(typeof x.grp==='string'&&x.grp)y.grp=x.grp.slice(0,100);
    o.list.push(y)
  });
  return o
}
try{gone=normGone(JSON.parse(localStorage.getItem(GKEY)||'null'))}catch(e){gone=normGone(null)}
pruneGone();
// ゴミ箱から完全に削除するもの(本、またはフォルダと一緒に入れた本)を覚える。フォルダに入っていた本は、そのフォルダの名前も覚える
function forgetTrash(x){
  if(!x)return;
  (x.t==='b'?[x.b]:(Array.isArray(x.bks)?x.bks:[])).forEach(function(b){
    if(!b||typeof b.title!=='string')return;
    var u=b.url||'',st=b.store||'';
    if(goneOf(b.asin||'',u,st,b.title))return;
    var y={asin:b.asin||'',url:u,store:st,title:b.title,at:Date.now(),mode:'skip'},gn=grpOf(b,x);
    if(gn)y.grp=gn.slice(0,100);
    gone.list.push(y)
  })
}
// 完全に削除する本が入っていたフォルダの名前(なければ '')。フォルダと一緒にゴミ箱に入れた本は、そのフォルダ(中のフォルダに入っていればそちら)。
// ほかは、本棚かゴミ箱にあるフォルダ(1冊ずつゴミ箱に入れたあと、フォルダもゴミ箱に入れたときなど)
function grpOf(b,x){
  var fs=Array.isArray(b.fids)?b.fids:[],nm=function(f){return f&&typeof f.name==='string'?f.name:''},i,t;
  if(x.t==='f'){
    for(i=0;i<fs.length;i++)if(x.subs&&x.subs[fs[i]])return nm(x.subs[fs[i]]);
    if(fs.indexOf(x.id)>-1)return nm(x.f);
  }
  for(i=0;i<fs.length;i++){
    if(fdata[fs[i]])return nm(fdata[fs[i]]);
    t=trash.filter(function(y){return y.t==='f'&&(y.id===fs[i]||(y.subs&&y.subs[fs[i]]))})[0];
    if(t)return nm(t.id===fs[i]?t.f:t.subs[fs[i]]);
  }
  return ''
}
// 本棚に戻った本(「本を追加」で入れ直した・ゴミ箱やバックアップから戻した・同期でそろえたなど)を、完全に削除した本の一覧から外す。
// 開いたときと保存のたびに確かめる。同じ本かの見方は sameBk と同じ(本棚の本の ASIN・URL・ストアとタイトルを目印にして、一度に比べる)
function pruneGone(){
  if(!gone.list.length)return;
  var k={};
  books.forEach(function(b){
    if(!b||typeof b.title!=='string')return;
    if(b.asin){k['a:'+b.asin]=1;return}
    if(b.url)k['u:'+b.url.split('#')[0]]=1;
    if(b.store!=='other')k['t:'+(b.store||'')+'|'+b.title]=1
  });
  gone.list=gone.list.filter(function(y){
    return !((y.asin&&k['a:'+y.asin])||(y.url&&k['u:'+y.url.split('#')[0]])||k['t:'+y.store+'|'+y.title])
  })
}
function save(){
  pruneGone();
  var s={b:JSON.stringify(books),f:JSON.stringify(fdata),tr:JSON.stringify(trash),g:JSON.stringify(gone)};
  try{
    localStorage.setItem(KEY,s.b);
    localStorage.setItem(FKEY,s.f);
    localStorage.setItem(TKEY,s.tr);
    localStorage.setItem(GKEY,s.g)
  }catch(e){}
  histPush(s);
  syncTouch()
}
// 一手戻る:保存するたびに、その前の本棚(本・フォルダ・ゴミ箱・完全に削除した本と、並べ替え・開いていた場所)を覚えておく(HMAX 回分。この端末のこのページを開いている間だけ)。
// ほかの端末の本棚にそろえたとき(同期)は、それより前には戻れないようにする
var HIST=[],hCur=null,HMAX=30;
function hSnap(s){return {b:s.b,f:s.f,tr:s.tr,g:s.g,s:sort,folder:folder,view:view}}
function histPush(s){
  var same=hCur&&hCur.b===s.b&&hCur.f===s.f&&hCur.tr===s.tr&&hCur.g===s.g;
  if(typeof saApplying!=='undefined'&&saApplying)HIST=[];
  else if(hCur&&!same){HIST.push(hCur);if(HIST.length>HMAX)HIST.shift()}
  if(!same||!hCur)hCur=hSnap(s);
  histUi()
}
function histUi(){var b=document.getElementById('undoBtn');if(b)b.disabled=!HIST.length}
// 今の本棚を、変更の起点にする(読み込みの直後)
function histInit(){hCur=hSnap({b:JSON.stringify(books),f:JSON.stringify(fdata),tr:JSON.stringify(trash),g:JSON.stringify(gone)});HIST=[];histUi()}
// 本棚を u の状態にする(戻した結果は、戻る履歴に積まない)
function restore(u){
  books=JSON.parse(u.b);fdata=JSON.parse(u.f);if(u.tr)trash=JSON.parse(u.tr);if(u.g)gone=JSON.parse(u.g);
  if(sort!==u.s){sort=u.s;try{localStorage.setItem('ebookshelf:sort',sort)}catch(e){}sortUi()}
  folder=u.folder;view=u.view;sel={};selF={};
  var h=HIST;HIST=[];hCur=null;save();HIST=h;histUi();render()
}
function stepBack(){
  closeMenus();
  if(!HIST.length){toast('戻せる操作はありません。');return}
  restore(HIST.pop());toast('一手戻しました。'+(HIST.length?'(あと'+HIST.length+'回戻せます)':''))
}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function asinOf(s){
  s=s.trim();
  var m=s.match(/(?:dp|gp\/product|ASIN)\/([A-Z0-9]{10})/i)||s.match(/^([A-Z0-9]{10})$/i);
  return m?m[1].toUpperCase():''
}
function hue(t){var h=0;for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))%360;return h}
function storeOf(b){
  if(b.asin)return 'kindle';
  for(var i=0;i<HOSTS.length;i++)if(HOSTS[i][0].test(b.url||''))return HOSTS[i][1];
  return 'other'
}
function exists(a,u){return books.some(function(b){return (a&&b.asin===a)||(!a&&u&&b.url===u)})}
// ID の本(なければ undefined)
function bookOf(id){return books.filter(function(b){return b.id===id})[0]}
// リンク(ASIN・URL)とサービスを変えられない本:取り込んだ本(imp。拡張機能・ブックマーク・貼り付け)と紙書籍。
// どちらもストアのデータから正しく決まる(紙書籍はリンクなし・サービスは紙書籍)
function lockLink(b){return !!(b.imp||b.store==='paper')}
// サービスを自分で変えられる本:lockLink でない本のうち、「追加」で入れた本(hand)・前に自分で変えた本(manual)・リンクからサービスが分からない本。
// 印のない前からの本は、次に取り込みで見つかったときに imp を付ける(import.js の mergeArr)
function canStore(b){return !lockLink(b)&&!!(b.hand||b.manual||storeOf(b)==='other')}
// サービスの選択肢:本棚にあるサービスを先に、ほかのサービスはその下にまとめる
function storeOpts(sl){
  var us=usedStores();us.forEach(function(k){addOpt(sl,k,NAMES[k])});
  var g=document.createElement('optgroup');g.label='ほかのサービス';
  Object.keys(NAMES).forEach(function(k){if(us.indexOf(k)<0)addOpt(g,k,NAMES[k])});
  if(g.children.length)sl.appendChild(g);
}
function usedStores(){
  var m={};
  books.forEach(function(b){m[b.store]=1});
  return Object.keys(NAMES).filter(function(k){return m[k]})
}
// 「本の開き方」「ストアの本棚」に、スクロールせずに見えるサービスの数
var TOP_MAX=7;
// サービスのジャンルごとのまとまり(対応サービス一覧と同じ分け方)。「本の開き方」「読み込むサービス選択」で使う。ここにないサービスは「そのほか」に入る
var UGRP=[
  ['電子書籍ストア',['kindle','kobo','dmm','honto','bookwalker','reader','cmoa','booklive','gplay','dbook','mangazenkan','dlsite']],
  ['マンガ',['piccoma','linemanga']],
  ['出版社のマンガアプリ',['jumpplus']],
  ['Web小説・イラスト',['narou','kakuyomu','hameln','pixiv']]
];
// ks を UGRP のジャンルごとに分けて [[ジャンル名, [サービス…]], …] にする(ks の順のまま。サービスのないジャンルは出さない)
function byGenre(ks){
  var gs=UGRP.map(function(g){return [g[0],ks.filter(function(k){return g[1].indexOf(k)>-1})]}),
    rest=ks.filter(function(k){return !UGRP.some(function(g){return g[1].indexOf(k)>-1})});
  gs.push(['そのほか',rest]);
  return gs.filter(function(g){return g[1].length})
}
// ks のうち本棚に本があるサービスを、本の多い順(同じ数なら NAMES の順)に返す
function topStores(ks){
  var n={};
  books.forEach(function(b){n[b.store]=(n[b.store]||0)+1});
  var order=Object.keys(NAMES);
  return ks.filter(function(k){return n[k]}).sort(function(a,b){return (n[b]-n[a])||(order.indexOf(a)-order.indexOf(b))})
}
// サービスが TOP_MAX より多いとき、box の高さを TOP_MAX 個分(と、続きがあると分かるよう次の行の半分)にして、残りはスクロールで見せる。
// firsts:サービスごとの最初の行。box が見えていないときは高さを測れないので何もしない(見えたときにもう一度呼ぶ)
function capScroll(box,firsts){
  box.style.maxHeight='';box.style.overflowY='';box.classList.remove('scr');
  if(firsts.length<=TOP_MAX||!box.getClientRects().length)return;
  var t=firsts[TOP_MAX];
  box.style.maxHeight=Math.round(t.getBoundingClientRect().top-box.getBoundingClientRect().top+t.offsetHeight/2)+'px';
  box.style.overflowY='auto';
  // スクロールバーがボタンに重ならないよう、右に余白をあける(.scr)
  box.classList.add('scr')
}
function cmpFn(){
  var C={
    new:function(a,b){return (b.added||0)-(a.added||0)},
    old:function(a,b){return (a.added||0)-(b.added||0)},
    read:function(a,b){return (b.lastRead||0)-(a.lastRead||0)},
    title:function(a,b){return a.title.localeCompare(b.title,'ja')},
    // 未読了・読了済みを上に(同じものどうしは、追加が新しい順)
    unread:function(a,b){return (a.done?1:0)-(b.done?1:0)},
    done:function(a,b){return (b.done?1:0)-(a.done?1:0)},
    manual:cmpManual
  };
  return C[sort]||C.new;
}
// 自由な並び:ord の小さい順。ord のないもの(新しく入った本やフォルダ)は先頭に、新しい順で
function cmpManual(a,b){
  var ha=typeof a.ord==='number',
    hb=typeof b.ord==='number';
  if(ha&&hb)return a.ord-b.ord;
  if(ha!==hb)return ha?1:-1;
  return (b.added||0)-(a.added||0)
}
function sorted(l){
  var f=cmpFn();
  return l.map(function(b,i){return [b,i]}).sort(function(x,y){return f(x[0],y[0])||(y[0].added||0)-(x[0].added||0)||x[1]-y[1]}).map(function(x){return x[0]})
}
// DMMブックスの「ブラウザで読む」のURLを、作品ページURLの本の番号(content_id)から作る。
// cid は「shop=gbook,product_id=番号,transition_flg=0」を固定の鍵でXORしてbase64にしたもの(実際のURLと一致を確認済み)
function dmmRead(id){
  var k='ea09f6a28e1836f7ae6609d9bb7f2e70',p='shop=gbook,product_id='+id+',transition_flg=0',r='';
  for(var i=0;i<p.length;i++)r+=String.fromCharCode(p.charCodeAt(i)^k.charCodeAt(i%k.length));
  return 'https://book.dmm.com/streaming/?cid='+btoa(r).replace(/\+/g,'*').replace(/=/g,'_')+'&lin=0&sd=0';
}
// スマホ(iPhone・iPad・Android)かどうか
var MOBILE=document.documentElement.classList.contains('touch'),ANDROID=/Android/i.test(navigator.userAgent);
// スマホで使う各ストアのアプリ。ios:App Store のページ、iosUrl:アプリを起動するリンク(わかっているものだけ)、pkg:Android のパッケージ名、scheme:Android で起動に使うリンクの種類(host:その後ろに付ける部分。なければ home)、
// def:決めていないときの開き方(なければ 'app')。
// (Android で kindle:// と kobo://、iPad で kindle:// と kobo:// と dmmbooks:// は起動できることを確認済み。
//  Android の DMMブックスは起動できるリンクが見つからないので Google Play のページを開く。
//  honto・少年ジャンプ＋・ピッコマ・LINEマンガ・BOOK☆WALKER・Reader Store・コミックシーモアも起動できるリンクが公開されていないので、App Store・Google Play のページを開く。
//  この7つは、決めていなければ「ブラウザで読む」にする(ブラウザなら本のページがすぐ開くため))
var APPS={
  kindle:{
    name:'Kindle',
    ios:'https://apps.apple.com/jp/app/id302584613',
    iosUrl:'kindle://',
    pkg:'com.amazon.kindle',
    scheme:'kindle'
  },
  kobo:{
    name:'楽天Kobo',
    ios:'https://apps.apple.com/jp/app/id627457804',
    iosUrl:'kobo://',
    pkg:'jp.co.rakuten.kobo',
    scheme:'kobo',
    host:''
  },
  dmm:{
    name:'DMMブックス',
    ios:'https://apps.apple.com/jp/app/id481155379',
    iosUrl:'dmmbooks://',
    pkg:'com.dmm.app.dmmbooks_google_play'
  },
  honto:{
    name:'honto',
    ios:'https://apps.apple.com/jp/app/id378685597',
    pkg:'jp.co.dnp.eps.ebook_app.android',
    def:'web'
  },
  jumpplus:{
    name:'少年ジャンプ＋',
    ios:'https://apps.apple.com/jp/app/id875750302',
    pkg:'com.access_company.android.sh_jumpplus',
    def:'web'
  },
  piccoma:{
    name:'ピッコマ',
    ios:'https://apps.apple.com/jp/app/id1091496983',
    pkg:'jp.kakao.piccoma',
    def:'web'
  },
  linemanga:{
    name:'LINEマンガ',
    ios:'https://apps.apple.com/jp/app/id597088068',
    pkg:'jp.naver.linemanga.android',
    def:'web'
  },
  bookwalker:{
    name:'BOOK☆WALKER',
    ios:'https://apps.apple.com/jp/app/id580775134',
    pkg:'jp.bookwalker.kreader.android.epub',
    def:'web'
  },
  reader:{
    name:'Reader Store',
    ios:'https://apps.apple.com/jp/app/id667862419',
    pkg:'com.sony.drbd.reader.other.jp',
    def:'web'
  },
  cmoa:{
    name:'コミックシーモア',
    ios:'https://apps.apple.com/jp/app/id553190752',
    pkg:'jp.co.nttsolmare.cmoatab',
    def:'web'
  },
  // ここから下も、起動できるリンクが公開されていないので App Store・Google Play のページを開く(決めていなければ「ブラウザで読む」)
  booklive:{
    name:'ブックライブ',
    ios:'https://apps.apple.com/jp/app/id456859610',
    pkg:'jp.booklive.reader2',
    def:'web'
  },
  gplay:{
    name:'Google Play ブックス',
    ios:'https://apps.apple.com/jp/app/id400989007',
    pkg:'com.google.android.apps.books',
    def:'web'
  },
  dbook:{
    name:'dブック',
    ios:'https://apps.apple.com/jp/app/id1536676731',
    pkg:'jp.co.nttdocomo.books',
    def:'web'
  },
  // 電子書籍を読むアプリ(漫画全巻Reader・MZ Reader)。「漫画全巻ドットコムアプリ」は紙の本の通販用
  mangazenkan:{
    name:'漫画全巻Reader',
    ios:'https://apps.apple.com/jp/app/id1498769668',
    pkg:'com.mangazenkan.viewer.f1',
    def:'web'
  },
  // 買ったマンガ・CG・ノベルを読むアプリ(DL Library)
  dlsite:{
    name:'DL Library',
    ios:'https://apps.apple.com/jp/app/id6476686031',
    pkg:'jp.co.eisys.dlsitebook.prod',
    def:'web'
  },
  pixiv:{
    name:'pixiv',
    ios:'https://apps.apple.com/jp/app/id337248563',
    pkg:'jp.pxv.android',
    def:'web'
  }
};
// 「本の開き方」に出すサービス:アプリがあるサービス(APPS)と、まとめて取り込めるサービス(アプリがないものは「ブラウザで読む」だけ)
function mobStores(){
  var ks=Object.keys(APPS);
  (typeof UPD!=='undefined'?UPD:[]).concat(['narou','kakuyomu','hameln']).forEach(function(k){if(ks.indexOf(k)<0&&NAMES[k])ks.push(k)});
  return ks
}
// スマホでの開き方(サービスごとに 'app' か 'web')。決めていなければ、そのサービスの def(なければアプリを起動)
var MKEY='ebookshelf:mopen';
function mOpen(){try{return JSON.parse(localStorage.getItem(MKEY))||{}}catch(e){return {}}}
function mMode(st){var a=APPS[st],v=mOpen()[st];return !a?'web':v==='app'||v==='web'?v:(a.def||'app')}
function mApp(b){return !!(APPS[b.store]&&(b.asin||b.url)&&mMode(b.store)==='app')}
// アプリを起動するリンク。href:押したときに開くリンク、store:ストアのページ、direct:アプリを直接起動するか。
// 直接起動できるものは、どの端末でも「アプリを起動し、お知らせにストアのボタンを出す」(Android は入っていなければ自動で Google Play にも移る)。
// 直接起動できないもの(Android の DMMブックス)は、ストアのページを開き、そこの「開く」で起動してもらう
function appLink(st){
  var a=APPS[st];
  if(ANDROID){
    var gp='https://play.google.com/store/apps/details?id='+a.pkg;
    if(a.scheme)return {
      href:'intent://'+(a.host!=null?a.host:'home')+'#Intent;scheme='+a.scheme+';package='+a.pkg+';S.browser_fallback_url='+encodeURIComponent(gp)+';end',
      store:gp,
      direct:1
    };
    return {href:gp,store:gp};
  }
  return a.iosUrl?{href:a.iosUrl,store:a.ios,direct:1}:{href:a.ios,store:a.ios};
}
// 表紙の形を画像の縦横の比に合わせる(横÷縦を 0.5〜1 の間にする。それより細長い・横長の画像は、はみ出た分だけ切る)
function fitCover(cv,im){
  cv.classList.add('img');
  im.addEventListener('load',function(){
    var r=im.naturalWidth/im.naturalHeight;
    if(r>0)cv.style.setProperty('--ar',String(Math.min(1,Math.max(.5,r))))
  });
}
// 表紙の中身:画像があれば画像、なければ名前から決めた色(sl:'彩度,明度')の上に名前
function coverArt(cv,name,img,sl){
  cv.style.background='hsl('+hue(name)+','+sl+')';
  if(!img){cv.appendChild(el('span','',name));return}
  cv.style.background='var(--line)';
  var im=document.createElement('img');
  im.alt='';
  im.draggable=false;
  fitCover(cv,im);
  im.src=img;
  cv.appendChild(im)
}
// 表紙を1つの枠(.cw)に入れる。本棚では高さの違う表紙を上下のまん中に置き、下の ✎ の行は段の下にそろえるため
function wrapCv(card){
  var cv=card.querySelector(':scope>.cover');if(!cv)return card;
  var w=el('div','cw');card.insertBefore(w,cv);w.appendChild(cv);
  return card;
}
// アプリで開く本か(表紙の右上などに「・アプリ」と出す)
function isApp(b){return MOBILE?mApp(b):!!(b.asin&&b.app)}
// 表紙を押したときに開くもの [名前, リンク, アプリの起動(appLink。スマホでアプリで開くときだけ)]。リンクがなければ null
function link(b){
  if(MOBILE&&mApp(b)){var al=appLink(b.store);return [APPS[b.store].name+'アプリを起動',al.href,al]}
  // ブラウザ版で読めない本は、Kindleアプリを起動する(本を直接開くリンクは今のKindle for PCでは効かないため)
  if(b.asin&&b.app&&!MOBILE)return ['Kindleアプリで開く','kindle://home/?action=refresh'];
  if(b.asin)return ['ブラウザで読む','https://read.amazon.co.jp/?asin='+b.asin];
  var dm=(b.url||'').match(/^https:\/\/book\.dmm\.com\/product\/\d+\/([a-z0-9_]+)\/?(?:[?#]|$)/i);
  if(dm)return ['ブラウザで読む',dmmRead(dm[1])];
  // 楽天Kobo・honto:#ebs-read= 付きのリンクは、拡張機能がそのまま読む画面を開く
  if(/#ebs-read=/.test(b.url||''))return ['ブラウザで読む',b.url];
  if(b.url)return ['今すぐ読む',b.url];
  return null;
}
var toastT;
// u:元に戻す用(snap()。関数なら、それを呼んで戻す)。act:[ボタンの文字, 開くURL] を渡すと、そのリンクのボタンを付ける
function toast(msg,u,act){
  var t=$('#toast');
  if(!t){
    t=el('div','');
    t.id='toast';
    t.setAttribute('role','status');
    t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:90vw;padding:10px 16px;border-radius:8px;background:#333;color:#fff;font-size:14px;z-index:1000;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    document.body.appendChild(t)
  }
  // 編集画面などが開いているときは、その中に出す(外に出すと暗い部分の下になり、「元に戻す」が押せない)
  var host=document.querySelector('dialog[open]')||document.body;
  if(t.parentNode!==host)host.appendChild(t);
  t.textContent=msg;t.hidden=false;clearTimeout(toastT);
  if(u){
    var ub=el('button','undo','元に戻す');
    ub.type='button';
    ub.onclick=function(e){e.stopPropagation();t.hidden=true;if(typeof u==='function')u();else undo(u)};
    t.appendChild(ub)
  }
  if(act){
    var ab=el('a','undo',act[0]);
    ab.href=act[1];
    ab.target='_blank';
    ab.rel='noopener noreferrer';
    ab.style.textDecoration='none';
    ab.onclick=function(){t.hidden=true};
    t.appendChild(ab)
  }
  toastT=setTimeout(function(){t.hidden=true},(u||act)?10000:6000);
}
// お知らせの欄(sel)に文字 t を出す(bad:うまくいかなかったときの赤字)
function note(sel,t,bad){var m=$(sel);m.style.color=bad?'var(--ko)':'var(--mute)';m.textContent=t}
// 「コピー」ボタン b:text をクリップボードにコピーし、結果をボタンの文字で知らせる
function copyBtn(b,text){
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){b.textContent='コピーしました'},function(){b.textContent='コピーできませんでした'});
  else b.textContent='コピーできませんでした'
}
// 元に戻す:変更の直前の本棚を覚えておき、トーストのボタンで戻す
function snap(){
  return {
    b:JSON.stringify(books),
    f:JSON.stringify(fdata),
    tr:JSON.stringify(trash),
    g:JSON.stringify(gone),
    s:sort,
    folder:folder,
    view:view
  }
}
// お知らせの「元に戻す」:一手戻ると同じく、戻る履歴の一番上(その変更の直前)も取り除く
function undo(u){
  var t=HIST[HIST.length-1];
  if(t&&t.b===u.b&&t.f===u.f&&(!u.tr||t.tr===u.tr))HIST.pop();
  restore(u);toast('元に戻しました。');
}
// 本をゴミ箱へ(ids:本のIDの一覧)
function trashBooks(ids){
  var m={},at=Date.now();ids.forEach(function(i){m[i]=1});
  books=books.filter(function(b){if(!m[b.id])return true;trash.push({t:'b',b:b,at:at});return false});
}
// フォルダをゴミ箱へ。中のフォルダと中の本も一緒に入れる(ほかのフォルダにも入っている本も入れる。
// 元に戻すと、まだあるほかのフォルダにも入れ直す)。戻り値は一つ上のフォルダ
function trashFolder(id){
  var d=fdata[id];if(!d)return '';
  var p=d.parent||'';if(p&&!fdata[p])p='';
  var tree=descendants(id),subs={};Object.keys(tree).forEach(function(k){subs[k]=fdata[k]});tree[id]=1;
  var bks=[],keep={},mem=[];
  books=books.filter(function(b){
    var inT=b.fids.filter(function(i){return tree[i]});if(!inT.length)return true;
    mem.push(b.id);bks.push(b);return false;
  });
  trash.push({t:'f',id:id,f:d,subs:subs,bks:bks,keep:keep,members:mem,at:Date.now()});
  Object.keys(tree).forEach(function(k){delete fdata[k]});
  return p;
}
// ゴミ箱から本棚に戻す。本棚に同じ本(同じID)がもうあって戻さなかったときは false
function restoreTrash(x){
  trash=trash.filter(function(y){return y!==x});
  if(x.t==='b'){
    if(bookOf(x.b.id))return false;
    x.b.fids=(x.b.fids||[]).filter(function(i){return fdata[i]});books.push(x.b);return true;
  }
  if(x.bks){
    // 中のフォルダ・本と一緒に戻す(同じIDのフォルダがもうあれば、新しいIDにする)
    var map={};[x.id].concat(Object.keys(x.subs||{})).forEach(function(k){map[k]=fdata[k]?'f'+uid()+k.slice(-3):k});
    var rf=x.f;if(rf.parent&&!fdata[rf.parent])rf.parent='';fdata[map[x.id]]=rf;
    Object.keys(x.subs||{}).forEach(function(k){var d=x.subs[k];d.parent=map[d.parent]||map[x.id];fdata[map[k]]=d});
    x.bks.forEach(function(b){
      if(bookOf(b.id))return;
      b.fids=(b.fids||[]).map(function(i){return map[i]||i}).filter(function(i){return fdata[i]});books.push(b);
    });
    Object.keys(x.keep||{}).forEach(function(bid){
      var b=bookOf(bid);if(!b)return;
      x.keep[bid].forEach(function(i){var m=map[i];if(m&&fdata[m]&&b.fids.indexOf(m)<0)b.fids.push(m)});
    });
    return true;
  }
  var id=x.id;if(fdata[id])id='f'+uid();
  var f=x.f;if(f.parent&&!fdata[f.parent])f.parent='';fdata[id]=f;
  books.forEach(function(b){if(x.members.indexOf(b.id)>-1&&b.fids.indexOf(id)<0)b.fids.push(id)});
  // 中にあったフォルダは、削除したときに移った場所(一つ上)にまだあれば、元のとおり中に戻す
  x.kids.forEach(function(k){if(fdata[k]&&(fdata[k].parent||'')===(f.parent||''))fdata[k].parent=id});
  return true;
}
// 取り込もうとしている本(ASIN・URL・ストア・タイトル)と同じ本か。#ebs-read= の目印は無視して比べる
function sameBk(y,a,u,st,tt){
  return (a&&y.asin===a)||(!a&&u&&!!y.url&&y.url.split('#')[0]===u.split('#')[0])||(!a&&st!=='other'&&y.store===st&&y.title===tt)
}
// 完全に削除した本のうち、同じ本(なければ null)
function goneOf(a,u,st,tt){return gone.list.filter(function(y){return sameBk(y,a,u,st,tt)})[0]||null}
// 完全に削除した本をまとめる名前:入っていたフォルダの名前。覚えていない本(前の版で削除した本など)は、
// 取り込んだときにフォルダにまとめるのと同じく、タイトルから巻数を除いたシリーズ名(volOf)
function goneGrp(y){var v=y.grp?null:volOf(y.title);return y.grp||(v?v.base:'')}
// 完全に削除した本の一覧を、まとめる名前ごとに分ける(get:項目から gone の本を取り出す)。2冊以上ある名前だけまとめ、ほかは1冊ずつ。
// 戻り値 [{name:まとめた名前(1冊ずつのときは ''), list:[項目]}](はじめに出てきた順)
function goneGroups(arr,get){
  var m={},o=[];
  arr.forEach(function(x){
    var n=goneGrp(get(x)),k=n?'k:'+serKey(n):'';
    if(!k){o.push({name:'',list:[x]});return}
    if(!m[k]){m[k]={name:n,list:[]};o.push(m[k])}
    m[k].list.push(x)
  });
  o.forEach(function(g){if(g.list.length<2)g.name=''});
  return o
}
// 完全に削除した本の行に小さく出す文字:まとめた行は「N冊」とサービス名(すべて同じときだけ)、1冊の行はサービス名
function goneSub(l){
  var st=l[0].store,s=NAMES[st]&&l.every(function(y){return y.store===st})?NAMES[st]:'';
  return l.length>1?l.length+'冊'+(s?'・'+s:''):s
}
// ゴミ箱にある本か。「ストアから本を読み込む」や取り込みでは追加しない
function inTrash(a,u,st,tt){
  var hit=function(y){return sameBk(y,a,u,st,tt)};
  return trash.some(function(x){return x.t==='b'?hit(x.b):(x.bks||[]).some(hit)});
}
// ゴミ箱の中の本をすべて(フォルダと一緒に入れた本も)
function trashBks(){
  var o=[];
  trash.forEach(function(x){if(x.t==='b')o.push(x.b);else if(x.bks)o=o.concat(x.bks)});
  return o
}
function fnames(b){return b.fids.map(function(i){return fdata[i]?fdata[i].name:''}).join(' ')}
function visible(b){
  return (b.title+' '+(b.author||'')+' '+fnames(b)).toLowerCase().indexOf(q)>-1
}
function addOpt(sl,v,t){var o=document.createElement('option');o.value=v;o.textContent=t;sl.appendChild(o)}
function fkids(pid){
  return Object.keys(fdata).filter(function(i){var p=fdata[i].parent||'';if(p&&!fdata[p])p='';return p===pid}).sort(function(a,b){return fdata[a].name.localeCompare(fdata[b].name,'ja')})
}
function fpath(id){
  var p=[],
    n=0;
  while(id&&fdata[id]&&n++<20){p.unshift(fdata[id].name);id=fdata[id].parent}
  return p.join(' › ')
}
function inFolder(b,id){return b.fids.indexOf(id)>-1}
function descendants(id){
  var out={},
    st=[id],
    n=0;
  while(st.length&&n++<500){
    fkids(st.pop()).forEach(function(k){if(!out[k]){out[k]=1;st.push(k)}})
  }
  return out
}
function allFolders(){
  var r=[];
  (function walk(pid,d){
    if(d>12)return;
    fkids(pid).forEach(function(i){r.push([i,d]);walk(i,d+1)})
  })('',0);
  return r
}
function bcount(id){return books.filter(function(b){return inFolder(b,id)&&visible(b)}).length}
function mkFolder(name,parent,img){
  var id='f'+uid();
  fdata[id]={name:name,parent:parent||'',img:img||'',added:Date.now()};
  return id
}
function folderIn(name,parent){
  var ids=Object.keys(fdata);
  for(var i=0;i<ids.length;i++)if(fdata[ids[i]].name===name&&(fdata[ids[i]].parent||'')===(parent||''))return ids[i];
  return mkFolder(name,parent,'')
}
function folderByName(name,meta){
  var id=folderIn(name,''),
    im=meta&&meta[name]&&meta[name].img;
  if(/^data:image\//.test(im||'')&&!fdata[id].img)fdata[id].img=im;
  return id
}
// すぐ読むための目印(#ebs-read=)が付いたリンクの本と、目印のない同じリンクの本が両方あれば、1冊にまとめる。まとめた数を返す。
// (honto で、目印を付ける前に取り込んだ本が、タイトルの違いで別の本として二重に追加されたものを片づける)
// 前からある目印なしの本を残し、リンクを目印付きにして、フォルダ・ブックマーク・読了は両方から引き継ぐ
function mergeReadDups(){
  var n=0,del={};
  books.forEach(function(b){
    if(del[b.id]||!/#ebs-read=/.test(b.url||''))return;
    var base=b.url.split('#')[0],
      c=books.filter(function(y){return y!==b&&!del[y.id]&&y.url===base})[0];
    if(!c)return;
    c.url=b.url;
    (b.fids||[]).forEach(function(f){if(c.fids.indexOf(f)<0)c.fids.push(f)});
    if(b.fav)c.fav=true;
    if(b.done)c.done=true;
    if(b.grp)c.grp=true;
    if(!c.kind&&b.kind)c.kind=b.kind;
    if(!c.img&&b.img)c.img=b.img;
    if(!c.author&&b.author)c.author=b.author;
    del[b.id]=1;
    n++;
  });
  if(n)books=books.filter(function(b){return !del[b.id]});
  return n;
}
// 同じ場所(親)に同じ名前のフォルダがあり、片方が空(本も中のフォルダもない)なら、空の方を消す。消した数を返す。
// (以前、同期でつないだときに、別々に作った同じフォルダが空のまま増えてしまったものを片づける)
function dropEmptyDupFolders(){
  var n=0;
  Object.keys(fdata).forEach(function(id){
    var d=fdata[id];if(!d)return;
    if(books.some(function(b){return b.fids.indexOf(id)>-1})||Object.keys(fdata).some(function(k){return fdata[k].parent===id}))return;
    var twin=Object.keys(fdata).some(function(k){return k!==id&&fdata[k].name===d.name&&(fdata[k].parent||'')===(d.parent||'')});
    if(twin){delete fdata[id];n++}
  });
  return n;
}
function migrate(){
  var old={},ch=false;try{old=JSON.parse(localStorage.getItem(OLDF)||'{}')||{}}catch(e){}
  books.forEach(function(b){
    if(!Array.isArray(b.fids)){b.fids=[];ch=true}
    if(typeof b.folder==='string'){
      if(b.folder){var id=folderByName(b.folder,old);if(b.fids.indexOf(id)<0)b.fids.push(id)}
      delete b.folder;ch=true;
    }
  });
  if(mergeReadDups())ch=true;
  // 「隠す」機能はなくしたので、前に隠した本・フォルダの印を消す(また表示される)
  books.forEach(function(b){if(b.hid){delete b.hid;ch=true}});
  Object.keys(fdata).forEach(function(i){if(fdata[i].hid){delete fdata[i].hid;ch=true}});
  try{localStorage.removeItem('ebookshelf:hidetile')}catch(e){}
  if(dropEmptyDupFolders())ch=true;
  if(ch)save();
}
