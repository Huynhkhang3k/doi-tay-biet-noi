// Kiểm thử lõi nhận diện bằng bàn tay mô phỏng. Chạy: node tests/test-core.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('<script id="core">')+'<script id="core">'.length,core=html.slice(start,html.indexOf('</'+'script>',start));
const ctx={};vm.createContext(ctx);vm.runInContext(core+';this.SL=SL;',ctx);const SL=ctx.SL;
let seed=42;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const gauss=()=>{let u=rnd()||1e-9,v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
// mô hình bàn tay đơn giản: 5 ngón, mỗi ngón 4 điểm; curl 0 = duỗi, 1 = gập
const FING=[{a:-0.9,len:[.35,.3,.25,.22]},{a:-0.25,len:[.9,.4,.28,.22]},{a:0,len:[.9,.45,.3,.24]},{a:.22,len:[.85,.42,.28,.22]},{a:.45,len:[.8,.32,.22,.2]}];
function hand(cx,cy,scale,rot,curl,side='Right'){const pts=[{x:cx,y:cy,z:0}];
  FING.forEach((F,fi)=>{let x=cx,y=cy,ang=-Math.PI/2+F.a+rot,z=0;
    F.len.forEach((l,k)=>{if(k>0)ang+=(fi===0?.5:1.25)*curl[fi]*(F.a<0?-1:1)*(fi===0?1:0)+ (fi===0?0:1.2*curl[fi]);x+=Math.cos(ang)*l*scale*.12;y+=Math.sin(ang)*l*scale*.12;z+=curl[fi]*.01*k;pts.push({x,y,z})})});
  return{lm:pts.map(p=>({x:p.x+gauss()*.004,y:p.y+gauss()*.004,z:p.z+gauss()*.004})),side}}
const SIGNS={
  'A':t=>({curl:[.2,1,1,1,1]}),'B':t=>({curl:[.9,0,0,0,0]}),'V':t=>({curl:[1,0,0,1,1]}),'L':t=>({curl:[0,0,1,1,1]}),'Y':t=>({curl:[0,1,1,1,0]}),
  'Xin chào':t=>({curl:[.9,0,0,0,0],dx:-.12+.24*t}),'Cảm ơn':t=>({curl:[1,0,1,1,1],dy:-.1+.2*t}),
};
function gen(name,dur=1500,opts={}){const sp=opts.speed||(0.8+rnd()*.45),sc=opts.scale||(0.8+rnd()*.4),rot=(rnd()-.5)*.35,ox=(rnd()-.5)*.1,oy=(rnd()-.5)*.1,frames=[];
  for(let t=0;t<=dur;t+=33){const u=Math.min(1,t/dur*sp),S=SIGNS[name](u);frames.push({t,f:SL.frameFeat([hand(.5+ox+(S.dx||0),.6+oy+(S.dy||0),sc,rot,S.curl)])})}return frames}
const names=Object.keys(SIGNS);let items=[];
for(const n of names)for(let k=0;k<8;k++)items.push({label:n,seq:SL.resample(gen(n))});
// mẫu "Nghỉ": tay buông dưới thấp + không có tay
for(let k=0;k<8;k++){const fr=[];for(let t=0;t<=1500;t+=33)fr.push({t,f:SL.frameFeat(k%2?[]:[hand(.5,.95,.9,1.2,[.5,.6,.6,.6,.6])])});items.push({label:'Nghỉ',seq:SL.resample(fr)})}
const t0=Date.now();const loo=SL.loo(items);console.log('LOO acc',(loo.acc*100).toFixed(1)+'%','n',loo.n,'conf',JSON.stringify(loo.conf),'ms',Date.now()-t0);
const thr=SL.autoThr(items);console.log('autoThr',thr.toFixed(3));
// mẫu mới, kể cả tay xa gấp đôi (scale .5)
let ok=0,n=0,under=0,far=0,farOk=0;
for(const nm of names)for(let k=0;k<20;k++){const sc=k<5?.55:undefined;const r=SL.classify(SL.resample(gen(nm,1500,{scale:sc})),items);n++;if(r[0].label===nm)ok++;if(r[0].d<=thr)under++;if(sc){far++;if(r[0].label===nm)farOk++}}
console.log('new samples acc',(ok/n*100).toFixed(1)+'%','under thr',(under/n*100).toFixed(1)+'%','far-hand acc',farOk+'/'+far);
const t1=Date.now();for(let i=0;i<20;i++)SL.classify(SL.resample(gen('A')),items);console.log('classify ms each',((Date.now()-t1)/20).toFixed(1),'templates',items.length);
// luồng liên tục: nghỉ → A giữ 2s → hạ tay → B → chuyển thẳng sang V → giữ A 3s
function streamTest(){const em=new SL.Emitter(),buf=[],out=[];let T=0;
  const push=(hs)=>{buf.push({t:T,f:SL.frameFeat(hs)});T+=33};
  const hold=(nm,ms)=>{const sc=.9+rnd()*.2;for(let t=0;t<ms;t+=33){const S=SIGNS[nm](Math.min(1,t/1500));push([hand(.5+(S.dx||0),.6+(S.dy||0),sc,0,S.curl)])}};
  const none=ms=>{for(let t=0;t<ms;t+=33)push([])};
  const seqPlan=[()=>none(1000),()=>hold('A',2000),()=>none(800),()=>hold('B',2000),()=>{for(let t=0;t<400;t+=33)push([hand(.5,.6,1,0,[.6,.5,.5,.5,.5])])},()=>hold('V',2000),()=>none(800),()=>hold('A',3000),()=>none(800),()=>hold('Xin chào',1500),()=>none(800)];
  seqPlan.forEach(f=>f());
  let last=-1e9;for(const fr of buf){if(fr.t-last<66)continue;last=fr.t;const win=buf.filter(b=>b.t<=fr.t&&b.t>=fr.t-1500);const cur=win[win.length-1],present=!!(cur.f[0]||cur.f[1]);
    let tEnd=fr.t;if(!present)for(let i=buf.indexOf(fr);i>=0;i--)if(buf[i].f[0]||buf[i].f[1]){tEnd=buf[i].t;break}
    const top=SL.classifyWindow(buf.filter(b=>b.t<=fr.t),tEnd,1500,items);
    const e=em.step(top,thr,fr.t,present,l=>l==='Nghỉ');if(e){if(e.type==='replace')out[out.length-1]=e.label;else out.push(e.label)}}
  return out}
const st=streamTest();console.log('stream emitted',JSON.stringify(st));
const exp=['A','B','V','A','Xin chào'];console.log(JSON.stringify(st)===JSON.stringify(exp)?'STREAM PASS':'STREAM DIFF expected '+JSON.stringify(exp));

let pass=0;const N=25;for(let i=0;i<N;i++)if(JSON.stringify(streamTest())===JSON.stringify(exp))pass++;
console.log('stream pass',pass+'/'+N);
{const em=new SL.Emitter(),buf=[];let T=0,c=[.5,.5,.5,.5,.5],x=.5,y=.6,out=[];
 for(let t=0;t<20000;t+=33){c=c.map(v=>Math.min(1,Math.max(0,v+(rnd()-.5)*.25)));x=Math.min(.8,Math.max(.2,x+(rnd()-.5)*.03));y=Math.min(.85,Math.max(.3,y+(rnd()-.5)*.03));buf.push({t:T,f:SL.frameFeat([hand(x,y,1,0,c)])});T+=33}
 let last=-1e9;for(const fr of buf){if(fr.t-last<66)continue;last=fr.t;const top=SL.classifyWindow(buf.filter(b=>b.t<=fr.t),fr.t,1500,items);const e=em.step(top,thr,fr.t,true,l=>l==='Nghỉ');if(e){if(e.type==='replace')out[out.length-1]=e.label;else out.push(e.label)}}
 console.log('random 20s false emissions:',out.length);
 // ghép câu bằng quy tắc
 const C=['Tôi','Bạn','Tên','Gì','Bạn tên gì?','Tôi tên là','Có','Không','Giúp tôi','Đau','Ăn','Yêu','Xin chào'];
 const cases=[[['Bạn','Tên','Gì'],'Bạn tên là gì?'],[['Tôi','Tên','Khang'],'Tôi tên là Khang.'],[['Tôi tên là','Khang'],'Tôi tên là Khang.'],[['Tôi','Đau'],'Tôi bị đau.'],
   [['Bạn tên gì?'],'Bạn tên là gì?'],[['Bạn','Có','Đau','Không'],'Bạn có đau không?'],[['Tôi','Tôi','Ăn'],'Tôi ăn.'],[['Tôi','Yêu','Việt Nam'],'Tôi yêu Việt Nam.']];
 let cOk=0;for(const[i,o]of cases){const r=SL.compose(i,C);if(r===o)cOk++;else console.log('compose sai',JSON.stringify(i),'→',r,'mong đợi',o)}
 console.log('compose',cOk+'/'+cases.length);
 // nhãn trái/phải của MediaPipe nhảy ngẫu nhiên từng khung: kết quả phải không đổi
 let flipOk=0;for(const nm of names){const raw=[];
   for(let t=0;t<=1500;t+=33){const S=SIGNS[nm](t/1500);const h=hand(.5+(S.dx||0),.6+(S.dy||0),1,0,S.curl,rnd()<.5?'Left':'Right');raw.push({t,f:SL.frameFeat([h])})}
   if(SL.classify(SL.resample(raw),items)[0].label===nm)flipOk++}
 console.log('handedness flicker',flipOk+'/'+names.length);
 // làm liền mạch ở tốc độ người thật (mỗi ký hiệu 0,8–1 giây, không hạ tay), cả nhanh hơn và chậm hơn
 const speedRes={};for(const sp of[1,1.4,.6]){let good=0,tot=0,exact=0,extra=0;const lat=[];
   for(let rep=0;rep<10;rep++){const plan=['A','V','Xin chào','B','L','Cảm ơn','Y'],b2=[],on=[];let T2=0;const push=hs=>{b2.push({t:T2,f:SL.frameFeat(hs)});T2+=33};
     for(let t=0;t<600;t+=33)push([]);
     for(const nm of plan){on.push([nm,T2]);const len=(800+rnd()*200)/sp;for(let t=0;t<len;t+=33){const S=SIGNS[nm](Math.min(1,t/len));push([hand(.5+(S.dx||0),.6+(S.dy||0),1,0,S.curl)])}
       for(let t=0;t<250;t+=33)push([hand(.5,.6,1,0,[.5,.5,.5,.5,.5])])}
     for(let t=0;t<800;t+=33)push([]);
     const em2=new SL.Emitter(),got=[];let l2=-1e9;
     for(const fr of b2){if(fr.t-l2<66)continue;l2=fr.t;const pr=!!(fr.f[0]||fr.f[1]);let tEnd=fr.t;if(!pr)for(let i=b2.indexOf(fr);i>=0;i--)if(b2[i].f[0]||b2[i].f[1]){tEnd=b2[i].t;break}
       const top=SL.classifyWindow(b2.filter(b=>b.t<=fr.t),tEnd,1500,items);const e=em2.step(top,thr,fr.t,!!(fr.f[0]||fr.f[1]),l=>l==='Nghỉ');if(e){if(e.type==='replace')got[got.length-1]=[e.label,got[got.length-1][1]];else got.push([e.label,fr.t])}}
     // so cả chuỗi: đúng thứ tự, không thừa không thiếu
     if(JSON.stringify(got.map(g=>g[0]))===JSON.stringify(plan))exact++;extra+=Math.max(0,got.length-plan.length);
     for(const[nm,t]of on){tot++;const h=got.find(([w,tt])=>w===nm&&tt>=t&&tt<t+2500);if(h){good++;lat.push(h[1]-t)}}}
   lat.sort((a,b)=>a-b);speedRes[sp]={good,tot,exact,med:lat[lat.length>>1]};console.log('liền mạch, tốc độ x'+sp+':',good+'/'+tot,'từ đúng,',exact+'/10 câu đúng hoàn toàn, thừa',extra,'từ, trễ trung vị',lat[lat.length>>1],'ms')}
 const speedOk=Object.values(speedRes).every(r=>r.good>=r.tot*.95&&r.exact>=9&&r.med<=700);
 const ok=loo.acc>=.95&&pass===N&&out.length<=1&&JSON.stringify(st)===JSON.stringify(exp)&&cOk===cases.length&&flipOk===names.length&&speedOk;console.log(ok?'ALL TESTS PASSED':'SOME TESTS FAILED');process.exit(ok?0:1)}
