/* 正解の演出（クラッカー・紙ふぶき・くす玉）。設定でオフにできる。 */
const FX=(()=>{
 const COL=['#ff4d6d','#ffd23f','#3bceac','#4d9de0','#a06cd5','#ff9f1c','#ffffff'];
 let cv,cx,ps=[],raf=0,W=0,H=0;
 const on=()=>{try{const v=localStorage.getItem('nurse-drill-fx');if(v)return JSON.parse(v)!=='off'}catch(e){}return !(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)};
 function init(){if(cv)return;cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:9999';document.body.appendChild(cv);cx=cv.getContext('2d');rs();addEventListener('resize',rs)}
 function rs(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)}
 const R=(a,b)=>a+Math.random()*(b-a);
 function add(x,y,ang,sp,n,kind){for(let i=0;i<n;i++){const a=ang+R(-.45,.45),s=R(.45,1)*sp;ps.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,w:R(6,12),h:R(10,20),r:R(0,6.3),vr:R(-.3,.3),c:COL[(Math.random()*COL.length)|0],life:R(70,120),t:0,k:kind||0})}}
 function loop(){cx.clearRect(0,0,W,H);ps=ps.filter(p=>p.t<p.life&&p.y<H+40);for(const p of ps){p.t++;p.vy+=.28;p.vx*=.985;p.vy*=.985;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;cx.save();cx.globalAlpha=Math.min(1,(p.life-p.t)/25);cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;if(p.k===1){cx.beginPath();cx.arc(0,0,p.w/2,0,6.3);cx.fill()}else cx.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.r*2)+.3));cx.restore()}
  raf=ps.length?requestAnimationFrame(loop):0}
 function run(){if(!raf)raf=requestAnimationFrame(loop)}
 function banner(txt,big){const d=document.createElement('div');d.textContent=txt;d.style.cssText='position:fixed;left:50%;top:'+(big?'38%':'30%')+';transform:translate(-50%,-50%) scale(.2);font:900 '+(big?'44':'34')+'px/1.2 sans-serif;color:#fff;background:linear-gradient(135deg,#ff4d6d,#ff9f1c);padding:.25em .7em;border-radius:.6em;border:4px solid #fff;box-shadow:0 8px 30px rgba(0,0,0,.35);z-index:10000;pointer-events:none;white-space:nowrap;transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .4s';document.body.appendChild(d);requestAnimationFrame(()=>{d.style.transform='translate(-50%,-50%) scale(1) rotate(-3deg)'});setTimeout(()=>{d.style.opacity='0'},big?1700:1100);setTimeout(()=>d.remove(),big?2200:1600)}
 /* 毎回の正解：左右下からクラッカー＋紙ふぶき */
 function pop(txt){if(!on())return;init();add(0,H*.9,-1.0,24,42);add(W,H*.9,-Math.PI+1.0,24,42);add(W/2,H*.35,-Math.PI/2,13,28,1);banner(txt||'🎉 正解！');run()}
 /* 連続正解・全問正解：くす玉が割れる */
 function big(txt){if(!on())return;init();const k=document.createElement('div');k.textContent='🎊';k.style.cssText='position:fixed;left:50%;top:-60px;transform:translateX(-50%);font-size:84px;z-index:10000;pointer-events:none;transition:top .5s cubic-bezier(.3,1.3,.5,1),opacity .3s';document.body.appendChild(k);
  requestAnimationFrame(()=>{k.style.top='12%'});
  setTimeout(()=>{add(W/2,H*.16,Math.PI/2,13,90);add(W/2,H*.16,Math.PI/2-.9,15,50);add(W/2,H*.16,Math.PI/2+.9,15,50);add(0,H*.9,-1.0,28,60);add(W,H*.9,-Math.PI+1.0,28,60);add(W/2,H*.5,-Math.PI/2,16,40,1);banner(txt||'🎊 くす玉 かっこいい！',true);k.style.opacity='0';run()},650);
  setTimeout(()=>{add(0,H*.85,-1.1,26,40);add(W,H*.85,-Math.PI+1.1,26,40);run()},1300);setTimeout(()=>k.remove(),1500)}
 return {pop,big,on};
})();
