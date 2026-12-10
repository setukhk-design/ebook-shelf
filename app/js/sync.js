// 本棚を同期:合言葉でつないだ端末どうし、本棚をずっと同じにする
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

// ===== 本棚を同期 =====
// 合言葉(英小文字と数字の10文字。見間違えやすい 0・o・1・l・i は使わない)から、預け先の番号と暗号の鍵を端末の中で作る。
// 本棚を変えると数秒後に預け、開いたとき・画面に戻ったとき・1分ごとに受け取る。2台で食い違ったら、新しく保存した方にそろえる。
// 保存:ebookshelf:sync = {code:合言葉, ver:最後にそろえた版(保存した時刻), mod:まだ預けていない変更の時刻(なければ0)}
var SKEY='ebookshelf:sync',
  SOLD='ebookshelf:syncold',
  saEnded=false,
  SA='23456789abcdefghjkmnpqrstuvwxyz',
  saLive=false,
  saApplying=false,
  saT=0,
  saBusy=false,
  saKeyC={};
function saConf(){
  try{
    var c=JSON.parse(localStorage.getItem(SKEY));
    return c&&normSa(c.code)?c:null
  }catch(e){return null}
}
function saSet(c){try{if(c)localStorage.setItem(SKEY,JSON.stringify(c));else localStorage.removeItem(SKEY)}catch(e){}}
function newSa(){
  var c='';
  while(c.length<10){
    var r=new Uint8Array(16);
    crypto.getRandomValues(r);
    for(var i=0;i<16&&c.length<10;i++)if(r[i]<248)c+=SA[r[i]%31]
  }
  return c
}
function normSa(t){
  t=String(t||'').replace(/[Ａ-Ｚａ-ｚ０-９]/g,function(d){return String.fromCharCode(d.charCodeAt(0)-0xFEE0)}).toLowerCase().replace(/[\s\-]/g,'');
  return /^[2-9a-hjkmnp-z]{10}$/.test(t)?t:''
}
function saUrl(id,q){return SYNC_URL.replace(/\/$/,'')+'/k/'+id+(q||'')}
function saId(c){return crypto.subtle.digest('SHA-256',TE.encode('ebs-sync:'+c)).then(hex)}
function saKey(c){
  if(!saKeyC[c])saKeyC[c]=crypto.subtle.importKey('raw',TE.encode(c),'PBKDF2',false,['deriveKey']).then(function(k){
    return crypto.subtle.deriveKey({
      name:'PBKDF2',
      salt:TE.encode('ebs-sync-key'),
      iterations:100000,
      hash:'SHA-256'
    },k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  });
  return saKeyC[c];
}
function saMsg(t,bad){var m=$('#saMsg');m.style.color=bad?'var(--ko)':'var(--mute)';m.textContent=t}
function saUi(){var c=saConf();$('#saOff').hidden=!!c;$('#saOn').hidden=!c;$('#saBadge').hidden=!c}
function saShow(){
  var c=saConf();
  if(c)showCode('同期の合言葉',c.code,'ほかの端末で、この合言葉を入れて「同期する」を押すと、本棚がいつも同じになります。人には教えないでください。')
}
function saData(){return JSON.stringify({version:2,books:books,folders:fdata,trash:trash,gone:gone})}
// 本棚を変えたとき(save のたび)に呼ばれる。同期中なら「まだ預けていない変更」として覚え、3秒後に預ける
function syncTouch(){
  if(saApplying||!saLive)return;var c=saConf();if(!c)return;
  c.mod=Date.now();saSet(c);clearTimeout(saT);saT=setTimeout(function(){syncRun(false)},3000);
}
// 預ける
function saPut(c,v){
  var iv=crypto.getRandomValues(new Uint8Array(12));
  return Promise.all([saId(c.code),saKey(c.code),pack(TE.encode(saData()))]).then(function(r){
    return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},r[1],r[2][1]).then(function(ct){
      var out=new Uint8Array(13+ct.byteLength);out[0]=r[2][0];out.set(iv,1);out.set(new Uint8Array(ct),13);
      return fetch(saUrl(r[0]),{
        method:'PUT',
        headers:{'Content-Type':'application/octet-stream','X-Ver':String(v)},
        body:out
      });
    });
  }).then(function(res){
    if(!res.ok)throw new Error(res.status===413?'本棚が大きすぎます':'サーバーの応答 '+res.status);
    // サーバーが実際に付けた版(時計が大きく進んだ版はサーバーが直す)
    var sv=+res.headers.get('X-Ver');return sv>0?sv:v;
  });
}
// 受け取る(なければ null)
function saGet(code){
  var ver=0;
  return saId(code).then(function(id){return fetch(saUrl(id),{cache:'no-store'})}).then(function(res){
    if(res.status===404)return null;if(!res.ok)throw new Error('サーバーの応答 '+res.status);
    ver=+res.headers.get('X-Ver')||0;
    return Promise.all([res.arrayBuffer(),saKey(code)]).then(function(r){
      var u8=new Uint8Array(r[0]);
      return crypto.subtle.decrypt({name:'AES-GCM',iv:u8.slice(1,13)},r[1],u8.slice(13)).then(function(pt){return unpack(u8[0],new Uint8Array(pt))});
    }).then(function(pt){return {ver:ver,data:JSON.parse(new TextDecoder().decode(pt))}});
  });
}
function saHead(code){
  return saId(code).then(function(id){return fetch(saUrl(id,'?head=1'),{cache:'no-store'})}).then(function(res){
    if(res.status===404)return -1;
    if(!res.ok)throw new Error('サーバーの応答 '+res.status);
    return +res.headers.get('X-Ver')||0
  })
}
// ほかの端末の本棚にそろえる(違いがあれば、お知らせに「元に戻す」を付ける)
function saApply(d){
  if(!d||!Array.isArray(d.books))return;
  var before=saData(),u=snap();
  saApplying=true;
  books=d.books;fdata=(d.folders&&typeof d.folders==='object')?d.folders:{};trash=Array.isArray(d.trash)?d.trash:[];
  // 完全に削除した本の一覧は、前の版の端末から届いたデータ(gone がない)なら、この端末のものを残す
  if(d.gone)gone=normGone(d.gone);
  mergeReadDups();
  dropEmptyDupFolders();
  save();render();saApplying=false;
  if(saData()!==before)toast('ほかの端末の本棚にそろえました。',u);
}
// 受け取る本棚にそろえると、本棚からもゴミ箱からも消える本の数(同じ本は、IDか ASIN・URL・ストアとタイトルで見る)
var SA_LOST=5,saHold=null;
function saBk(b){return b.asin?'a:'+b.asin:b.url?'u:'+b.url:'t:'+(b.store||'')+'|'+b.title}
function saLost(d){
  if(!d||!Array.isArray(d.books))return 0;
  var inc={},tr=Array.isArray(d.trash)?d.trash:[];
  var put=function(b){if(b&&typeof b==='object'){if(b.id)inc['i:'+b.id]=1;inc[saBk(b)]=1}};
  d.books.forEach(put);
  tr.forEach(function(x){if(!x)return;if(x.t==='b')put(x.b);else if(Array.isArray(x.bks))x.bks.forEach(put)});
  return books.concat(trashBks()).filter(function(b){return !inc['i:'+b.id]&&!inc[saBk(b)]}).length;
}
// 5冊以上消えるときは、すぐにそろえず確かめる(答えるまで同期を止める)
function saAsk(r,n){
  saHold=r;
  $('#sg_msg').textContent='ほかの端末で本棚が変わりました。そろえると、この端末の本棚から'+n+'冊が消えます(ゴミ箱にも残りません)。ほかの端末でゴミ箱を空にしたなど、心当たりがあれば「ほかの端末にそろえる」を、なければ「この端末の本棚を残す」を押してください(この端末の本棚を、ほかの端末にもそろえます)。';
  if(!$('#sg').open)$('#sg').showModal();
}
$('#sg').addEventListener('cancel',function(e){e.preventDefault()});
$('#sg_ok').onclick=function(){
  var r=saHold;saHold=null;$('#sg').close();if(!r)return;
  saApply(r.data);var c=saConf();if(c){c.ver=r.ver;c.mod=0;saSet(c)}
};
$('#sg_keep').onclick=function(){
  var r=saHold;saHold=null;$('#sg').close();var c=saConf();if(!c)return;
  c.mod=Math.max(Date.now(),(r?r.ver:0)+1);saSet(c);
  syncRun(false).then(function(){toast('この端末の本棚を、ほかの端末にもそろえました。合言葉を知られた心配があれば、「同期をやめる」から新しい合言葉ではじめ直してください。')});
};
// 同期の本体:サーバーの版と比べて、新しい方にそろえる
function syncRun(manual){
  var c=saConf(),ok=false;if(!c||!SYNC_URL||!window.crypto||!crypto.subtle||saHold)return Promise.resolve();
  if(saBusy){if(manual)saMsg('同期しています…');return Promise.resolve()}
  saBusy=true;clearTimeout(saT);if(manual)saMsg('同期しています…');
  return saHead(c.code).then(function(sv){
    c=saConf();if(!c)return;
    var mod=c.mod||0;
    // 一度そろえたのにサーバーに本棚がない → ほかの端末で新しい合言葉にはじめ直した(古い合言葉の本棚は消えた)
    // (預けた直後は、サーバーの反映待ちで見つからないことがあるので、2分たってから判断する。その間は預けない)
    if(sv<0&&c.ver>0){if(Date.now()-c.ver<120000)return;saSet(null);saUi();saEnded=true;return}
    // サーバーの方が新しい(ほかの端末で変えた)→受け取る。ただし、こちらにもっと新しい変更があれば、こちらを預ける
    if(sv>c.ver&&!(mod>sv))return saGet(c.code).then(function(r){
      if(!r)return;
      var n=saLost(r.data);if(n>=SA_LOST){saAsk(r,n);return}
      saApply(r.data);var c2=saConf();if(c2){c2.ver=r.ver;c2.mod=0;saSet(c2)}
    });
    // 預けるときの版は、サーバーの版より必ず大きくする(端末の時計がずれていても、預けた方が新しくなるように)
    if(mod||sv<0){
      var v=Math.max(mod||Date.now(),sv+1);
      return saPut(c,v).then(function(v2){
        var c2=saConf();
        if(!c2)return;
        c2.ver=v2;
        if(c2.mod===mod)c2.mod=0;
        saSet(c2)
      })
    }
  }).then(function(){
    ok=true;
    var c2=saConf();
    if(saEnded){
      saEnded=false;
      saMsg('ほかの端末で同期をやめたため、この端末の同期も終わりました。この端末の本棚はそのまま残ります。また同期するときは、「同期する」からはじめてください。',1);
      toast('ほかの端末で同期をやめたので、この端末の同期も終わりました。');
      return
    }
    if(saHold){saMsg('ほかの端末の本棚にそろえるか、確認を待っています。',1);return}
    // 途中で「同期をやめる」を押したときは、そちらのお知らせを残す
    if(c2)saMsg('最後に同期:'+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}));
  }).catch(function(e){if(saConf())saMsg('同期できませんでした('+(e&&e.message||e)+')。通信できるときに、また自動で試します。',1)})
  // 同期中に本棚を変えていたら、続けてもう一度(通信できなかったときは、1分ごとの同期に任せる)
  .then(function(){
    saBusy=false;
    var c3=saConf();
    if(ok&&c3&&c3.mod){clearTimeout(saT);saT=setTimeout(function(){syncRun(false)},3000)}
  });
}
// 「同期する」:合言葉が空なら新しく作って1台目としてはじめる。入っていれば、その合言葉の本棚とつなぐ
$('#saGo').onclick=function(){
  if(!syncReady())return;
  var btn=this,v=$('#saIn').value.trim();
  if(!v){
    var nc=newSa();btn.disabled=true;saMsg('はじめています…');
    saSet({code:nc,ver:0,mod:Date.now()});saUi();
    saDelOld();
    syncRun(false).then(function(){
      btn.disabled=false;
      var c=saConf();
      if(c&&c.ver){saMsg('同期をはじめました。合言葉は「合言葉を見る」でいつでも見られます。');saShow()}
    });
    return;
  }
  var code=normSa(v);if(!code){saMsg('合言葉は、英小文字と数字の10文字です(例: k7m2x9qa4h)。',1);return}
  btn.disabled=true;saMsg('つないでいます…');
  saGet(code).then(function(r){
    if(!r)throw new Error('nf');
    if(!Array.isArray(r.data.books))throw new Error('データが読めません');
    // つなぐときは、まずサーバーの本棚(本のIDもそのまま)にそろえ、この端末にしかない本・フォルダ・ゴミ箱を足してから預ける。
    // 本のIDをそろえておかないと、ほかの端末で「本が消える」と見えてしまう
    var mine=saData();
    saApplying=true;
    books=r.data.books;
    fdata=(r.data.folders&&typeof r.data.folders==='object')?r.data.folders:{};
    trash=Array.isArray(r.data.trash)?r.data.trash:[];
    save();
    $('#io').value=mine;$('#imp').click();$('#io').value='';$('#ioMsg').textContent='';saApplying=false;render();
    saDelOld(code);
    saSet({code:code,ver:r.ver,mod:Date.now()});$('#saIn').value='';saUi();
    return syncRun(false);
  }).then(function(){saMsg('同期しました。これからは本棚が自動でそろいます。')})
  .catch(function(e){
    saMsg(e&&e.message==='nf'?'この合言葉は見つかりません。打ち間違いがないか確かめてください。':'つなげませんでした('+(e&&e.message||e)+')。',1)
  })
  .then(function(){btn.disabled=false});
};
// やめた合言葉の本棚をサーバーから消す(keep:いまつないだ合言葉なら消さない)。同じ合言葉で同期していたほかの端末は、次の同期で終わる。
// 消せたら(もうなかったときも)覚えていた合言葉を忘れる。通信できなかったときは、次に開いたときにもう一度試す。
// 結果:'ok' 消した / 'old' サーバー(Worker)が古くて消せない / 'fail' 通信できない / '' 消すものがない
function saDelOld(keep){
  var o='';try{o=localStorage.getItem(SOLD)||''}catch(e){}
  var forget=function(){try{localStorage.removeItem(SOLD)}catch(e){}};
  if(!normSa(o))return Promise.resolve('');
  if(o===keep){forget();return Promise.resolve('')}
  return saId(o).then(function(id){return fetch(saUrl(id),{method:'DELETE'})}).then(function(res){
    if(res.ok||res.status===404){forget();return 'ok'}
    return res.status===405?'old':'fail';
  },function(){return 'fail'});
}
$('#saShow').onclick=saShow;
var saStopArm=false;
$('#saStop').onclick=function(){
  if(!saStopArm){saStopArm=true;this.textContent='もう一度押すと、すべての端末で同期をやめます';return}
  // サーバーの本棚を消すと、同じ合言葉で同期していたほかの端末も、次の同期で終わる
  var c=saConf();if(c)try{localStorage.setItem(SOLD,c.code)}catch(e){}
  saStopArm=false;this.textContent='同期をやめる';saSet(null);saHold=null;clearTimeout(saT);saUi();
  saMsg('同期をやめています…');
  // 同期の途中なら、終わってから消す(途中の預け入れで、消した本棚がまたできないように。10秒まで待つ)
  var waited=0;
  (function idle(){return saBusy&&waited++<100?new Promise(function(ok){setTimeout(ok,100)}).then(idle):Promise.resolve()})()
  .then(function(){return saDelOld()}).then(function(r){
    if(r==='old')saMsg('この端末の同期をやめました。サーバーが古いため、ほかの端末の同期は続いています(Cloudflare の Worker を入れ直すと、ほかの端末も止まるようになります)。',1);
    else if(r==='fail')saMsg('この端末の同期をやめました。通信できなかったため、ほかの端末の同期は、次にこの電子本棚を開いて通信できたときに終わります。',1);
    else saMsg('同期をやめました。この端末の本棚はそのまま残ります。ほかの端末も、次に開いたとき(開いていれば数分以内)に同期が終わります。');
  });
};
saUi();
// 前にやめた合言葉の本棚を消せていなければ、もう一度試す
if(!saConf())saDelOld();
// 開いたとき・画面に戻ったとき・1分ごと(画面が見えている間)に受け取る
if(saConf())syncRun(false).then(function(){saLive=true});else saLive=true;
document.addEventListener('visibilitychange',function(){if(!document.hidden)syncRun(false)});
setInterval(function(){if(!document.hidden)syncRun(false)},60000);
