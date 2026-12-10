// 取り込み:貼り付けた購入済み一覧の読み取り、シリーズのまとめ、本棚との照らし合わせ、ファイルへの保存と読み込み
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

function grab(d){
  var o=[],s={};
  function add(t,a,u){
    t=(t||'').replace(/\s+/g,' ').trim();
    var k=a||u;
    if(!t||!k||s[k])return;
    s[k]=1;
    o.push({title:t,asin:a||'',url:u||''})
  }
  d.querySelectorAll('[id^=content-title-]').forEach(function(e){
    var m=e.id.match(/content-title-([A-Z0-9]{10})/);
    if(m)add(e.textContent,m[1],'')
  });
  if(!o.length)d.querySelectorAll('a[href]').forEach(function(a){
    var t=a.textContent;if(!t.trim()){var i=a.querySelector('img[alt]');t=i?i.alt:''}
    var h=a.getAttribute('href')||'',m=h.match(/(?:\/dp\/|asin=)([A-Z0-9]{10})/);add(t,m?m[1]:'',m?'':h);
  });
  return o;
}
// シリーズのまとめ:タイトルの末尾の巻数(「タイトル 36」「タイトル(36)」「タイトル 第36巻」など)からシリーズ名を取り出す。
// 末尾の、数字を含まないかっこ書き(「(ジャンプコミックスDIGITAL)」などのレーベル名)は無視する
function volOf(t){
  var s=(t||'').normalize('NFKC').replace(/\s+/g,' ').trim(),m;
  while((m=s.match(/\s*[(\[【〔<《]([^()\[\]【】〔〕<>《》]*)[)\]】〕>》]\s*$/))&&!/\d/.test(m[1]))s=s.slice(0,m.index);
  m=s.match(/^(.*?[^\d\s])\s*(?:[(\[【]\s*)?(?:第\s*)?(\d{1,4})\s*(?:巻)?\s*[)\]】]?$/);
  if(!m)return null;
  var base=m[1].replace(/[\s:\-–—・,、(\[【]+$/,'').trim();
  return base.length>1?{base:base,n:+m[2]}:null;
}
function serKey(t){return (t||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'')}
// 同じシリーズの本が2冊以上あれば、シリーズ名のフォルダ(なければ作る)にまとめる。
// ストアの購入一覧でシリーズ・雑誌として1つにまとまっていた本(smap にある本)は、1冊だけでもまとめる。
// 入れるのは、どのフォルダにも入っていない本だけ(一度まとめた本 grp は、自分でフォルダから出したら戻さない)。
// フォルダの表紙は、購入一覧のシリーズの表紙(simg)か、一番大きい巻の表紙。自分で選んだ画像は変えない。
// smap:{本のID:シリーズ名}。タイトルに巻数がない本(ジャンプ＋の雑誌の号など)は、読み取ったときのシリーズ名(雑誌名)でまとめる
function groupSeries(simg,smap){
  var g={},moved=0;simg=simg||{};smap=smap||{};
  books.forEach(function(b){
    var v=volOf(b.title)||(smap[b.id]?{base:smap[b.id],n:0}:null);if(!v)return;
    var k=serKey(v.base),x=(g[k]=g[k]||{name:v.base,list:[],ex:false});
    x.list.push({b:b,n:v.n});
    if(smap[b.id])x.ex=true;
  });
  Object.keys(g).forEach(function(k){
    var x=g[k];if(x.list.length<2&&!x.ex)return;
    var fid=Object.keys(fdata).filter(function(i){return serKey(fdata[i].name)===k})[0];
    var todo=x.list.filter(function(e){return !e.b.grp&&!e.b.fids.length});
    if(!fid&&!todo.length)return;
    if(!fid)fid=mkFolder(x.name,'','');
    todo.forEach(function(e){e.b.fids.push(fid);e.b.grp=true;moved++});
    var top=x.list.filter(function(e){return /^https:\/\//.test(e.b.img||'')}).sort(function(a,b){return b.n-a.n})[0];
    var im=simg[k]||(top?top.b.img:''),d=fdata[fid];
    if(im&&(!d.img||(/^https:\/\//.test(d.img)&&d.img!==im)))d.img=im;
  });
  return {moved:moved};
}
// 取り込んだ本の一覧を本棚と照らし合わせる。登録済みの本は著者・表紙などを補い、
// 新しい本は auto のときは自動で追加、そうでなければ候補として返す
function mergeArr(arr,auto){
  var seen={},fill=0,added=0,cs=[],base=Date.now(),simg={},smap={};
  arr.forEach(function(b){
    if(!b||typeof b.title!=='string')return;
    // シリーズの表紙(DMMの本棚でシリーズに表示される表紙)。フォルダの表紙に使う
    var sn=typeof b.series==='string'?b.series.replace(/\s+/g,' ').trim():'';
    if(sn&&/^https:\/\//.test(b.simg||''))simg[serKey(sn)]=b.simg;
    var a=/^[A-Z0-9]{10}$/.test(b.asin||'')?b.asin:'',u=/^https?:\/\//i.test(b.url||'')?b.url:'',k=a||u;
    // 著者・表紙(画像URL)は、取り込み用コードが取れたときだけ入る
    var au=typeof b.author==='string'?b.author.replace(/\s+/g,' ').trim().slice(0,200):'',
      im=/^https:\/\//i.test(b.img||'')?b.img:'';
    if(!k||seen[k])return;seen[k]=1;
    // URLが違っても、同じサービスで同じタイトルの本は登録済みとみなす(手動登録した本と重ならないように)
    var tt=b.title.replace(/\s+/g,' ').trim(),st=a?'kindle':storeOf({url:u});
    var x=books.filter(function(y){
      // #ebs-read= の目印が付いたリンクは、目印のない同じリンクの本とも同じ本とみなす
      return (a&&y.asin===a)||(!a&&u&&y.url===u)||(!a&&/#ebs-read=/.test(u)&&y.url===u.split('#')[0])||(!a&&st!=='other'&&y.store===st&&y.title===tt)
    })[0];
    if(x){
      // 登録済みの本は、空いている著者・表紙だけ補う(自分で設定したものは上書きしない)
      var ch=false;
      if(!x.author&&au){x.author=au;ch=true}
      // 表紙は、空のときか、前回の取り込みで入れた画像URL(自分で選んだ画像ではない)のときだけ新しいものにする
      if(im&&(!x.img||(/^https:\/\//.test(x.img)&&x.img!==im))){x.img=im;ch=true}
      // 以前の取り込みで入れたDMMの巻一覧リンクは、作品ページ(ブラウザで読むがある)に置き換える
      if(u&&/\/volumes\/\?tab=purchased$/.test(x.url||'')&&x.url!==u){x.url=u;ch=true}
      // 以前の取り込みで入れた LINE マンガの読む画面のリンク(直接は開けない)は、目印付きの本の詳細ページに置き換える
      if(u&&/^https:\/\/manga\.line\.me\/book\/detail\?id=\w+#ebs-read=/.test(u)&&x.url===u.split('#')[0].replace('/book/detail?','/book/viewer?')){x.url=u;ch=true}
      // 楽天Koboのライブラリ検索リンク・hontoや LINE マンガの作品ページに、すぐ読むための商品ID(#ebs-read=)を付ける
      if(u&&/#ebs-read=/.test(u)&&x.url!==u&&(/^https:\/\/books\.rakuten\.co\.jp\/e-book\/kobo\/library\//.test(x.url||'')||x.url===u.split('#')[0])){x.url=u;ch=true}
      // 以前はシリーズ名だけで取り込んでいたDMMの本(最新巻)は、巻数の付いたタイトルにする
      if(sn&&x.title===sn&&tt&&tt!==sn){x.title=tt.slice(0,200);ch=true}
      // ストアでのまとまり(シリーズ・雑誌の名前 ser)を覚える。どのフォルダにも入っていなければ、まとめる候補にする
      if(sn&&!x.ser){x.ser=sn.slice(0,200);ch=true}
      if(sn&&!x.fids.length&&!x.grp)smap[x.id]=sn;
      if(ch)fill++;
      return;
    }
    if(!tt||inTrash(a,u,st,tt))return;
    // 完全に削除した本:「読み込まない」は追加しない。「聞く」は読み込みのあとで本棚に戻すか聞く(askGone)。
    // 「次の読み込みで本棚に戻す」は、ふつうに追加して一覧から外す(候補のときは、取り込んだときに外す)
    var gx=goneOf(a,u,st,tt);
    if(gx&&gx.mode==='ask'){if(!goneQ.some(function(q){return q.g===gx}))goneQ.push({g:gx,b:b});return}
    if(gx&&gx.mode!=='add')return;
    if(gx&&auto)ungone(a,u,st,tt);
    if(auto){
      var nb={
        id:uid(),
        title:tt.slice(0,200),
        author:au,
        asin:a,
        url:u,
        img:im,
        fids:[],
        added:base-added
      };
      nb.store=storeOf(nb);
      if(sn){nb.ser=sn.slice(0,200);smap[nb.id]=sn}
      books.push(nb);
      added++;
      return
    }
    cs.push({title:tt.slice(0,200),asin:a,url:u,author:au,img:im,on:!!a||/\/ebook\//.test(u)||!!im});
  });
  // 本棚に追加したときは、巻数の付いたシリーズをフォルダにまとめる
  var gr=auto?groupSeries(simg,smap):{moved:0};
  if(fill||added||gr.moved){save();render()}
  return {fill:fill,added:added,cand:cs,grouped:gr.moved,simg:simg};
}
// 完全に削除した本の一覧から、同じ本を外す(本棚に戻したとき)
function ungone(a,u,st,tt){gone.list=gone.list.filter(function(y){return !sameBk(y,a,u,st,tt)})}
// 読み込みで見つかった、完全に削除した本(「見つかったら聞く」のもの)。[{g:goneの項目, b:読み込んだ本, on:チェック}]
var goneQ=[],gqCur=[];
// 見つかったら、読み込むボタンの下に「本棚に戻すか」を出す(モーダルにはしない)。
// チェックした本は本棚に戻し、しなかった本は「読み込まない」にする。「あとで決める」なら何も変えない。
// フォルダに入っていた本は、ゴミ箱タブの「完全に削除した本」と同じく、フォルダごとに1つのチェックにまとめる
function askGone(){
  if(!goneQ.length)return;
  goneQ.forEach(function(x){if(!gqCur.some(function(y){return y.g===x.g}))gqCur.push(x)});goneQ=[];
  var list=$('#gq_list'),ok=$('#gq_ok');list.replaceChildren();
  function cnt(){var n=gqCur.filter(function(x){return x.on}).length;ok.textContent=n?'チェックした'+n+'冊を本棚に戻す':'どれも本棚に戻さない'}
  goneGroups(gqCur,function(x){return x.g}).forEach(function(gr){
    var li=document.createElement('li'),lb=el('label','cr'),cb=document.createElement('input'),gs=gr.list.map(function(x){return x.g}),sub=goneSub(gs);
    cb.type='checkbox';cb.checked=gr.list.every(function(x){return x.on});
    cb.onchange=function(){gr.list.forEach(function(x){x.on=cb.checked});cnt()};
    lb.appendChild(cb);lb.appendChild(el('span','',gr.name||gs[0].title));if(sub)lb.appendChild(el('small','',sub));
    li.appendChild(lb);list.appendChild(li)
  });
  $('#gq_t').textContent='完全に削除した本が'+gqCur.length+'冊ありました';
  cnt();
  var p=$('#gq'),wasHidden=p.hidden;p.hidden=false;
  // 出たことが分かるように、見出しにフォーカスを移す(読み上げでも分かるように)
  if(wasHidden){p.scrollIntoView({block:'nearest'});$('#gq_t').focus({preventScroll:true})}
}
function gqClose(){gqCur=[];$('#gq').hidden=true;$('#gq_list').replaceChildren()}
$('#gq_ok').onclick=function(){
  var u=snap(),q=gqCur,put=q.filter(function(x){return x.on});
  gone.list=gone.list.filter(function(y){return !put.some(function(x){return x.g===y})});
  q.forEach(function(x){if(!x.on)x.g.mode='skip'});
  gqClose();
  var r=put.length?mergeArr(put.map(function(x){return x.b}),true):{added:0};
  save();render();
  toast(put.length?r.added+'冊を本棚に戻しました。':q.length+'冊は本棚に戻さず、今後も読み込みません。',u)
};
// 「あとで決める」:何も変えず、次に読み込んだときにまた聞く
$('#gq_x').onclick=gqClose;
function showCand(arr){
  var r=mergeArr(arr,false),fill=r.fill;cand=r.cand;candImg=r.simg;
  var m=$('#lstMsg');m.style.color='var(--mute)';
  m.textContent=cand.length+'件の新しい候補が見つかりました。'+(cand.length?'取り込む本にチェックを入れてください。':'')+(fill?'（登録済みの'+fill+'冊の、著者・表紙・リンクを更新しました）':'');
  drawCand();askGone();
}
function drawCand(){
  var box=$('#cands');box.replaceChildren();if(!cand.length)return;
  var bar=el('div','bar'),
    f=document.createElement('input');
  f.type='search';
  f.placeholder='候補を絞り込む(例: ebook)';
  f.setAttribute('aria-label','候補を絞り込む');
  var all=el('button','btn ghost','表示中をすべて選択'),none=el('button','btn ghost','表示中をすべて解除'),go=el('button','btn','');
  all.type=none.type=go.type='button';
  var list=el('div','cl'),rows=[];
  function cnt(){go.textContent='選んだ'+cand.filter(function(c){return c.on}).length+'冊を取り込む'}
  cand.forEach(function(c){
    var lb=el('label','cr'),cb=document.createElement('input');cb.type='checkbox';cb.checked=c.on;
    cb.onchange=function(){c.on=cb.checked;cnt()};
    lb.appendChild(cb);lb.appendChild(el('span','',c.title));lb.appendChild(el('small','',c.asin||c.url));
    list.appendChild(lb);rows.push([lb,c,cb]);
  });
  f.oninput=function(){
    var v=f.value.toLowerCase();
    rows.forEach(function(r){
      r[0].hidden=!!v&&(r[1].title+' '+(r[1].asin||r[1].url)).toLowerCase().indexOf(v)<0
    })
  };
  all.onclick=function(){rows.forEach(function(r){if(!r[0].hidden){r[1].on=r[2].checked=true}});cnt()};
  none.onclick=function(){rows.forEach(function(r){if(!r[0].hidden){r[1].on=r[2].checked=false}});cnt()};
  go.onclick=function(){
    var n=0,base=Date.now();
    cand.forEach(function(c){
      if(!c.on||exists(c.asin,c.url))return;
      ungone(c.asin,c.url,storeOf({asin:c.asin,url:c.url}),c.title);
      var b={
        id:uid(),
        title:c.title,
        author:c.author||'',
        asin:c.asin,
        url:c.url,
        img:c.img||'',
        fids:[],
        added:base-n
      };
      b.store=storeOf(b);
      books.push(b);
      n++;
    });
    var gr=groupSeries(candImg);
    cand=[];box.replaceChildren();save();render();
    var m=$('#lstMsg');
    m.style.color='var(--mute)';
    m.textContent=n+'冊を本棚に追加しました。'+(gr.moved?'(シリーズの'+gr.moved+'冊をフォルダにまとめました)':'');
  };
  bar.appendChild(f);bar.appendChild(all);bar.appendChild(none);
  box.appendChild(bar);box.appendChild(list);box.appendChild(go);cnt();
}
$('#pz').addEventListener('paste',function(e){
  e.preventDefault();
  var cd=e.clipboardData,tx=cd?cd.getData('text/plain'):'',h=cd?cd.getData('text/html'):'',arr=null,m=$('#lstMsg');
  if(/^\s*\[/.test(tx)){try{arr=JSON.parse(tx)}catch(x){}}
  if(!arr&&h)arr=grab(new DOMParser().parseFromString(h,'text/html'));
  if(!Array.isArray(arr)||!arr.length){
    m.style.color='var(--ko)';
    m.textContent='貼り付けた内容から本を読み取れませんでした。一覧ページ全体をコピーしたか確認してください。';
    $('#cands').replaceChildren();
    return
  }
  showCand(arr);
});
$('#pz').addEventListener('keydown',function(e){if(!(e.ctrlKey||e.metaKey)&&e.key.length===1)e.preventDefault()});

// バックアップ:本棚をファイル(JSON)に保存する
$('#expF').onclick=function(){
  var d=new Date(),ymd=d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2);
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,books:books,folders:fdata,trash:trash,gone:gone})],{type:'application/json'}));
  a.download='電子本棚-バックアップ-'+ymd+'.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},10000);
  var m=$('#ioMsg');m.style.color='var(--mute)';m.textContent='ファイルに保存しました('+books.length+'冊)。';
};
// バックアップのファイルを読み込む(中身は下の読み込みと同じ処理)
$('#impF').onchange=function(){
  var f=this.files[0];if(!f)return;var inp=this;
  f.text().then(function(t){$('#io').value=t;$('#imp').click();$('#io').value='';inp.value=''});
};
$('#imp').onclick=function(){
  var m=$('#ioMsg');
  try{
    var raw=JSON.parse($('#io').value),arr=Array.isArray(raw)?raw:raw&&raw.books;if(!Array.isArray(arr))throw 0;var n=0;
    var fo=(raw&&!Array.isArray(raw)&&raw.folders&&typeof raw.folders==='object')?raw.folders:{};
    // fmap:読み込むフォルダのID → この本棚のフォルダのID。
    // 同じ場所(親)に同じ名前のフォルダがあれば、新しく作らずにそれを使う
    // (2台で別々に作ったシリーズのフォルダなどが、同期でつないだときに空のフォルダとして増えないように)。
    // 親が先に決まるよう、浅いフォルダから順に見る
    var fmap={},fdep=function(k){var n=0,p=fo[k].parent;while(typeof p==='string'&&p&&fo[p]&&n<30){p=fo[p].parent;n++}return n};
    Object.keys(fo).filter(function(k){return fo[k]&&typeof fo[k].name==='string'}).sort(function(a,b){return fdep(a)-fdep(b)}).forEach(function(k){
      var d=fo[k];if(fdata[k]){fmap[k]=k;return}
      var par=(typeof d.parent==='string'&&d.parent!==k)?d.parent:'',mp=par?(fmap[par]||par):'',nm=d.name.slice(0,100);
      var im=/^(data:image\/|https:\/\/)/.test(d.img||'')?d.img:'';
      var same=Object.keys(fdata).filter(function(i){return fdata[i].name===nm&&(fdata[i].parent||'')===mp})[0];
      if(same){fmap[k]=same;if(!fdata[same].img&&im)fdata[same].img=im;return}
      fmap[k]=k;
      fdata[k]={
        name:nm,
        parent:mp,
        img:im
      };
      if(d.fav===true)fdata[k].fav=true;
      if(typeof d.ord==='number')fdata[k].ord=d.ord;
      if(typeof d.added==='number')fdata[k].added=d.added;
    });
    // 読み込む本が入っているフォルダを、この本棚のフォルダのIDにする(この本棚にあるものだけ)
    var fidsOf=function(b){
      var r=[];(Array.isArray(b.fids)?b.fids:[]).forEach(function(x){var t=fmap[x]||x;if(fdata[t]&&r.indexOf(t)<0)r.push(t)});
      return r;
    };
    // 読み込む本を、この本棚の形に整える(フォルダはこの本棚にあるものだけ)
    var mk=function(b,nn){
      var a=/^[A-Z0-9]{10}$/.test(b.asin||'')?b.asin:'',u=/^https?:\/\//i.test(b.url||'')?b.url:'';
      var ids=fidsOf(b);
      if(typeof b.folder==='string'&&b.folder){var fid=folderByName(b.folder,fo);if(ids.indexOf(fid)<0)ids.push(fid)}
      var nb={
        id:uid(),
        title:b.title.slice(0,200),
        author:String(b.author||''),
        asin:a,
        url:u,
        img:/^(data:image\/|https:\/\/)/.test(b.img||'')?b.img:'',
        fids:ids,
        added:(+b.added||Date.now()-nn),
        lastRead:(+b.lastRead||0)
      };
      if(a&&b.app===true)nb.app=true;
      if(b.done===true)nb.done=true;
      if(b.fav===true)nb.fav=true;
      if(b.grp===true)nb.grp=true;
      if(KINDS.indexOf(b.kind)>-1)nb.kind=b.kind;
      if(typeof b.ser==='string'&&b.ser)nb.ser=b.ser.slice(0,200);
      if(typeof b.ord==='number')nb.ord=b.ord;
      nb.store=storeOf(nb);if(b.manual&&NAMES[b.store]){nb.store=b.store;nb.manual=true}
      return nb;
    };
    // 本棚かゴミ箱にある同じ本(なければ undefined)。idm:読み込み元の本のID → この本棚の本のID(フォルダを元に戻すときに使う)
    var idm={},have=function(b){
      var a=/^[A-Z0-9]{10}$/.test(b.asin||'')?b.asin:'',u=/^https?:\/\//i.test(b.url||'')?b.url:'';
      var same=function(x){return (a&&x.asin===a)||(!a&&u&&x.url===u)||(!a&&!u&&x.title===b.title)};
      var hit=books.filter(same)[0]||trashBks().filter(same)[0];
      if(hit&&b.id)idm[b.id]=hit.id;
      return hit;
    };
    arr.forEach(function(b){
      if(!b||typeof b.title!=='string')return;
      // 本棚にある本は追加しないが、読み込む側で入っていたフォルダには入れる(フォルダが空にならないように)
      var hit=have(b);
      if(hit){if(books.indexOf(hit)>-1)fidsOf(b).forEach(function(i){if(hit.fids.indexOf(i)<0)hit.fids.push(i)});return}
      var nb=mk(b,n);if(b.id)idm[b.id]=nb.id;books.push(nb);n++;
    });
    dropEmptyDupFolders();
    // ゴミ箱の中身も、まだないものを足す
    var tn=0,tr=(raw&&!Array.isArray(raw)&&Array.isArray(raw.trash))?raw.trash:[];
    tr.forEach(function(x){
      if(!x||typeof x!=='object')return;
      var at=+x.at||Date.now();
      if(x.t==='b'&&x.b&&typeof x.b.title==='string'){
        if(have(x.b))return;
        var tb=mk(x.b,0);
        if(x.b.id)idm[x.b.id]=tb.id;
        trash.push({t:'b',b:tb,at:at});
        tn++
      }
      else if(x.t==='f'&&x.f&&typeof x.f.name==='string'&&typeof x.id==='string'){
        if(fdata[x.id]||trash.some(function(y){return y.t==='f'&&y.id===x.id}))return;
        var f={
          name:x.f.name.slice(0,100),
          parent:typeof x.f.parent==='string'?x.f.parent:'',
          img:/^(data:image\/|https:\/\/)/.test(x.f.img||'')?x.f.img:''
        };
        if(x.f.fav===true)f.fav=true;if(typeof x.f.added==='number')f.added=x.f.added;
        // 入っていた本は、この本棚の本のIDに置き換える
        if(x.bks&&typeof x.bks==='object'){
          // 中のフォルダ・本と一緒に入れた形式
          var subs={},tree={},xs=(x.subs&&typeof x.subs==='object')?x.subs:{};tree[x.id]=1;
          Object.keys(xs).forEach(function(k){var d=xs[k];if(!d||typeof d.name!=='string'||fdata[k])return;
            subs[k]={
              name:d.name.slice(0,100),
              parent:typeof d.parent==='string'?d.parent:'',
              img:/^(data:image\/|https:\/\/)/.test(d.img||'')?d.img:''
            };
            if(d.fav===true)subs[k].fav=true;
            if(typeof d.ord==='number')subs[k].ord=d.ord;
            if(typeof d.added==='number')subs[k].added=d.added;
            tree[k]=1});
          var bks=[];(Array.isArray(x.bks)?x.bks:[]).forEach(function(b){
            if(!b||typeof b.title!=='string'||have(b))return;
            var nb=mk(b,0);
            (Array.isArray(b.fids)?b.fids:[]).forEach(function(i){if(tree[i]&&nb.fids.indexOf(i)<0)nb.fids.push(i)});
            if(b.id)idm[b.id]=nb.id;bks.push(nb);
          });
          var keep={},xk=(x.keep&&typeof x.keep==='object')?x.keep:{};
          Object.keys(xk).forEach(function(bid){
            var m=idm[bid];
            if(m&&Array.isArray(xk[bid]))keep[m]=xk[bid].filter(function(i){return tree[i]})
          });
          var mem2=(Array.isArray(x.members)?x.members:[]).map(function(i){return idm[i]}).filter(Boolean);
          trash.push({t:'f',id:x.id,f:f,subs:subs,bks:bks,keep:keep,members:mem2,at:at});tn++;return;
        }
        var mem=(Array.isArray(x.members)?x.members:[]).map(function(i){return idm[i]}).filter(Boolean);
        trash.push({
          t:'f',
          id:x.id,
          f:f,
          members:mem,
          kids:(Array.isArray(x.kids)?x.kids:[]).filter(function(k){return typeof k==='string'}),
          at:at
        });
        tn++;
      }
    });
    // 完全に削除した本も、まだないものを足す
    if(raw&&!Array.isArray(raw)&&raw.gone)normGone(raw.gone).list.forEach(function(x){
      if(!goneOf(x.asin,x.url,x.store,x.title))gone.list.push(x)
    });
    // 読み込んだ本も、巻数の付いたシリーズはフォルダにまとめる
    var gr=groupSeries({});
    save();
    render();
    m.style.color='var(--mute)';
    m.textContent=n+'冊を追加しました。'+(tn?'(ゴミ箱に'+tn+'件)':'')+(gr.moved?'(シリーズの'+gr.moved+'冊をフォルダにまとめました)':'');
  }catch(e){m.style.color='var(--ko)';m.textContent='読み込めませんでした。この本棚で保存したファイルか確かめてください。'}
};
