/* ===== 追加：褥瘡予防・検査値バイタル・介護保険（n80〜n94）独自作成 ===== */
const UR1='褥瘡予防・体位変換',UR2='検査値・バイタルの読み取り',UR3='介護保険・高齢者';
/* ---- 介護保険（ドリル用の設定：実際の制度の数値とは異なる場合がある） ---- */
GN('n80','koshu',UR3,'介護サービスの自己負担額',self=>{
 const X=pick([6000,7000,8000,9000]),N=pick([4,8,12]),Y=pick([3000,4000]),M=pick([4,8]),r=pick([1,2,3]);
 const T=X*N+Y*M,v=T*r/10;
 return {p:`介護サービスの1か月の利用は、通所介護（1回${X}円）が${N}回、訪問介護（1回${Y}円）が${M}回である。利用者負担割合は${r}割で、支給限度額は超えていない。自己負担額は何円か。（ドリル用の設定）`,...NQ(v,0,'円',[T,T*r,T/r]),
 trap:'「サービス費用の総額」ではなく、そのうち利用者が支払う「負担割合」の分。',why:`費用の合計＝${X}×${N}＋${Y}×${M}＝${T}円。自己負担＝${T}×${r}/10＝<b>${fx(v,0)}</b>円。`}});
GN('n81','koshu',UR3,'支給限度額を超えたとき',self=>{
 const L=pick([100000,150000,200000]),ex=pick([10000,20000,30000,40000]),T=L+ex,v=L*0.1+ex;
 return {p:`介護保険の1か月の利用で、費用の合計が${T}円であった。この月の支給限度額は${L}円で、利用者負担割合は1割である。限度額を超えた部分は全額自己負担となる。自己負担額は何円か。（ドリル用の設定）`,...NQ(v,0,'円',[T*0.1,L*0.1,ex*0.1]),
 trap:'限度額内は「1割」、限度額を超えた部分は「全額」自己負担。超過分にも1割をかけない。',why:`限度額内：${L}×0.1＝${L*0.1}円。超過分：${T}−${L}＝${ex}円（全額）。合計＝<b>${fx(v,0)}</b>円。`}});
GN('n82','koshu',UR3,'簡易ADLの合計点',self=>{
 const items=['食事','移乗','整容','トイレ','入浴','歩行'],sc=items.map(()=>pick([0,5,10]));const v=sc.reduce((a,b)=>a+b,0);if(v<10||v>50)return self();
 return {p:`簡易ADL評価（各項目：自立10点・一部介助5点・全介助0点）で、${items.map((n,i)=>`${n}${sc[i]}点`).join('、')}であった。合計点は何点か。（ドリル用の設定）`,...NQ(v,0,'点',[v+10,v-5,Math.round(v/6)]),
 trap:'項目ごとの点数を、もれなく足す。平均ではなく合計。',why:`${sc.join('＋')}＝<b>${v}</b>点（満点60点）。`}});
GN('n83','koshu',UR3,'高齢者の水分摂取の目安',self=>{
 const BW=pick([40,44,48,52,56]),k=pick([25,30]),food=pick([500,600,700,800]);const need=BW*k,v=need-food;
 return {p:`体重${BW} kgの高齢者の1日に必要な水分量を、体重1 kgあたり${k} mLとして計算する。食事に含まれる水分が${food} mLとすると、飲み物などで補う水分は何mLか。`,...NQ(v,0,'mL',[need,need+food,BW*k/food]),
 trap:'必要量から、食事で摂れる水分を引いた「不足分」を答える。',why:`必要量＝${BW}×${k}＝${need} mL。${need}−${food}＝<b>${v}</b> mL。`}});
/* ---- 褥瘡予防・体位変換 ---- */
GN('n84','kiso',UR1,'体位変換の回数（両端を含む）',self=>{
 const s=pick([0,6,8,10]),n=pick([2,3,4]),k=rnd(3,6),e=s+n*k+pick([0,1]);if(e>24)return self();const v=Math.floor((e-s)/n)+1;
 return {p:`${s}時から${e}時まで、${n}時間ごとに体位変換を行う。${s}時と、最後の体位変換も1回として数える。体位変換は全部で何回か。`,...NQ(v,0,'回',[(e-s)/n,Math.floor((e-s)/n),Math.floor((e-s)/n)+2]),
 trap:'時間の幅を間隔で割るだけでは、最初の1回が足りない（植木算）。',why:`${e}−${s}＝${e-s}時間。${e-s}÷${n}＝${Math.floor((e-s)/n)}回の間隔。最初の1回を足して<b>${v}</b>回。`}});
