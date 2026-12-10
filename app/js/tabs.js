// タブのカスタマイズ:自分のタブ(条件で本を集める)・タブを隠す・消す・名前を変える・最初に開くタブ
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)
// 設定は端末ごとに ebookshelf:tabcfg に保存(タブの並び ebookshelf:tabs と同じく、同期・コピーはしない)。
// {custom:[{id,name,type,v}], hide:[タブのID], del:[消した、もとからあるタブのID], names:{タブのID:名前}, start:最初に開くタブのID}
// もとからあるタブ(「すべて」以外)を消しても、ボタンは隠して残す(menus.js がボタンを使うため)。「自分のタブを作る」の中身から戻せる
// 自分のタブのボタンのIDは 'tc_'+id。表示中の view は 'c:'+id(フォルダのタブだけは「すべて」の中でそのフォルダを開く)
var TCKEY='ebookshelf:tabcfg';
// もとからあるタブの名前
var TBASE={tabAll:'すべて',tabFav:'★ お気に入り',tabUnf:'フォルダなし',tabTrash:'ゴミ箱'};
// 自分のタブの中身
var CTYPES={unread:'未読了の本',done:'読了済みの本',store:'サービス',folder:'フォルダ',author:'著者',kind:'種類',recent:'最近追加した本'};
// 「最近追加した本」の日数
var RDAYS=[[7,'7日'],[30,'30日'],[90,'90日'],[365,'1年']];
function rdayName(v){var r=RDAYS.filter(function(x){return x[0]===+v})[0];return r?r[1]:v+'日'}
var tcfg=(function(){
  var c=null;
  try{c=JSON.parse(localStorage.getItem(TCKEY)||'null')}catch(e){}
  c=c&&typeof c==='object'?c:{};
  return {
    custom:Array.isArray(c.custom)?c.custom.filter(function(x){return x&&typeof x.id==='string'&&typeof x.name==='string'&&CTYPES[x.type]}):[],
    // 「すべて」は隠せない
    hide:Array.isArray(c.hide)?c.hide.filter(function(x){return typeof x==='string'&&x!=='tabAll'}):[],
    // 「すべて」は消せない
    del:Array.isArray(c.del)?c.del.filter(function(x){return TBASE[x]&&x!=='tabAll'}):[],
    names:c.names&&typeof c.names==='object'?c.names:{},
    start:typeof c.start==='string'?c.start:'tabAll'
  }
})();
// 消した、もとからあるタブか
function tabGone(tid){return tcfg.del.indexOf(tid)>-1}
function tcSave(){try{localStorage.setItem(TCKEY,JSON.stringify(tcfg))}catch(e){}}
function ctab(tid){return tcfg.custom.filter(function(x){return 'tc_'+x.id===tid})[0]||null}
// タブに出す名前(自分で付けた名前があればそれ)
function tabName(tid){
  var n=tcfg.names[tid];
  if(typeof n==='string'&&n.trim())return n.trim().slice(0,30);
  var c=ctab(tid);
  return c?c.name:(TBASE[tid]||'')
}
// 自分のタブの中身の説明(設定欄に出す)
function ctabDesc(c){
  if(c.type==='store')return 'サービス:'+(NAMES[c.v]||c.v);
  if(c.type==='folder')return 'フォルダ:'+(fdata[c.v]?fpath(c.v):'(なくなったフォルダ)');
  if(c.type==='author')return '著者:'+c.v;
  if(c.type==='kind')return '種類:'+c.v;
  if(c.type==='recent')return 'ここ'+rdayName(c.v)+'に追加した本';
  return CTYPES[c.type]
}
// 自分のタブ(フォルダ以外)に出す本か
function ctabHit(c,b){
  if(c.type==='unread')return !b.done;
  if(c.type==='done')return !!b.done;
  if(c.type==='store')return b.store===c.v;
  if(c.type==='author')return !!c.v&&(b.author||'').toLowerCase().indexOf(String(c.v).toLowerCase())>-1;
  if(c.type==='kind')return bookKind(b)===c.v;
  if(c.type==='recent')return (+b.added||0)>=Date.now()-(+c.v||30)*864e5;
  return false
}
// 取り込みでシリーズごとにまとめたフォルダ(中の本に、まとめた印 grp がある)。{フォルダのID:1}
function seriesFolders(){
  var r={};
  books.forEach(function(b){if(b.grp)b.fids.forEach(function(i){if(fdata[i])r[i]=1})});
  return r
}
// フォルダのタブで開いているフォルダか(そのフォルダか、その中のフォルダを開いているとき)
function inCtabFolder(c){
  if(view!=='all'||!folder||!fdata[c.v])return false;
  for(var x=folder,n=0;x&&n<50;n++){if(x===c.v)return true;x=fdata[x]?fdata[x].parent:''}
  return false
}
// 自分のタブを押したとき
function openCtab(c){
  sel={};selF={};selMode=false;
  if(c.type==='folder'){view='all';folder=fdata[c.v]?c.v:''}
  else{view='c:'+c.id;folder=''}
  render()
}
function mkCtab(c){
  var b=el('button','tab');
  b.type='button';b.id='tc_'+c.id;
  b.setAttribute('role','tab');b.setAttribute('aria-controls','view');b.setAttribute('aria-selected','false');
  b.onclick=function(){openCtab(c)};
  return b
}
// 自分のタブのボタンを、タブの並びに足す(並びは menus.js が保存した順に直す)
tcfg.custom.forEach(function(c){document.querySelector('.tabs').appendChild(mkCtab(c))});
// 最初に開くタブ(隠したタブは除く)
(function(){
  var s=tcfg.start;if(!s||s==='tabAll'||tcfg.hide.indexOf(s)>-1||tabGone(s))return;
  var c=ctab(s);
  if(c){if(c.type==='folder'){if(fdata[c.v]){view='all';folder=c.v}}else view='c:'+c.id}
  else if(s==='tabFav')view='fav';
  else if(s==='tabUnf')view='unfiled';
  else if(s==='tabTrash')view='trash';
})();
// タブの名前・数・選ばれているか・隠すかを直す(render から呼ぶ)
function tabsUi(){
  var fc=tcfg.custom.filter(function(c){return c.type==='folder'&&inCtabFolder(c)})[0];
  var cnt={
    tabAll:fkids('').length+books.filter(function(b){return !b.fids.length}).length,
    tabUnf:books.filter(function(b){return !b.fids.length}).length,
    tabFav:books.filter(function(b){return b.fav}).length+Object.keys(fdata).filter(function(i){return fdata[i].fav}).length,
    tabTrash:trash.length
  };
  var on={tabAll:view==='all'&&!fc,tabUnf:view==='unfiled',tabFav:view==='fav',tabTrash:view==='trash'};
  tcfg.custom.forEach(function(c){
    var t='tc_'+c.id;
    // フォルダのタブは「すべて」と同じく、開いたときに並ぶ数(中のフォルダ+本)
    cnt[t]=c.type==='folder'?(fdata[c.v]?fkids(c.v).length+books.filter(function(b){return inFolder(b,c.v)}).length:0):books.filter(function(b){return ctabHit(c,b)}).length;
    on[t]=c.type==='folder'?fc===c:view==='c:'+c.id;
  });
  [].forEach.call(document.querySelectorAll('.tabs .tab'),function(b){
    b.textContent=tabName(b.id)+' '+(cnt[b.id]||0);
    b.setAttribute('aria-selected',String(!!on[b.id]));
    b.hidden=(tcfg.hide.indexOf(b.id)>-1||tabGone(b.id))&&!on[b.id];
  });
}

