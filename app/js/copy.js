// 本棚をコピー:6桁のコードで、ほかの端末に本棚を1回だけ写す(暗号化と圧縮もここ)
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

// 別の端末に本棚をコピー:データを端末の中で圧縮・暗号化し、Cloudflare Workers に10分だけ預ける。
// コードは数字6桁(100万通り。10分で消えるので、そのあいだに当てられることはまずない)。サーバーにはコードから作った番号(SHA-256)しか送らず、暗号の鍵もコードから作るので、サーバー側では中身を読めない
var SYNC_URL='https://square-voice-f9f1.setukhk.workers.dev';// Cloudflare Workers のアドレス(例: https://ebook-shelf-sync.xxxx.workers.dev)
// サーバーのアドレス(p:'/s/番号' など)
function srvUrl(p){return SYNC_URL.replace(/\/$/,'')+p}
function syncMsg(t,bad){note('#syncMsg',t,bad)}
// 数字6桁。かたよりが出ないよう、250以上の値は捨ててから10で割った余りを使う
function newCode(){
  var c='';
  while(c.length<6){
    var r=new Uint8Array(16);
    crypto.getRandomValues(r);
    for(var i=0;i<16&&c.length<6;i++)if(r[i]<250)c+=r[i]%10
  }
  return c
}
// 入力されたコードを整える(ハイフン・空白、全角数字を吸収)
function normCode(t){
  t=String(t||'').replace(/[０-９]/g,function(d){return String.fromCharCode(d.charCodeAt(0)-0xFEE0)}).replace(/\D/g,'');
  return /^\d{6}$/.test(t)?t:''
}
var TE=new TextEncoder();
function hex(b){
  return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')
}
function codeId(c){return crypto.subtle.digest('SHA-256',TE.encode('ebs-id:'+c)).then(hex)}
// コード・合言葉 c から暗号の鍵を作る(salt で、コピーと同期の鍵を分ける)
function pbKey(c,salt){
  return crypto.subtle.importKey('raw',TE.encode(c),'PBKDF2',false,['deriveKey']).then(function(k){
    return crypto.subtle.deriveKey({
      name:'PBKDF2',
      salt:TE.encode(salt),
      iterations:100000,
      hash:'SHA-256'
    },k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  })
}
function codeKey(c){return pbKey(c,'ebs-key')}
// 圧縮(使えるブラウザだけ)。1バイト目に 1=圧縮あり / 0=なし を入れる
function pack(u8){
  if(typeof CompressionStream==='undefined')return Promise.resolve([0,u8]);
  return new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function(b){return [1,new Uint8Array(b)]})
}
function unpack(flag,u8){
  if(!flag)return Promise.resolve(u8);
  return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function(b){return new Uint8Array(b)})
}
// 圧縮して暗号化する(key:鍵の Promise)。中身は [圧縮したか(1バイト)][iv(12バイト)][暗号文]
function seal(key,u8){
  var iv=crypto.getRandomValues(new Uint8Array(12));
  return Promise.all([key,pack(u8)]).then(function(r){
    return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},r[0],r[1][1]).then(function(ct){
      var out=new Uint8Array(13+ct.byteLength);out[0]=r[1][0];out.set(iv,1);out.set(new Uint8Array(ct),13);
      return out
    })
  })
}
// seal したものを元に戻す(buf:受け取ったデータ)
function unseal(key,buf){
  var u8=new Uint8Array(buf);
  return crypto.subtle.decrypt({name:'AES-GCM',iv:u8.slice(1,13)},key,u8.slice(13)).then(function(pt){return unpack(u8[0],new Uint8Array(pt))})
}
function syncReady(){
  if(!SYNC_URL){
    syncMsg('コピー用のサーバーがまだ設定されていません(README の「別の端末に本棚をコピー」を見てください)。',1);
    return false
  }
  if(!window.crypto||!crypto.subtle){syncMsg('このブラウザでは使えません。',1);return false}
  return true
}
$('#syncMake').onclick=function(){
  if(!syncReady())return;
  var btn=this,code=newCode();
  btn.disabled=true;syncMsg('コードを作っています…');
  var data=TE.encode(JSON.stringify({version:2,books:books,folders:fdata,trash:trash,gone:gone}));
  Promise.all([codeId(code),seal(codeKey(code),data)]).then(function(r){
    return fetch(srvUrl('/s/'+r[0]),{
      method:'PUT',
      headers:{'Content-Type':'application/octet-stream'},
      body:r[1]
    });
  }).then(function(res){
    if(!res.ok)throw new Error(res.status===413?'本棚が大きすぎます':'サーバーの応答 '+res.status);
    var till=new Date(Date.now()+6e5).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'});
    showCode('コピー用のコード',code,'コピー先の端末で、このコードを入れて「読み込む」を押してください。'+till+'まで有効です。');
    syncMsg('コード '+code+' を発行しました('+till+'まで有効)。');
  }).catch(function(e){syncMsg('コードを発行できませんでした('+(e&&e.message||e)+')。通信できるか確かめて、もう一度試してください。',1)})
  .then(function(){btn.disabled=false});
};
// コード・合言葉を画面の真ん中のウィンドウに出す
function showCode(t,code,msg){
  $('#cd_t').textContent=t;var c=$('#cd_code');c.textContent=code;c.classList.toggle('long',code.length>6);
  $('#cd_msg').textContent=msg;$('#cd_cp').textContent='コピー';$('#cd').showModal();
}
$('#cd_x').onclick=function(){$('#cd').close()};
$('#cd_cp').onclick=function(){copyBtn(this,$('#cd_code').textContent)};
// 読み込む:この端末の本棚を、コピー元の本棚とまったく同じにする(本・フォルダ・ゴミ箱を置き換える。「元に戻す」で戻せる)
// 本棚に本があるときは2回押しで実行
var getArm=false;
$('#syncIn').addEventListener('input',function(){if(getArm){getArm=false;$('#syncGet').textContent='読み込む'}});
$('#syncGet').onclick=function(){
  if(!syncReady())return;
  var code=normCode($('#syncIn').value);if(!code){syncMsg('6桁の数字のコードを入力してください(例: 123456)。',1);return}
  if((books.length||Object.keys(fdata).length)&&!getArm){
    getArm=true;
    this.textContent='もう一度押すと置き換え';
    syncMsg('この端末の今の本棚は、コピー元の本棚に置き換わります。',1);
    return
  }
  getArm=false;this.textContent='読み込む';
  var btn=this;btn.disabled=true;syncMsg('読み込んでいます…');
  codeId(code).then(function(id){return fetch(srvUrl('/s/'+id),{cache:'no-store'})}).then(function(res){
    if(res.status===404)throw new Error('nf');if(!res.ok)throw new Error('サーバーの応答 '+res.status);
    return Promise.all([res.arrayBuffer(),codeKey(code)]);
  }).then(function(r){return unseal(r[1],r[0])}).then(function(pt){
    // 本・フォルダ・ゴミ箱を、コピー元とまったく同じにする
    var d=JSON.parse(new TextDecoder().decode(pt)),bs=Array.isArray(d)?d:d&&d.books;
    if(!Array.isArray(bs))throw new Error('データの形が違います');
    var u=snap();
    books=bs.filter(function(b){return b&&typeof b.title==='string'&&b.id});
    books.forEach(function(b){if(!Array.isArray(b.fids))b.fids=[]});
    fdata=(d.folders&&typeof d.folders==='object'&&!Array.isArray(d.folders))?d.folders:{};
    trash=Array.isArray(d.trash)?d.trash:[];
    if(d.gone)gone=normGone(d.gone);
    folder='';sel={};selF={};
    save();render();toast('本棚をコピー元と同じにしました。',u);
    syncMsg('読み込みました。本棚をコピー元と同じにしました('+books.length+'冊)。');
    $('#syncIn').value='';
  }).catch(function(e){
    syncMsg(e&&e.message==='nf'?'コードが見つかりません。打ち間違いか、10分を過ぎて消えた可能性があります。コピー元でもう一度発行してください。':'読み込めませんでした('+(e&&e.message||'コードが違う可能性があります')+')。',1)
  })
  .then(function(){btn.disabled=false});
};
