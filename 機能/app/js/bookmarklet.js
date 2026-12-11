// ブックマークでの取り込み:ブックマークのコード、受け取った本の追加、「ストアから本を取り込む」の案内
// (ほかのファイルと同じ場所(グローバル)に関数・変数を作る。読み込む順番は ebook-shelf.html の <script> の順)

// ストアのページで押す、取り込み用のブックマーク。
// この関数の中身が、そのままブックマークのコードになる(電子本棚ではなく、ストアのページで動く)。
// S:読み取った本を渡す先(この電子本棚のアドレス)。http で始まるときは、そのページを開いて #ebs-import= で渡す。
// ファイル(file://)で開いた電子本棚のときは、クリップボードにコピーする。
// ※ 行だけのコメント(// …)は、ブックマークにするときに消える(行の途中のコメントは残って長くなるので、書くなら行だけにする)
function ebsBookmarklet(S){
  var L=location,
    H=L.hostname,
    P=L.pathname,
    o=[],
    s={},
    T=document.title;
  function out(){
    document.title=T;
    var j=JSON.stringify(o);
    if(o.length&&S.indexOf('http')===0){
      var go=function(h){location.href=S+'#ebs-import='+h};
      try{
        new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function(b){
          var u=new Uint8Array(b),
            t='';
          for(var i=0;i<u.length;i++)t+=String.fromCharCode(u[i]);
          go('z'+btoa(t).split('+').join('-').split('/').join('_').split('=').join(''))
        },function(){go('j'+encodeURIComponent(j))})
      }catch(e){go('j'+encodeURIComponent(j))}
      return
    }
    try{
      navigator.clipboard.writeText(j).then(function(){alert(o.length+'件の候補をコピーしました')},function(){prompt('コピーしてください',j)})
    }catch(e){prompt('コピーしてください',j)}
  }
  function add(t,a,u,au,im,x){
    t=(t||'').replace(/\s+/g,' ').trim().replace(/\s*\((Japanese|English) Edition\)$/,'');
    var k=a||u;
    if(!t||!k||s[k])return;
    s[k]=1;
    var r={title:t,asin:a||'',url:u||'',author:au||'',img:im||''};
    if(x){r.series=x.series;r.simg=x.simg}
    o.push(r)
  }
  function de(x){
    var e=document.createElement('textarea');
    e.innerHTML=x||'';
    return e.value
  }
  function au(x){
    if(Array.isArray(x))return x.map(function(y){
      return typeof y==='string'?y:(y&&(y.name||y.contributorName))||''
    }).filter(Boolean).join(', ');
    return typeof x==='string'?x:''
  }
  function im(x){
    if(typeof x==='string')return /^https:\/\//.test(x)?x:'';
    if(x&&typeof x==='object'){for(var k in x){var v=im(x[k]);if(v)return v}}
    return ''
  }
  function prog(){document.title='取得中 '+o.length+'件…'}
  function dom(){
    var PP=[[/(^|\.)ebookjapan\.yahoo\.co\.jp$/,/\/books\/\d+\//],[/(^|\.)bookwalker\.jp$/,/^\/de[0-9a-f]{8}-[0-9a-f-]{27}\/?$/],[/(^|\.)cmoa\.jp$/,/^\/title\/\d+\/?$/],[/(^|\.)honto\.jp$/,/^\/ebook\/pd_\d+\.html$/],[/(^|\.)booklive\.jp$/,/^\/product\/index\/title_id\/\d+/],[/(^|\.)piccoma\.com$/,/^\/web\/product\/\d+\/?$/],[/(^|\.)mechacomic\.jp$/,/^\/books\/\d+\/?$/]],
      pp=null;
    PP.forEach(function(x){if(x[0].test(H))pp=x[1]});
    var m1=P.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/);
    if(m1||/\/ebook\//.test(P)&&!pp||pp&&pp.test(P)){
      var og=document.querySelector('meta[property="og:title"]'),
        t=(og&&og.content)||document.title;
      t=t.replace(/^Amazon\.co\.jp\s*[:：]\s*/,'').replace(/\s*eBook\s*[:：].*$/,'').replace(/\s*[|｜].*$/,'').replace(/\s*[:：]\s*Kindleストア.*$/,'');
      add(t,m1?m1[1]:'',m1?'':L.origin+P)
    }else{
      document.querySelectorAll('[id^=library-item-option-]').forEach(function(e){
        var a=e.id.slice(20);
        if(!/^[A-Z0-9]{10}$/.test(a))return;
        var t=document.getElementById('title-'+a),
          w=document.getElementById('author-'+a),
          c=document.getElementById('cover-'+a);
        add(t?t.textContent:'',a,'',w?w.textContent.trim():'',c&&/^https:/.test(c.src)?c.src:'')
      });
      document.querySelectorAll('[id^=content-title-]').forEach(function(e){
        var m=e.id.match(/content-title-([A-Z0-9]{10})/);
        if(m)add(e.textContent,m[1],'')
      });
      if(!o.length)document.querySelectorAll('a[href]').forEach(function(a){
        var t=a.textContent;
        if(!t.trim()){var i=a.querySelector('img[alt]');t=i?i.alt:''}
        if(pp){
          if(a.hostname===H&&pp.test(a.pathname))add(t,'',a.origin+a.pathname);
          return
        }
        var m=a.href.match(/(?:\/dp\/|asin=)([A-Z0-9]{10})/);
        if(m)add(t,m[1],'')
      })
    }
    if(!o.length){
      document.title=T;
      alert('このページからは本を読み取れませんでした。購入済み一覧・本棚のページや、本の作品ページで押してください。');
      return
    }
    out();
  }
  function fail(){
    if(o.length){alert('途中で取得が止まりました。取得できた分だけコピーします。');out()}else{
      document.title=T;
      alert('一覧をまとめて取得できませんでした。表示中のページだけを読み取ります。');
      dom()
    }
  }
  function js(r){if(!r.ok)throw 0;return r.json()}
  var n=0,
    pg=1;
  if(/amazon\./.test(H)&&P.indexOf('/hz/mycd/')===0&&window.csrfToken){
    var az=function(){
      prog();
      var q={
        contentType:'Ebook',
        contentCategoryReference:'booksPurchases',
        itemStatusList:['Active'],
        originTypes:['Purchase','Pottermore'],
        fetchCriteria:{
          sortOrder:'DESCENDING',
          sortIndex:'DATE',
          startIndex:n,
          batchSize:25
        },
        surfaceType:window.surfaceType||'Desktop'
      };
      fetch('/hz/mycd/digital-console/ajax',{
        method:'POST',
        credentials:'same-origin',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({
          activity:'GetContentOwnershipData',
          activityInput:JSON.stringify(q),
          csrfToken:window.csrfToken,
          clientId:'MYCD_WebService'
        })
      }).then(js).then(function(d){
        var r=d&&d.GetContentOwnershipData,
          it=r&&r.items;
        if(!Array.isArray(it))throw 0;
        it.forEach(function(b){
          var u=b.productImage||'',
            p=u.lastIndexOf('.');
          add(de(b.title),b.asin,'',de(au(b.authors)),/^https:\/\//.test(u)&&p>0?u.slice(0,p)+'.SY400.'+u.slice(p+1):'')
        });
        n+=it.length;
        if(it.length&&n<(+r.numberOfItems||0))setTimeout(az,400);
        else out()
      })['catch'](fail);
    };
    az();
  }else if(/^read\.amazon\./.test(H)&&P.indexOf('/kindle-library')===0){
    var vt='',
      tk='';
    var kl=function(){
      prog();
      var q={
        query:'',
        libraryType:'BOOKS',
        sortType:'acquisition_desc',
        querySize:'50'
      };
      if(tk)q.paginationToken=tk;
      fetch('/kindle-library/search?'+new URLSearchParams(q),{
        credentials:'same-origin',
        headers:vt?{'validation-token':vt}:{}
      }).then(js).then(function(d){
        var it=d&&d.itemsList;
        if(!Array.isArray(it))throw 0;
        it.forEach(function(b){
          if(!b||b.resourceType==='EBOOK_SAMPLE'||/SAMPLE/i.test(b.originType||''))return;
          add(de(b.title),/^[A-Z0-9]{10}$/.test(b.asin||'')?b.asin:'','',de(au(b.authors)),im(b.productUrl))
        });
        tk=d.paginationToken?String(d.paginationToken):'';
        if(it.length&&tk&&pg++<100)setTimeout(kl,400);
        else out()
      })['catch'](fail);
    };
    fetch('/kindle-library',{credentials:'same-origin'}).then(function(r){return r.text()}).then(function(t){
      var m=t.match(/id=["']validation-token["'][^>]*>([^<]*)</);
      try{vt=m?JSON.parse(m[1]).token||'':''}catch(e){}
      kl()
    },kl);
  }else if(H==='books.rakuten.co.jp'&&P.indexOf('/e-book/kobo/library')===0){
    var hv='';
    var kb=function(){
      prog();
      var h=hv?{rkhrv:hv}:{};
      fetch('/e-book/kobo/library/web-api?'+new URLSearchParams({
        kw:'',
        sort:'4',
        pn:String(pg),
        pc:'100',
        sync:'0',
        pv:'1',
        _:String(Date.now())
      }),{credentials:'include',headers:h}).then(js).then(function(d){
        var r=d&&d.result,
          it=r&&r.items;
        if(!r||r.resultStatus!=='00'||!Array.isArray(it))throw 0;
        it.forEach(function(b){
          var t=de(b.title),
            w=b.wrFlg==='1'&&/^[\w-]+$/.test(b.productId||'')?'#ebs-read='+b.productId:'';
          add(t,'','https://books.rakuten.co.jp/e-book/kobo/library/?kw='+encodeURIComponent(t)+w,de(au(b.contributors)),im(b.imageUrl))
        });
        n+=it.length;
        if(it.length&&n<(+(r.meta&&r.meta.sumCount)||0)&&pg<50){pg++;setTimeout(kb,400)}else out()
      })['catch'](fail);
    };
    fetch('/e-book/kobo/library/',{credentials:'include'}).then(function(r){return r.text()}).then(function(t){
      var m=t.match(/id=["']rkhrv["'][^>]*value=["']([^"']+)/)||t.match(/value=["']([^"']+)["'][^>]*id=["']rkhrv["']/);
      hv=m?m[1]:'';
      kb()
    },kb);
  }else if(/^book\.dmm\.(com|co\.jp)$/.test(H)&&(P.indexOf('/shelf')===0||P.indexOf('/library')===0)){
    var ser=[];
    var big=function(iu){
      iu=iu||{};
      return im(iu.pl)||im(iu).replace(/(ps|pt)\.(webp|jpg)/,'pl.$2')
    };
    var vl=function(i){
      if(i>=ser.length){out();return}
      var b=ser[i],
        st=de(b.title),
        sa=de(au(b.author)),
        si=big(b.image_urls),
        vs=[],
        vp=1;
      var one=function(){add(st,'',b.product_url||'',sa,si)};
      if(!b.has_volumes||!b.series_id){one();vl(i+1);return}
      var fin=function(){
        if(vs.length)vs.forEach(function(y){
          add(de(y.title),'','https://book.dmm.com/product/'+b.series_id+'/'+y.content_id+'/',sa,big(y.image_urls),{series:st,simg:si})
        });
        else one();
        prog();
        setTimeout(function(){vl(i+1)},300)
      };
      var vf=function(){
        fetch('/ajax/bff/contents_book/?'+new URLSearchParams({
          shop_name:'general',
          series_id:String(b.series_id),
          page:String(vp),
          per_page:'100',
          last_read_position:'0',
          order:'asc',
          purchase_status:'purchased',
          format_webp:'1'
        }),{
          credentials:'include',
          headers:{'X-Requested-With':'XMLHttpRequest'}
        }).then(js).then(function(v){
          var x=v&&v.volume_books;
          if(!Array.isArray(x))throw 0;
          x.forEach(function(y){if(y&&y.content_id&&y.purchased)vs.push(y)});
          if(x.length&&vp*100<(+(v.pager&&v.pager.total_count)||0)&&vp<20){vp++;setTimeout(vf,300)}else fin()
        })['catch'](function(){vs=[];fin()})
      };
      vf();
    };
    var dm=function(){
      prog();
      fetch('/ajax/bff/library/?'+new URLSearchParams({
        shop_name:'general',
        page:String(pg),
        order:'added_desc',
        show_expired:'0',
        format_webp:'1'
      }),{
        credentials:'include',
        headers:{'X-Requested-With':'XMLHttpRequest'}
      }).then(js).then(function(d){
        var it=d&&d.series_books;
        if(!Array.isArray(it))throw 0;
        ser=ser.concat(it);
        n+=it.length;
        if(it.length&&n<(+(d.pager&&d.pager.total_count)||0)&&pg<50){pg++;setTimeout(dm,400)}else vl(0)
      })['catch'](fail);
    };
    dm();
  }else if(H==='manga.line.me'&&P.indexOf('/member/bookshelf')===0){
    // LINE マンガの本棚(単行本):/api/member/bookshelf からページごとに読む(result.history・result.pager.hasNext)。
    // 本のリンクは本の詳細ページ(/book/detail?id=本のID)に、すぐ読むための目印(#ebs-read=本のID)を付けたもの(拡張機能が、本棚で表紙を押したときと同じく読む画面を開く)。
    // アプリでしか読めない本(is_viewer_support が 0)は目印を付けない。
    // 読めなかったときは、画面に出ている本から読み取る(画面で本のIDが付いているのは、ブラウザで読める本だけ)
    var lu=function(id,ap){return 'https://manga.line.me/book/detail?id='+id+(ap?'':'#ebs-read='+id)},
      lg=1;
    var ldom=function(){
      [].forEach.call(document.querySelectorAll('a[data-book_id]'),function(a){
        var id=a.getAttribute('data-book_id')||'',ie=a.querySelector('img');
        if(/^\w+$/.test(id))add(a.getAttribute('data-title')||a.getAttribute('title')||(ie&&ie.alt),'',lu(id),'',im(ie&&ie.getAttribute('src')))
      });
      if(!o.length){dom();return}
      out()
    };
    var lp=function(){
      prog();
      fetch('/api/member/bookshelf?word=&sort_type=0&sort=0&page='+lg,{credentials:'include',cache:'no-cache'}).then(js).then(function(d){
        var r=d&&d.result,it=r&&r.history;
        if(!Array.isArray(it))throw 0;
        it.forEach(function(b){if(b&&/^\w+$/.test(String(b.id||''))&&(b.name||b.product_name)&&(b.type===undefined||+b.type===0))add(b.name||b.product_name,'',lu(b.id,+b.is_viewer_support===0),au(b.author_name).replace(/\s+/g,' ').trim(),im(b.thumbnail))});
        if(it.length&&r.pager&&r.pager.hasNext&&lg<300){lg++;setTimeout(lp,400)}else{if(!o.length){ldom();return}out()}
      })['catch'](function(){o=[];s={};ldom()})
    };
    if(window.OPTION&&OPTION.isLoggedIn===false){document.title=T;alert('LINE マンガにログインしてから押してください。');return}
    lp();
  }else if(/(^|\.)piccoma\.com$/.test(H)&&P.indexOf('/web/bookshelf')===0){
    // ピッコマの本棚(購入作品):作品のIDはページに埋め込まれていて(_init_.data.purchase)、題名・作者・表紙は /web/bookshelf/product にまとめて聞く。
    // 話読み・巻読みが混ざるので、本のリンクは作品ページ(/web/product/作品ID)にする。聞けなかったときは、画面に出ている作品から読み取る
    var pi=window._init_,
      pu=function(id){return 'https://piccoma.com/web/product/'+id},
      ph=function(g){g=typeof g==='string'?g:'';return im(g.indexOf('//')===0?'https:'+g:g)};
    var pids=(pi&&pi.data&&pi.data.purchase||[]).map(function(x){return String(x&&x.id||'')}).filter(function(x){return /^\d+$/.test(x)}),
      pck=(document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)||[])[1]||'',
      pq=0;
    var pdom=function(){
      [].forEach.call(document.querySelectorAll('a.PCM-product[href*="/web/product/"]'),function(a){
        var m=(a.getAttribute('href')||'').match(/\/web\/product\/(\d+)/),
          sp=a.querySelector('.PCOM-prdList_title span'),
          ie=a.querySelector('img');
        if(m&&(sp||ie))add((sp&&sp.textContent)||(ie&&ie.alt),'',pu(m[1]),'',ph(ie&&ie.getAttribute('data-original')))
      });
      if(!o.length){dom();return}
      out()
    };
    var pp2=function(){
      if(pq>=pids.length){if(!o.length){pdom();return}out();return}
      prog();
      var fd=new FormData();
      fd.append('products',pids.slice(pq,pq+50).join(','));
      fetch('/web/bookshelf/product',{method:'POST',credentials:'same-origin',cache:'no-cache',headers:pck?{'X-CSRFToken':pck}:{},body:fd}).then(js).then(function(d){
        var ps=d&&d.status===0&&d.data&&d.data.products;
        if(!Array.isArray(ps))throw 0;
        ps.forEach(function(b){if(b&&/^\d+$/.test(String(b.id||''))&&b.title)add(b.title,'',pu(b.id),String(b.author||'').replace(/\s+/g,' ').trim(),ph(b.img))});
        pq+=50;
        setTimeout(pp2,400)
      })['catch'](function(){o=[];s={};pdom()})
    };
    if(pi&&pi.login===false){document.title=T;alert('ピッコマにログインしてから押してください。');return}
    if(pids.length)pp2();else pdom();
  }else if(H==='shonenjumpplus.com'&&P.indexOf('/my/bookshelf')===0){
    // 少年ジャンプ＋:購入済み雑誌(雑誌ごとの棚 → 号。号は雑誌の名前のフォルダにまとめる)と、購入済みコミックス。ページの HTML から読み取る
    var jd=function(u){
      return fetch(u,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})
    };
    var ja=function(h){try{return new URL(h,L.origin).href}catch(e){return ''}};
    var jp=function(e){return e?im(e.getAttribute('data-src')||'')||im(e.getAttribute('src')||''):''};
    var jl=[],
      vu='/my/bookshelf/volume',
      vp=0;
    // コミックス:購入がなく実際のページで確かめられていないので、本棚の中の「表紙画像の入ったリンク」を広く拾う(マイページへのリンクは除く)
    var jv=function(){
      if(!vu||vp>=50){
        if(!o.length){document.title=T;alert('ジャンプ＋の購入済みの雑誌・コミックスが見つかりませんでした。');return}
        out();
        return
      }
      prog();
      jd(vu).then(function(d){
        [].forEach.call(d.querySelectorAll('.mypage-main a[href]'),function(x){
          var u=ja(x.getAttribute('href')),
            te=x.querySelector('[class*="title"]'),
            ie=x.querySelector('img'),
            ae=x.querySelector('[class*="author"]');
          if(!/^https:\/\/shonenjumpplus\.com\/(?!my\/)/.test(u)||!ie)return;
          add((te&&te.textContent)||ie.alt||x.textContent,'',u,ae?ae.textContent.replace(/\s+/g,' ').trim():'',jp(ie))
        });
        var nx=d.querySelector('.mypage-main a[rel="next"], .mypage-main a[class*="next"]');
        vu=nx?ja(nx.getAttribute('href')):'';
        vp++;
        setTimeout(jv,vu?400:0)
      })['catch'](function(){vu='';jv()})
    };
    var jm=function(i){
      if(i>=jl.length){jv();return}
      var a=jl[i],
        lt=a.querySelector('.magazine-title'),
        ln=(lt||a).textContent.replace(/\s+/g,' ').trim(),
        li=jp(a.querySelector('img'));
      prog();
      jd(ja(a.getAttribute('href'))).then(function(d){
        [].forEach.call(d.querySelectorAll('.mypage-main li a[href]'),function(x){
          var u=ja(x.getAttribute('href'));
          if(!/^https:\/\/shonenjumpplus\.com\/magazine\/\d+/.test(u))return;
          add((x.querySelector('.magazine-title')||x).textContent,'',u,'',jp(x.querySelector('img')),{series:ln,simg:li})
        });
        setTimeout(function(){jm(i+1)},400)
      })['catch'](function(){setTimeout(function(){jm(i+1)},400)})
    };
    jd('/my/bookshelf').then(function(d){
      if(!d.querySelector('.mypage-main'))throw 0;
      jl=[].slice.call(d.querySelectorAll('.mypage-main a[href*="/my/bookshelf/magazine/"]'));
      jm(0)
    })['catch'](fail);
  }else if(/(^|\.)honto\.jp$/.test(H)&&P.indexOf('/my/shelf')===0){
    // honto の My本棚:ページの HTML から読み取る。本棚にはシリーズごとに表紙が1つだけ出るので、シリーズの本棚から巻を1冊ずつ取り出す
    var sh=[],
      hs={};
    var tx=function(x){return (x||'').replace(/\s+/g,' ').trim()};
    var hd=function(u){
      return fetch(u,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})
    };
    var pd=function(id){return 'https://honto.jp/ebook/pd_'+id+'.html#ebs-read='+id};
    var cv=function(id){return 'https://img.honto.jp/item/7/400/0/'+id+'_1.jpg'};
    // シリーズの本棚(series.html。巻数順 srt=0)から、持っている巻を取り出す。持っていない巻も「未購入」と灰色(…--gray)で並ぶので除く。
    // ページの HTML に巻がなければ、見えない枠(iframe)で実際に開き、巻が並ぶのを待って読み取る(1ページ目だけ。長くても1分)
    var hf=function(sr,cb){
      var r=[],
        z={},
        sp=1,
        I='';
      var U=function(p){return '/my/shelf/series.html?srsid='+encodeURIComponent(sr)+'&srt=0&pgno='+p};
      var rd=function(d){
        var its=d.querySelectorAll('[id^="myShelfModalTooltip"]');
        [].forEach.call(its,function(it){
          if(/--gray/.test(it.className||'')||/未購入/.test(it.textContent||''))return;
          var h=it.outerHTML,
            m=h.match(/readBookInShelf\w*\(\s*'?\d*'?\s*,\s*'?(\d+)/)||h.match(/img\.honto\.jp\/item\/[\d\/]+\/(\d+)_\d+\./),
            k=it.querySelector('.my-shelf-series-box__title'),
            e=it.querySelector('img[alt]'),
            t=tx(k&&k.textContent)||tx(e&&e.alt);
          if(m&&t&&!z[m[1]]){z[m[1]]=1;r.push({id:m[1],t:t})}
        });
        return its.length
      };
      var fr=function(){
        var f=document.createElement('iframe'),
          t0=Date.now(),
          last=-1,
          same=0,
          done=false,
          iv;
        var end=function(){
          if(done)return;
          done=true;
          clearInterval(iv);
          if(f.parentNode)f.parentNode.removeChild(f);
          cb(r,I)
        };
        iv=setInterval(function(){
          var d=null;
          try{d=f.contentDocument}catch(e){end();return}
          if(Date.now()-t0>60000){I='枠で時間切れ';end();return}
          if(!d||d.readyState!=='complete')return;
          var n=d.querySelectorAll('[id^="myShelfModalTooltip"]').length;
          if(n!==last){last=n;same=0;return}
          if(++same<3||!n&&Date.now()-t0<20000)return;
          I='枠で'+rd(d)+'件';
          end()
        },500);
        f.style.cssText='position:fixed;left:-3000px;top:0;width:1000px;height:800px;border:0;visibility:hidden';
        f.src=U(1);
        document.body.appendChild(f)
      };
      var nx=function(){
        hd(U(sp)).then(function(d){
          var n=rd(d),
            tot=d.getElementById('paginationTotal'),
            to=d.getElementById('paginationTo'),
            T=+((tot&&tot.textContent)||'').replace(/\D/g,'')||0,
            E=+((to&&to.textContent)||'').replace(/\D/g,'')||0;
          if(!n){if(sp===1)fr();else cb(r,I);return}
          I='HTMLで'+n+'件';
          if(T&&E&&E<T&&sp<20){sp++;setTimeout(nx,300)}else cb(r,I)
        },function(e){I='HTML失敗 '+((e&&e.message)||'');if(sp===1)fr();else cb(r,I)})
      };
      nx()
    };
    var hv=function(i){
      if(i>=sh.length){out();return}
      var b=sh[i],
        vs=[];
      var fin=function(){
        if(vs.length)vs.forEach(function(y){add(y.t,'',pd(y.id),b.au,cv(y.id),{series:b.se,simg:cv(b.id)})});
        else add(b.t,'',pd(b.id),b.au,cv(b.id));
        prog();
        setTimeout(function(){hv(i+1)},300)
      };
      if(!b.sr){fin();return}
      hf(b.sr,function(r){vs=r;fin()});
    };
    var hl=function(){
      prog();
      hd('/my/shelf.html?icl=2&dsptp=1&srt=1&pgno='+pg).then(function(d){
        var lis=d.querySelectorAll('li.stShelfList'),
          tot=d.getElementById('paginationTotal'),
          nw=0;
        if(pg===1&&!lis.length&&!tot&&!d.getElementById('stShelf'))throw 0;
        [].forEach.call(lis,function(li){
          var id=li.id,
            e=li.querySelector('img');
          if(!/^\d+$/.test(id)||hs[id]||!e)return;
          hs[id]=1;
          nw++;
          var a=li.querySelector('a[href*="#tooltip"]'),
            tp=a&&d.getElementById((a.getAttribute('href')||'').split('#')[1]||''),
            h=tp&&tp.querySelector('h2 a'),
            w=tp&&tp.querySelector('.stAuthor'),
            sl=tp&&tp.querySelector('a[href*="series.html?"][href*="srsid="]'),
            m=sl&&(sl.getAttribute('href')||'').match(/[?&]srsid=([^&#]+)/);
          sh.push({id:id,t:tx(e.alt),se:h?tx(h.textContent):'',au:w?tx(w.textContent).replace(/\s*[（(](?:著|作|画|絵|文|漫画|原作|作画|イラスト|訳|編|著者|監修|原案|キャラクター原案)[)）]/g,''):'',sr:m?decodeURIComponent(m[1]):''})
        });
        if(nw&&sh.length<(+((tot&&tot.textContent)||'').replace(/\D/g,'')||0)&&pg<50){pg++;setTimeout(hl,400)}else hv(0)
      })['catch'](fail);
    };
    hl();
  }else if(H==='bookwalker.jp'&&P.indexOf('/holdBooks')===0){
    // BOOK☆WALKER の購入済み書籍一覧:画面と同じく /prx/holdBooks-api/hold-book-list/ に、ページ番号・いまのアドレス・csrfToken を送ってページごとに読む。
    // 本のリンクは「この本を読む」と同じ読む画面のリンク(viewerUrl。なければ作品ページ)。読める期限が切れた本は除く
    var bce=document.getElementById('bw-csrf-token'),
      btk=window.BW_CSRF_TOKEN||(bce&&bce.getAttribute('data-token'))||'',
      btp=1;
    var b1=function(b){
      if(!b||!b.title||b.isExpired)return;
      var du=/^https:\/\//.test(b.detailUrl||'')?b.detailUrl:(/^[\w-]+$/.test(b.uuid||'')?'https://bookwalker.jp/de'+b.uuid+'/':''),
        vu=/^https:\/\/member\.bookwalker\.jp\//.test(b.viewerUrl||'')?b.viewerUrl:'';
      add(de(b.title),'',vu||du,(Array.isArray(b.authors)?b.authors:[]).map(function(a){return a&&a.authorName||''}).filter(Boolean).join(', '),im(b.imageUrl),typeof b.seriesName==='string'&&b.seriesName?{series:b.seriesName}:null)
    };
    var bw=function(){
      prog();
      var fd=new FormData();
      fd.set('page',String(pg));
      fd.set('backUrl',L.href);
      fd.set('csrfToken',btk);
      fetch('/prx/holdBooks-api/hold-book-list/',{method:'POST',credentials:'include',headers:{'X-Requested-With':'XMLHttpRequest'},body:fd}).then(js).then(function(d){
        var l=d&&d.holdBookList,it=l&&l.entities;
        if(!Array.isArray(it))throw 0;
        it.forEach(function(b){if(b&&b.type==='series'&&Array.isArray(b.booksInSeries))b.booksInSeries.forEach(b1);else b1(b)});
        btp=+l.totalPage||1;
        if(it.length&&pg<btp&&pg<200){pg++;setTimeout(bw,400)}else out()
      })['catch'](fail)
    };
    if(!btk){document.title=T;alert('BOOK☆WALKER にログインしてから押してください。');return}
    bw();
  }else if(H==='ebookstore.sony.jp'&&P.indexOf('/mybook/')===0){
    // Reader Store の本棚:ページの HTML から読み取る。本の情報は表紙のリンクの name(…&aid=本の番号&titleName=題名&authorNm=著者&hasBrowserContents=true …)にある。
    // シリーズ(2冊以上)は、シリーズの本棚(/mybook/series/list?titleId=…)から巻を1冊ずつ取り出す。
    // 本のリンクは、ブラウザで読める本なら読む画面(/mybook/read?aid=…)、読めない本は作品ページ(/item/本の番号/)
    var rq=function(n){
        var r={};
        ((n||'').split('?')[1]||'').split(/&(?=[A-Za-z]+=)/).forEach(function(p){
          var i=p.indexOf('=');
          if(i<1)return;
          var v=p.slice(i+1);
          try{v=decodeURIComponent(v)}catch(e){}
          r[p.slice(0,i)]=v
        });
        return r
      },
      ra=function(h){try{return new URL(h,L.origin).href}catch(e){return ''}},
      rd=function(u){
        return fetch(u,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})
      },
      rl=function(d){
        var n=1;
        [].forEach.call(d.querySelectorAll('.pager a[href*="page="]'),function(a){var m=(a.getAttribute('href')||'').match(/[?&]page=(\d+)/);if(m&&+m[1]>n)n=+m[1]});
        return n
      },
      ru=function(x){return x.br?'https://ebookstore.sony.jp/mybook/read?aid='+x.aid:'https://ebookstore.sony.jp/item/'+x.aid+'/'},
      rt=[],
      rs={};
    var rr=function(d){
      var r=[],z={};
      [].forEach.call(d.querySelectorAll('a[name*="aid="]'),function(a){
        var p=rq(a.getAttribute('name')),
          h=a.getAttribute('href')||'',
          bx=a.closest('li')||a.parentNode,
          ie=bx&&bx.querySelector('img'),
          tl=bx&&bx.querySelector('.bookshelfList__itemTitle');
        if(!/^\w+$/.test(p.aid||'')||z[p.aid])return;
        z[p.aid]=1;
        r.push({aid:p.aid,t:p.titleName||'',au:(p.authorNm||'').replace(/\s+/g,' ').trim(),br:p.hasBrowserContents==='true',ser:/\/mybook\/series\/list/.test(h)&&a.getAttribute('data-checkseriesisone')!=='true'?ra(h).replace(/^https?:\/\/[^\/]+/,''):'',sn:tl?tl.textContent.replace(/\s+/g,' ').trim():'',img:ie?im(ra(ie.getAttribute('data-src')||ie.getAttribute('data-original')||ie.getAttribute('src')||'')):''})
      });
      return r
    };
    var rv=function(i){
      if(i>=rt.length){out();return}
      var x=rt[i],
        vs=[],
        vz={},
        sp=1;
      var fin=function(){
        if(vs.length)vs.forEach(function(y){add(y.t,'',ru(y),y.au,y.img,{series:x.sn,simg:x.img})});
        else add(x.t||x.sn,'',ru(x),x.au,x.img);
        prog();
        setTimeout(function(){rv(i+1)},300)
      };
      var vf=function(){
        rd(x.ser+'&page='+sp).then(function(d){
          var nw=0;
          rr(d).forEach(function(y){if(!y.ser&&!vz[y.aid]){vz[y.aid]=1;vs.push(y);nw++}});
          if(nw&&sp<rl(d)&&sp<30){sp++;setTimeout(vf,300)}else fin()
        })['catch'](fin)
      };
      if(x.ser)vf();else fin()
    };
    var rp=function(){
      prog();
      rd('/mybook/list/?displayStatus=true&page='+pg).then(function(d){
        var r=rr(d),
          nw=0;
        if(pg===1&&!r.length&&!d.querySelector('.searchResult__bookShelfTitle'))throw 0;
        r.forEach(function(x){var k=x.ser||x.aid;if(rs[k])return;rs[k]=1;rt.push(x);nw++});
        if(nw&&pg<rl(d)&&pg<100){pg++;setTimeout(rp,400)}else rv(0)
      })['catch'](fail)
    };
    rp();
  }else if(H==='www.cmoa.jp'&&P.indexOf('/mypage/mypage_top')===0){
    // コミックシーモアの MY本棚:本棚(本棚1・本棚2…)ごとに ?bookshelf_id=番号&disp_type=2&page=N でページを送る。本棚には作品ごとに表紙が1つ出るので、
    // 作品の本棚の「購入済」(/mypage/mypage_top/title/作品ID/?cont_tab=1&order=up&page=N)に並ぶ巻(.title_vol_vox_vols の li)を1冊ずつ取り出す。
    // 巻のリンクは、読むボタンと同じ読む画面(/reader/browserviewer/?content_id=…)。読むボタンがない巻は巻のページ。取れなければ作品を1冊として入れる
    var ca=function(h){try{return new URL(h,L.origin).href}catch(e){return ''}},
      cg=function(e){return e?im(ca(e.getAttribute('data-src')||e.getAttribute('data-original')||e.getAttribute('src')||'')):''},
      cd=function(u){
        return fetch(u,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})
      },
      ctx=function(x){return (x||'').replace(/\s+/g,' ').trim()},
      ct=[],
      cz={},
      csh=[],
      ci=0;
    var cr=function(d){
      var nw=0;
      [].forEach.call(d.querySelectorAll('.itemArea a[href*="/mypage/mypage_top/title/"]'),function(a){
        var m=(a.getAttribute('href')||'').match(/\/mypage\/mypage_top\/title\/(\d+)/),
          te=a.querySelector('.title_name'),
          ae=a.querySelector('.author_name'),
          ie=a.querySelector('img');
        if(!m||cz[m[1]])return;
        cz[m[1]]=1;
        nw++;
        ct.push({id:m[1],t:ctx((te&&te.textContent)||(ie&&ie.alt)),au:ae?ctx(ae.textContent).replace(/\s*\/\s*/g,', '):'',img:cg(ie)})
      });
      return nw
    };
    var cw=function(i){
      if(i>=ct.length){out();return}
      var x=ct[i],
        re=new RegExp('1'+('0000000000'+x.id).slice(-10)+'(\\d{4})'),
        z={},
        vs=[],
        vp=1;
      var fin=function(){
        var cn={};
        vs.forEach(function(y){cn[y.t]=(cn[y.t]||0)+1});
        if(vs.length)vs.forEach(function(y){add(cn[y.t]>1?y.t+' '+y.v:y.t,'',y.rd?'https://www.cmoa.jp/reader/browserviewer/?content_id='+y.cid:'https://www.cmoa.jp/title/'+x.id+'/vol/'+y.v+'/',x.au,y.img||x.img,{series:x.t,simg:x.img})});
        else add(x.t,'','https://www.cmoa.jp/title/'+x.id+'/',x.au,x.img);
        prog();
        setTimeout(function(){cw(i+1)},300)
      };
      var vf=function(){
        cd('/mypage/mypage_top/title/'+x.id+'/?cont_tab=1&order=up&page='+vp).then(function(d){
          var nw=0;
          [].forEach.call(d.querySelectorAll('.title_vol_vox_vols > li'),function(li){
            var ra=li.querySelector('a[href*="content_id="]'),
              ie=li.querySelector('img'),
              m=((ra&&ra.getAttribute('href'))||'').match(re)||cg(ie).match(re),
              h=li.querySelector('.title_details_title_name_h2'),
              hc=h&&h.cloneNode(true);
            if(!m||z[m[0]]||/未購入/.test(li.textContent||''))return;
            z[m[0]]=1;
            nw++;
            if(hc)[].forEach.call(hc.querySelectorAll('.new_m_b'),function(e){e.parentNode.removeChild(e)});
            vs.push({v:+m[1],cid:m[0],rd:!!ra,t:ctx((ie&&ie.alt)||(hc&&hc.textContent)||x.t),img:cg(ie)})
          });
          if(nw&&vp<50&&d.querySelector('a[href*="page='+(vp+1)+'"]')){vp++;setTimeout(vf,300)}else fin()
        })['catch'](function(){vs=[];fin()})
      };
      vf()
    };
    var cp=function(){
      if(ci>=csh.length){cw(0);return}
      prog();
      cd('/mypage/mypage_top/?bookshelf_id='+csh[ci]+'&disp_type=2&page='+pg).then(function(d){
        if(cr(d)&&pg<100){pg++;setTimeout(cp,400)}else{ci++;pg=1;setTimeout(cp,400)}
      })['catch'](function(){ci++;pg=1;cp()})
    };
    cd('/mypage/mypage_top/?disp_type=2').then(function(d){
      if(!d.querySelector('.selectMyshelfArea, .itemArea'))throw 0;
      [].forEach.call(d.querySelectorAll('select.selectMyshelfName option'),function(x){if(/^\d+$/.test(x.value))csh.push(x.value)});
      if(!csh.length)cr(d);
      cp()
    })['catch'](fail);
  }else dom();
}
// ブックマークのコード。改行は %0A にして残す(javascript: のアドレスは、開くときに %xx が元の文字に戻る)
var BMC=(function(){
  var code=ebsBookmarklet.toString().replace(/^[ \t]*\/\/.*$/mg,'').replace(/\n[ \t]*/g,'\n').replace(/\n+/g,'\n');
  var shelf=location.href.split('#')[0].split('?')[0].replace(/'/g,'%27');
  return 'javascript:'+('('+code+")('"+shelf+"')").replace(/%/g,'%25').replace(/\n/g,'%0A');
})();
$('#bm').value=BMC;
// Android(スマホ)の Chrome ではブックマークで取り込めないので、この欄は出さない
if(ANDROID)$('#bmSec').hidden=true;
$('#bmCopy').onclick=function(){
  var t=$('#bm');
  t.select();
  try{if(navigator.clipboard)navigator.clipboard.writeText(t.value)}catch(e){}
};
// ブックマークから渡された本(#ebs-import=z:圧縮してbase64 / j:そのまま)を本棚に追加する
function b64u(t){
  t=t.replace(/-/g,'+').replace(/_/g,'/');
  while(t.length%4)t+='=';
  var b=atob(t),
    u=new Uint8Array(b.length);
  for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  return u
}
function hashImport(){
  var m=location.hash.match(/^#ebs-import=([zj])(.*)$/);if(!m)return;
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){location.hash=''}
  (m[1]==='z'?unpack(1,b64u(m[2])).then(function(u){return new TextDecoder().decode(u)}):Promise.resolve(decodeURIComponent(m[2]))).then(function(t){
    var arr=JSON.parse(t);if(!Array.isArray(arr))throw 0;
    var u=snap(),r=mergeArr(arr,true);
    toast((r.added?r.added+'冊を本棚に追加しました。':'新しい本はありませんでした。')+(r.fill?'(登録済みの'+r.fill+'冊の著者・表紙などを更新)':'')+(r.grouped?'(シリーズの'+r.grouped+'冊をフォルダにまとめました)':''),(r.added||r.fill||r.grouped)?u:undefined);
  }).catch(function(){toast('取り込めませんでした。もう一度、ストアのページでブックマークを押してください。')});
}
hashImport();window.addEventListener('hashchange',hashImport);
// 「ストアから本を取り込む」(拡張機能がないとき):ブックマークの作り方と、各ストアの購入済み一覧へのリンクを出す
(function(){
  var IOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var steps=IOS?['下の「コードをコピー」を押す','この電子本棚のページのまま、共有ボタン →「ブックマークを追加」。名前を「📚 電子本棚に取り込む」にして保存する(ほかのページを開いているときに追加すると、そのページのブックマークになります)','ブックマークの一覧 →「編集」→ いま追加したブックマークを選び、アドレスを全部消して、コピーしたコードを貼り付けて保存する','使うときは、ストアの購入済み一覧で、ブックマークの一覧から「📚 電子本棚に取り込む」を押す']
    :ANDROID?['下の「コードをコピー」を押す','この電子本棚のページのまま、右上の ⋮ → ☆ でブックマークに追加する','⋮ →「ブックマーク」→ いま追加したブックマークの右の ⋮ →「編集」を開く。名前を「ebs 📚電子本棚に取り込む」に、URL を(全部消してから)コピーしたコードに置き換えて、← で戻る','使うときは、ストアの購入済み一覧を開き、アドレス欄(画面のいちばん上の、books.rakuten.co.jp… などページのアドレスが書いてある細長い欄。見えないときは、ページを少し下に引っぱると出ます)をタップする。アドレスが選ばれた状態になるので、そのまま「ebs」と打つ。下に出る候補のうち ☆ 付きの「ebs 📚電子本棚に取り込む」を押す','※ この端末のブラウザは、ブックマークの一覧から押しても動きません(ブラウザの決まり)。アドレス欄から呼び出すので、打ちやすい「ebs」を名前の先頭にしています']
    :['下の「📚 電子本棚に取り込む」を、ブックマークバーにドラッグする(バーが出ていなければ Ctrl+Shift+B)'];
  var ol=$('#bmd_steps');steps.forEach(function(t){ol.appendChild(el('li','',t))});
  var PWA=!!navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
  if(PWA){
    var wn=el('p','warn','ホーム画面から開いた電子本棚では、ブックマークを使えません。ブラウザで電子本棚('+location.href.split('#')[0]+')を開いて、そこで作ってください。取り込んだ本は「本棚を同期」でこちらにもそろえられます。');
    wn.style.margin='0 0 8px';
    ol.parentNode.insertBefore(wn,ol)
  }
  var a=$('#bmd_drag');
  a.href=BMC;
  a.hidden=MOBILE;
  a.onclick=function(e){e.preventDefault();toast('このボタンは、ブックマークバーにドラッグして使います。')};
  $('#bmd_cp').onclick=function(){copyBtn(this,BMC)};
  var ls=$('#bmd_ls');
  Object.keys(LISTS).filter(function(k){return BM_FULL.indexOf(k)>-1||usedStores().indexOf(k)>-1}).forEach(function(k){
    LISTS[k].forEach(function(x){
      var l=el('a','btn ghost',listName(k,x));
      l.href=x[1];
      if(PWA){l.target='_blank';l.rel='noopener noreferrer'}
      ls.appendChild(l)
    })
  });
  $('#bmOpen').onclick=function(){$('#bmd_cp').textContent='コードをコピー';$('#bmd').showModal()};
  $('#bmd_x').onclick=function(){$('#bmd').close()};
  // 拡張機能があれば、そちらのボタンを出す(少し待ってから判定)
  // Android の Chrome では、ブックマークをアドレス欄から呼び出す必要があって使いにくいので出さない
  setTimeout(function(){$('#bmbar').hidden=!$('#updbar').hidden||ANDROID;placeLs()},700);
})();
