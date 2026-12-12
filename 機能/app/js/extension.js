// 拡張機能「電子本棚 更新」とのやり取り(「ストアから本を読み込む」ボタン)
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

// 拡張機能「電子本棚 更新」とのやり取り。拡張機能が入っていると「ストアから本を読み込む」ボタンが出る
// 自動で更新できるサービス(拡張機能 background.js の SITES と同じもの)。
// サービスを増やすときは、ここと NAMES・LISTS(ログインや確認のために開くページ)、拡張機能の SITES・grab に足す
var UPD=['kindle','kobo','dmm','honto','bookwalker','reader','cmoa','jumpplus','piccoma','linemanga','narou','kakuyomu','hameln','pixiv','booklive','gplay','dbook','mangazenkan','dlsite'],UKEY='ebookshelf:upd',updBusy=false,updReq=[],usThen=false;
// extCaps:入っている拡張機能でできること(ready で届く)。usChk:ログインを確かめている途中か
var extCaps=[],usChk=false,usChkT=0;
// 前にあった「ログインしていないサービスは聞かずに飛ばす」の設定は、なくした(残っていれば消す)
try{localStorage.removeItem('ebookshelf:updskip')}catch(e){}
// 「読み込むサービス選択」で選んだサービス。まだ選んでいなければ null
function updSel(){
  try{
    var a=JSON.parse(localStorage.getItem(UKEY));
    return Array.isArray(a)?a.filter(function(k){return UPD.indexOf(k)>-1}):null
  }catch(e){return null}
}
// 読み込みを始めても拡張機能から返事がないとき(前の読み込みの接続が残っている古い版など)、ずっと読み込み中にしない
var updWatch=0;
function updWatchStart(){
  clearTimeout(updWatch);
  updWatch=setTimeout(function(){
    if(!updBusy||(updAcc&&Object.keys(updAcc.done).length))return;
    updFinish(false,'拡張機能から返事がありません');
  },30000)
}
window.addEventListener('message',function(e){
  if(e.source!==window||!e.data||e.data.src!=='ebs-ext')return;
  // 拡張機能から何か届いたら、見張りは止める
  if(e.data.type!=='ready'&&e.data.type!=='loginstate')clearTimeout(updWatch);
  if(e.data.type==='loginstate')usGot(e.data.state||{},e.data.error||'');
  if(e.data.type==='ready'){
    extCaps=Array.isArray(e.data.caps)?e.data.caps:[];
    var was=$('#updbar').hidden;
    $('#updbar').hidden=false;
    $('#bmbar').hidden=true;
    $('#extnag').hidden=true;
    placeLs();
    if(was&&!books.length)render()
  }
  if(e.data.type==='result')updDone(e.data.results||{},e.data.error||'');
  // 新しい版の拡張機能:サービスごとに進み具合と結果が届く
  if(e.data.type==='step'&&updBusy&&NAMES[e.data.store])updStatus(NAMES[e.data.store]+'を読み込んでいます…('+((+e.data.i||0)+1)+'/'+(+e.data.n||updReq.length)+')');
  if(e.data.type==='progress'&&updBusy&&NAMES[e.data.store]){loginRow(null);updRow(e.data.store,e.data.result)}
  // ログインしていないサービス(拡張機能 1.7.0 から):ログインして読み込むか、飛ばすか聞く
  if(e.data.type==='needlogin'&&updBusy&&NAMES[e.data.store])askLogin(e.data.store,!!e.data.again);
  if(e.data.type==='loginwait'&&updBusy&&NAMES[e.data.store])waitLogin(e.data.store);
  if(e.data.type==='done'&&updBusy){loginRow(null);updFinish(!!e.data.cancelled,e.data.error||'')}
});
// ログインしていないときの欄(読み込みの結果の下に出す。モーダルにはしない)。null で消す
function loginRow(row){
  var o=$('#updLogin');if(o)o.remove();
  if(!row)return;
  row.id='updLogin';row.className='updlogin';
  var box=$('#updres');box.appendChild(row);box.hidden=false
}
function lgAns(act){window.postMessage({src:'ebs-page',type:'login',act:act},'*')}
// 「ログインして読み込む」「飛ばす」を聞く。again:ログインできた、と言われたのにまだログインできていないとき
function askLogin(k,again){
  var nm=NAMES[k],row=el('div','');
  row.appendChild(el('p','t3',(again?'⚠ まだ'+nm+'にログインできていないようです':'⚠ '+nm+'にログインしていません')));
  var bt=el('div','row'),go=el('button','btn',again?'もう一度ログインする':'ログインして読み込む'),sk=el('button','btn ghost','飛ばす');
  go.type=sk.type='button';
  go.onclick=function(){lgAns('login')};
  sk.onclick=function(){loginRow(null);updStatus(nm+'を飛ばしています…');lgAns('skip')};
  bt.appendChild(go);bt.appendChild(sk);row.appendChild(bt);
  loginRow(row);
  note('#updmsg',nm+'にログインしていません。ログインして読み込むか、飛ばすか選んでください。',1);
  go.focus({preventScroll:true});row.scrollIntoView({block:'nearest'})
}
// ログイン画面を開いたあと:ログインが終わると自動で続きを読み込む。「ログインできた」で確かめ直すこともできる
function waitLogin(k){
  var nm=NAMES[k],row=el('div','');
  row.appendChild(el('p','t3',nm+'のログイン画面を開きました'));
  row.appendChild(el('p','a','前に出したウィンドウでログインしてください。ログインが終わると、自動で続きを読み込みます。'));
  var bt=el('div','row'),dn=el('button','btn','ログインできた'),sk=el('button','btn ghost','飛ばす');
  dn.type=sk.type='button';
  dn.onclick=function(){dn.disabled=true;updStatus(nm+'のログインを確かめています…');lgAns('done')};
  sk.onclick=function(){loginRow(null);updStatus(nm+'を飛ばしています…');lgAns('skip')};
  bt.appendChild(dn);bt.appendChild(sk);row.appendChild(bt);
  loginRow(row);
  updStatus(nm+'のログインを待っています…')
}
// 「読み込むサービス選択」の、ジャンルごとのまとまり(対応サービス一覧と同じ分け方)。ここにないサービスは「そのほか」に入る
var UGRP=[
  ['電子書籍ストア',['kindle','kobo','dmm','honto','bookwalker','reader','cmoa','booklive','gplay','dbook','mangazenkan','dlsite']],
  ['マンガ',['piccoma','linemanga']],
  ['出版社のマンガアプリ',['jumpplus']],
  ['Web小説・イラスト',['narou','kakuyomu','hameln','pixiv']]
];
// 「読み込むサービス選択」の画面。then が true なら、保存したらそのまま更新する
function openUs(then){
  usThen=!!then;
  var cur=updSel(),
    def=cur||usedStores().filter(function(k){return UPD.indexOf(k)>-1}),
    box=$('#us_l'),
    gs=UGRP.map(function(g){return [g[0],g[1].filter(function(k){return UPD.indexOf(k)>-1})]}),
    rest=UPD.filter(function(k){return !gs.some(function(g){return g[1].indexOf(k)>-1})});
  if(rest.length)gs.push(['そのほか',rest]);
  box.replaceChildren();
  // ジャンルごとに見出しと、サービスの行を入れる箱(usg)を作る
  gs.forEach(function(g){
    if(!g[1].length)return;
    var sec=el('div','usg');
    sec.appendChild(el('p','usgh',g[0]));
    var gl=el('div','usgl');
    sec.appendChild(gl);
    box.appendChild(sec);
    g[1].forEach(function(k){usRow(gl,k,def)});
  });
  usSort();
  $('#us_err').textContent='';$('#us_ok').textContent=then?'保存して読み込む':'保存';
  if(!usChk)usSt('');
  // ログインしているかは、ボタンを押したときだけ確かめる(開いただけではチェックを変えない)
  $('#us').showModal();
  box.scrollTop=0
}
// サービスの1行(チェックとサービス名・本棚にある冊数、「ログイン ↗」)を box に足す
function usRow(box,k,def){
  var lb=el('label','');
  lb.style.cssText='display:flex;gap:8px;align-items:center;color:var(--ink);font-size:14px;margin:0';
  var c=document.createElement('input');
  c.type='checkbox';
  c.value=k;
  c.checked=def.indexOf(k)>-1;
  c.style.cssText='width:auto;margin:0';
  var n=books.filter(function(b){return b.store===k}).length;
  lb.append(c,NAMES[k]+(n?'(本棚に'+n+'冊)':''));
  // ログインしていないときのために、そのサービスのページ(ログインしていなければログイン画面になる)を開くリンクも置く
  var row=el('div','usrow');row.appendChild(lb);
  var a=storeLink(k,'ログイン ↗');
  if(a){
    a.setAttribute('aria-label',NAMES[k]+'にログインする(新しいタブで開く)');
    row.appendChild(a)
  }
  box.appendChild(row);
}
// ジャンルごとに、オンにしたサービスを上に並べる(オン・オフそれぞれの中は UPD の順)。開いたときと「ログイン中のサービスをオンにする」のあとだけ並べ直す
// (チェックを押したその場では動かさない。押した行が動くと、続けて押しにくいため)
function usSort(){
  [].forEach.call($('#us_l').querySelectorAll('.usgl'),function(box){
    var rows=[].slice.call(box.children);
    rows.filter(function(r){return r.querySelector('input').checked}).concat(rows.filter(function(r){return !r.querySelector('input').checked})).forEach(function(r){box.appendChild(r)})
  })
}
// 「ログイン中のサービスをオンにする」(拡張機能 1.11.0 から):拡張機能が、各サービスの購入済み一覧ページを
// 最小化した小さいウィンドウで開いてログインしているか確かめ、ログインしているサービスをオンにする(ログインしていないサービスや、
// ページを開けず分からなかったサービスのチェックは変えない)。本は読み込まない。保存は「保存」を押したとき
function usSt(t,bad){note('#us_st',t,bad)}
function usCheck(){
  if(usChk)return;
  if(extCaps.indexOf('login')<0){usSt('入っている拡張機能が古いため使えません。chrome://extensions で「電子本棚 更新」の ↻ を押してから、このページを再読み込みしてください。',1);return}
  usChk=true;$('#us_auto').disabled=true;
  usSt('ログインしているか確かめています…(小さいウィンドウで各サービスのページを開きます。20秒ほどかかります)');
  clearTimeout(usChkT);usChkT=setTimeout(function(){usGot({},'拡張機能から返事がありません')},90000);
  window.postMessage({src:'ebs-page',type:'logincheck'},'*')
}
function usGot(st,err){
  if(!usChk)return;
  usChk=false;clearTimeout(usChkT);$('#us_auto').disabled=false;
  var on=[],n=0;
  [].forEach.call($('#us_l').querySelectorAll('input'),function(c){
    var k=c.value,lb=c.parentNode,m=lb.querySelector('.usst');
    if(m)m.remove();
    if(typeof st[k]!=='boolean')return;
    n++;if(st[k]){c.checked=true;on.push(NAMES[k])}
    m=el('span','usst'+(st[k]?' on':''),st[k]?'ログイン中':'未ログイン');lb.appendChild(m)
  });
  usSort();
  if(!n){usSt('確かめられませんでした'+(err?'('+err+')':'')+'。通信できるか確かめて、もう一度押してください。',1);return}
  usSt(on.length?'ログインしているサービス('+on.join('、')+')をオンにしました。よければ「'+$('#us_ok').textContent+'」を押してください。':'ログインしているサービスが見つかりませんでした。「ログイン ↗」でログインしてから、もう一度押してください。',!on.length)
}
$('#us_auto').onclick=usCheck;
$('#updSet').onclick=function(){if(!updBusy)openUs(false)};
$('#us_x').onclick=function(){$('#us').close()};
$('#us_ok').onclick=function(){
  var a=[].filter.call($('#us_l').querySelectorAll('input'),function(c){return c.checked}).map(function(c){return c.value});
  if(!a.length){$('#us_err').textContent='サービスを1つ以上選んでください。';return}
  try{localStorage.setItem(UKEY,JSON.stringify(a))}catch(e){}
  $('#us').close();render();
  if(usThen)startUpd(a);
};
$('#upd').onclick=function(){
  if(updBusy)return;
  var st=updSel();
  // 初めて使うときは、先に読み込むサービスを選んでもらう
  if(!st||!st.length){openUs(true);return}
  startUpd(st);
};
// 読み込みの集計(サービスごとの結果が届くたびに足していく)
var updAcc=null;
function newAcc(){return {total:0,fill:0,grp:0,nLogin:0,nFail:0,nSkip:[],done:{}}}
// サービス k の購入済み一覧のページ(ログインしていなければログイン画面になる)を新しいタブで開くリンク(ページがなければ null)
function storeLink(k,t){
  var u=LISTS[k]&&LISTS[k][0][1];if(!u)return null;
  var a=el('a','btn ghost',t);a.href=u;a.target='_blank';a.rel='noopener noreferrer';
  return a
}
// 結果の行に、そのサービスのページを開く小さいボタンを付ける
function rowLink(row,k,t){
  var l=storeLink(k,t);
  if(l){l.style.cssText='padding:4px 12px;font-size:13px;text-decoration:none';row.appendChild(l)}
}
function updStatus(t){
  var m=$('#updmsg');
  m.style.color='var(--mute)';
  m.replaceChildren(el('span','spin'),document.createTextNode(t))
}
function startUpd(st){
  updBusy=true;updReq=st.slice();$('#upd').disabled=true;$('#updSet').disabled=true;
  $('#updres').replaceChildren();$('#updres').hidden=true;
  $('#updStop').hidden=false;$('#updStop').disabled=false;
  updAcc=newAcc();
  updStatus('読み込み中…('+st.map(function(k){return NAMES[k]}).join('・')+'の購入済み一覧を確認しています。数十秒かかることがあります)');
  window.postMessage({src:'ebs-page',type:'update',stores:st,ask:true},'*');
  updWatchStart();
}
$('#updStop').onclick=function(){
  if(!updBusy)return;
  this.disabled=true;
  updStatus('止めています…');
  window.postMessage({src:'ebs-page',type:'cancel'},'*')
};
// 1つのサービスの結果を本棚に入れて、1行出す
function updRow(k,r){
  var a=updAcc,box=$('#updres');if(!a||a.done[k])return;a.done[k]=1;
  r=r||{ok:false,err:'fail'};var x={added:0,fill:0,grouped:0,known:0,skip:0};
  if(Array.isArray(r.items)&&r.items.length){x=mergeArr(r.items,true);a.total+=x.added;a.fill+=x.fill;a.grp+=x.grouped}
  var row=el('div','');row.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px';
  if(r.ok){
    row.appendChild(el('span','','✓ '+NAMES[k]+':'+(x.added?x.added+'冊を追加':'新しい本はありません')));
    // 読み取った本のうち、本棚にあった本・ゴミ箱や完全に削除した本(「読み込まない」)なので入れなかった本、フォルダにまとめた本の数
    var ex=[];
    if(x.known)ex.push('本棚にある本'+x.known+'冊');
    if(x.skip)ex.push('ゴミ箱・削除済みで入れなかった本'+x.skip+'冊');
    if(x.grouped)ex.push('フォルダにまとめた本'+x.grouped+'冊');
    if(ex.length){var et=el('span','',ex.join('・'));et.style.cssText='color:var(--mute);font-size:12px';row.appendChild(et)}
    // 読み取りのくわしい様子(拡張機能 1.5.5 から。honto のシリーズの巻など)
    if(typeof r.note==='string'&&r.note){var nt=el('span','','('+r.note.slice(0,300)+')');nt.style.cssText='color:var(--mute);font-size:12px';row.appendChild(nt)}
  }
  else if(r.err==='login'&&r.skipped){
    // ログインしていないので、自分で「飛ばす」を選んだ。エラーにはしない
    a.nSkip.push(NAMES[k]);
    row.appendChild(el('span','','– '+NAMES[k]+':ログインしていないため飛ばしました'));
    row.style.color='var(--mute)';
    rowLink(row,k,'ログインする');
  }
  else{
    var lg=r.err==='login';if(lg)a.nLogin++;else a.nFail++;
    var s=el('span','','⚠ '+NAMES[k]+':'+(lg?'ログインが必要です':'取得できませんでした')+(x.added?'('+x.added+'冊は追加)':''));
    s.style.color='var(--ko)';
    row.appendChild(s);
    // 取得できなかった理由(拡張機能 1.5.1 から)
    if(!lg&&typeof r.why==='string'&&r.why){var w=el('span','','('+r.why.slice(0,120)+')');w.style.cssText='color:var(--mute);font-size:12px';row.appendChild(w)}
    rowLink(row,k,lg?'ログインする':'ページを開く');
  }
  box.appendChild(row);box.hidden=false;
}
// 読み込みの終わり。止めたときは、読み込んでいないサービスも1行ずつ出す
function updFinish(cancelled,err){
  var a=updAcc||newAcc(),box=$('#updres');
  updBusy=false;$('#upd').disabled=false;$('#updSet').disabled=false;$('#updStop').hidden=true;
  if(err&&!Object.keys(a.done).length){
    note('#updmsg','拡張機能との通信に失敗しました:'+err+'(chrome://extensions で「電子本棚 更新」の↻を押してから、このページを再読み込みしてください)',1);
    box.hidden=true;
    updAcc=null;
    return
  }
  var rest=updReq.filter(function(k){return !a.done[k]});
  if(cancelled)rest.forEach(function(k){
    var row=el('div','',' – '+NAMES[k]+':止めたため読み込んでいません');
    row.style.cssText='font-size:14px;color:var(--mute)';
    box.appendChild(row)
  });
  // 止めていないのに結果が来なかったサービスは、入っている拡張機能が古くて対応していない(ジャンプ＋は 1.8.0、ピッコマは 1.9.0、LINE マンガは 1.10.0、BOOK☆WALKER・Reader Store・コミックシーモアは 1.12.0、小説家になろう・カクヨム・ハーメルン・pixiv は 1.13.0、ブックライブ・Google Play ブックス・dブック・漫画全巻ドットコム・DLsite は 1.14.0 から)
  else rest.forEach(function(k){
    a.nFail++;
    var row=el('div','','⚠ '+NAMES[k]+':入っている拡張機能が古いため読み込めませんでした。chrome://extensions で「電子本棚 更新」の ↻ を押してから、このページを再読み込みしてください');
    row.style.cssText='font-size:14px;color:var(--ko)';
    box.appendChild(row)
  });
  var t=(cancelled?'途中で止めました。':'')+(a.total?a.total+'冊を追加しました。':(cancelled?'':'新しい本はありませんでした。'))+(a.fill?'(登録済みの'+a.fill+'冊の著者・表紙などを更新)':'')+(a.grp?'(シリーズの'+a.grp+'冊をフォルダにまとめました)':'');
  if(a.nSkip.length)t+=' ログインしていない'+a.nSkip.join('・')+'は飛ばしました。';
  if(cancelled&&rest.length)t+=' 残りの'+rest.map(function(k){return NAMES[k]}).join('・')+'は読み込んでいません。もう一度「ストアから本を読み込む」を押すと、続きも読み込めます。';
  else if(a.nLogin)t+=' ログインしてから、もう一度「ストアから本を読み込む」を押してください。';
  else if(a.nFail)t+=' 時間をおいて、もう一度お試しください。';
  note('#updmsg',t,cancelled||a.nLogin||a.nFail);
  box.hidden=!box.children.length;updAcc=null;
}
// 前の版の拡張機能:全部の結果をまとめて返す
function updDone(res,err){
  if(!updAcc)updAcc=newAcc();
  if(!err)(updReq.length?updReq:Object.keys(res)).forEach(function(k){updRow(k,res[k])});
  updFinish(false,err);
}

