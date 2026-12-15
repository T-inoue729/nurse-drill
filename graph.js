/* ===== 図表の読み取り（自作のSVG・数値は毎回ランダム）。calc.js の後に読み込む ===== */
const GR=(id,subj,unit,name,fn)=>CALC.push({id,subj,unit,name,fn,drill:'graph'});
const mn=s=>String(s).replace(/-/g,'−');
function plot(o){
 const W=o.W||340,H=o.H||240,L=o.L||50,R=o.R||16,T=o.T||14,B=o.B||42;
 const [x0,x1]=o.xr,[y0,y1]=o.yr;
 const X=x=>L+(x-x0)/(x1-x0)*(W-L-R),Y=y=>H-B-(y-y0)/(y1-y0)*(H-T-B);
 const fxl=o.fx||(v=>mn(+v.toFixed(4))),fyl=o.fy||(v=>mn(+v.toFixed(4)));
 let s=`<svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.alt||'グラフ'}"><rect class="gf" x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}"/>`;
 if(o.xt){const n=Math.round((x1-x0)/o.xt);for(let i=0;i<=n;i++){const v=x0+i*o.xt,x=X(v);if(i>0&&i<n)s+=`<line class="gg" x1="${x}" y1="${T}" x2="${x}" y2="${H-B}"/>`;if(!o.xlab||i%o.xlab===0)s+=`<text x="${x}" y="${H-B+14}" text-anchor="middle">${fxl(v)}</text>`}}
 if(o.yt){const n=Math.round((y1-y0)/o.yt);for(let i=0;i<=n;i++){const v=y0+i*o.yt,y=Y(v);if(i>0&&i<n)s+=`<line class="gg" x1="${L}" y1="${y}" x2="${W-R}" y2="${y}"/>`;if(!o.ylab||i%o.ylab===0)s+=`<text x="${L-5}" y="${y+4}" text-anchor="end">${fyl(v)}</text>`}}
 if(o.xl)s+=`<text x="${(L+W-R)/2}" y="${H-6}" text-anchor="middle">${o.xl}</text>`;
 if(o.yl)s+=`<text transform="translate(12 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle">${o.yl}</text>`;
 (o.hl||[]).forEach(v=>{s+=`<line class="ref" x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}"/>`});
 (o.series||[]).forEach(a=>{const c=a.cls||'s1';
  s+=`<path class="${c}${a.dash?' d':''}" d="${a.pts.map((p,j)=>(j?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' ')}"/>`;
  if(a.dots)a.pts.forEach(p=>{s+=`<circle class="dot${c.slice(1)}" cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.6"/>`});
  if(a.label)s+=`<text class="t${c.slice(1)}" x="${X(a.label.x).toFixed(1)}" y="${Y(a.label.y).toFixed(1)}" text-anchor="${a.label.a||'middle'}">${a.label.t}</text>`});
 if(o.extra)s+=o.extra(X,Y);
 return s+'</svg>';
}
const T_=(x,y,t,cls='',a='middle')=>`<text class="${cls}" x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" text-anchor="${a}">${t}</text>`;
const shufA=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* ---- 1 熱型 ---- */
GR('g1','kiso',A4,'熱型のグラフ',()=>{
 const types=['稽留熱','弛張熱','間欠熱','波状熱'],t=pick(types);let pts=[];
 const n=t==='波状熱'?14:14;
 for(let i=0;i<n;i++){let y;const day=t==='波状熱'?i:i/2;
  if(t==='稽留熱')y=39+(Math.random()-.5)*.6;
  else if(t==='弛張熱')y=(i%2?38.9:37.7)+(Math.random()-.5)*.4+ (i>=4?0:0);
  else if(t==='間欠熱')y=(i%2?39.2:36.6)+(Math.random()-.5)*.3;
  else y=(Math.floor(i/3)%2===0?38.8:36.7)+(Math.random()-.5)*.4;
  pts.push([i+1,Math.round(y*10)/10])}
 const xl=t==='波状熱'?'経過日数（日）':'経過（午前・午後の測定）';
 const svg=plot({xr:[0,15],yr:[36,40],xt:1,yt:.5,xlab:2,fy:v=>v.toFixed(1),yl:'体温（℃）',xl,series:[{pts,dots:true}],hl:[37],alt:'体温の推移を示すグラフ'});
 const ds=types.filter(x=>x!==t);
 return {p:`次のグラフは、ある患者の体温の推移である。この熱型はどれか。${svg}`,a:t,d:ds,num:null,
 why:`${{稽留熱:'<b>稽留熱</b>：高熱（38℃以上）が続き、1日の変動が1℃以内。',弛張熱:'<b>弛張熱</b>：1日の変動が1℃以上あるが、平熱（37℃以下）まで下がらない。',間欠熱:'<b>間欠熱</b>：高熱と平熱（37℃以下）が1日のうちに交互にみられる。',波状熱:'<b>波状熱</b>：高熱の期間と平熱の期間が、数日ごとに交互にくり返される。'}[t]}`}});
