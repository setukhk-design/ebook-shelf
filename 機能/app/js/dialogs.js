// 編集画面など:フォルダ・紙書籍・本の編集、選んだものをまとめて編集・ゴミ箱に入れる、本の手動追加、表紙画像
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

var fd=$('#fd'),fdId='',fdRm=false;
// 紙書籍の追加:サービスは「紙書籍」(リンクなし)。開いているフォルダの中に入れ、ブックマークタブならブックマークする
var pd=$('#pd'),pdFolder='',pdFav=false;
function openPd(fid,fav){
  pdFolder=fdata[fid]?fid:'';pdFav=!!fav;
  $('#p_t').value='';$('#p_a').value='';$('#p_i').value='';$('#p_done').checked=false;$('#p_err').textContent='';
  $('#p_where').textContent=pdFolder?'フォルダ「'+fdata[pdFolder].name+'」に入れます。':(pdFav?'ブックマークします。':'');
  pd.showModal();$('#p_t').focus();
}
$('#p_x').onclick=function(){pd.close()};
$('#p_ok').onclick=function(){
  var t=$('#p_t').value.trim();if(!t){$('#p_err').textContent='タイトルを入力してください。';return}
  var b={
    id:uid(),
    title:t.slice(0,200),
    author:$('#p_a').value.trim().slice(0,200),
    store:'paper',
    manual:true,
    asin:'',
    url:'',
    img:'',
    fids:pdFolder?[pdFolder]:[],
    added:Date.now()
  };
  if($('#p_done').checked)b.done=true;if(pdFav)b.fav=true;
  function fin(img){b.img=img||'';books.push(b);save();pd.close();render();toast('紙書籍「'+b.title+'」を追加しました。')}
  var f=$('#p_i').files[0];if(f)fit(f,fin);else fin('');
};
function openFd(id,parent,fav){
  fdId=id||'';fdRm=false;
  // ブックマーク:作るときは、ブックマークタブで作ったらはじめから入れておく
  $('#f_fav').checked=id?!!fdata[id].fav:!!fav;
  $('#fd_title').textContent=id?'フォルダの編集':'空のフォルダを作成';
  $('#f_n').value=id?fdata[id].name:'';
  var sl=$('#f_p');sl.replaceChildren();addOpt(sl,'','(なし:一番上)');
  var ex=id?descendants(id):{};if(id)ex[id]=1;
  allFolders().forEach(function(p){if(!ex[p[0]])addOpt(sl,p[0],fpath(p[0]))});
  sl.value=id?(fdata[id].parent||''):(parent||'');
  $('#f_i').value='';$('#f_err').textContent='';$('#f_rm').hidden=!(id&&fdata[id].img);
  $('#f_del').hidden=!id;
  fd.showModal();
}
// フォルダをゴミ箱に入れる:1回押すと、中のフォルダ・本ごとゴミ箱へ(お知らせの「元に戻す」で戻せる)
$('#f_del').onclick=function(){
  if(!fdId||!fdata[fdId])return;
  var u=snap(),nm=fdata[fdId].name,sub=descendants(fdId),p=trashFolder(fdId),tx=trash[trash.length-1];
  if(folder===fdId||sub[folder])folder=p;
  fd.close();save();render();toast('フォルダ「'+nm+'」を中の本'+tx.bks.length+'冊と一緒にゴミ箱に移しました。',u);
};
$('#fedit').onclick=function(){openFd(folder)};
$('#f_x').onclick=function(){fd.close()};
$('#f_rm').onclick=function(){fdRm=true;this.hidden=true};
$('#f_ok').onclick=function(){
  var nv=$('#f_n').value.trim();if(!nv){$('#f_err').textContent='フォルダ名を入力してください。';return}
  var f=$('#f_i').files[0],par=$('#f_p').value;
  function fin(img){
    var fv=$('#f_fav').checked;
    if(!fdId){var nid=mkFolder(nv,par,img||'');if(fv)fdata[nid].fav=true}
    else{
      var d=fdata[fdId];
      d.name=nv;
      if(fv)d.fav=true;else delete d.fav;
      d.parent=par;
      if(img)d.img=img;
      else if(fdRm)d.img=''
    }
    save();fd.close();render();
  }
  if(f)fit(f,fin);else fin('');
};
$('#selBtn').onclick=function(){selMode=!selMode;sel={};selF={};selT={};render()};
function selIds(){return Object.keys(sel)}
$('#sAll').onclick=function(){
  if(view==='trash'){curTrash.forEach(function(k){selT[k]=1});render();return}
  curItems.forEach(function(i){sel[i]=1});
  curTiles.forEach(function(i){selF[i]=1});
  render()
};
$('#sNone').onclick=function(){sel={};selF={};selT={};render()};
// ゴミ箱タブ:選んだもの(selT)
function selTrash(){return trash.filter(function(x){return selT[trKey(x)]})}
// 選んだものをまとめて本棚に戻す(古く捨てたものから順に戻す。フォルダと本の両方を選んでいても、それぞれ戻す)
$('#sBack').onclick=function(){
  var xs=selTrash().sort(function(a,b){return (a.at||0)-(b.at||0)});if(!xs.length)return;
  var u=snap(),ok=0;
  xs.forEach(function(x){if(trash.indexOf(x)>-1&&restoreTrash(x))ok++});
  selT={};
  if(!trash.length)selMode=false;
  save();render();
  toast(ok+'件を本棚に戻しました。'+(xs.length>ok?'('+(xs.length-ok)+'件は本棚にもうあるので、ゴミ箱から消しました)':''),u)
};
// 選んだものをまとめて完全に削除(2回押し)
$('#sPurge').onclick=function(){
  var xs=selTrash();if(!xs.length)return;
  if(!sPurgeOn){sPurgeArm(true);return}
  var u=snap();
  xs.forEach(forgetTrash);
  trash=trash.filter(function(y){return xs.indexOf(y)<0});
  selT={};
  if(!trash.length)selMode=false;
  save();render();
  toast(xs.length+'件を完全に削除しました。',u)
};
function selFIds(){return Object.keys(selF).filter(function(i){return fdata[i]})}
// 選んだ本・フォルダをゴミ箱へ(フォルダは中のフォルダ・本ごと)
$('#sDel').onclick=function(){
  var n=selIds().length,fs=selFIds();if(!n&&!fs.length)return;
  var u=snap(),nb0=books.length,nf0=Object.keys(fdata).length;
  // 消える本(選んだ本と、選んだフォルダの中の本)
  var out={};Object.keys(sel).forEach(function(i){out[i]=1});
  fs.forEach(function(id){
    var t=descendants(id);
    t[id]=1;
    books.forEach(function(b){if(b.fids.some(function(i){return t[i]}))out[b.id]=1})
  });
  // 中の本が1冊以上あって、それが全部消えるフォルダも一緒に消す(空のフォルダが残らないように)。一番上のものだけ選ぶ
  var cand={};Object.keys(fdata).forEach(function(id){
    var t=descendants(id);t[id]=1;var inb=books.filter(function(b){return b.fids.some(function(i){return t[i]})});
    if(fs.indexOf(id)>-1||(inb.length&&inb.every(function(b){return out[b.id]})))cand[id]=1;
  });
  var tops=Object.keys(cand).filter(function(id){var p=fdata[id].parent;return !(p&&cand[p])});
  // 消す前に、どの本がどのフォルダに入っていたかを覚えておく(先にほかのフォルダと一緒にゴミ箱へ入った本も、元に戻すとき入れ直せるように)
  var pre={};
  tops.forEach(function(id){
    var t=descendants(id);
    t[id]=1;
    pre[id]=books.filter(function(b){return b.fids.some(function(i){return t[i]})}).map(function(b){return [b.id,b.fids.filter(function(i){return t[i]})]})
  });
  var fp=folder;tops.forEach(function(id){
    if(!fdata[id])return;var p=trashFolder(id),tx=trash[trash.length-1];if(fp&&!fdata[fp])fp=p;
    if(tx&&tx.t==='f'&&tx.id===id){var inb={};tx.bks.forEach(function(b){inb[b.id]=1});
      pre[id].forEach(function(x){
        if(!inb[x[0]]){
          tx.keep[x[0]]=x[1];
          if(tx.members.indexOf(x[0])<0)tx.members.push(x[0])
        }
      })}
  });
  if(folder&&!fdata[folder])folder=fdata[fp]?fp:'';
  trashBooks(Object.keys(sel));sel={};selF={};
  // 本棚が空になったら選択モードを終える(そのままだと、次に本を入れたとき編集ボタンが出ない)
  if(!books.length&&!Object.keys(fdata).length)selMode=false;
  var nf=nf0-Object.keys(fdata).length;
  save();render();toast((nf?nf+'フォルダと':'')+(nb0-books.length)+'冊をゴミ箱に入れました。',u);
};
var bd=$('#bd');
$('#sEdit').onclick=function(){
  var nB=selIds().length,nF=selFIds().length;if(!nB&&!nF)return;
  $('#b_books').hidden=!nB;$('#b_folders').hidden=!nF;
  if(nB){
    var sl=$('#b_s');sl.replaceChildren();addOpt(sl,'','変更しない');
    storeOpts(sl);sl.value='';
    // サービスは、変えられる本(canStore)を選んでいるときだけ出し、その本だけ変える
    var nc=selIds().filter(function(id){var b=bookOf(id);return b&&canStore(b)}).length;
    $('#b_sw').hidden=!nc;
    $('#b_sl').textContent=nc<nB?'サービス(「追加」で入れた'+nc+'冊だけ変わります)':'サービス';
    var bk=$('#b_k');bk.replaceChildren();addOpt(bk,'~','変更しない');kindOpts(bk);bk.value='~';
    var bf=$('#b_f');bf.replaceChildren();addOpt(bf,'','変更しない');
    allFolders().forEach(function(p){addOpt(bf,p[0],fpath(p[0]))});bf.value='';
    var br=$('#b_rm');br.replaceChildren();addOpt(br,'','外さない');addOpt(br,'all','すべてのフォルダから外す');
    var inF=!!curParent();
    if(inF)addOpt(br,'this','このフォルダから外す('+fpath(folder)+')');br.value='';
    $('#b_nfl').textContent='新しいフォルダを作って追加(任意)'+(inF?'・開いているフォルダの中に作成します':'');
    $('#b_nf').value='';$('#b_a').value='';
  }
  if(nF){
    var ex={};selFIds().forEach(function(i){ex[i]=1;Object.keys(descendants(i)).forEach(function(k){ex[k]=1})});
    var bp=$('#b_fp');bp.replaceChildren();addOpt(bp,'~','変更しない');addOpt(bp,'','(なし:一番上)');
    allFolders().forEach(function(p){if(!ex[p[0]])addOpt(bp,p[0],fpath(p[0]))});bp.value='~';
  }
  $('#b_err').textContent='';
  $('#b_n').textContent=(nB?nB+'冊':'')+(nB&&nF?'と':'')+(nF?nF+'フォルダ':'')+'をまとめて編集します。';
  $('#sEdit').setAttribute('aria-pressed','true');bd.showModal();
};
bd.addEventListener('close',function(){$('#sEdit').setAttribute('aria-pressed','false')});
$('#b_x').onclick=function(){bd.close()};
$('#b_ok').onclick=function(){
  var nB=selIds().length,nF=selFIds().length;
  var f=$('#b_f').value,
    nf=$('#b_nf').value.trim(),
    rm=$('#b_rm').value,
    sv=$('#b_sw').hidden?'':$('#b_s').value,
    au=$('#b_a').value.trim(),
    kd=$('#b_k').value,
    fp=$('#b_fp').value;
  var bookChg=nB&&(f||nf||rm||sv||au||kd!=='~'),folChg=nF&&fp!=='~';
  if(!bookChg&&!folChg){$('#b_err').textContent='変更する項目を入力してください。';return}
  if(bookChg){
    var nid=nf?folderIn(nf,curParent()):'';
    books.forEach(function(b){
      if(!sel[b.id])return;
      if(rm==='all')b.fids=[];else if(rm==='this')b.fids=b.fids.filter(function(x){return x!==folder});
      [f,nid].forEach(function(id){if(id&&b.fids.indexOf(id)<0)b.fids.push(id)});
      if(sv&&canStore(b)){b.store=sv;b.manual=true}
      if(au)b.author=au;
      if(kd!=='~'){if(kd)b.kind=kd;else delete b.kind}
    });
  }
  if(folChg)selFIds().forEach(function(id){fdata[id].parent=fp});
  sel={};selF={};bd.close();save();render();
};