// パソコンの Chrome・Edge で拡張機能が入っていないとき、入れるようすすめる(スマホ・タブレットや、ほかのブラウザでは使えないので出さない)。
// 「表示しない」を押したら、この端末では出さない(ebookshelf:extnag)
(function(){
  var KEY='ebookshelf:extnag',ua=navigator.userAgent,edge=/Edg\//.test(ua),
    chromium=/(Chrome|Chromium|Edg)\//.test(ua)&&!/OPR\/|Firefox\//.test(ua);
  if(MOBILE||!chromium)return;
  try{if(localStorage.getItem(KEY)==='off')return}catch(e){}
  // ブックマークのボタンを出すかの判定(bookmarklet.js、0.7秒後)のあとで、拡張機能から返事がなければ出す
  setTimeout(function(){if($('#updbar').hidden)$('#extnag').hidden=false},900);
  $('#extnag_x').onclick=function(){
    $('#extnag').hidden=true;
    try{localStorage.setItem(KEY,'off')}catch(e){}
    toast('拡張機能のお知らせを出さないようにしました。入れ方は README の「拡張機能」に書いてあります。')
  };
  $('#extnag_go').onclick=function(){
    var ol=$('#extd_steps'),file=location.protocol==='file:',mg=edge?'edge://extensions':'chrome://extensions';
    ol.replaceChildren();
    var li=function(){var x=el('li','');[].forEach.call(arguments,function(a){x.appendChild(typeof a==='string'?document.createTextNode(a):a)});ol.appendChild(x);return x};
    if(file)li('この本棚のファイル(ebook-shelf.html)と同じフォルダにある「機能」フォルダの中の「extension」フォルダを使います。');
    else{
      var a=el('a','','ここから ZIP をダウンロード');a.href='https://github.com/setukhk-design/ebook-shelf/archive/refs/heads/main.zip';a.rel='noopener';
      li(a,'し、右クリックの「すべて展開」で展開します。中の「機能」フォルダにある「extension」フォルダを、消さない場所(ドキュメントなど)に置きます(拡張機能はこのフォルダから読み込まれるので、あとで消さないでください)。');
    }
    var cp=el('button','btn ghost','コピー');cp.type='button';cp.style.cssText='padding:2px 10px;font-size:12px;margin-left:6px';
    cp.onclick=function(){try{navigator.clipboard.writeText(mg);cp.textContent='コピーしました'}catch(e){}};
    li('新しいタブのアドレス欄に ',el('b','',mg),' と入れて開きます(このページからは直接開けません)。',cp);
    li(edge?'左のメニューの「開発者モード」をオンにします。':'右上の「デベロッパー モード」をオンにします。');
    li(edge?'「展開して読み込み」':'「パッケージ化されていない拡張機能を読み込む」','を押して、「extension」フォルダを選びます。');
    if(file)li('「電子本棚 更新」の「詳細」を開き、「ファイルの URL へのアクセスを許可する」をオンにします。');
    li('この本棚を再読み込みすると、「↻ ストアから本を読み込む」ボタンが出ます。');
    $('#extd').showModal()
  };
  $('#extd_x').onclick=function(){$('#extd').close()};
})();