/* ---- 2 新生児の体重推移 ---- */
GR('g2','boshi',nB2,'新生児の体重の推移',()=>{
 const W0=rnd(28,38)*100,loss=rnd(120,280),nd=rnd(3,4);
 const pts=[[0,W0],[1,W0-Math.round(loss*.5)],[2,W0-Math.round(loss*.85)],[nd,W0-loss],[nd+2,W0-Math.round(loss*.5)],[nd+4,W0-Math.round(loss*.1)],[nd+6,W0+60]].sort((a,b)=>a[0]-b[0]);
 const v=loss/W0*100;if(!okR(v,1))return CALC.find(g=>g.id==='g2').fn();
 const svg=plot({xr:[0,11],yr:[W0-400,W0+200].map(x=>Math.round(x/100)*100),xt:1,yt:100,ylab:1,yl:'体重（g）',xl:'日齢',alt:'新生児の体重の推移',
  series:[{pts,dots:true}],extra:(X,Y)=>T_(X(0)+6,Y(W0)-8,`出生時 ${W0} g`,'t1','start')+T_(X(nd),Y(W0-loss)+16,`最低 ${W0-loss} g`,'t2')});
 return {p:`次のグラフは、ある新生児の体重の推移である。出生体重に対する最大の体重減少率は何％か。小数第2位を四捨五入し、小数第1位まで答えよ。${svg}`,...NQ(v,1,'％',[loss/(W0-loss)*100,loss,(W0-loss)/W0*100]),
 why:`減少量＝${W0}−${W0-loss}＝${loss} g。${loss}÷${W0}×100＝<b>${fx(v,1)}</b>％。分母は出生体重。`}});
/* ---- 3 時間尿量の棒グラフ ---- */
GR('g3','kiso',A4,'時間尿量の棒グラフ',()=>{
 const BW=pick([50,60,70]),h=6,vals=Array.from({length:h},()=>rnd(2,9)*10);
 const tot=vals.reduce((a,b)=>a+b,0),v=tot/h/BW;if(!okR(v,2)||tot<150)return CALC.find(g=>g.id==='g3').fn();
 const W=340,H=230,L=46,R=12,T=14,B=40,mx=100;const X=i=>L+(i+.5)*(W-L-R)/h,Y=y=>H-B-y/mx*(H-T-B);
 let s=`<svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="時間尿量の棒グラフ"><rect class="gf" x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}"/>`;
 for(let y=0;y<=mx;y+=20){s+=`<line class="gg" x1="${L}" y1="${Y(y)}" x2="${W-R}" y2="${Y(y)}"/>${T_(L-5,Y(y)+4,y,'','end')}`}
 vals.forEach((u,i)=>{s+=`<rect x="${X(i)-16}" y="${Y(u)}" width="32" height="${Y(0)-Y(u)}" fill="var(--acc)" opacity=".75"/>${T_(X(i),Y(u)-4,u)}${T_(X(i),H-B+14,`${i+1}時間目`)}`});
 s+=T_((L+W-R)/2,H-6,'経過時間')+`<text transform="translate(11 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle">尿量（mL/時）</text></svg>`;
 const v1=Math.round(v*10)/10;if(!okR(v,1)){return CALC.find(g=>g.id==='g3').fn()}
 return {p:`体重${BW} kgの患者の、1時間ごとの尿量を示す。6時間の平均の尿量は、体重1 kgあたり1時間に何mLか。小数第2位を四捨五入し、小数第1位まで答えよ。${s}`,...NQ(v,1,'mL/kg/時',[tot/h,tot/BW,tot/h/BW*10]),
 why:`6時間の合計＝${vals.join('＋')}＝${tot} mL。÷6＝${fx(tot/h,1)} mL/時。÷${BW} kg＝<b>${fx(v,1)}</b> mL/kg/時。`}});