const RISK=['知覚','湿潤','活動','可動性','栄養'];
GN('n85','kiso',UR1,'褥瘡リスク点数の合計',self=>{
 const sc=RISK.map(()=>rnd(1,4)),v=sc.reduce((a,b)=>a+b,0);
 return {p:`褥瘡のリスク評価（自作の簡易表：各項目1〜4点、点数が低いほどリスクが高い）で、${RISK.map((n,i)=>`${n}${sc[i]}点`).join('、')}であった。合計点は何点か。`,...NQ(v,0,'点',[v-1,v+1,v+4]),
 trap:'5項目すべてを足す。点が低い項目ほどリスクが高い点にも注意。',why:`${sc.join('＋')}＝<b>${v}</b>点（5〜20点）。`}});
GN('n86','kiso',UR1,'褥瘡リスクの判定',self=>{
 const sc=RISK.map(()=>rnd(1,4)),v=sc.reduce((a,b)=>a+b,0);const cat=v<=9?0:v<=12?1:v<=14?2:3;const names=['高度リスク','中等度リスク','軽度リスク','リスクなし'];
 return {p:`褥瘡のリスク評価（自作の簡易表）で、${RISK.map((n,i)=>`${n}${sc[i]}点`).join('、')}（合計${v}点）であった。判定基準は、9点以下：高度リスク、10〜12点：中等度リスク、13〜14点：軽度リスク、15点以上：リスクなし、である。この患者の判定はどれか。`,a:names[cat],d:names.filter((_,i)=>i!==cat),
 trap:'点数が低いほどリスクが高い。点数が大きい＝重症、と思いこまない。',why:`合計${v}点は、${names[cat]}にあたる。`}});
/* ---- 検査値・バイタル ---- */
const LAB=[['ヘモグロビン（男性）','g/dL',13.5,17.5,1],['ヘモグロビン（女性）','g/dL',11.5,15.5,1],['白血球数','/μL',3500,9000,0],['CRP','mg/dL',0,0.3,1],['空腹時血糖','mg/dL',70,109,0],['ナトリウム','mEq/L',135,145,0],['カリウム','mEq/L',3.5,5.0,1],['尿素窒素（BUN）','mg/dL',8,20,0],['総ビリルビン','mg/dL',0.2,1.2,1],['アルブミン','g/dL',4.0,5.0,1]];
const LR=l=>l[0]==='CRP'?`0.3 ${l[1]}以下`:`${fx(l[2],l[4])}〜${fx(l[3],l[4])} ${l[1]}`;
const LABS=l=>`（基準範囲：${LR(l)}）`;
const LJ=['基準範囲より低い','基準範囲内','基準範囲より高い','測定のやり直しが必要で、値は参考にならない'];
const rv=(lo,hi,dp,kind)=>{const w=hi-lo,st=Math.pow(10,-dp);
 let v;if(kind===0)v=lo-Math.min(w*(0.15+Math.random()*0.35),lo*0.6);else if(kind===2)v=hi+w*(0.15+Math.random()*0.5);else v=lo+w*(0.2+Math.random()*0.6);
 v=+v.toFixed(dp);if(kind===0&&v>=lo)v=+(lo-st).toFixed(dp);if(kind===2&&v<=hi)v=+(hi+st).toFixed(dp);return v};
GN('n87','kiso',UR2,'検査値の判定',self=>{
 const l=pick(LAB),kind=rnd(0,2);if(l[0]==='CRP'&&kind===0)return self();const lo=l[0]==='CRP'?0:l[2];
 const v=l[0]==='CRP'?(kind===2?+(0.4+Math.random()*5).toFixed(1):+(Math.random()*0.3).toFixed(1)):rv(l[2],l[3],l[4],kind);
 const ok=l[0]==='CRP'?(v<=0.3?1:2):(v<l[2]?0:v>l[3]?2:1);
 return {p:`${l[0]}が${v}${l[1]}であった。${LABS(l)}この値の判定はどれか。`,a:LJ[ok],d:LJ.filter((_,i)=>i!==ok),
 trap:'基準の「下限」と「上限」の両方を見て、低い・内・高いを判断する。',why:`基準は${LR(l)}。${v}は、${LJ[ok]}。`}});