// ===== タブの設定欄(タブの下に出す。モーダルにはしない) =====
function tsOpen(open){
  $('#tabset').hidden=!open;$('#tabCfg').setAttribute('aria-expanded',String(open));
  if(open){drawTabset();$('#ts_t').focus({preventScroll:true})}
}
$('#tabCfg').onclick=function(){tsOpen($('#tabset').hidden)};
$('#ts_x').onclick=function(){tsOpen(false);$('#tabCfg').focus()};
function drawTabset(){
  var ul=$('#ts_list');ul.replaceChildren();
  [].forEach.call(document.querySelectorAll('.tabs .tab'),function(b){
    if(tabGone(b.id))return;
    var tid=b.id,c=ctab(tid),nm=tabName(tid),li=el('li','tsrow');
    // 表示する
    var sw=el('label','chk tsshow'),sc=document.createElement('input');sc.type='checkbox';
    sc.checked=tcfg.hide.indexOf(tid)<0;sc.disabled=tid==='tabAll';
    sc.setAttribute('aria-label','「'+nm+'」タブを表示する');
    sc.onchange=function(){
      tcfg.hide=tcfg.hide.filter(function(x){return x!==tid});
      if(!sc.checked){
        tcfg.hide.push(tid);
        if(tcfg.start===tid)tcfg.start='tabAll';
        // 開いているタブを隠したら「すべて」に戻る
        if(b.getAttribute('aria-selected')==='true'){view='all';folder=''}
      }
      tcSave();render();drawTabset();
      var n=$('#ts_list').querySelector('[data-t="'+tid+'"] .tsshow input');if(n)n.focus();
    };
    sw.appendChild(sc);sw.appendChild(document.createTextNode(' 表示'));
    li.dataset.t=tid;li.appendChild(sw);
    // 名前(空にすると、もとの名前)
    var nw=el('div','tsname'),ni=document.createElement('input');ni.type='text';ni.maxLength=30;
    ni.value=nm;ni.placeholder=c?c.name:TBASE[tid];
    ni.setAttribute('aria-label','「'+nm+'」タブの名前');
    ni.onchange=function(){
      var v=ni.value.trim().slice(0,30);
      if(c){if(v){c.name=v;delete tcfg.names[tid]}}
      else if(!v||v===TBASE[tid])delete tcfg.names[tid];else tcfg.names[tid]=v;
      tcSave();render();ni.value=tabName(tid)
    };
    ni.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();ni.blur()}};
    nw.appendChild(ni);
    if(c)nw.appendChild(el('small','',ctabDesc(c)));
    li.appendChild(nw);
    // 最初に開く
    var st=el('label','chk tsstart'),sr=document.createElement('input');sr.type='radio';sr.name='ts_start';
    sr.checked=(tcfg.start||'tabAll')===tid;sr.disabled=tcfg.hide.indexOf(tid)>-1;
    sr.setAttribute('aria-label','「'+nm+'」を最初に開く');
    sr.onchange=function(){if(sr.checked){tcfg.start=tid;tcSave();toast('本棚を開いたとき、「'+tabName(tid)+'」タブを最初に出します。')}};
    st.appendChild(sr);st.appendChild(document.createTextNode(' 最初に開く'));
    li.appendChild(st);
    // 「すべて」以外のタブは消せる(お知らせの「元に戻す」で戻せる。もとからあるタブは「自分のタブを作る」からも戻せる)
    if(tid!=='tabAll'){
      var db=el('button','unh danger','タブを消す');db.type='button';
      db.setAttribute('aria-label','「'+nm+'」タブを消す');
      db.onclick=function(){
        var old=JSON.stringify(tcfg),nx=b.nextElementSibling?b.nextElementSibling.id:'';
        if(c)tcfg.custom.splice(tcfg.custom.indexOf(c),1);else tcfg.del.push(tid);
        tcfg.hide=tcfg.hide.filter(function(x){return x!==tid});
        if(tcfg.start===tid)tcfg.start='tabAll';
        if(b.getAttribute('aria-selected')==='true'){view='all';folder=''}
        if(c)b.remove();
        tcSave();render();drawTabset();
        toast('「'+nm+'」タブを消しました。'+(c?'':'「自分のタブを作る」から戻せます。'),function(){
          tcfg=JSON.parse(old);
          // 自分のタブは、消す前の場所に戻す
          if(c){var bar=document.querySelector('.tabs'),ne=nx&&document.getElementById(nx);bar.insertBefore(mkCtab(c),ne&&ne.parentNode===bar?ne:null)}
          tcSave();render();if(!$('#tabset').hidden)drawTabset()
        })
      };
      li.appendChild(db)
    }
    ul.appendChild(li)
  });
  // 消した、もとからあるタブは、中身の選択肢の最後に「戻す」で出す
  var ks=$('#ts_kind'),kv=ks.value;
  [].slice.call(ks.options).forEach(function(o){if(o.value.indexOf('b:')===0)o.remove()});
  tcfg.del.forEach(function(t){addOpt(ks,'b:'+t,TBASE[t]+'(消したタブを戻す)')});
  ks.value=kv;if(!ks.value)ks.value='unread';
  tsKind()
}
// 新しいタブ:中身に合わせて、選ぶ欄(サービス・フォルダ)か入力欄(著者)を出す
function tsKind(){
  var k=$('#ts_kind').value,vs=$('#ts_vs'),vi=$('#ts_vi'),lb=$('#ts_vl'),vw=$('#ts_vw');
  vs.replaceChildren();
  vw.hidden=['store','folder','author','kind','recent'].indexOf(k)<0;
  $('#ts_add').textContent=k.indexOf('b:')===0?'タブを戻す':'タブを作る';
  vs.hidden=k==='author';vi.hidden=k!=='author';
  if(k==='store'){
    usedStores().forEach(function(s){addOpt(vs,s,NAMES[s]||s)});
    if(!vs.options.length)Object.keys(NAMES).forEach(function(s){addOpt(vs,s,NAMES[s])});
    lb.textContent='サービス';lb.htmlFor='ts_vs'
  }else if(k==='folder'){
    Object.keys(fdata).map(function(i){return [i,fpath(i)]}).sort(function(a,b){return a[1].localeCompare(b[1],'ja')}).forEach(function(p){addOpt(vs,p[0],p[1])});
    lb.textContent='フォルダ';lb.htmlFor='ts_vs'
  }else if(k==='author'){
    lb.textContent='著者(名前の一部でもよい)';lb.htmlFor='ts_vi'
  }else if(k==='kind'){
    KINDS.forEach(function(x){addOpt(vs,x,x)});
    lb.textContent='種類(本の ✎ や「選択」→「まとめて編集」で付ける)';lb.htmlFor='ts_vs'
  }else if(k==='recent'){
    RDAYS.forEach(function(x){addOpt(vs,x[0],'ここ'+x[1])});vs.value='30';
    lb.textContent='期間';lb.htmlFor='ts_vs'
  }
  $('#ts_err').textContent=''
}
$('#ts_kind').onchange=tsKind;
$('#ts_add').onclick=function(){
  var k=$('#ts_kind').value,v='',err=$('#ts_err');
  // 消した、もとからあるタブを戻す(名前を入れたら、その名前にする)
  if(k.indexOf('b:')===0){
    var t=k.slice(2),bn=$('#ts_name').value.trim().slice(0,30);
    tcfg.del=tcfg.del.filter(function(x){return x!==t});
    if(bn&&bn!==TBASE[t])tcfg.names[t]=bn;
    tcSave();$('#ts_name').value='';err.textContent='';
    $('#'+t).click();drawTabset();
    toast('「'+tabName(t)+'」タブを戻しました。');
    return
  }
  if(k==='store'||k==='folder'||k==='kind'||k==='recent'){v=$('#ts_vs').value;if(!v){err.textContent=k==='folder'?'フォルダがまだありません。先にフォルダを作ってください。':'サービスを選んでください。';return}}
  if(k==='author'){v=$('#ts_vi').value.trim();if(!v){err.textContent='著者の名前を入れてください。';$('#ts_vi').focus();return}}
  var nm=$('#ts_name').value.trim().slice(0,30);
  if(!nm)nm=k==='store'?NAMES[v]:k==='folder'?fdata[v].name:k==='author'||k==='kind'?v:k==='recent'?'最近追加('+rdayName(v)+')':k==='unread'?'未読了':'読了済み';
  var c={id:uid(),name:nm.slice(0,30),type:k,v:v};
  tcfg.custom.push(c);tcSave();
  document.querySelector('.tabs').appendChild(mkCtab(c));
  $('#ts_name').value='';$('#ts_vi').value='';err.textContent='';
  openCtab(c);drawTabset();
  toast('「'+c.name+'」タブを作りました。タブをドラッグすると、並びを変えられます。')
};