/* ---- 4 酸素ボンベの圧力計 ---- */
GR('g4','kiso',A4,'酸素ボンベの圧力計',()=>{
 const c=pick([3.4,7]),p=rnd(4,14),r=pick([2,3,4,5,6]);const v=c*p*10/r;if(!okR(v,0))return CALC.find(g=>g.id==='g4').fn();
 const cx=130,cy=125,rad=105;const ang=x=>(225-x/20*270)*Math.PI/180;
 let s=`<svg class="gr" viewBox="0 0 260 240" style="max-width:300px" role="img" aria-label="酸素ボンベの圧力計"><circle cx="${cx}" cy="${cy}" r="${rad}" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>`;
 for(let x=0;x<=20;x++){const a=ang(x),l=x%5===0?14:8;const x1=cx+Math.cos(a)*(rad-4),y1=cy-Math.sin(a)*(rad-4),x2=cx+Math.cos(a)*(rad-4-l),y2=cy-Math.sin(a)*(rad-4-l);
  s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--ink)" stroke-width="${x%5===0?2:1}"/>`;
  if(x%5===0)s+=T_(cx+Math.cos(a)*(rad-30),cy-Math.sin(a)*(rad-30)+4,x,'big12')}
 const a=ang(p);s+=`<line x1="${cx}" y1="${cy}" x2="${(cx+Math.cos(a)*(rad-18)).toFixed(1)}" y2="${(cy-Math.sin(a)*(rad-18)).toFixed(1)}" stroke="var(--red)" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--red)"/>${T_(cx,cy+52,'MPa','big12')}</svg>`;
 return {p:`内容積${c} Lの酸素ボンベの圧力計が下の図を示している。目盛は1 MPaごとである。酸素を${r} L/分で投与するとき、使用できるのはおよそ何分か。ボンベ内の酸素量(L)＝内容積(L)×圧力(MPa)×10とし、小数点以下を四捨五入して整数で答えよ。${s}`,...NQ(v,0,'分',[c*p/r,c*(p+1)*10/r,c*p*10*r]),
 why:`圧力計の針は<b>${p} MPa</b>。酸素量＝${c}×${p}×10＝${fx(c*p*10,0)} L。÷${r} L/分＝<b>${fx(v,0)}</b>分。`}});
