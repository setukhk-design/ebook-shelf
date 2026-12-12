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
    if(x){r.series=x.series;r.simg=x.simg;if(x.was)r.was=x.was}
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
    var PP=[[/(^|\.)ebookjapan\.yahoo\.co\.jp$/,/\/books\/\d+\//],[/(^|\.)bookwalker\.jp$/,/^\/de[0-9a-f]{8}-[0-9a-f-]{27}\/?$/],[/(^|\.)cmoa\.jp$/,/^\/title\/\d+\/?$/],[/(^|\.)honto\.jp$/,/^\/ebook\/pd_\d+\.html$/],[/(^|\.)booklive\.jp$/,/^\/product\/index\/title_id\/\d+/],[/^www\.dlsite\.com$/,/\/work\/=\/product_id\/[A-Z]{2}\d+\.html$/],[/(^|\.)piccoma\.com$/,/^\/web\/product\/\d+\/?$/],[/(^|\.)mechacomic\.jp$/,/^\/books\/\d+\/?$/],[/^(ncode|novel18)\.syosetu\.com$/,/^\/n\d+[a-z]+\/?$/i],[/^kakuyomu\.jp$/,/^\/works\/\d+\/?$/],[/^syosetu\.org$/,/^\/novel\/\d+\/?$/]],
      pp=null;
    PP.forEach(function(x){if(x[0].test(H))pp=x[1]});
    var m1=P.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/);
    if(m1||/\/ebook\//.test(P)&&!pp||pp&&pp.test(P)){
      var og=document.querySelector('meta[property="og:title"]'),
        t=(og&&og.content)||document.title;
      t=t.replace(/\s+-\s+(カクヨム|ハーメルン|小説家になろう)$/,'');
      if(H==='kakuyomu.jp')t=t.replace(/\s*（[^（）]*）$/,'');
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
  }else if(H==='syosetu.com'&&/^\/favnovelmain(18)?\//.test(P)){
    // 小説家になろうのブックマーク:カテゴリ(カテゴリ1〜)ごとに、ページの HTML から読み取る。カテゴリは一覧の上の選ぶ欄(select.js-bookmark_list_form_select)の選択肢。
    // 作品(.p-up-bookmark-item)ごとに、題名のリンク(作品のページ https://ncode.syosetu.com/nコード/)と著者(最初の .p-up-bookmark-item__data-item)を取る。
    // 次のページは、ページ送りのリンク(…&p=2)。見つからなくても「全N件中」より少なければ &p= を付けて読む。新しい作品が出なくなったら、次のカテゴリへ
    var nb=P.match(/^\/favnovelmain(18)?\//)[0],
      nd=function(u){
        return fetch(u,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})
      },
      nx=function(x){return (x||'').replace(/\s+/g,' ').trim()},
      nc=[],
      ni=0,
      nk=0,
      nz={};
    var nr=function(d){
      var nw=0;
      [].forEach.call(d.querySelectorAll('.p-up-bookmark-item'),function(li){
        var a=li.querySelector('.p-up-bookmark-item__title a[href]'),
          m=a&&(a.getAttribute('href')||'').match(/^https?:\/\/((?:ncode|novel18)\.syosetu\.com)\/(n\d+[a-z]+)\/?/i),
          w=li.querySelector('.p-up-bookmark-item__data-item'),
          c,
          u;
        if(!m)return;
        u='https://'+m[1].toLowerCase()+'/'+m[2].toLowerCase()+'/';
        if(nz[u])return;
        nz[u]=1;
        nw++;
        c=a.cloneNode(true);
        [].forEach.call(c.querySelectorAll('.c-up-label'),function(e){e.parentNode.removeChild(e)});
        add(nx(c.textContent),'',u,w&&!/^全\d+エピソード$|^完結/.test(nx(w.textContent))?nx(w.textContent):'')
      });
      return nw
    };
    var nq=function(){
      if(ni>=nc.length){out();return}
      prog();
      nd(nc[ni]+(pg>1?'&p='+pg:'')).then(function(d){
        var nw=nr(d),
          tm=nx((d.querySelector('.c-up-hit-number')||{}).textContent).match(/全\s*(\d+)\s*件/),
          nl=!!d.querySelector('a[href*="favnovelmain"][href*="p='+(pg+1)+'"]');
        nk+=nw;
        if(nw&&pg<100&&(nl||tm&&nk<+tm[1])){pg++;setTimeout(nq,400)}else{ni++;pg=1;nk=0;setTimeout(nq,400)}
      })['catch'](function(){ni++;pg=1;nk=0;nq()})
    };
    [].forEach.call(document.querySelectorAll('select.js-bookmark_list_form_select option'),function(x){
      var v=(x.getAttribute('value')||'').replace(/&p=\d+/,'');
      if(/nowcategory=\d+/.test(v)&&nc.indexOf(v)<0)nc.push(v)
    });
    if(!nc.length){
      if(!document.querySelector('.p-up-bookmark-item')){fail();return}
      nc.push(nb+'list/?nowcategory=1')
    }
    nq();
  }else if(H==='kakuyomu.jp'&&P.indexOf('/my/antenna/works')===0){
    // カクヨムのフォロー中の小説:/my/antenna/works/page?genre_name=all&serial_status=all&order=last_read_at&page=N(一覧の続きを読むときに画面が使うアドレス)を、ページの HTML として読む。
    // 作品のリンク(a.widget-antennaList-itemDefault の /works/作品ID)・題名(.widget-antennaList-title)・著者(.widget-antennaList-author)を取る。
    // 作品のページは https://kakuyomu.jp/works/作品ID。いま開いているページの作品も先に読む
    var kz={},
      kr=function(d){
        var n=0,nw=0;
        [].forEach.call(d.querySelectorAll('a.widget-antennaList-itemDefault[href*="/works/"]'),function(a){
          var m=(a.getAttribute('href')||'').match(/\/works\/(\d+)/),
            t=a.querySelector('.widget-antennaList-title'),
            w=a.querySelector('.widget-antennaList-author');
          if(!m)return;
          n++;
          if(kz[m[1]])return;
          kz[m[1]]=1;
          nw++;
          add(t?t.textContent:'','','https://kakuyomu.jp/works/'+m[1],w?w.textContent.replace(/\s+/g,' ').trim():'')
        });
        return [n,nw]
      };
    kr(document);
    var kp=function(){
      prog();
      fetch('/my/antenna/works/page?genre_name=all&serial_status=all&order=last_read_at&page='+pg,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
        var c=kr(new DOMParser().parseFromString(t,'text/html'));
        if(c[0]&&(pg===1||c[1])&&pg<200){pg++;setTimeout(kp,400)}else if(o.length)out();else fail()
      })['catch'](function(){if(o.length)out();else fail()})
    };
    kp();
  }else if(H==='syosetu.org'&&/(^|&)mode=favo(&|$)/.test(L.search.slice(1))){
    // ハーメルンのお気に入り(/?mode=favo):ページの HTML から読み取る。作品(#favo_list の div[id^=favo-id])ごとに、見出し(h3)の題名のリンク(作品のページ https://syosetu.org/novel/作品ID/)と「（作者：…）」を取る。
    // 次のページは、ページ送りのリンク(…page=2)。見つからなくても「一覧：N件」より少なければ &page= を付けて読む。新しい作品が出なくなったら終わり
    var hz={},
      hu='/?mode=favo';
    var hr=function(d){
      var nw=0;
      [].forEach.call(d.querySelectorAll('#favo_list [id^="favo-id"] h3'),function(h){
        var a=h.querySelector('a[href*="/novel/"]'),
          m=a&&(a.getAttribute('href')||'').match(/\/novel\/(\d+)/),
          w=(h.textContent||'').match(/（作者：([^）]*)）/);
        if(!m||hz[m[1]])return;
        hz[m[1]]=1;
        nw++;
        add(a.textContent,'','https://syosetu.org/novel/'+m[1]+'/',w?w[1].replace(/\s+/g,' ').trim():'')
      });
      return nw
    };
    var hp=function(){
      prog();
      fetch(hu,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
        var d=new DOMParser().parseFromString(t,'text/html'),
          nw=hr(d),
          tm=((d.body&&d.body.textContent)||'').match(/一覧：\s*(\d+)\s*件/),
          nl=d.querySelector('a[href*="mode=favo"][href*="page='+(pg+1)+'"]');
        if(pg===1&&!d.getElementById('favo_list')&&!o.length)throw 0;
        if(nw&&pg<200&&(nl||tm&&o.length<+tm[1])){pg++;hu=nl?nl.getAttribute('href'):'/?mode=favo&page='+pg;setTimeout(hp,400)}else out()
      })['catch'](function(){if(o.length)out();else fail()})
    };
    hp();
  }else if(H==='www.pixiv.net'&&(/^\/(en\/)?users\/\d+\/bookmarks/.test(P)||P==='/bookmark.php')){
    // pixiv のブックマーク:画面と同じく /ajax/user/ユーザーID/novels/bookmarks(小説)と /ajax/user/ユーザーID/illusts/bookmarks(イラスト・漫画)を、
    // 公開(rest=show)・非公開(rest=hide)ごとに offset をずらして読む。ユーザーIDは、ページに埋め込まれたログイン中の人の ID(なければアドレスの /users/ID/)。
    // 漫画(illustType 1)だけを入れ、イラストは入れない。消された作品・見られない作品(isMasked)は除く。
    // 小説のリンクは https://www.pixiv.net/novel/show.php?id=作品ID、漫画は https://www.pixiv.net/artworks/作品ID。シリーズの小説はシリーズ名を付ける(フォルダにまとまる)。
    // 表紙の画像は、pixiv 以外のページからは表示できないので入れない
    var xn=document.getElementById('__NEXT_DATA__'),
      xg=xn&&(xn.textContent||'').match(/"gaUserData":\{[^}]*"userId":"(\d+)"/),
      xm=P.match(/^\/(?:en\/)?users\/(\d+)\//),
      xu=xg?xg[1]:xm?xm[1]:'',
      xq=[['novels','show'],['novels','hide'],['illusts','show'],['illusts','hide']],
      xi=0,
      xo=0;
    var xp=function(){
      if(xi>=xq.length){out();return}
      prog();
      var q=xq[xi];
      fetch('/ajax/user/'+xu+'/'+q[0]+'/bookmarks?tag=&offset='+xo+'&limit='+(q[0]==='novels'?24:48)+'&rest='+q[1]+'&lang=ja',{credentials:'include'}).then(js).then(function(d){
        var b=d&&!d.error&&d.body,
          it=b&&b.works;
        if(!Array.isArray(it))throw 0;
        it.forEach(function(w){
          if(!w||w.isMasked||!/^\d+$/.test(String(w.id||'')))return;
          if(q[0]==='novels')add(de(w.title),'','https://www.pixiv.net/novel/show.php?id='+w.id,de(w.userName||''),'',typeof w.seriesTitle==='string'&&w.seriesTitle?{series:de(w.seriesTitle)}:null);
          else if(+w.illustType===1)add(de(w.title),'','https://www.pixiv.net/artworks/'+w.id,de(w.userName||''))
        });
        xo+=it.length;
        if(it.length&&xo<(+b.total||0)&&xo<20000)setTimeout(xp,400);else{xi++;xo=0;setTimeout(xp,400)}
      })['catch'](function(){if(xi===0&&!o.length){fail();return}xi++;xo=0;xp()})
    };
    if(!xu){document.title=T;alert('pixiv にログインしてから、ブックマークのページで押してください。');return}
    xp();
  }else if(H==='booklive.jp'&&P.indexOf('/my/book-shelf')===0){
    // ブックライブの My本棚:/my/book-shelf をページの HTML として読む(作品ごとに1つ。シリーズは「作品一覧へ」の先にまとまっている)。
    // 作品(ul.search_item_list の li.item)ごとに、題名のリンク(.title_ellipsis a。作品のページ /product/index/title_id/作品ID/vol_no/巻)・著者(.author_ellipsis a)・表紙(.picture img)を取る。
    // 次のページは、ページ送りの番号のリンク(.page_nav)。見つからなくても「1～N件目 / M件」の M より少なければ ?page= を付けて読む。新しい作品が出なくなったら終わり
    var bz={},
      bu='/my/book-shelf',
      bx=function(h){try{return im(new URL(h,L.origin).href)}catch(e){return ''}};
    var br=function(d){
      var nw=0;
      [].forEach.call(d.querySelectorAll('ul.search_item_list > li.item'),function(li){
        var a=li.querySelector('.title_ellipsis a[href*="/product/index/title_id/"]'),
          m=a&&(a.getAttribute('href')||'').match(/title_id\/(\d+)/),
          ie=li.querySelector('.picture img'),
          wa=[].map.call(li.querySelectorAll('.author_ellipsis a'),function(x){return x.textContent.replace(/\s+/g,' ').trim()}).filter(Boolean);
        if(!m||bz[m[1]])return;
        bz[m[1]]=1;
        nw++;
        add(a.textContent,'',L.origin+a.getAttribute('href').replace(/^https?:\/\/[^\/]+/,''),wa.join(', '),ie?bx(ie.getAttribute('src')||''):'')
      });
      return nw
    };
    var bp=function(){
      prog();
      fetch(bu,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
        var d=new DOMParser().parseFromString(t,'text/html'),
          nw=br(d),
          tm=((d.querySelector('.page_nav p')||{}).textContent||'').match(/\/\s*(\d+)\s*件/),
          nl=null;
        [].forEach.call(d.querySelectorAll('.page_nav li:not(.page_stop) a[href]'),function(a){if(a.textContent.trim()===String(pg+1))nl=a});
        if(pg===1&&!d.getElementById('bookshelf-hidden_form')&&!d.querySelector('.page_nav')&&!o.length)throw 0;
        if(nw&&pg<200&&(nl||tm&&o.length<+tm[1])){pg++;bu=nl?nl.getAttribute('href'):'/my/book-shelf?page='+pg;setTimeout(bp,400)}else out()
      })['catch'](function(){if(o.length)out();else fail()})
    };
    bp();
  }else if(H==='play.google.com'&&P.indexOf('/books')===0&&P.indexOf('/books/reader')!==0){
    // Google Play ブックスのライブラリ(/books):ページを後から組み立てるので、本の枠(gpb-volume-card の .card.ebook)が出るのを待って読む。
    // 題名(a.title)・著者(a.author)・表紙(img.refresh-cover-image)・リンク(読む画面 /books/reader?id=本のID)を取る。
    // 続きは、いちばん下の本までスクロールすると出る。ページ送りの「次」のボタンがあれば押す。新しい本が出なくなったら終わり。
    // 画面が使うデータの取り出し口は、ログインの署名つきなので使わない
    var gz={},
      gt=0,
      gq=0;
    var gr=function(){
      var nw=0;
      [].forEach.call(document.querySelectorAll('gpb-volume-card .card.ebook'),function(c){
        var a=c.querySelector('a.title[href*="id="]')||c.querySelector('a.card-link[href*="id="]'),
          m=a&&(a.getAttribute('href')||'').match(/[?&]id=([^&]+)/),
          wa=c.querySelector('a.author'),
          ie=c.querySelector('img.refresh-cover-image, .cover img');
        if(!m||gz[m[1]])return;
        gz[m[1]]=1;
        nw++;
        var gi='';
        try{gi=ie?im(new URL(ie.getAttribute('src')||'',L.origin).href):''}catch(e){}
        add(a.getAttribute('title')||a.textContent,'','https://play.google.com/books/reader?id='+m[1],wa?wa.textContent.replace(/\s+/g,' ').trim():'',gi)
      });
      return nw
    };
    var gp=function(){
      prog();
      if(gr())gq=0;else gq++;
      gt++;
      if(gq>=(o.length?3:16)||gt>300){
        var nb=null;
        [].forEach.call(document.querySelectorAll('.page-controls button'),function(b){
          if(/次|Next/i.test((b.getAttribute('aria-label')||'')+' '+b.textContent)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true')nb=b
        });
        if(nb&&o.length&&gt<=300){nb.click();gq=0;setTimeout(gp,1500);return}
        if(o.length)out();else{
          document.title=T;
          alert('ライブラリの本が見つかりませんでした。Google にログインして、Google Play ブックスのライブラリ(play.google.com/books)を開いてから押してください。')
        }
        return
      }
      var cs=document.querySelectorAll('gpb-volume-card');
      if(cs.length)cs[cs.length-1].scrollIntoView();
      setTimeout(gp,o.length?700:500)
    };
    gp();
  }else if(H==='dbook.docomo.ne.jp'&&P.indexOf('/my/holdbooks')===0){
    // dブックの「購入した本」(/my/holdbooks/):ページの HTML から読み取る。作品(.m-basic-card)ごとに、題名(.m-basic-card__title)・著者(.m-basic-card__author)・表紙・作品の本棚(/my/holdbooks/ID/)を取る。
    // 次のページは、ページ送りの番号のリンク(.m-pager)。番号のリンクがなく、ほかのページへのリンクだけあるときは ?page= を付けて読む。リンクがなければ(1ページだけ)終わり。新しい作品が出なくなったら終わり
    // そのあと作品ごとに、作品の本棚(/my/holdbooks/ID/?order=a。1巻から)を開いて、巻(.m-basic-card)を1冊ずつ取り出す。巻のリンクは本のページ(/item/…/)。
    // 2冊以上ならシリーズ名(見出し .o-mypage-page-header__title)を付けてフォルダにまとめる。著者は見出しの下(.o-mypage-page-header__subtext)。
    // 前に作品の本棚のリンクで取り込んだ本(was)は、巻のリンクの本に置き換える
    var dz={},
      dt=[],
      du='/my/holdbooks/';
    var dg=function(u){
      return fetch(u,{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){return new DOMParser().parseFromString(t,'text/html')})
    };
    var dn=function(d,n){
      var r=null;
      [].forEach.call(d.querySelectorAll('.m-pager__list a[href]'),function(a){if(a.textContent.trim()===String(n))r=a.getAttribute('href')});
      return r
    };
    var dr=function(d){
      var nw=0;
      [].forEach.call(d.querySelectorAll('.o-basic-card-list__item .m-basic-card'),function(c){
        var a=c.querySelector('a[href*="/my/holdbooks/"]'),
          te=c.querySelector('.m-basic-card__title'),
          ae=c.querySelector('.m-basic-card__author'),
          ie=c.querySelector('.m-basic-card__image img'),
          m=a&&(a.getAttribute('href')||'').match(/\/my\/holdbooks\/([^\/?#]+)/);
        if(!m||!te||dz[m[1]])return;
        dz[m[1]]=1;
        nw++;
        var im2='';
        try{im2=ie?im(new URL(ie.getAttribute('src')||'',L.origin).href):''}catch(e){}
        dt.push({t:te.textContent.replace(/\s+/g,' ').trim(),u:'https://dbook.docomo.ne.jp/my/holdbooks/'+m[1]+'/',au:ae?ae.textContent.replace(/\s+/g,' ').trim():'',img:im2})
      });
      return nw
    };
    var dv=function(i){
      if(i>=dt.length){out();return}
      var x=dt[i],
        vs=[],
        vz={},
        sn='',
        sa='',
        sp=1;
      var fin=function(){
        if(vs.length>1)vs.forEach(function(y){add(y.t,'',y.u,sa||x.au,y.img,{series:sn||x.t,simg:x.img,was:x.u})});
        else if(vs.length)add(vs[0].t,'',vs[0].u,sa||x.au,vs[0].img||x.img,{was:x.u});
        else add(x.t,'',x.u,x.au,x.img);
        prog();
        setTimeout(function(){dv(i+1)},300)
      };
      var vf=function(u){
        dg(u).then(function(d){
          var h=d.querySelector('.o-mypage-page-header__title'),
            b=d.querySelector('.o-mypage-page-header__subtext'),
            nw=0,
            nl=null;
          if(h&&!sn)sn=h.textContent.replace(/\s+/g,' ').trim();
          if(b&&!sa)sa=b.textContent.replace(/\s+/g,' ').trim();
          [].forEach.call(d.querySelectorAll('.o-basic-card-list__item .m-basic-card'),function(c){
            var a=c.querySelector('a[href*="/item/"]'),
              te=c.querySelector('.m-basic-card__title'),
              ie=c.querySelector('.m-basic-card__image img'),
              vu='',
              vi='';
            try{vu=new URL(a.getAttribute('href'),L.origin).href}catch(e){}
            if(!vu||!te||vz[vu])return;
            vz[vu]=1;
            nw++;
            try{vi=ie?im(new URL(ie.getAttribute('src')||'',L.origin).href):''}catch(e){}
            vs.push({t:te.textContent,u:vu,img:vi})
          });
          nl=dn(d,sp+1);
          if(nw&&nl&&sp<30){sp++;setTimeout(function(){vf(nl)},300)}else fin()
        })['catch'](fin)
      };
      vf(x.u+'?order=a')
    };
    var dp=function(){
      document.title='取得中 '+dt.length+'作品…';
      dg(du).then(function(d){
        var nw=dr(d),
          nl=dn(d,pg+1),
          pa=d.querySelector('.m-pager__list a[href]');
        if(pg===1&&!d.querySelector('.p-card-list, .o-mypage-page-header')&&!dt.length)throw 0;
        if(nw&&pa&&pg<200){pg++;du=nl||'/my/holdbooks/?page='+pg;setTimeout(dp,400)}else dv(0)
      })['catch'](function(){if(dt.length)dv(0);else fail()})
    };
    dp();
  }else if(H==='www.mangazenkan.com'&&P.indexOf('/mypage/mybooks')===0){
    // 漫画全巻ドットコムの電子書籍本棚:画面が使う /api/v2/ebook/titles/?hide_hidden=1&page=N を読む(contents.object_list に作品ごとの title_id・title_name・thumbnail_url、contents.max_page が最後のページ)。
    // 作品のページは https://www.mangazenkan.com/mypage/mybooks/title/作品ID/。著者は一覧にない
    // そのあと作品ごとに、作品のページが使う /api/v2/ebook/title/作品ID/ を読んで、巻(contents.object_list の content_name・thumbnail_url・product_id・order_in_title)を1冊ずつ取り出す。
    // 巻のリンクは、作品のページに巻の商品ID を付けたもの(…/title/作品ID/?vol=商品ID)。2冊以上ならシリーズ名(contents.title.title_name)を付けてフォルダにまとめる。
    // 前に作品のページのリンクで取り込んだ本(was)は、巻のリンクの本に置き換える
    var mt=[],
      mz={};
    var mv=function(i){
      if(i>=mt.length){out();return}
      var x=mt[i];
      var fin=function(vs,sn){
        if(vs.length>1)vs.forEach(function(y){add(y.t,'',y.u,'',y.img,{series:sn||x.t,simg:x.img,was:x.u})});
        else if(vs.length)add(vs[0].t,'',vs[0].u,'',vs[0].img||x.img,{was:x.u});
        else add(x.t,'',x.u,'',x.img);
        prog();
        setTimeout(function(){mv(i+1)},300)
      };
      fetch('/api/v2/ebook/title/'+x.id+'/',{credentials:'include'}).then(js).then(function(d){
        var c=d&&d.contents,
          it=c&&Array.isArray(c.object_list)?c.object_list.slice():[],
          vs=[],
          vz={};
        it.sort(function(a,b){return (+(a&&a.order_in_title)||0)-(+(b&&b.order_in_title)||0)});
        it.forEach(function(v){
          var pid=String((v&&v.product_id)||''),
            vi='';
          if(!/^\w+$/.test(pid)||vz[pid])return;
          vz[pid]=1;
          try{vi=im(new URL(v.thumbnail_url||'',L.origin).href)}catch(e){}
          vs.push({t:de(v.content_name||v.product_name||''),u:x.u+'?vol='+pid,img:vi})
        });
        fin(vs,c&&c.title&&c.title.title_name?de(c.title.title_name):'')
      })['catch'](function(){fin([],'')})
    };
    var mp=function(){
      document.title='取得中 '+mt.length+'作品…';
      fetch('/api/v2/ebook/titles/?hide_hidden=1&page='+pg,{credentials:'include'}).then(js).then(function(d){
        var c=d&&d.contents,
          it=c&&c.object_list;
        if(!Array.isArray(it))throw 0;
        it.forEach(function(b){
          var id=String((b&&b.title_id)||''),
            im2='';
          if(!/^\d+$/.test(id)||mz[id])return;
          mz[id]=1;
          try{im2=im(new URL(b.thumbnail_url||'',L.origin).href)}catch(e){}
          mt.push({id:id,t:de(b.title_name),u:'https://www.mangazenkan.com/mypage/mybooks/title/'+id+'/',img:im2})
        });
        if(it.length&&pg<(+c.max_page||1)&&pg<200){pg++;setTimeout(mp,400)}else mv(0)
      })['catch'](function(){if(mt.length)mv(0);else fail()})
    };
    mp();
  }else if(H==='www.dlsite.com'&&/\/download\/productlist|\/mypage\/userbuy/.test(P)){
    // DLsite の購入履歴(/mypage/userbuy)と、注文ごとのダウンロード(/download/productlist/=/order_no/…):作品の行から読み取る。ページの HTML なので、いま開いているページを先に読む。
    // 行は、作品の表(table.work_list_main)の行。なければ、作品のページへのリンク(/work/=/product_id/)を含む行(tr・li)。
    // 取り込むのは本として読むもの(ジャンルのアイコンが マンガ icon_MNG・ノベル icon_NRE)だけ。ゲーム・音声・動画・CG集などは入れない(ジャンルのアイコンがない行は入れる)。
    // 題名(.work_name a)・サークル(.maker_name)・作品のページ(/work/=/product_id/RJ番号.html)・表紙を取る。次のページは、/page/N のリンク
    var lz={},
      lk={MNG:1,NRE:1},
      lskip=0;
    var lw=function(d){
      var r=[].slice.call(d.querySelectorAll('table.work_list_main tr'));
      if(!r.length)[].forEach.call(d.querySelectorAll('a[href*="/work/=/product_id/"]'),function(a){var x=a.closest('tr')||a.closest('li');if(x&&r.indexOf(x)<0)r.push(x)});
      return r
    };
    var lr=function(d){
      var nw=0;
      lw(d).forEach(function(tr){
        var a=tr.querySelector('.work_name a[href*="/work/"]');
        if(!a)[].forEach.call(tr.querySelectorAll('a[href*="/work/=/product_id/"]'),function(y){if(!a&&y.textContent.trim())a=y});
        var m=a&&(a.getAttribute('href')||'').match(/product_id\/([A-Z]{2}\d+)/),
          ok=false,
          ga=false,
          gs=tr.querySelectorAll('[class^="icon_"], [class*=" icon_"]'),
          we=tr.querySelector('.maker_name'),
          so=tr.querySelector('.work_thumb source[srcset]'),
          ie=tr.querySelector('.work_thumb img'),
          iu='';
        if(!m||!a.textContent.trim()||lz[m[1]])return;
        lz[m[1]]=1;
        nw++;
        [].forEach.call(gs,function(x){var g=(x.className.match(/(?:^|\s)icon_([A-Z]{3})(?:\s|$)/)||[])[1];if(g&&lk[g])ok=true;if(g)ga=true});
        if(!ok&&ga){lskip++;return}
        try{iu=im(new URL((so?so.getAttribute('srcset').split(' ')[0]:ie?ie.getAttribute('src'):'')||'','https://www.dlsite.com/').href)}catch(e){}
        add(a.textContent,'','https://www.dlsite.com'+a.getAttribute('href').replace(/^https?:\/\/[^\/]+/,''),we?we.textContent.replace(/\s+/g,' ').trim():'',iu)
      });
      return nw
    };
    var lp=function(d){
      prog();
      var nw=lr(d),
        nl=d.querySelector('a[href*="/page/'+(pg+1)+'"]');
      if(nw&&nl&&pg<200){
        pg++;
        fetch(nl.getAttribute('href'),{credentials:'include'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
          setTimeout(function(){lp(new DOMParser().parseFromString(t,'text/html'))},400)
        })['catch'](function(){if(o.length)out();else fail()})
      }else if(o.length)out();else{
        document.title=T;
        alert(lskip?'本として読める作品(マンガ・ノベル)が見つかりませんでした。ゲーム・音声などは取り込みません。':'このページからは作品を読み取れませんでした。DLsite にログインして、購入履歴のページで押してください。')
      }
    };
    lp(document);
  }else if(H==='play.dlsite.com'){
    // DLsite Play のライブラリ(play.dlsite.com):ページを後から組み立て、見えている作品の行(data-index)だけを出すので、いちばん下の行までスクロールしながら読む。
    // 作品(a[href*="/work/作品番号"] の中に作品名 [class*="_workName_"] があるもの)ごとに、題名・作者(_authorName_。空ならサークル _makerName_)・表紙・リンク(https://play.dlsite.com/work/作品番号)を取る。
    // 取り込むのは本として読むもの(ジャンルの札 [class*="_label_"] が data-variant="books" か、マンガ・ノベルなど)だけ。札がない作品は入れる。新しい作品が出なくなったら終わり
    var yz={},
      yt=0,
      yq=0,
      ys=0;
    var yr=function(){
      var nw=0;
      [].forEach.call(document.querySelectorAll('a[href*="/work/"]'),function(a){
        var m=(a.getAttribute('href')||'').match(/\/work\/([A-Z]{2}\d+)/),
          ne=a.querySelector('[class*="_workName_"]');
        if(!m||!ne||yz[m[1]])return;
        yz[m[1]]=1;
        nw++;
        var lb=a.querySelectorAll('[class*="_label_"]'),
          bk=!lb.length;
        [].forEach.call(lb,function(x){if(x.getAttribute('data-variant')==='books'||/マンガ|ノベル|小説|書籍|コミック|劇画/.test(x.textContent))bk=true});
        if(!bk){ys++;return}
        var ae=a.querySelector('[class*="_authorName_"]'),
          me=a.querySelector('[class*="_makerName_"]'),
          ie=a.querySelector('img[class*="_image_"]')||a.querySelector('img'),
          w=(ae&&ae.textContent.trim())||(me&&me.textContent.trim())||'',
          yi='';
        try{yi=ie?im(new URL(ie.getAttribute('src')||'',L.origin).href):''}catch(e){}
        add(ne.textContent,'','https://play.dlsite.com/work/'+m[1],w.replace(/\s+/g,' '),yi)
      });
      return nw
    };
    var yp=function(){
      prog();
      if(yr())yq=0;else yq++;
      yt++;
      if(yq>=((o.length||ys)?4:16)||yt>600){
        if(o.length)out();else{
          document.title=T;
          alert(ys?'本として読める作品(マンガ・ノベル)が見つかりませんでした。音声・ゲームなどは取り込みません。':'ライブラリの作品が見つかりませんでした。DLsite にログインして、DLsite Play のライブラリ(play.dlsite.com)を開いてから押してください。')
        }
        return
      }
      var cs=document.querySelectorAll('[data-index]');
      if(cs.length)cs[cs.length-1].scrollIntoView();
      setTimeout(yp,(o.length||ys)?700:500)
    };
    yp();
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
    toast((r.added?r.added+'冊を本棚に追加しました。':'新しい本はありませんでした。')+(r.fill?'(登録済みの'+r.fill+'冊の著者・表紙などを更新)':'')+(r.grouped?'(シリーズの'+r.grouped+'冊をフォルダにまとめました)':'')+(r.skip?'(ゴミ箱・削除済みの'+r.skip+'冊は入れませんでした)':''),(r.added||r.fill||r.grouped)?u:undefined);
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
