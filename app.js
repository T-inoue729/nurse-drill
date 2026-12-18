let deferredInstall=null;
const $=id=>document.getElementById(id);
const APPV='v17';
const KEY='nurse-drill-v1',SKEY='nurse-drill-subj',FKEY='nurse-drill-fmt',MKEY='nurse-drill-mock';
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const setLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const uniq=a=>[...new Set(a)];
const SUBJ={kiso:'基礎看護・成人',boshi:'母性・小児',koshu:'公衆衛生'};
const DR={calc:{name:'計算',desc:'数値は毎回かわる。国試形式で入力',ic:'計'},graph:{name:'図表の読み取り',desc:'グラフ・目盛・表から数値を読んで計算',ic:'図'},know:{name:'基本知識・用語',desc:'公式の意味・単位・しくみを4択で',ic:'知'},fact:{name:'暗記（基準値・定義）',desc:'目安の値・指標の分母や定義など',ic:'暗'},est:{name:'電卓なし①：概算',desc:'切りのよい数に丸めて、桁をはずさず答える',ic:'概'},hand:{name:'電卓なし②：暗算・筆算',desc:'計算しやすい数値で、時間を計って解く',ic:'筆'},trap:{name:'ひっかけ問題',desc:'読みちがい・単位・全量と残量などに注意',ic:'罠'}};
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
/* むずかしさ：基本／標準／国試レベル（計算の問題の数値・単位の条件で選ぶ） */
let LV=LS('nurse-drill-lv','std');
function lvScore(q){const t=q.p.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ').replace(/小数第\d位|20滴|60滴/g,' ');
 const mix=unitScan(t).mix.length>0,dec=(q.num.s.split('.')[1]||'').length>0,nums=t.match(/\d+(\.\d+)?/g)||[];
 return (mix?4:0)+(dec?2:0)+nums.reduce((s,n)=>s+n.replace('.','').length,0)/2}
/* 基本＝候補の中でいちばん易しい／国試レベル＝いちばん手ごわいものを出す */
function lvPick(fn){if(LV==='std')return fn();let best=null,bs=0;
 for(let i=0;i<14;i++){const q=fn();if(!q.num)return q;const s=lvScore(q);if(!best||(LV==='easy'?s<bs:s>bs)){best=q;bs=s}}return best}
CALC.forEach(g=>Q.push({id:g.id,subj:g.subj,unit:g.unit,drill:g.drill||'calc',make:()=>{const q=g.drill==='graph'?g.fn():lvPick(g.fn);return {...q,p:q.p.replace(/\n/g,'<br>')}}}));
const lvFilter=a=>LV==='easy'?a.filter(q=>q.lvr!=='hard'):LV==='hard'?a.filter(q=>q.lvr!=='easy'):a;
/* ひっかけ問題 */
TRAPS.forEach(g=>Q.push({id:'t_'+g.id,subj:g.subj,unit:g.unit,drill:'trap',make:()=>{const q=g.fn();return {...q,p:q.p+'<br><small class="sub">※ 問題文をよく読んで、聞かれている量を確かめよう。</small>'}}}));
/* ===== 電卓なし練習（概算・暗算筆算）：計算ジェネレーターから作る ===== */
const sig1=v=>{if(!v)return 0;const e=Math.pow(10,Math.floor(Math.log10(Math.abs(v))));return Math.round(v/e)*e};
const nstr=x=>String(+x.toPrecision(3));
const numOf=q=>parseFloat(String(q.num.s).replace('−','-'));
CALC.forEach(g=>{let ok=true;for(let i=0;i<6;i++){try{const q=g.fn();if(!q.num||!(numOf(q)>0))ok=false}catch(e){ok=false}}
 if(!ok)return;
 Q.push({id:'e_'+g.id,subj:g.subj,unit:g.unit,drill:'est',make:()=>{
  let q,v,r;for(let i=0;i<30;i++){q=g.fn();v=numOf(q);r=sig1(v);if(q.num&&v>0&&r>0)break}
  const u=q.num.u?' '+q.num.u:'';const cand=[r*10,r/10,r*2,r/2,r*5].map(nstr).filter(x=>x!==nstr(r));
  const ds=[...new Set(cand)].sort(()=>Math.random()-.5).slice(0,3).map(x=>x+u);
  return {p:q.p.replace(/\n/g,'<br>')+'<br><b>電卓は使わず、おおよその答え（概算）を選ぼう。</b>',a:nstr(r)+u,d:ds,
   why:`概算のコツ：数を切りのよい数に丸めてから計算し、<b>桁（10倍・1/10）をはずさない</b>こと。この問題の答えは約<b>${nstr(r)}${u}</b>。<br>正確には：${q.why}`}}});
 Q.push({id:'h_'+g.id,subj:g.subj,unit:g.unit,drill:'hand',make:()=>{
  let q;for(let i=0;i<80;i++){q=g.fn();if(!q.num)continue;const s=q.num.s.replace('.','');const ns=(q.p.match(/\d+(\.\d+)?/g)||[]);
   if(s.length<=3&&q.num.s.replace('−','').split('.')[1]?.length<=1&&ns.every(n=>n.length<=4))break}
  return {...q,p:q.p.replace(/\n/g,'<br>')}}});});