$('#e_l').oninput=function(){
  $('#e_note').hidden=!!this.value.trim()||$('#e_s').value==='paper';
  $('#e_appw').hidden=MOBILE||!asinOf(this.value)
};
var ed=$('#ed');
function openEd(b){
  editId=b.id;
  $('#e_t').value=b.title;$('#e_a').value=b.author||'';$('#e_l').value=b.asin||b.url||'';
  $('#e_app').checked=!!b.app;
  $('#e_appw').hidden=MOBILE||!b.asin;
  $('#e_done').checked=!!b.done;
  $('#e_fav').checked=!!b.fav;
  var fl=$('#e_fl');fl.replaceChildren();var af=allFolders();
  if(!af.length){var np=el('p','a','フォルダはまだありません。');np.style.padding='8px 10px';fl.appendChild(np)}
  af.forEach(function(p){
    var lb=el('label','cr'),
      cb=document.createElement('input');
    cb.type='checkbox';
    cb.value=p[0];
    cb.checked=inFolder(b,p[0]);
    lb.style.paddingLeft=(10+p[1]*16)+'px';
    lb.appendChild(cb);
    lb.appendChild(el('span','',fdata[p[0]].name));
    fl.appendChild(lb)
  });
  $('#e_nf').value='';
  var cp=curParent(),inCur=!!cp&&inFolder(b,cp),rf=$('#e_rf');
  rf.hidden=!b.fids.length;rf.dataset.fid=inCur?cp:'';
  rf.textContent=inCur?'このフォルダから外へ':(b.fids.length>1?'すべてのフォルダから外へ':'フォルダから外へ');
  $('#e_err').textContent='';$('#e_note').hidden=!!(b.asin||b.url)||b.store==='paper';
  var sl=$('#e_s');sl.replaceChildren();storeOpts(sl);sl.value=b.store||storeOf(b);origStore=sl.value;
  // 取り込んだ本は、サービスを選ぶ欄を出さず、リンクから決めたサービス名だけを出す
  var cs=canStore(b);sl.hidden=!cs;$('#e_sv').hidden=cs;$('#e_sv').textContent=(NAMES[b.store]||'')+(b.store==='paper'?'':'(リンクから自動で判断)');
  // 取り込んだ本・紙書籍は、リンクを変えられないので欄を出さない
  $('#e_lw').hidden=lockLink(b);
  var kl=$('#e_k');kl.replaceChildren();kindOpts(kl,b);kl.value=KINDS.indexOf(b.kind)>-1?b.kind:'';
  $('#e_i').value='';rmImg=false;$('#e_rm').hidden=!b.img;ed.showModal();
}
function collectFids(){
  var ids=[];$('#e_fl').querySelectorAll('input:checked').forEach(function(c){ids.push(c.value)});
  var nf=$('#e_nf').value.trim();if(nf){var id=folderIn(nf,'');if(ids.indexOf(id)<0)ids.push(id)}
  return ids;
}
$('#e_x').onclick=function(){ed.close()};
$('#e_rf').onclick=function(){
  var b=bookOf(editId);if(!b)return;
  var fid=this.dataset.fid;
  b.fids=fid?b.fids.filter(function(x){return x!==fid}):[];
  save();ed.close();render();
};
$('#e_rm').onclick=function(){rmImg=true;this.hidden=true};
$('#e_del').onclick=function(){
  var u=snap(),dt=(bookOf(editId)||{}).title||'';
  trashBooks([editId]);save();ed.close();render();toast('「'+dt+'」をゴミ箱に入れました。',u);
};
$('#e_ok').onclick=function(){
  var b=bookOf(editId);if(!b)return;
  var t=$('#e_t').value.trim(),raw=$('#e_l').value.trim(),er=$('#e_err');
  if(!t){er.textContent='タイトルを入力してください。';return}
  var a=asinOf(raw),u='',lk=lockLink(b);
  if(lk){a=b.asin||'';u=b.url||''}
  else if(!a&&raw){if(!/^https?:\/\//i.test(raw)){er.textContent='ASIN(10桁)か、https:// から始まるURLを入力してください。';return}u=raw}
  b.title=t;
  b.author=$('#e_a').value.trim();
  b.fids=collectFids();
  b.asin=a;
  b.url=u;
  if(a&&$('#e_app').checked)b.app=true;
  else delete b.app;
  if($('#e_done').checked)b.done=true;
  else delete b.done;
  if($('#e_fav').checked)b.fav=true;
  else delete b.fav;
  if($('#e_k').value)b.kind=$('#e_k').value;
  else delete b.kind;
  var sv=$('#e_s').value;
  if(!$('#e_s').hidden&&sv!==origStore){b.store=sv;b.manual=true}else if(!b.manual)b.store=storeOf(b);
  function fin(){save();ed.close();render()}
  var f=$('#e_i').files[0];
  if(f)fit(f,function(d){if(d)b.img=d;fin()});else{if(rmImg)b.img='';fin()}
};

function fit(file,cb){
  var r=new FileReader();
  r.onload=function(){var i=new Image();i.onload=function(){
    var w=240,h=Math.round(i.height*w/i.width),c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(i,0,0,w,h);cb(c.toDataURL('image/jpeg',.8));
  };i.onerror=function(){cb('')};i.src=r.result};
  r.onerror=function(){cb('')};r.readAsDataURL(file);
}
$('#f').onsubmit=function(e){
  e.preventDefault();
  var err=$('#err');err.textContent='';
  var b={
    id:uid(),
    title:$('#title').value.trim(),
    author:$('#author').value.trim(),
    store:'',
    asin:'',
    url:'',
    img:'',
    fids:[],
    added:Date.now()
  },
    raw=$('#link').value.trim();
  b.asin=asinOf(raw);
  if(!b.title){err.textContent='タイトルを入力してください。';return}
  if(!b.asin&&raw){
    if(!/^https?:\/\//i.test(raw)){err.textContent='ASIN(10桁)か、https:// から始まる本のページのURLを入力してください。';return}
    b.url=raw;
  }
  b.store=storeOf(b);
  // 「追加」で入れた本の印(あとからサービスを変えられる)
  b.hand=true;
  function done(img){
    b.img=img||'';
    books.unshift(b);
    save();
    $('#f').reset();
    render();
    if(!b.asin&&!b.url)err.textContent='「'+b.title+'」をリンクなしで追加しました。このままでは本は読めません。リンクは「編集」から追加できます。'
  }
  var file=$('#img').files[0];
  if(file)fit(file,done);else done('');
};