GN('n88','kiso',UR2,'単位をそろえて判定',self=>{
 const t=rnd(0,3);let name,val,txt,conv,lo,hi,unit,cvt;
 if(t===0){name='空腹時血糖';lo=70;hi=109;unit='mg/dL';const m=+(3+Math.random()*5).toFixed(1);val=m;txt=`${m} mmol/L`;conv=`1 mmol/L＝18 mg/dL`;cvt=m*18}
 else if(t===1){name='ヘモグロビン（男性）';lo=13.5;hi=17.5;unit='g/dL';const g=rnd(100,185);val=g;txt=`${g} g/L`;conv=`1 g/dL＝10 g/L`;cvt=g/10}
 else if(t===2){name='クレアチニン（男性）';lo=0.6;hi=1.1;unit='mg/dL';const u=rnd(40,160);val=u;txt=`${u} μmol/L`;conv=`1 mg/dL＝88 μmol/L（約）`;cvt=u/88}
 else{name='アルブミン';lo=4.0;hi=5.0;unit='g/dL';const g=rnd(25,55);val=g;txt=`${g} g/L`;conv=`1 g/dL＝10 g/L`;cvt=g/10}
 const bd=Math.min(Math.abs(cvt-lo),Math.abs(cvt-hi));if(bd<(hi-lo)*0.08)return self();
 const ok=cvt<lo?0:cvt>hi?2:1;
 return {p:`${name}が${txt}と報告された。基準範囲は${fx(lo,t===0?0:1)}〜${fx(hi,t===0?0:1)} ${unit}である（${conv}）。単位をそろえたときの判定はどれか。`,a:LJ[ok],d:LJ.filter((_,i)=>i!==ok),
 trap:'報告の単位と基準範囲の単位がちがう。換算してから比べる。',why:`${txt}を${unit}に換算すると約${fx(cvt,t===0?0:1)} ${unit}。基準${fx(lo,t===0?0:1)}〜${fx(hi,t===0?0:1)}と比べて、${LJ[ok]}。`}});
GN('n89','kiso',UR2,'基準上限をどれだけ超えたか',self=>{
 const l=pick(LAB.filter(x=>['カリウム','ナトリウム','CRP','尿素窒素（BUN）','総ビリルビン'].includes(x[0])||x[0].startsWith('CRP')));
 const hi=l[3],dp=l[4];const val=+(hi+(dp?rnd(2,30)/10:rnd(3,25))).toFixed(dp);const v=+(val-hi).toFixed(dp);if(v<=0)return self();
 return {p:`${l[0]}が${fx(val,dp)}${l[1]}であった。基準範囲の上限は${fx(hi,dp)}${l[1]}である。上限を超えている分はいくつか。`,...NQ(v,dp,l[1],[val,+(val-l[2]).toFixed(dp),+(val+hi).toFixed(dp)]),
 trap:'「値そのもの」ではなく、「基準上限との差」を答える。',why:`${fx(val,dp)}−${fx(hi,dp)}＝<b>${fx(v,dp)}</b> ${l[1]}。`}});
GN('n90','kiso',UR2,'脈拍の判定',self=>{
 const kind=rnd(0,2),v=kind===0?rnd(38,58):kind===1?rnd(62,96):rnd(104,140);const N=['徐脈','正常','頻脈','不整脈'];
 return {p:`成人の脈拍が1分間に${v}回であった。本ドリルの基準は、60回/分未満が徐脈、60〜99回/分が正常、100回/分以上が頻脈である。この脈拍の判定はどれか。`,a:N[kind],d:N.filter((_,i)=>i!==kind),
 trap:'脈拍の「数」だけで決まる。リズムが不整かどうかは数からはわからない。',why:`${v}回/分は、${N[kind]}（60未満＝徐脈、100以上＝頻脈）。`}});
GN('n91','kiso',UR2,'呼吸数の判定',self=>{
 const kind=rnd(0,2),v=kind===0?rnd(6,10):kind===1?rnd(14,18):rnd(28,36);const N=['徐呼吸','正常','頻呼吸','呼吸停止'];
 return {p:`成人の呼吸数が1分間に${v}回であった。本ドリルの基準は、12回/分未満が徐呼吸、12〜20回/分が正常、25回/分以上が頻呼吸である。この呼吸数の判定はどれか。`,a:N[kind],d:N.filter((_,i)=>i!==kind),
 trap:'「少ない（徐呼吸）」は、呼吸停止ではない。数で段階を判断する。',why:`${v}回/分は、${N[kind]}。`}});
GN('n92','kiso',UR2,'体温の判定',self=>{
 const kind=rnd(0,3),v=[+(36.2+Math.random()*.7).toFixed(1),+(37.0+Math.random()*.9).toFixed(1),+(38.0+Math.random()*.9).toFixed(1),+(39.0+Math.random()*1.2).toFixed(1)][kind];const N=['平熱','微熱','中等度の発熱','高熱'];
 return {p:`成人の腋窩温が${v}℃であった。本ドリルの基準は、37.0℃未満が平熱、37.0〜37.9℃が微熱、38.0〜38.9℃が中等度の発熱、39.0℃以上が高熱である。この体温の判定はどれか。`,a:N[kind],d:N.filter((_,i)=>i!==kind),
 trap:'37.5℃など「発熱の区切り」が1つではなく、段階に分けて判断する。',why:`${v}℃は、${N[kind]}。`}});
