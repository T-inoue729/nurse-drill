let deferredInstall=null;
const $=id=>document.getElementById(id);
const KEY='nurse-drill-v1',SKEY='nurse-drill-subj',FKEY='nurse-drill-fmt',MKEY='nurse-drill-mock';
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const setLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const uniq=a=>[...new Set(a)];
const SUBJ={kiso:'基礎看護・成人',boshi:'母性・小児',koshu:'公衆衛生'};
const DR={calc:{name:'計算',desc:'数値は毎回かわる。国試形式で入力',ic:'計'},graph:{name:'図表の読み取り',desc:'グラフ・目盛・表から数値を読んで計算',ic:'図'},know:{name:'基本知識・用語',desc:'公式の意味・単位・しくみを4択で',ic:'知'},fact:{name:'暗記（基準値・定義）',desc:'目安の値・指標の分母や定義など',ic:'暗'}};
/* ===== 問題リストを作る ===== */
const Q=[];
K.forEach((r,i)=>Q.push({id:'k'+i,subj:r[0],unit:r[1],drill:'know',make:()=>({p:r[2],a:r[3],d:shuf(r[4]).slice(0,3),why:r[5]})}));
(()=>{
 const pool={};F.forEach((r,i)=>{const key=r[0]+'|'+r[1]+'|'+r[3];(pool[key]=pool[key]||[]).push({r,i})});
 Object.values(pool).forEach(rows=>{
  const vals=uniq(rows.map(x=>x.r[4]));
  rows.forEach(({r,i})=>{
   const [s,u,n,at,v]=r;const others=vals.filter(x=>x!==v);
   if(others.length>=2)Q.push({id:'f'+i,subj:s,unit:u,drill:'fact',make:()=>({p:at==='答え'?`${n}は？`:`「${n}」の${at}は？`,a:v,d:shuf(others).slice(0,3),why:`${n}の${at}：<b>${v}</b>`})});
   const uniqV=rows.filter(x=>x.r[4]===v).length===1;
   const names=uniq(rows.filter(x=>x.r[4]!==v).map(x=>x.r[2]));
   if(uniqV&&at!=='答え'&&names.length>=2)Q.push({id:'r'+i,subj:s,unit:u,drill:'fact',make:()=>({p:`${at}が「${v}」なのはどれ？`,a:n,d:shuf(names).slice(0,3),why:`${n}の${at}：<b>${v}</b>`})});
  });
 });
})();
CALC.forEach(g=>Q.push({id:g.id,subj:g.subj,unit:g.unit,drill:g.drill||'calc',make:()=>{const q=g.fn();return {...q,p:q.p.replace(/\n/g,'<br>')}}}));
let P=LS(KEY,{});
let subj=LS(SKEY,'kiso');if(!SUBJ[subj])subj='kiso';
let fmt=LS(FKEY,'num');if(fmt!=='num'&&fmt!=='opt')fmt='num';
let unit='';
const mastered=id=>(P[id]?.s||0)>=2;
const stat=qs=>({n:qs.length,m:qs.filter(q=>mastered(q.id)).length});
const sq=()=>Q.filter(q=>q.subj===subj);
const unitsOf=()=>(UN[subj]||[]).filter(u=>sq().some(q=>q.unit===u));
const pool=(t)=>{let a=sq();if(t==='wrong')return a.filter(q=>P[q.id]?.last==='ng');if(unit)a=a.filter(q=>q.unit===unit);return t==='all'?a:a.filter(q=>q.drill===t)};
const isNum=m=>fmt==='num'&&m.num;
/* ===== 数字を並べる解答欄（国家試験形式：桁ごとに0〜9から選ぶ） ===== */
function numWidget(box,s,onChange,locked){
 const dp=s.indexOf('.'),digs=s.replace('.','').length,sel=Array(digs).fill(null);
 const dec=dp<0?digs:dp; // 整数部の桁数
 let h='<div class="nrow">';
 for(let i=0;i<digs;i++){
  if(i===dec&&dp>=0)h+='<div class="ndot" aria-hidden="true">.</div>';
  h+=`<div class="ncol" data-c="${i}"><div class="nshow" id="ns${i}">□</div>${[0,1,2,3,4,5,6,7,8,9].map(d=>`<button class="nb" data-d="${d}" aria-label="${i+1}けた目 ${d}">${d}</button>`).join('')}</div>`;
 }
 h+='</div>';box.innerHTML=h;
 const val=()=>sel.some(x=>x===null)?null:sel.map((x,i)=>(i===dec&&dp>=0?'.':'')+x).join('');
 box.querySelectorAll('.nb').forEach(b=>b.onclick=()=>{
  if(locked&&locked())return;const c=+b.parentNode.dataset.c,d=+b.dataset.d;sel[c]=d;
  b.parentNode.querySelectorAll('.nb').forEach(x=>x.classList.toggle('on',x===b));
  $('ns'+c).textContent=d;onChange(val())});
 return {val,paint:(ans,ok)=>{ // 採点後：正解の桁を緑、選んだ桁を赤で示す
  const cs=s.replace('.','');
  box.querySelectorAll('.ncol').forEach(col=>{const c=+col.dataset.c;col.querySelectorAll('.nb').forEach(b=>{b.disabled=true;const d=+b.dataset.d;if(d===+cs[c])b.classList.add('ok');else if(sel[c]===d)b.classList.add('ng')})})}};
}
/* ===== 画面 ===== */
function home(){
 const all=stat(sq()),wr=pool('wrong').length,us=unitsOf();
 if(unit&&!us.includes(unit))unit='';
 $('app').innerHTML=`
 <header class="top"><div><h1>看護師国家試験 計算ドリル</h1><div class="sub">計算・知識・図表を、すきま時間のクイズで｜日南学園高等学校</div></div>
 <div class="total"><b>${all.m}</b> / ${all.n} 習得<div class="bar"><i style="width:${all.n?all.m/all.n*100:0}%"></i></div></div></header>
 <div class="seg">${Object.keys(SUBJ).map(k=>`<button data-s="${k}" aria-pressed="${k===subj}">${SUBJ[k]}</button>`).join('')}</div>
 <h2>範囲をえらぶ</h2><div class="chips"><button class="chip" data-u="" aria-pressed="${unit===''}">全範囲</button>${us.map(u=>`<button class="chip" data-u="${u}" aria-pressed="${unit===u}">${u}</button>`).join('')}</div>
 <h2>計算・図表の解答形式</h2><div class="seg two"><button data-f="num" aria-pressed="${fmt==='num'}">数字を並べる<small>国家試験の形式</small></button><button data-f="opt" aria-pressed="${fmt==='opt'}">4択<small>選択肢から選ぶ</small></button></div>
 <div class="row2"><button class="big" data-go="all">ぜんぶ混ぜて10問</button><button class="big ghost" data-go="wrong" ${wr?'':'disabled'}>${wr?`復習する<small>まちがえた問題 あと${wr}問（最大10問）</small>`:`復習する<small>復習する問題はありません</small>`}</button></div>

 <h2>模擬テスト</h2><div class="card mockc"><span class="ic">模</span><span class="tx"><b>国家試験形式 模擬10問</b><small>計算4・図表2・知識2・暗記2。時間を計って解き、終わってから採点します</small><span class="chips" style="margin-top:8px">${[10,15,20].map(m=>`<button class="chip" data-mm="${m}" aria-pressed="${m===mockMin}">${m}分</button>`).join('')}</span><button class="big" id="mgo" style="margin-top:8px">スタート</button>${(()=>{const H=LS(MKEY,[]).filter(h=>h.s===subj).slice(-3).reverse();return H.length?`<span class="n">最近：${H.map(h=>`${h.d} ${h.sc}/${h.n}（${fmtTime(h.sec)}）`).join('　')}</span>`:''})()}</span></div>
 <h2>ドリルをえらぶ</h2><div class="grid">${Object.keys(DR).map(t=>{const qs=pool(t),s=stat(qs);
  return `<button class="card" data-go="${t}" ${qs.length?'':'disabled'}><span class="ic">${DR[t].ic}</span><span class="tx"><b>${DR[t].name}</b><small>${DR[t].desc}</small>
  <span class="n">${s.m} / ${s.n} 習得</span><span class="bar"><i style="width:${s.n?s.m/s.n*100:0}%"></i></span></span></button>`}).join('')}</div>
 <h2>スマホにインストール（ネットなしで使う）</h2><div class="card inst"><div id="offst" class="offst">確認中…</div><button class="btn" id="instbtn" hidden>ホーム画面に追加する</button><details><summary>追加のしかた</summary><p><b>iPhone（Safari）</b>：下の共有ボタン → 「ホーム画面に追加」。</p><p><b>Android（Chrome）</b>：右上のメニュー → 「アプリをインストール」または「ホーム画面に追加」。</p><p>最初の1回だけネットにつないで開くと、問題がすべて端末に保存されます。その後は機内モードでも使えます。</p></details></div>
 <div class="tools"><button class="btn" id="exp">記録を書き出す</button><button class="btn" id="imp">記録を読み込む</button><button class="btn" id="rst">記録をリセット</button></div>
 <div id="bk" hidden><div id="bkh" class="sub"></div><textarea id="bkt" rows="4"></textarea><div class="tools"><button class="btn" id="bkok"></button><button class="btn" id="bkx">閉じる</button><span id="bkm"></span></div></div>
 <p class="foot">看護師国家試験に向けた学習用に作成した、独自の問題です（過去問や市販の問題集・参考書の問題文・解説は使っていません）。薬の名前や数値はすべて架空で、実際の看護や投薬には使わないでください。基準値は目安で、施設や文献によって異なります。2回続けて正解すると「習得」。計算問題は数値が毎回かわります。内容は教科書や最新の指針で確認してください。</p>`;
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>start(b.dataset.go));
 document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{subj=b.dataset.s;unit='';setLS(SKEY,subj);home()});
 document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{unit=b.dataset.u;home()});
 document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{fmt=b.dataset.f;setLS(FKEY,fmt);home()});
 document.querySelectorAll('[data-mm]').forEach(b=>b.onclick=()=>{mockMin=+b.dataset.mm;setLS('nurse-drill-mockmin',mockMin);home()});
 $('mgo').onclick=mockStart;
 backup();offStatus();
}
/* ===== 模擬テスト（10問・時間つき） ===== */
let mockMin=+LS('nurse-drill-mockmin',15);if(![10,15,20].includes(mockMin))mockMin=15;
let mk=null;
const fmtTime=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function mockPick(){
 const out=[];const plan={calc:4,graph:2,know:2,fact:2};
 const base=sq().filter(q=>!unit||q.unit===unit);const used=new Set();
 Object.keys(plan).forEach(t=>{shuf(base.filter(q=>q.drill===t)).slice(0,plan[t]).forEach(q=>{out.push(q);used.add(q.id)})});
 shuf(base.filter(q=>!used.has(q.id))).slice(0,Math.max(0,10-out.length)).forEach(q=>out.push(q));
 return shuf(out).slice(0,10);
}
function mockStart(){
 const qs=mockPick();if(qs.length<2)return;
 mk={qs:qs.map(q=>{const m=q.make();return {q,m,num:isNum(m),opts:shuf([m.a,...m.d]),ans:-1,val:null}}),i:0,min:mockMin,t0:Date.now(),end:Date.now()+mockMin*60000,done:false};
 clearInterval(mk.timer);mk.timer=setInterval(mtick,1000);mshow();
}
function mtick(){
 if(!mk||mk.done)return;const left=Math.max(0,Math.ceil((mk.end-Date.now())/1000));
 const el=$('mt');if(el){el.textContent='残り '+fmtTime(left);el.classList.toggle('low',left<=60)}
 if(left<=0)mfinish(true);
}
const mAnswered=x=>x.num?x.val!==null:x.ans>=0;
function mshow(){
 const c=mk.qs[mk.i],n=mk.qs.length;
 $('app').innerHTML=`<div class="qh"><button class="back" id="mq">◀ やめる</button><span class="mtime" id="mt"></span><span class="tag">${mk.i+1} / ${n}</span></div>
 <div class="mdots">${mk.qs.map((x,j)=>`<button class="md${j===mk.i?' cur':''}${mAnswered(x)?' done':''}" data-j="${j}" aria-label="${j+1}問目">${j+1}</button>`).join('')}</div>
 <div class="qbox"><div class="qtext">${c.m.p}</div></div>
 ${c.num?`<div class="numans"><div id="nbox"></div><div class="nunit">単位：${c.m.num.u||'（なし）'}</div></div>`:`<div class="opts">${c.opts.map((o,k)=>`<button class="opt${c.ans===k?' sel':''}" data-k="${k}">${o}</button>`).join('')}</div>`}
 <div class="row2"><button class="big ghost" id="mp" ${mk.i?'':'disabled'}>◀ 前へ</button>${mk.i<n-1?'<button class="big" id="mn">次へ ▶</button>':'<button class="big" id="mf">終了して採点</button>'}</div>
 ${mk.i<n-1?'<div class="row2"><button class="big ghost" id="mf2">ここで終了して採点</button></div>':''}
 <p class="sub">答えは選びなおせます。上の番号で、ほかの問題に移れます。</p>`;
 mtick();
 $('mq').onclick=()=>{if(confirm('やめると、この模擬テストの結果は保存されません。ホームに戻りますか？')){clearInterval(mk.timer);mk=null;home()}};
 document.querySelectorAll('.md').forEach(b=>b.onclick=()=>{mk.i=+b.dataset.j;mshow();window.scrollTo(0,0)});
 if(c.num){const w=numWidget($('nbox'),c.m.num.s,v=>{c.val=v;document.querySelectorAll('.md')[mk.i].classList.toggle('done',v!==null)});
  if(c.sel){/* 前に選んだ桁を復元 */ c.sel.forEach((d,ci)=>{if(d!==null){const b=document.querySelector(`.ncol[data-c="${ci}"] .nb[data-d="${d}"]`);if(b)b.click()}})}
  const keep=()=>{c.sel=[...document.querySelectorAll('.ncol')].map(col=>{const b=col.querySelector('.nb.on');return b?+b.dataset.d:null})};
  document.querySelectorAll('.nb').forEach(b=>b.addEventListener('click',keep));}
 else document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{c.ans=+b.dataset.k;document.querySelectorAll('.opt').forEach(x=>x.classList.toggle('sel',x===b));document.querySelectorAll('.md')[mk.i].classList.add('done')});
 if($('mp'))$('mp').onclick=()=>{mk.i--;mshow();window.scrollTo(0,0)};
 if($('mn'))$('mn').onclick=()=>{mk.i++;mshow();window.scrollTo(0,0)};
 const fin=()=>{const un=mk.qs.filter(x=>!mAnswered(x)).length;if(!un||confirm(`まだ答えていない問題が ${un} 問あります。採点しますか？`))mfinish(false)};
 if($('mf'))$('mf').onclick=fin;if($('mf2'))$('mf2').onclick=fin;
}
function mfinish(timeup){
 if(!mk||mk.done)return;mk.done=true;clearInterval(mk.timer);
 const used=Math.min(mk.min*60,Math.round((Date.now()-mk.t0)/1000));const n=mk.qs.length;
 let sc=0;const byU={};
 mk.qs.forEach(x=>{const ans=mAnswered(x);const ok=ans&&(x.num?x.val===x.m.num.s:x.opts[x.ans]===x.m.a);x.ok=ok;if(ok)sc++;
  (byU[x.q.unit]=byU[x.q.unit]||{n:0,ok:0}).n++;if(ok)byU[x.q.unit].ok++;
  if(ans){const p=P[x.q.id]||{s:0,n:0,w:0};p.n++;if(ok){p.s++;p.last='ok'}else{p.s=0;p.w++;p.last='ng'}P[x.q.id]=p}});
 setLS(KEY,P);
 const H=LS(MKEY,[]);const d=new Date();H.push({d:`${d.getMonth()+1}/${d.getDate()}`,s:subj,sc,n,sec:used});setLS(MKEY,H.slice(-20));
 const miss=mk.qs.filter(x=>!x.ok);
 $('app').innerHTML=`<h1 class="rt">模擬テスト　${sc} / ${n}</h1>
 <div class="bar lg"><i style="width:${sc/n*100}%"></i></div>
 <p class="sub"><b>${Math.round(sc*100/n)}点</b>｜所要時間 ${fmtTime(used)}（制限 ${mk.min}分）${timeup?'｜時間切れで終了しました':''}</p>
 <h2>単元ごとの結果</h2><div class="rule">${Object.entries(byU).map(([u,v])=>`<div>${u}：<b>${v.ok} / ${v.n}</b></div>`).join('')}</div>
 ${miss.length?`<h2>まちがい・未回答の問題</h2>${miss.map(x=>`<div class="miss"><div class="qtext">${x.m.p}</div><div class="fb ng"><div>${!mAnswered(x)?'<b>未回答</b>':'あなたの答え：'+(x.num?x.val:x.opts[x.ans])}<br>正解：<b>${x.m.a}</b><br>${x.m.why}</div></div></div>`).join('')}`:'<p class="sub">全問正解！すばらしい。</p>'}
 <div class="row2"><button class="big" id="again">もう一度（新しい10問）</button><button class="big ghost" id="hm">ホーム</button></div>`;
 $('again').onclick=mockStart;$('hm').onclick=()=>{mk=null;home()};window.scrollTo(0,0);
}
let run=null;
function start(t){
 const pl=pool(t);if(!pl.length)return;
 const ng=shuf(pl.filter(q=>!mastered(q.id))),ok=shuf(pl.filter(q=>mastered(q.id)));
 run={t,qs:[...ng,...ok].slice(0,10),i:0,sc:0,miss:[]};show();
}
function show(){
 const q=run.qs[run.i],m=q.make(),num=isNum(m);run.cur={q,m,num,opts:shuf([m.a,...m.d]),done:false,val:null};
 $('app').innerHTML=`<div class="qh"><button class="back" id="bk1">◀ もどる</button><span>${run.i+1} / ${run.qs.length}</span><span class="tag">${q.unit}</span></div>
 <div class="bar lg"><i style="width:${run.i/run.qs.length*100}%"></i></div>
 <div class="qbox"><div class="qtext">${m.p}</div></div>
 ${num?`<div class="numans"><div class="nhint">計算して、数字を1けたずつ選ぼう（単位：${m.num.u||'なし'}）</div><div id="nbox"></div><button class="big" id="ngo" disabled>解答する</button></div>`
 :`<button class="big think" id="think">まず自分で答えを考えよう<small>考えたらタップして、選択肢を見る</small></button>
 <div class="opts" id="opts" hidden>${run.cur.opts.map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`}
 <div id="fb"></div>`;
 if(num){run.cur.w=numWidget($('nbox'),m.num.s,v=>{run.cur.val=v;$('ngo').disabled=v===null},()=>run.cur.done);
  $('ngo').onclick=()=>answerNum();}
 else{$('think').onclick=()=>{$('think').hidden=true;$('opts').hidden=false;$('opts').scrollIntoView({block:'nearest',behavior:'smooth'})};
  document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));}
 $('bk1').onclick=()=>{if(confirm('ここまでの結果は保存されます。ホームに戻りますか？'))home()};
 window.scrollTo(0,0);
}
function record(c,ok){
 const q=c.q,p=P[q.id]||{s:0,n:0,w:0};p.n++;if(ok){p.s++;p.last='ok';run.sc++}else{p.s=0;p.w++;p.last='ng';run.miss.push({q,m:c.m})}P[q.id]=p;setLS(KEY,P);
}
function feedback(c,ok,mine){
 const m=c.m;
 $('fb').innerHTML=`<div class="fb ${ok?'ok':'ng'}"><b>${ok?'○ 正解！':'× 残念'}</b><div>${ok?'':(mine?`あなたの答え：${mine}<br>`:'')+'正解：<b>'+m.a+'</b><br>'}${m.why}</div></div>
 <button class="big" id="nx">${run.i+1<run.qs.length?'次の問題へ':'結果を見る'}</button>`;
 $('nx').onclick=()=>{run.i++;run.i<run.qs.length?show():result()};
 $('nx').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function answer(i){
 const c=run.cur;if(c.done)return;c.done=true;const m=c.m,ok=c.opts[i]===m.a;record(c,ok);
 document.querySelectorAll('.opt').forEach((b,j)=>{b.disabled=true;if(c.opts[j]===m.a)b.classList.add('ok');else if(j===i)b.classList.add('ng')});
 feedback(c,ok,'');
}
function answerNum(){
 const c=run.cur;if(c.done||c.val===null)return;c.done=true;const ok=c.val===c.m.num.s;record(c,ok);
 c.w.paint();$('ngo').hidden=true;feedback(c,ok,c.val+(c.m.num.u?' '+c.m.num.u:''));
}
function result(){
 const n=run.qs.length,s=run.sc,w=pool('wrong').length;
 $('app').innerHTML=`<h1 class="rt">結果　${s} / ${n}</h1>
 <div class="bar lg"><i style="width:${s/n*100}%"></i></div>
 <p class="sub">${s===n?'全問正解！すばらしい。':s>=n*.7?'よくできました。まちがえた問題をもう一度。':'まずは解説を読んで、もう一度挑戦しましょう。'}</p>
 ${run.miss.length?`<h2>まちがえた問題</h2>${run.miss.map(({m})=>`<div class="miss"><div class="qtext">${m.p}</div><div class="fb ng"><div>正解：<b>${m.a}</b><br>${m.why}</div></div></div>`).join('')}`:''}
 <p class="sub" id="pend">${w?`復習待ち：あと${w}問`:'復習待ち：なし'}</p>
 <div class="row2">${run.t==='wrong'&&!w?'':`<button class="big" id="again">${run.t==='wrong'?'もう一度（次の復習へ）':'もう10問'}</button>`}<button class="big ghost" id="hm">ホーム</button></div>`;
 if($('again'))$('again').onclick=()=>start(run.t);$('hm').onclick=home;
 window.scrollTo(0,0);
}
function backup(){
 const b64e=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
 const b64d=t=>JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s+/g,'')))));
 let mode='';
 const open=m=>{mode=m;$('bk').hidden=false;$('bkm').textContent='';
  if(m==='exp'){$('bkh').textContent='この文字列を全部コピーして、メモなどに保存してください。';$('bkt').value=b64e({app:'nurse-drill',v:1,p:P});$('bkt').readOnly=true;$('bkok').textContent='コピーする';}
  else{$('bkh').textContent='書き出した文字列を貼り付けて「読み込む」を押してください。';$('bkt').value='';$('bkt').readOnly=false;$('bkok').textContent='読み込む';}};
 $('exp').onclick=()=>open('exp');$('imp').onclick=()=>open('imp');$('bkx').onclick=()=>{$('bk').hidden=true};
 $('rst').onclick=()=>{if(confirm('学習記録をすべて消します。よろしいですか？')){P={};setLS(KEY,P);home()}};
 $('bkok').onclick=async()=>{
  if(mode==='exp'){try{await navigator.clipboard.writeText($('bkt').value);$('bkm').textContent='コピーしました'}catch(e){$('bkt').select();$('bkm').textContent='選択しました。コピーしてください'}return}
  let o;try{o=b64d($('bkt').value);if(o.app!=='nurse-drill'||!o.p)throw 0}catch(e){$('bkm').textContent='読み込めません。文字列を確認してください。';return}
  let n=0;for(const id of Object.keys(o.p)){const a=P[id],b=o.p[id];if(!a||(b.s||0)>(a.s||0)){P[id]=b;n++}}setLS(KEY,P);$('bkm').textContent=n?`${n}問分の記録を読み込みました`:'新しく追加する記録はありませんでした';
  setTimeout(home,900)};
}
home();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;const b=$('instbtn');if(b)b.hidden=false});
window.addEventListener('appinstalled',()=>{deferredInstall=null;offStatus()});
async function offStatus(){
 const el=$('offst');if(!el)return;
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const b=$('instbtn');if(b){b.hidden=!deferredInstall;b.onclick=async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;offStatus()}}
 let ok=false;try{ok=!!(window.caches&&await caches.match('app.js',{ignoreSearch:true}))}catch(e){}
 if(!('serviceWorker' in navigator)||!location.protocol.startsWith('http')){el.innerHTML='このページはファイルとして開かれています。公開URLで開くと、オフライン保存が使えます。';return}
 el.innerHTML=ok?`<b class="okc">✓ オフラインで使えます</b>${standalone?'（インストール済み）':'<br><small>ホーム画面に追加すると、アプリのように起動できます。</small>'}`:'<b>保存の準備中…</b><br><small>ネットにつないだまま、少し待ってください。</small>';
}
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 navigator.serviceWorker.register('sw.js').catch(()=>{});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='offline-ready')offStatus()});
 navigator.serviceWorker.ready.then(()=>setTimeout(offStatus,300));
}