let P=LS(KEY,{});
/* ===== 解き方の4ステップ表示 ===== */
const UFAM={'質量':['kg','g','mg','μg'],'容量':['L','dL','mL'],'時間':['秒','分','時間','日']};
function unitScan(p){
 let t=p.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]+>/g,' ');const wt=/体重|kgあたり|\/kg/.test(t);t=t.replace(/\/(kg|dL|mL|L|g|分|時間|日|秒|時)/g,' ').replace(/1 ?(kg|dL|mL|L|g)あたり/g,' ');const clock=/\d+時\d+分/.test(t);
 let found=[...t.matchAll(/(?<![A-Za-z])(μg|mg|kg|dL|mL|g|L|秒|分|時間|日|時)(?![a-zA-Z])/g)].map(m=>m[1]==='時'?'時間':m[1]);if(wt)found=found.filter(x=>x!=='kg');
 const out=[],mix=[];
 for(const [fam,us] of Object.entries(UFAM)){if(fam==='時間'&&clock)continue;const f=[...new Set(found.filter(x=>us.includes(x)))];f.forEach(x=>out.push(x));if(f.length>=2)mix.push([fam,f])}
 return {all:[...new Set(out)],mix};
}
function whyHTML(q,m){
 if(q.drill==='trap')return `<div class="trapw">⚠ <b>ひっかけポイント</b>：${m.trap}</div>${m.why}`;
 if(!m.num||!['calc','graph','hand'].includes(q.drill))return m.why;
 const base=q.id.replace(/^[eh]_/,''),fs=FORM.filter(f=>f[5].includes(base)).slice(0,2);
 const u=unitScan(m.p),v=numOf(m),r=sig1(v);
 const s1=u.mix.length?`<span class="stw">⚠ ${u.mix.map(([fam,f])=>`${fam}の単位が混在（${f.join('・')}）`).join('、')}。どれか1つにそろえてから式に入れる。</span>`:`問題の単位${u.all.length?'（'+u.all.join('・')+'）':''}はそろっている。答えの単位は<b>${m.num.u||'なし'}</b>。`;
 const s2=fs.length?fs.map(f=>`${f[2]}：<b>${f[3]}</b>`).join('<br>'):'グラフ・表から数値を読み取り、式に入れる。';
 const s4=`答え<b>${m.a}</b>が、数を丸めた概算（約${nstr(r)}）と<b>桁（10倍・1/10）</b>でずれていないか確認する。`;
 return `<ol class="steps"><li><b>① 単位をそろえる</b><i>（原因：単位の換算）</i><div>${s1}</div></li><li><b>② 式を立てる</b><i>（原因：式の立て方）</i><div>${s2}</div></li><li><b>③ 計算する</b><i>（原因：計算ミス）</i><div>${m.why}</div></li><li><b>④ 桁をたしかめる</b><i>（原因：計算ミス）</i><div>${s4}</div></li></ol>`;
}
/* ===== まちがえた原因のタグ付け ===== */
const CAUSES=[['unit','単位の換算','mg・μg・g、mL・dL・Lなどを、先に1つにそろえてから計算する。'],
 ['formula','式の立て方','何を何で割る（かける）のかを、公式まとめカードで確認。式を紙に書いてから数を入れる。'],
 ['calc','計算ミス','筆算を丁寧に。最後に「概算（電卓なし①）」で桁をチェックする習慣を。'],
 ['read','問題文の読みちがい','聞かれている量（全量か残量か、1回量か1日量か）と、四捨五入の指定に線を引く。'],
 ['know','知識不足・うろ覚え','基準値・定義・係数（20滴/mL、4-2-1など）を、暗記ドリルでくり返す。'],
 ['guess','なんとなく選んだ','答える前に、紙で自分の答えを出してから選ぶ。']];
const CN=Object.fromEntries(CAUSES.map(c=>[c[0],c[1]]));
const causeHTML=id=>{const cur=P[id]?.cause||'';return `<div class="cz" data-qid="${id}"><div class="czt">まちがえた原因は？（記録すると、弱点がわかります）</div><div class="chips">${CAUSES.map(c=>`<button class="chip" data-cz="${c[0]}" aria-pressed="${cur===c[0]}">${c[1]}</button>`).join('')}</div></div>`};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cz]');if(!b)return;
 const box=b.closest('.cz'),id=box.dataset.qid;const p=P[id];if(!p)return;
 if(p.cause===b.dataset.cz)delete p.cause;else p.cause=b.dataset.cz;setLS(KEY,P);
 box.querySelectorAll('[data-cz]').forEach(x=>x.setAttribute('aria-pressed',p.cause===x.dataset.cz))});