/* ---- 5 輸液バッグの残量 ---- */
GR('g5','kiso',A1,'輸液バッグの目盛',()=>{
 const tot=pick([500,1000]),step=tot/10,R=rnd(2,8)*step,F=pick([50,60,75,100,125,150]);const v=R*60/F;if(!okR(v,0))return CALC.find(g=>g.id==='g5').fn();
 const W=200,H=250,x0=60,x1=140,y0=20,y1=220,Y=m=>y1-(m/tot)*(y1-y0);
 let s=`<svg class="gr" viewBox="0 0 ${W} ${H}" style="max-width:220px" role="img" aria-label="輸液バッグ"><rect x="${x0}" y="${Y(R)}" width="${x1-x0}" height="${y1-Y(R)}" fill="var(--acc)" opacity=".4"/><rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" rx="10" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
 for(let m=0;m<=tot;m+=step){s+=`<line x1="${x1}" y1="${Y(m)}" x2="${x1+(m%(step*5)===0?14:8)}" y2="${Y(m)}" stroke="var(--ink)"/>${m%(step*5)===0||tot===500?T_(x1+18,Y(m)+4,m,'','start'):''}`}
 s+=T_(x0+(x1-x0)/2,y0-4,'輸液バッグ（mL）')+'</svg>';
 return {p:`輸液バッグに${tot} mLの輸液が入っていた。現在の残量は図のとおりである。${F} mL/時で滴下を続けると、終了まで何分かかるか。小数点以下を四捨五入して整数で答えよ。${s}`,...NQ(v,0,'分',[R/F,(tot-R)*60/F,R*F/60]),
 why:`液面の目盛は<b>${R} mL</b>。${R}÷${F}×60＝<b>${fx(v,0)}</b>分。`}});
/* ---- 6 水分出納表 ---- */
GR('g6','kiso',A4,'水分出納表',()=>{
 const rows=[['6:00〜12:00'],['12:00〜18:00'],['18:00〜24:00'],['0:00〜6:00']];
 const D=rows.map(()=>({o:rnd(2,6)*50,d:rnd(2,6)*100,u:rnd(3,8)*50,s:pick([0,0,50,100])}));
 const I=D.reduce((a,x)=>a+x.o+x.d,0),O=D.reduce((a,x)=>a+x.u+x.s,0);if(I<=O)return CALC.find(g=>g.id==='g6').fn();
 const t=`<table class="tbl"><tr><th>時間帯</th><th>経口</th><th>点滴</th><th>尿</th><th>便</th></tr>${rows.map((r,i)=>`<tr><td>${r[0]}</td><td>${D[i].o}</td><td>${D[i].d}</td><td>${D[i].u}</td><td>${D[i].s}</td></tr>`).join('')}</table>`;
 const v=I-O;
 return {p:`次の表は、ある患者の24時間の水分出納（単位はmL）である。水分出納（IN−OUT）は何mLか。${t}`,...NQ(v,0,'mL',[I+O,I,O]),
 why:`IN（経口＋点滴）＝${I} mL、OUT（尿＋便）＝${O} mL。${I}−${O}＝<b>${v}</b> mL。`}});
/* ---- 7 血圧の推移 ---- */
GR('g7','kiso',A4,'血圧の推移（平均血圧）',()=>{
 const times=['8時','10時','12時','14時','16時'],S=times.map(()=>rnd(10,16)*10),Dd=times.map(()=>rnd(5,9)*10);
 const k=rnd(0,4);const v=Dd[k]+(S[k]-Dd[k])/3;if(S[k]-Dd[k]<30||!okR(v,0))return CALC.find(g=>g.id==='g7').fn();
 const svg=plot({xr:[0,6],yr:[40,180],xt:1,yt:20,xlab:1,fx:v=>times[v-1]||'',yl:'血圧（mmHg）',series:[{pts:S.map((y,i)=>[i+1,y]),dots:true,cls:'s2'},{pts:Dd.map((y,i)=>[i+1,y]),dots:true,cls:'s1'}],extra:(X,Y)=>T_(X(5.6),Y(S[4])-8,'収縮期','t2','end')+T_(X(5.6),Y(Dd[4])+16,'拡張期','t1','end'),alt:'血圧の推移'});
 return {p:`次のグラフは、ある患者の血圧の推移である。${times[k]}の平均血圧は何mmHgか。平均血圧＝拡張期血圧＋脈圧÷3とし、小数点以下を四捨五入して整数で答えよ。${svg}`,...NQ(v,0,'mmHg',[(S[k]+Dd[k])/2,S[k]-Dd[k],Dd[k]+(S[k]-Dd[k])/2]),
 why:`${times[k]}の血圧は${S[k]}/${Dd[k]} mmHg。脈圧＝${S[k]-Dd[k]}。平均血圧＝${Dd[k]}＋${S[k]-Dd[k]}÷3＝<b>${fx(v,0)}</b> mmHg。`}});
/* ---- 8 輸液速度の目盛（滴下数の図） ---- */
GR('g8','boshi',nB1,'小児の体重曲線（自作の例）',()=>{
 const mo=[0,3,6,9,12],W0=rnd(28,36)/10,W=mo.map((m,i)=>Math.round((W0+[0,2.4,4.0,5.0,5.8][i]+(Math.random()-.5)*.3)*10)/10);
 const k=rnd(1,4),v=W[k]-W[0];
 const svg=plot({xr:[0,13],yr:[2,12],xt:1,yt:1,xlab:3,xl:'月齢（か月）',yl:'体重（kg）',alt:'乳児の体重の推移',series:[{pts:mo.map((m,i)=>[m,W[i]]),dots:true}],extra:(X,Y)=>mo.map((m,i)=>T_(X(m),Y(W[i])-8,W[i].toFixed(1))).join('')});
 return {p:`次のグラフは、ある乳児の体重の推移である（点の横に体重を示す）。生後${mo[k]}か月までの体重増加は何kgか。小数第2位を四捨五入し、小数第1位まで答えよ。${svg}`,...NQ(v,1,'kg',[W[k]/W[0],W[k],W[k]+W[0]]),
 why:`出生時${W[0].toFixed(1)} kg、${mo[k]}か月で${W[k].toFixed(1)} kg。${W[k].toFixed(1)}−${W[0].toFixed(1)}＝<b>${fx(v,1)}</b> kg。`}});