let subj=LS(SKEY,'kiso');if(!SUBJ[subj])subj='kiso';
let fmt=LS(FKEY,'num');if(fmt!=='num'&&fmt!=='opt')fmt='num';
let unit='';
const mastered=id=>(P[id]?.s||0)>=2;
const stat=qs=>({n:qs.length,m:qs.filter(q=>mastered(q.id)).length});
const sq=()=>Q.filter(q=>q.subj===subj);
const unitsOf=()=>(UN[subj]||[]).filter(u=>sq().some(q=>q.unit===u));
const pool=(t)=>{let a=sq();if(t.startsWith('cz:'))return a.filter(q=>P[q.id]?.cause===t.slice(3)&&!mastered(q.id));if(t==='wrong')return a.filter(q=>P[q.id]?.last==='ng');if(unit)a=a.filter(q=>q.unit===unit);a=lvFilter(a);return (t==='all'||t==='weak')?a.filter(q=>!['est','hand','trap'].includes(q.drill)):a.filter(q=>q.drill===t)};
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
 <header class="top"><div><h1>看護師国家試験 計算ドリル</h1><div class="sub">計算・知識・図表を、すきま時間のクイズで</div></div>
 <div class="total"><b>${all.m}</b> / ${all.n} 習得<div class="bar"><i style="width:${all.n?all.m/all.n*100:0}%"></i></div></div></header>
 <div class="seg">${Object.keys(SUBJ).map(k=>`<button data-s="${k}" aria-pressed="${k===subj}">${SUBJ[k]}</button>`).join('')}</div>
 <h2>範囲をえらぶ</h2><div class="chips"><button class="chip" data-u="" aria-pressed="${unit===''}">全範囲</button>${us.map(u=>`<button class="chip" data-u="${u}" aria-pressed="${unit===u}">${u}</button>`).join('')}</div>
 <h2>計算・図表の解答形式</h2><div class="seg two"><button data-f="num" aria-pressed="${fmt==='num'}">数字を並べる<small>国家試験の形式</small></button><button data-f="opt" aria-pressed="${fmt==='opt'}">4択<small>選択肢から選ぶ</small></button></div>
 <h2>4択問題の選択肢の数</h2><div class="seg two"><button data-n5="4" aria-pressed="${!N5}">4択<small>必修問題の形式</small></button><button data-n5="5" aria-pressed="${N5}">5択<small>一般問題の形式</small></button></div>
 <h2>計算のむずかしさ</h2><div class="seg">${[['easy','基本','きれいな数・単位そろい'],['std','標準','ふつうの出題'],['hard','国試レベル','単位換算・桁数多め']].map(([k,n,s])=>`<button data-lv="${k}" aria-pressed="${LV===k}">${n}<small>${s}</small></button>`).join('')}</div>
 <div class="row2"><button class="big" data-go="all">ぜんぶ混ぜて10問</button><button class="big ghost" data-go="wrong" ${wr?'':'disabled'}>${wr?`復習する<small>まちがえた問題 あと${wr}問（最大10問）</small>`:`復習する<small>復習する問題はありません</small>`}</button></div>
 ${weakHome()}

 ${calHome()}
 ${czHome()}
 <h2>公式まとめ</h2><button class="card" id="fcard"><span class="ic">式</span><span class="tx"><b>公式まとめカード</b><small>${SUBJ[subj]}の公式と覚え方を一覧で見る</small></span></button>
 <h2>模擬テスト</h2><div class="card mockc"><span class="ic">模</span><span class="tx"><b>国家試験形式 模擬10問</b><small>計算4・図表2・知識2・暗記2。時間を計って解き、終わってから採点します</small><span class="chips" style="margin-top:8px">${[10,15,20].map(m=>`<button class="chip" data-mm="${m}" aria-pressed="${m===mockMin}">${m}分</button>`).join('')}</span><button class="big" id="mgo" style="margin-top:8px">スタート</button>${(()=>{const H=LS(MKEY,[]).filter(h=>h.s===subj).slice(-3).reverse();return H.length?`<span class="n">最近：${H.map(h=>`${h.d} ${h.sc}/${h.n}（${fmtTime(h.sec)}）`).join('　')}</span>`:''})()}</span></div>
 <h2>ドリルをえらぶ</h2><div class="grid">${Object.keys(DR).map(t=>{const qs=pool(t),s=stat(qs);
  return `<button class="card" data-go="${t}" ${qs.length?'':'disabled'}><span class="ic">${DR[t].ic}</span><span class="tx"><b>${DR[t].name}</b><small>${DR[t].desc}</small>
  <span class="n">${s.m} / ${s.n} 習得</span><span class="bar"><i style="width:${s.n?s.m/s.n*100:0}%"></i></span></span></button>`}).join('')}</div>
 <h2>スマホにインストール（ネットなしで使う）</h2><div class="card inst"><div id="offst" class="offst">確認中…</div><button class="btn" id="instbtn" hidden>ホーム画面に追加する</button><details><summary>追加のしかた</summary><p><b>iPhone（Safari）</b>：下の共有ボタン → 「ホーム画面に追加」。</p><p><b>Android（Chrome）</b>：右上のメニュー → 「アプリをインストール」または「ホーム画面に追加」。</p><p>最初の1回だけネットにつないで開くと、問題がすべて端末に保存されます。その後は機内モードでも使えます。</p></details></div>
 ${viewHTML()}
 <p class="sub" id="bkhint"></p>
 <div class="tools"><button class="btn" id="rpt">成績を書き出す（提出用）</button></div>
 <div class="tools"><button class="btn" id="exp">記録を書き出す</button><button class="btn" id="imp">記録を読み込む</button><button class="btn" id="rst">記録をリセット</button></div>
 <div id="bk" hidden><div id="bkh" class="sub"></div><textarea id="bkt" rows="4"></textarea><div class="tools"><button class="btn" id="bkok"></button><button class="btn" id="bkx">閉じる</button><span id="bkm"></span></div></div>
 <p class="foot">看護師国家試験に向けた学習用に作成した、独自の問題です（過去問や市販の問題集・参考書の問題文・解説は使っていません）。薬の名前や数値はすべて架空で、実際の看護や投薬には使わないでください。基準値は目安で、施設や文献によって異なります。2回続けて正解すると「習得」。計算問題は数値が毎回かわります。内容は教科書や最新の指針で確認してください。</p>`;
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>start(b.dataset.go));
 document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{subj=b.dataset.s;unit='';setLS(SKEY,subj);home()});
 document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{unit=b.dataset.u;home()});
 document.querySelectorAll('[data-n5]').forEach(b=>b.onclick=()=>{N5=b.dataset.n5==='5';setLS('nurse-drill-n5',N5?'5':'4');home()});
 document.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{LV=b.dataset.lv;setLS('nurse-drill-lv',LV);home()});
 document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{fmt=b.dataset.f;setLS(FKEY,fmt);home()});
 document.querySelectorAll('[data-mm]').forEach(b=>b.onclick=()=>{mockMin=+b.dataset.mm;setLS('nurse-drill-mockmin',mockMin);home()});
 $('mgo').onclick=mockStart;$('fcard').onclick=formulas;$('rpt').onclick=report;
 calDraw();viewBind();backup();bkHint();offStatus();
}
function czHome(){
 const cnt={};sq().forEach(q=>{const c=P[q.id]?.cause;if(c&&!mastered(q.id))cnt[c]=(cnt[c]||0)+1});
 const ks=CAUSES.filter(c=>cnt[c[0]]);if(!ks.length)return `<h2>まちがいの原因</h2><p class="sub">まちがえたとき原因を記録すると、ここに弱点の傾向が出ます。</p>`;
 const mx=Math.max(...ks.map(c=>cnt[c[0]])),top=ks.slice().sort((x,y)=>cnt[y[0]]-cnt[x[0]])[0];
 return `<h2>まちがいの原因（復習待ちの問題）</h2><div class="card czh" style="display:block;cursor:default">${ks.map(c=>`<div class="czr"><span>${c[1]}</span><span class="bar"><i style="width:${cnt[c[0]]/mx*100}%"></i></span><b>${cnt[c[0]]}</b><button class="chip" data-go="cz:${c[0]}">復習</button></div>`).join('')}
 <p class="sub"><b>いちばん多い原因：${top[1]}</b><br>${top[2]}</p></div>`}
/* ===== 表示の設定：文字の大きさ・画面の色 ===== */
const ZOOMS=[['s','小',.9],['m','標準',1],['l','大',1.15],['xl','特大',1.3]],THEMES=[['auto','自動'],['light','ライト'],['dark','ダーク']];
let ZM=LS('nurse-drill-zoom','m'),TH=LS('nurse-drill-theme','auto');
function applyView(){const z=ZOOMS.find(x=>x[0]===ZM)||ZOOMS[1];document.documentElement.style.setProperty('--zm',z[2]);
 if(TH==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',TH)}
applyView();
const viewHTML=()=>`<h2>表示の設定</h2><div class="sub">文字の大きさ</div><div class="seg four set">${ZOOMS.map(z=>`<button data-zm="${z[0]}" aria-pressed="${ZM===z[0]}">${z[1]}</button>`).join('')}</div>
 <div class="sub" style="margin-top:10px">画面の色（「自動」は、端末の設定にしたがいます）</div><div class="seg set">${THEMES.map(t=>`<button data-th="${t[0]}" aria-pressed="${TH===t[0]}">${t[1]}</button>`).join('')}</div>
 <div class="sub" style="margin-top:10px">正解・まちがいの演出（クラッカー・くす玉・はげまし）</div><div class="seg set"><button data-fx="on" aria-pressed="${FX.on()}">オン</button><button data-fx="off" aria-pressed="${!FX.on()}">オフ</button></div>`;
function viewBind(){document.querySelectorAll('[data-zm]').forEach(b=>b.onclick=()=>{ZM=b.dataset.zm;setLS('nurse-drill-zoom',ZM);applyView();home()});
 document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{TH=b.dataset.th;setLS('nurse-drill-theme',TH);applyView();home()});
 document.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>{setLS('nurse-drill-fx',b.dataset.fx);home();if(b.dataset.fx==='on')FX.pop('🎉 オンにしました')})}
/* ===== 選択肢の数：4択（必修問題）／5択（一般問題）===== */
let N5=LS('nurse-drill-n5','4')==='5';
function extraOpt(q,m,o){
 if(m.num){const v=parseFloat(String(m.num.s)),dp=(String(m.num.s).split('.')[1]||'').length,u=m.num.u?' '+m.num.u:'';
  for(const k of shuf([1.25,.8,1.5,.5,2,1.1,.9,3,.6,1.8])){const x=v*k;if(x>=0){const s=fx(x,dp)+u;if(!o.includes(s))return s}}return null}
 if(q.drill==='know'||q.drill==='fact'){
  const pre=q.id[0],len=String(m.a).length;
  const cs=Q.filter(x=>x!==q&&x.unit===q.unit&&x.drill===q.drill&&x.id[0]===pre).map(x=>{try{return x.make().a}catch(e){return null}}).filter(s=>s&&!o.includes(s));
  if(!cs.length)return null;cs.sort((x,y)=>Math.abs(String(x).length-len)-Math.abs(String(y).length-len)+(Math.random()-.5)*2);return cs[0]}
 return null}
function mkOpts(q,m){const o=[m.a,...m.d];if(N5){const e=extraOpt(q,m,o);if(e)o.push(e)}return shuf(o)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ===== 弱点モード：まちがいの多い単元・問題を多めに出す ===== */
function unitStats(){const ue={};Q.forEach(q=>{const p=P[q.id];if(p&&p.n&&!['est','hand','trap'].includes(q.drill)){const u=q.subj+'/'+q.unit;(ue[u]=ue[u]||{n:0,w:0,subj:q.subj,unit:q.unit});ue[u].n+=p.n;ue[u].w+=p.w||0}});return ue}
function weakUnits(){return Object.values(unitStats()).filter(e=>e.subj===subj&&e.n>=3&&e.w>0).map(e=>({unit:e.unit,rate:e.w/e.n,n:e.n})).sort((x,y)=>y.rate-x.rate).slice(0,3)}
function weakPick(pl,n){const ue=unitStats();
 const wt=q=>{const e=ue[q.subj+'/'+q.unit],er=e&&e.n>=3?e.w/e.n:.3,p=P[q.id];let w=1+4*er;if(p&&p.n){if(mastered(q.id))w*=.3;else if(p.last==='ng')w*=3;else w*=1.5}else w*=1.2;return w};
 const out=[],cand=pl.slice();while(out.length<n&&cand.length){const ws=cand.map(wt),tot=ws.reduce((x,y)=>x+y,0);let r=Math.random()*tot,i=0;for(;i<cand.length-1;i++){r-=ws[i];if(r<=0)break}out.push(cand.splice(i,1)[0])}return out}
function weakHome(){const any=Object.keys(unitStats()).length>0,wu=weakUnits();
 return `<button class="big ghost" data-go="weak" style="width:100%;margin-top:8px" ${any?'':'disabled'}>弱点モード（苦手を多めに10問）<small>${wu.length?'いまの弱点：'+wu.map(x=>`${x.unit}（正答率${Math.round((1-x.rate)*100)}％）`).join('、'):any?'目立った弱点はまだありません（3問以上解いた単元が対象）':'いくつか解くと、ここに弱点が出ます'}</small></button>`}
/* ===== 問題の報告 ===== */
function qReportText(q,m,mine,memo){const t=m.p.replace(/<svg[\s\S]*?<\/svg>/g,'（図あり）').replace(/<br>/g,'\n').replace(/<[^>]+>/g,'').trim();
 return ['【問題の報告】看護師国家試験 計算ドリル',`問題ID：${q.id}`,`科目・単元：${SUBJ[q.subj]}／${q.unit}`,`問題：${t}`,`アプリの正解表示：${m.a}`,`自分の答え：${mine||'（記録なし）'}`,`アプリのバージョン：${APPV}`,`日付：${dkey(new Date())}`,`メモ：${memo||''}`].join('\n')}
function qReportOpen(q,m,mine){
 const ov=document.createElement('div');ov.className='rqov';ov.innerHTML=`<div class="rqs"><b>この問題を報告する</b><p class="sub">まちがいや、わかりにくい点があれば、メモを書いて先生に送ってください。数値が毎回変わる問題でも、いまの問題の内容がそのまま入ります。</p>
 <textarea id="rqmemo" rows="3" placeholder="例：解説の式と答えが合わない / 問題文の意味がわからない" style="width:100%;font-size:16px;padding:8px;border:1.5px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)"></textarea>
 <textarea id="rqtxt" rows="9" readonly style="width:100%;margin-top:8px;font-size:12.5px;background:var(--card);color:var(--ink)"></textarea>
 <div class="row2"><button class="big" id="rqsh">共有・送る</button><button class="big ghost" id="rqcp">コピー</button></div><p class="sub" id="rqmsg"></p><button class="big ghost" id="rqcl">閉じる</button></div>`;
 document.body.appendChild(ov);const txt=()=>qReportText(q,m,mine,$('rqmemo').value.trim());const up=()=>{$('rqtxt').value=txt()};up();$('rqmemo').oninput=up;
 $('rqcl').onclick=()=>ov.remove();
 $('rqcp').onclick=async()=>{try{await navigator.clipboard.writeText(txt());$('rqmsg').textContent='コピーしました。メールやチャットに貼り付けてください。'}catch(e){$('rqtxt').select();$('rqmsg').textContent='選択しました。コピーしてください。'}};
 $('rqsh').onclick=async()=>{try{if(navigator.share){await navigator.share({title:'問題の報告',text:txt()});return}}catch(e){if(e&&e.name==='AbortError')return}$('rqcp').click()};
}
/* ===== 学習カレンダー（解答数の記録） ===== */
const LKEY='nurse-drill-log';let LOG=LS(LKEY,{});
const p2=n=>String(n).padStart(2,'0');
const dkey=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
function logAdd(ok){const k=dkey(new Date()),e=LOG[k]||[0,0];e[0]++;if(ok)e[1]++;LOG[k]=e;setLS(LKEY,LOG)}
function streakInfo(){const days=Object.keys(LOG).filter(k=>LOG[k][0]>0);let s=0;const d=new Date();if(!LOG[dkey(d)]?.[0])d.setDate(d.getDate()-1);
 while(LOG[dkey(d)]?.[0]>0){s++;d.setDate(d.getDate()-1)}return {days:days.length,streak:s}}
let calM=(()=>{const d=new Date();return {y:d.getFullYear(),m:d.getMonth()}})();
const lvl=n=>n<=0?0:n<5?1:n<10?2:n<20?3:4;
function calHome(){return `<h2>学習カレンダー</h2><div class="card calc" style="display:block;cursor:default"><div id="cal"></div></div>`}
function calDraw(){
 const el=$('cal');if(!el)return;const {y,m}=calM,first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate(),today=dkey(new Date());
 let tot=0,dd=0;for(let i=1;i<=dim;i++){const e=LOG[`${y}-${p2(m+1)}-${p2(i)}`];if(e){tot+=e[0];dd++}}
 const si=streakInfo(),te=LOG[today];
 let cells='';for(let i=0;i<first;i++)cells+='<i></i>';
 for(let i=1;i<=dim;i++){const k=`${y}-${p2(m+1)}-${p2(i)}`,e=LOG[k];cells+=`<button class="cd l${lvl(e?e[0]:0)}${k===today?' td':''}" data-k="${k}" aria-label="${m+1}月${i}日 ${e?e[0]:0}問">${i}</button>`}
 el.innerHTML=`<div class="cals"><div><b>${si.streak}</b>日<small>連続</small></div><div><b>${te?te[0]:0}</b>問<small>今日</small></div><div><b>${dd}</b>日<small>今月の学習日</small></div><div><b>${tot}</b>問<small>今月の解答</small></div></div>
 <div class="calh"><button class="chip" id="cpv">◀</button><b>${y}年${m+1}月</b><button class="chip" id="cnx">▶</button></div>
 <div class="calg">${'日月火水木金土'.split('').map(x=>`<span class="cw">${x}</span>`).join('')}${cells}</div>
 <div class="cdet sub" id="cdet">日付をタップすると、その日の解答数が見られます。</div>
 <div class="clg">少<i class="cd l0"></i><i class="cd l1"></i><i class="cd l2"></i><i class="cd l3"></i><i class="cd l4"></i>多</div>`;
 $('cpv').onclick=()=>{calM=m===0?{y:y-1,m:11}:{y,m:m-1};calDraw()};
 $('cnx').onclick=()=>{calM=m===11?{y:y+1,m:0}:{y,m:m+1};calDraw()};
 el.querySelectorAll('.calg button').forEach(b=>b.onclick=()=>{const e=LOG[b.dataset.k],[yy,mm,dd2]=b.dataset.k.split('-');
  $('cdet').innerHTML=`<b>${+mm}月${+dd2}日</b>：${e?`${e[0]}問に解答（正解 ${e[1]}問・${Math.round(e[1]*100/e[0])}％）`:'学習の記録なし'}`});
}
/* ===== 成績の書き出し（先生へ提出） ===== */
function reportText(name){
 const d=new Date(),L=[];const base=Q.filter(q=>!['est','hand','trap'].includes(q.drill));
 let n=0,w=0;Object.values(P).forEach(p=>{n+=p.n||0;w+=p.w||0});
 const si=streakInfo();const ym=`${calM.y}`;const mon=dkey(d).slice(0,7);let mt=0;Object.keys(LOG).forEach(k=>{if(k.startsWith(mon))mt+=LOG[k][0]});
 L.push('【看護師国家試験 計算ドリル 学習成績】');if(name)L.push('名前：'+name);L.push(`作成日：${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`);
 L.push('','■ 学習の様子',`学習した日数：${si.days}日（連続 ${si.streak}日）`,`今月の解答：${mt}問`,`これまでの解答：${n}問（正答率 ${n?Math.round((n-w)*100/n):0}％）`);
 L.push('','■ 習得状況（2回続けて正解した問題）');
 Object.keys(SUBJ).forEach(s=>{const qs=base.filter(q=>q.subj===s),m=qs.filter(q=>mastered(q.id)).length;L.push(`${SUBJ[s]}：${m} / ${qs.length}問（${Math.round(m*100/qs.length)}％）`);
  (UN[s]||[]).forEach(u=>{const us=qs.filter(q=>q.unit===u);if(us.length){const mm=us.filter(q=>mastered(q.id)).length;L.push(`　・${u}：${mm} / ${us.length}`)}})});
 const cnt={};Q.forEach(q=>{const c=P[q.id]?.cause;if(c&&!mastered(q.id))cnt[c]=(cnt[c]||0)+1});
 const cs=CAUSES.filter(c=>cnt[c[0]]);L.push('','■ まちがいの原因（復習待ち）');cs.length?cs.forEach(c=>L.push(`${c[1]}：${cnt[c[0]]}問`)):L.push('記録なし');
 const H=LS(MKEY,[]).slice(-5);L.push('','■ 模擬テスト（直近5回）');H.length?H.forEach(h=>L.push(`${h.d} ${SUBJ[h.s]||''}　${h.sc} / ${h.n}　${fmtTime(h.sec)}`)):L.push('受験なし');
 return L.join('\n');
}
function reportImage(text,name){
 const lines=text.split('\n'),W=760,lh=34,H=lines.length*lh+120,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const x=c.getContext('2d');x.scale(2,2);
 x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#1f6f63';x.fillRect(0,0,W,70);x.fillStyle='#fff';x.font='bold 26px sans-serif';x.fillText('看護師国家試験 計算ドリル　学習成績',24,45);
 let y=108;lines.slice(1).forEach(t=>{if(t.startsWith('■')){x.fillStyle='#1f6f63';x.font='bold 22px sans-serif'}else{x.fillStyle='#1c2433';x.font='21px sans-serif'}x.fillText(t,24,y);y+=lh});
 return new Promise(r=>c.toBlob(r,'image/png'));
}
function report(){
 let name=LS('nurse-drill-name','');
 const draw=()=>{const t=reportText(name);$('rtxt').value=t;return t};
 $('app').innerHTML=`<div class="qh"><button class="back" id="rb1">◀ もどる</button><span>成績の書き出し</span><span></span></div>
 <p class="sub">いまの学習成績をまとめます。画像かテキストにして、先生に送ってください（通信はしません。この端末の中で作ります）。</p>
 <label class="sub">名前（任意・この端末にだけ保存）<br><input id="rname" type="text" maxlength="30" value="${esc(name)}" style="width:100%;padding:8px;font-size:16px;border:1.5px solid var(--line);border-radius:8px"></label>
 <textarea id="rtxt" rows="16" readonly style="width:100%;margin-top:8px;font-size:13px;line-height:1.5"></textarea>
 <div class="row2"><button class="big" id="rimg">画像を保存・共有</button><button class="big ghost" id="rcp">テキストをコピー</button></div><p class="sub" id="rmsg"></p>
 <button class="big ghost" id="rhm">ホームにもどる</button>`;
 draw();
 $('rname').oninput=e=>{name=e.target.value.trim();setLS('nurse-drill-name',name);draw()};
 $('rb1').onclick=$('rhm').onclick=home;
 $('rcp').onclick=async()=>{try{await navigator.clipboard.writeText($('rtxt').value);$('rmsg').textContent='コピーしました。メールやチャットに貼り付けてください。'}catch(e){$('rtxt').select();$('rmsg').textContent='選択しました。コピーしてください。'}};
 $('rimg').onclick=async()=>{const blob=await reportImage($('rtxt').value,name);const f=new File([blob],'nurse-drill-seiseki.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'学習成績'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);$('rmsg').textContent='画像を保存しました。'};
 window.scrollTo(0,0);
}
/* ===== 公式まとめカード ===== */
function formHTML(list){return list.map(f=>`<div class="fcd"><b>${f[2]}</b><div class="fml">${f[3]}</div><div class="ftip">${f[4]}</div></div>`).join('')}
function formulas(){
 const us=unitsOf();
 $('app').innerHTML=`<div class="qh"><button class="back" id="fb1">◀ もどる</button><span>公式まとめ</span><span class="tag">${SUBJ[subj]}</span></div>
 <p class="sub">${unit?`「${unit}」の公式`:'全範囲の公式'}。範囲はホームで切りかえられます。</p>
 ${us.filter(u=>!unit||u===unit).map(u=>{const l=FORM.filter(f=>f[0]===subj&&f[1]===u);return l.length?`<h2>${u}</h2>${formHTML(l)}`:''}).join('')}
 <button class="big ghost" id="fb2">ホームにもどる</button>`;
 $('fb1').onclick=$('fb2').onclick=home;window.scrollTo(0,0);
}
/* ===== 模擬テスト（10問・時間つき） ===== */
let mockMin=+LS('nurse-drill-mockmin',15);if(![10,15,20].includes(mockMin))mockMin=15;
let mk=null;
const fmtTime=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function mockPick(){
 const out=[];const plan={calc:4,graph:2,know:2,fact:2};
 const base=lvFilter(sq()).filter(q=>(!unit||q.unit===unit)&&!['est','hand','trap'].includes(q.drill));const used=new Set();
 Object.keys(plan).forEach(t=>{shuf(base.filter(q=>q.drill===t)).slice(0,plan[t]).forEach(q=>{out.push(q);used.add(q.id)})});
 shuf(base.filter(q=>!used.has(q.id))).slice(0,Math.max(0,10-out.length)).forEach(q=>out.push(q));
 return shuf(out).slice(0,10);
}
function mockStart(){
 const qs=mockPick();if(qs.length<2)return;
 mk={qs:qs.map(q=>{const m=q.make();return {q,m,num:isNum(m),opts:mkOpts(q,m),ans:-1,val:null}}),i:0,min:mockMin,t0:Date.now(),end:Date.now()+mockMin*60000,done:false};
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
  if(ans){logAdd(ok);const p=P[x.q.id]||{s:0,n:0,w:0};p.n++;if(ok){p.s++;p.last='ok';if(p.s>=2)delete p.cause}else{p.s=0;p.w++;p.last='ng'}P[x.q.id]=p}});
 setLS(KEY,P);
 const H=LS(MKEY,[]);const d=new Date();H.push({d:`${d.getMonth()+1}/${d.getDate()}`,s:subj,sc,n,sec:used});setLS(MKEY,H.slice(-20));
 const miss=mk.qs.filter(x=>!x.ok);
 $('app').innerHTML=`<h1 class="rt">模擬テスト　${sc} / ${n}</h1>
 <div class="bar lg"><i style="width:${sc/n*100}%"></i></div>
 <p class="sub"><b>${Math.round(sc*100/n)}点</b>｜所要時間 ${fmtTime(used)}（制限 ${mk.min}分）${timeup?'｜時間切れで終了しました':''}</p>
 <h2>単元ごとの結果</h2><div class="rule">${Object.entries(byU).map(([u,v])=>`<div>${u}：<b>${v.ok} / ${v.n}</b></div>`).join('')}</div>
 ${miss.length?`<h2>まちがい・未回答の問題</h2>${miss.map(x=>`<div class="miss"><div class="qtext">${x.m.p}</div><div class="fb ng"><div>${!mAnswered(x)?'<b>未回答</b>':'あなたの答え：'+(x.num?x.val:x.opts[x.ans])}<br>正解：<b>${x.m.a}</b><br>${whyHTML(x.q,x.m)}</div></div>${mAnswered(x)?causeHTML(x.q.id):''}</div>`).join('')}`:'<p class="sub">全問正解！すばらしい。</p>'}
 <div class="row2"><button class="big" id="again">もう一度（新しい10問）</button><button class="big ghost" id="hm">ホーム</button></div>`;
 $('again').onclick=mockStart;$('hm').onclick=()=>{mk=null;home()};window.scrollTo(0,0);
}
let run=null;
function start(t){
 const pl=pool(t);if(!pl.length)return;
 const ng=shuf(pl.filter(q=>!mastered(q.id))),ok=shuf(pl.filter(q=>mastered(q.id)));
 run={t,qs:t==='weak'?weakPick(pl,10):[...ng,...ok].slice(0,10),i:0,sc:0,miss:[]};show();
}
function show(){
 const q=run.qs[run.i],m=q.make(),num=isNum(m);run.cur={q,m,num,opts:mkOpts(q,m),done:false,val:null};
 $('app').innerHTML=`<div class="qh"><button class="back" id="bk1">◀ もどる</button><span>${run.i+1} / ${run.qs.length}</span><span class="tag">${q.unit}</span></div>
 <div class="bar lg"><i style="width:${run.i/run.qs.length*100}%"></i></div>
 <div class="qbox"><div class="qtext">${m.p}</div></div>
 ${run.t==='hand'?'<div class="sw" id="sw">⏱ 0:00　目安 1分30秒</div>':''}
 ${num?`<div class="numans"><div class="nhint">計算して、数字を1けたずつ選ぼう（単位：${m.num.u||'なし'}）</div><div id="nbox"></div><button class="big" id="ngo" disabled>解答する</button></div>`
 :`<button class="big think" id="think">まず自分で答えを考えよう<small>考えたらタップして、選択肢を見る</small></button>
 <div class="opts" id="opts" hidden>${run.cur.opts.map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`}
 ${(()=>{const l=FORM.filter(f=>f[5].includes(q.id));return l.length?`<details class="fh"><summary>公式をみる（ヒント）</summary>${formHTML(l)}</details>`:''})()}
 <div id="fb"></div>`;
 if(run.t==='hand')swStart(run.cur);
 if(num){run.cur.w=numWidget($('nbox'),m.num.s,v=>{run.cur.val=v;$('ngo').disabled=v===null},()=>run.cur.done);
  $('ngo').onclick=()=>answerNum();}
 else{$('think').onclick=()=>{$('think').hidden=true;$('opts').hidden=false;$('opts').scrollIntoView({block:'nearest',behavior:'smooth'})};
  document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));}
 $('bk1').onclick=()=>{if(confirm('ここまでの結果は保存されます。ホームに戻りますか？'))home()};
 window.scrollTo(0,0);
}
let swT=null;
function swStart(c){clearInterval(swT);c.t0=Date.now();swT=setInterval(()=>{const el=$('sw');if(!el){clearInterval(swT);return}el.textContent='⏱ '+fmtTime(Math.floor((Date.now()-c.t0)/1000))+'　目安 1分30秒'},500)}
function swStop(c){clearInterval(swT);if(c.t0)c.secs=Math.round((Date.now()-c.t0)/1000)}
function record(c,ok){
 const q=c.q,p=P[q.id]||{s:0,n:0,w:0};p.n++;if(ok){p.s++;p.last='ok';run.sc++;if(p.s>=2)delete p.cause}else{p.s=0;p.w++;p.last='ng';run.miss.push({q,m:c.m})}P[q.id]=p;setLS(KEY,P);logAdd(ok);
}
let STK=0;
function feedback(c,ok,mine){
 const m=c.m;
 if(ok){STK++;
  if(STK%10===0)FX.big('🏆 '+STK+'連続正解！！ 天才！');
  else if(STK%5===0)FX.big('🎊 '+STK+'連続正解！');
  else if(STK>=7)FX.pop('🔥 '+STK+'連続！止まらない！',4);
  else if(STK>=5)FX.pop('🌟 '+STK+'連続！すごい！',3);
  else if(STK>=3)FX.pop('✨ '+STK+'連続！いいね！',2);
  else FX.pop(['🎉 正解！','🎯 ばっちり！'][STK%2],1)
 }else{const lost=STK>=3;
  FX.oops(lost?'😢 '+STK+'連続でストップ… 次はいける！':['😣 残念…','💪 次はいける！','🔥 もっと頑張れ！','🌱 ここから伸びる！'][(run.i+(c.q.id.length))%4],lost);STK=0}
 $('fb').innerHTML=`<div class="fb ${ok?'ok':'ng'}"><b>${ok?'○ 正解！':'× 残念'}</b><div>${ok?'':(mine?`あなたの答え：${mine}<br>`:'')+'正解：<b>'+m.a+'</b><br>'}${whyHTML(c.q,m)}</div></div>
 ${ok?'':causeHTML(c.q.id)}
 <div class="rqrow"><button class="chip" id="rq">この問題を報告（誤りなど）</button></div>
 <button class="big" id="nx">${run.i+1<run.qs.length?'次の問題へ':'結果を見る'}</button>`;
 if(c.secs!=null)$('fb').insertAdjacentHTML('afterbegin',`<div class="sub">所要時間：<b>${fmtTime(c.secs)}</b>（目安 1:30）${c.secs<=90?'　✓ 目安内':'　もう少し速く'}</div>`);
 $('rq').onclick=()=>qReportOpen(c.q,m,mine);
 $('nx').onclick=()=>{run.i++;run.i<run.qs.length?show():result()};
 $('nx').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function answer(i){
 const c=run.cur;if(c.done)return;c.done=true;const m=c.m,ok=c.opts[i]===m.a;record(c,ok);
 document.querySelectorAll('.opt').forEach((b,j)=>{b.disabled=true;if(c.opts[j]===m.a)b.classList.add('ok');else if(j===i)b.classList.add('ng')});
 feedback(c,ok,c.opts[i]);
}
function answerNum(){
 const c=run.cur;if(c.done||c.val===null)return;c.done=true;swStop(c);const ok=c.val===c.m.num.s;record(c,ok);
 c.w.paint();$('ngo').hidden=true;feedback(c,ok,c.val+(c.m.num.u?' '+c.m.num.u:''));
}
function result(){
 const n=run.qs.length,s=run.sc,w=pool('wrong').length;
 $('app').innerHTML=`<h1 class="rt">結果　${s} / ${n}</h1>
 <div class="bar lg"><i style="width:${s/n*100}%"></i></div>
 <p class="sub">${s===n?'全問正解！すばらしい。':s>=n*.7?'よくできました。まちがえた問題をもう一度。':'まずは解説を読んで、もう一度挑戦しましょう。'}</p>
 ${run.miss.length?`<h2>まちがえた問題</h2>${run.miss.map(({q,m})=>`<div class="miss"><div class="qtext">${m.p}</div><div class="fb ng"><div>正解：<b>${m.a}</b><br>${whyHTML(q,m)}</div></div>${causeHTML(q.id)}</div>`).join('')}`:''}
 <p class="sub" id="pend">${w?`復習待ち：あと${w}問`:'復習待ち：なし'}</p>
 <div class="row2">${run.t==='wrong'&&!w?'':`<button class="big" id="again">${run.t==='wrong'?'もう一度（次の復習へ）':'もう10問'}</button>`}<button class="big ghost" id="hm">ホーム</button></div>`;
 if($('again'))$('again').onclick=()=>start(run.t);$('hm').onclick=home;
 if(s===n&&n>=5)setTimeout(()=>FX.big('🎊 全問正解！おめでとう！'),250);
 window.scrollTo(0,0);
}
function bkHint(){const el=$('bkhint');if(!el)return;const lb=LS('nurse-drill-lastbk','');let t='学習の記録は、この端末のブラウザの中にだけ保存されます。機種変更やデータ消去に備えて、ときどき「記録を書き出す」でバックアップをとってください。';
 if(Object.keys(P).length){if(!lb)t+='<br><b>まだ書き出していません。</b>';else{const d=Math.round((new Date(dkey(new Date()))-new Date(lb))/86400000);t+=`<br>最後の書き出し：${d<=0?'今日':d+'日前'}${d>=14?'（そろそろ書き出しましょう）':''}`}}
 el.innerHTML=t}
function backup(){
 const b64e=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
 const b64d=t=>JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s+/g,'')))));
 let mode='';
 const open=m=>{mode=m;$('bk').hidden=false;$('bkm').textContent='';
  if(m==='exp'){$('bkh').textContent='この文字列を全部コピーして、メモなどに保存してください。';$('bkt').value=b64e({app:'nurse-drill',v:1,p:P,log:LOG});$('bkt').readOnly=true;$('bkok').textContent='コピーする';}
  else{$('bkh').textContent='書き出した文字列を貼り付けて「読み込む」を押してください。';$('bkt').value='';$('bkt').readOnly=false;$('bkok').textContent='読み込む';}};
 $('exp').onclick=()=>open('exp');$('imp').onclick=()=>open('imp');$('bkx').onclick=()=>{$('bk').hidden=true};
 $('rst').onclick=()=>{if(confirm('学習記録をすべて消します。よろしいですか？')){P={};LOG={};setLS(KEY,P);setLS(LKEY,LOG);home()}};
 $('bkok').onclick=async()=>{
  if(mode==='exp'){try{await navigator.clipboard.writeText($('bkt').value);setLS('nurse-drill-lastbk',dkey(new Date()));$('bkm').textContent='コピーしました'}catch(e){$('bkt').select();setLS('nurse-drill-lastbk',dkey(new Date()));$('bkm').textContent='選択しました。コピーしてください'}return}
  let o;try{o=b64d($('bkt').value);if(o.app!=='nurse-drill'||!o.p)throw 0}catch(e){$('bkm').textContent='読み込めません。文字列を確認してください。';return}
  let n=0;for(const id of Object.keys(o.p)){const a=P[id],b=o.p[id];if(!a||(b.s||0)>(a.s||0)){P[id]=b;n++}}if(o.log)for(const k of Object.keys(o.log)){const a2=LOG[k],b2=o.log[k];if(!a2||b2[0]>a2[0])LOG[k]=b2}setLS(LKEY,LOG);setLS(KEY,P);$('bkm').textContent=n?`${n}問分の記録を読み込みました`:'新しく追加する記録はありませんでした';
  setTimeout(home,900)};
}
/* 各計算の難しさを事前に見積もる（30回生成した平均） */
function rateLevels(){Q.filter(q=>q.drill==='calc').forEach(q=>{let s=0,n=0,mx=0;for(let i=0;i<30;i++){try{const m=q.make();if(!m.num)continue;n++;s+=lvScore(m);if(unitScan(m.p).mix.length)mx++}catch(e){}}
 const av=n?s/n:5,mr=n?mx/n:0;q.lvr=(av<=4.5&&mr<.3)?'easy':(av>=6.5||mr>=.5)?'hard':'mid'});
}
rateLevels();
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
