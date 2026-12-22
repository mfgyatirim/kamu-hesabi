/* Kamu Hesabı ortak yardımcılar: biçimlendirme, ipucu, satır çubukları, sütun ve çizgi grafikleri */
/* indirme: artifact çerçevesinde downloads yeteneği, yoksa doğrudan bağlantı */
let khDN,khP;
const khInit=()=>{if(khP)return;try{if(window.claude&&typeof window.claude.use==='function'){khP=window.claude.use('downloads').then(n=>{khDN=n||null}).catch(()=>{khDN=null})}}catch(e){}};
const khA=(name,blob)=>{const u=URL.createObjectURL(blob);const d=document.createElement('a');d.href=u;d.download=name;document.body.append(d);d.click();d.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};
const khSave=async(name,blob)=>{khInit();if(khDN===undefined&&khP)await Promise.race([khP,new Promise(r=>setTimeout(r,3000))]);if(khDN){try{await khDN.save({filename:name,data:blob})}catch(e){if(e&&(e.code==='declined'||e.code==='rate_limited'))return;khA(name,blob)}return}khA(name,blob)};
window.khSave=khSave;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(khInit,0));else setTimeout(khInit,0);
const $=id=>document.getElementById(id);
const nf=(v,d=0)=>v.toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/^-/,'−');
const tr=v=>nf(v/1000,2)+' trilyon';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tip=$('tip');
document.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.style.opacity=0;return}tip.innerHTML=t.dataset.tip;const w=tip.offsetWidth,h=tip.offsetHeight;let x=e.clientX+14,y=e.clientY-h-10;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y<8)y=e.clientY+18;tip.style.left=Math.max(8,x)+'px';tip.style.top=y+'px';tip.style.opacity=1});
addEventListener('scroll',()=>{if(tip)tip.style.opacity=0},{passive:true});
const card=(l,v,d,src)=>`<div class="fg"><div class="l">${l}</div><div class="v">${v}</div>${d?`<div class="d">${d}</div>`:''}</div>`;
const rows=(el,data,o={})=>{const max=o.max||Math.max(...data.map(r=>Math.max(r[1],o.two?r[2]||0:0)));$(el).innerHTML=data.map(r=>{const hl=o.hl&&o.hl(r)?' hl':'';const tipT=`<b>${esc(r[0])}</b><br>${o.tipf?o.tipf(r):o.f(r[1])}`;if(o.two)return `<div class="row${hl}" data-tip="${esc(tipT)}"><span>${esc(r[0])}</span><span class="bar two"><i style="width:${r[1]/max*100}%;background:${(hl&&o.hc)?o.hc:o.c1}"></i><i style="width:${r[2]/max*100}%;background:var(--base)"></i></span><span class="n">${o.f(r[1])}<small>${o.sub?o.sub(r):o.f(r[2])}</small></span></div>`;return `<div class="row${hl}" data-tip="${esc(tipT)}"><span>${esc(r[0])}</span><span class="bar"><i style="width:${r[1]/max*100}%${(hl&&o.hc)?';background:'+o.hc:o.c?';background:'+o.c:''}"></i></span><span class="n">${o.f(r[1])}${o.sub?`<small>${o.sub(r)}</small>`:''}</span></div>`}).join('');csvReg(el,data.map(r=>r[0]),[{n:o.csvn||'Değer',v:data.map(r=>r[1])}].concat(o.two?[{n:o.csvn2||'Değer 2',v:data.map(r=>r[2])}]:[]),{rows:1})};
const obs=(s,d)=>{s._draw=d;if(s._ro){d();return}let raf=0;s._ro=new ResizeObserver(()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;s._draw()})});s._ro.observe(s)};
const nice=m=>{const p=10**Math.floor(Math.log10(m)),f=m/p;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p};
const lgF=(s,ser)=>s._hid&&s._hid.size?ser.filter(se=>!s._hid.has(se.n)):ser;
const svgCols0=(id,cats,series0,o0)=>{const s=$(id);if(!s)return;if(s._hid&&series0.map(x=>x.n).join('|')!==(s._ser0||[]).map(x=>x.n).join('|'))s._hid.clear();s._ser0=series0;const draw=()=>{const series=lgF(s,series0);const o=s._hid&&s._hid.size?{...o0,top:undefined,topY:undefined}:o0;const W=s.clientWidth,H=s.clientHeight;if(!W)return;const narrow=W<520;const dmax=Math.max(...cats.map((c,i)=>o.stack?series.reduce((a,se)=>a+(se.v[i]||0),0):Math.max(...series.map(se=>se.v[i]||0))));const dm2=o.ref?Math.max(dmax,...[].concat(o.ref).map(r=>r.v*1.08)):dmax;const step=o.vmax?o.vmax/4:nice(dm2/4);const nt=o.vmax?4:Math.ceil(dm2*1.06/step);const vmax=step*nt;let maxAx=0;for(let k=0;k<=nt;k++)maxAx=Math.max(maxAx,String(o.ax(step*k)).length);const L=Math.max(narrow?40:52,Math.ceil(maxAx*6.8+12)),R=8,T=18,B=28;const iw=W-L-R,ih=H-T-B;const y=v=>T+ih-v/vmax*ih;let g='';for(let k=0;k<=nt;k++){const v=step*k;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(${k?'--rule':'--base'})"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${o.ax(v)}</text>`}const bw=iw/cats.length;const ns=o.stack?1:series.length;const bar=Math.min(24,(bw*0.72)/ns);cats.forEach((c,i)=>{const cx=L+bw*i+bw/2;let acc=0;series.forEach((se,j)=>{const v=se.v[i];if(v==null)return;const x=o.stack?cx-bar/2:cx-ns*bar/2+j*bar+1;const h=v/vmax*ih;const top=o.stack?y(acc+v):y(v);const hh=o.stack?h-(acc?2:0):h;if(hh<=0.5){acc+=v;return}const r=Math.min(4,bar/2,hh/2);const pat=(o.proj&&o.proj[i])?` fill-opacity=".45"`:'';const tipT=esc(`<b>${c}</b><br>${se.n}: ${o.f(v)}`+(o.tipx?o.tipx(i):''));g+=`<path d="M${x},${top+hh}V${top+r}q0,-${r} ${r},-${r}h${bar-2-2*r}q${r},0 ${r},${r}V${top+hh}Z" fill="${se.c}"${pat} data-tip="${tipT}"/>`;if(o.proj&&o.proj[i])g+=`<path d="M${x},${top+hh}V${top}h${bar-2}V${top+hh}Z" fill="url(#hatch${id})" pointer-events="none"/>`;acc+=v});if(o.sep){const sv=o.sep(i);if(sv!=null){const sy=y(sv);g+=`<line x1="${cx-bar/2-4}" x2="${cx+bar/2+2}" y1="${sy}" y2="${sy}" stroke="var(--ink)" stroke-width="2.5" pointer-events="none"/>`}}if(o.xAt?o.xAt(i,narrow,W):(o.every?((cats.length-1-i)%(narrow?o.every*2:o.every)===0):(!narrow||i%2===0||i===cats.length-1))){const xl=String(narrow&&o.short?o.short(c):c);const xw=xl.length*3.3;const xPos=cx+xw>W-2?W-2:cx-xw<2?2:cx;const xTa=cx+xw>W-2?'end':cx-xw<2?'start':'middle';g+=`<text x="${xPos}" y="${H-8}" text-anchor="${xTa}">${xl}</text>`}if(o.top&&(i===cats.length-1||(!narrow&&o.topAll))){const tv=String(o.top(i)||'');if(tv){const tw=tv.length*3.6;const tx=cx+tw>W-2?W-2:cx-tw<L?L:cx;const ta=cx+tw>W-2?'end':cx-tw<L?'start':'middle';g+=`<text class="k" x="${tx}" y="${y(o.topY(i))-6}" text-anchor="${ta}">${tv}</text>`}}});if(o.ref){[].concat(o.ref).forEach(rf=>{const ry=y(rf.v),rx=(rf.x==='l'?L+4:W-R)+(rf.dx&&W>=420?rf.dx:0),ryt=ry+(rf.dx&&W<420?-21:(rf.dy||-7));g+=`<line x1="${L}" x2="${W-R}" y1="${ry}" y2="${ry}" stroke="${rf.c||'var(--red)'}" stroke-width="1.5"/><text class="k" x="${rx}" y="${ryt}" text-anchor="${rf.x==='l'?'start':'end'}">${rf.t}</text>`})}s.innerHTML=`<defs><pattern id="hatch${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="5" fill="var(--bg)" fill-opacity=".7"/></pattern></defs>`+g};obs(s,draw)};
const svgLines=(id,cats,series0,o)=>{csvReg(id,cats,series0);const s=$(id);if(!s)return;if(s._hid&&series0.map(x=>x.n).join('|')!==(s._ser0||[]).map(x=>x.n).join('|'))s._hid.clear();s._ser0=series0;const draw=()=>{const series=lgF(s,series0);const W=s.clientWidth,H=s.clientHeight;if(!W)return;const narrow=W<520;const maxAx=Math.max(0,...o.ticks.map(v=>String(o.ax(v)).length));const maxEnd=o.noEnd?0:Math.max(0,...series.map(se=>{let lv=null;for(let i=se.v.length-1;i>=0;i--)if(se.v[i]!=null){lv=se.v[i];break}return lv==null?0:String(o.f(lv,1)).length}));const L=Math.max(narrow?40:44,Math.ceil(maxAx*7.0+12)),R=o.noEnd?12:Math.max(narrow?52:60,Math.ceil(maxEnd*7.4+18)),T=18,B=28;const iw=W-L-R,ih=H-T-B;const vmax=o.max,vmin=o.min||0;const y=v=>T+ih-(v-vmin)/(vmax-vmin)*ih;const x=i=>L+iw*i/(cats.length-1);let g='';o.ticks.forEach((v,k)=>{g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(${k?'--rule':'--base'})"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${o.ax(v)}</text>`});cats.forEach((c,i)=>{if(o.labAt?o.labAt(i,narrow):o.every?((cats.length-1-i)%(narrow?o.every*2:o.every)===0):(!narrow||i%2===0||i===cats.length-1))g+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${o.lab?o.lab(c):narrow&&o.short?o.short(c):c}</text>`});const endLabs=[];series.forEach(se=>{let d='',started=false,lastI=-1;se.v.forEach((v,i)=>{if(v==null)return;d+=(started?'L':'M')+x(i)+','+y(v);started=true;lastI=i});g+=`<path d="${d}" fill="none" stroke="${se.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;se.v.forEach((v,i)=>{if(v==null)return;const last=i===lastI;g+=`<circle cx="${x(i)}" cy="${y(v)}" r="${last?5:9}" fill="${last?se.c:'transparent'}" stroke="${last?'var(--bg)':'none'}" stroke-width="2" data-tip="${esc(`<b>${cats[i]}</b><br>${se.n}: ${o.f(v)}`)}"/>`});if(!o.noEnd&&lastI>=0){const lv=se.v[lastI];endLabs.push({x0:x(lastI),y0:y(lv),y:y(lv),txt:o.f(lv,1),c:se.c})}});if(endLabs.length){endLabs.sort((a,b)=>a.y0-b.y0);const gap=20,topLim=T+6,botLim=T+ih-2;for(let pass=0;pass<6;pass++){for(let i=1;i<endLabs.length;i++){const diff=endLabs[i].y-endLabs[i-1].y;if(diff<gap){const push=(gap-diff)/2;endLabs[i-1].y-=push;endLabs[i].y+=push}}if(endLabs[0].y<topLim)endLabs[0].y=topLim;for(let i=1;i<endLabs.length;i++)if(endLabs[i].y<endLabs[i-1].y+gap)endLabs[i].y=endLabs[i-1].y+gap;if(endLabs[endLabs.length-1].y>botLim)endLabs[endLabs.length-1].y=botLim;for(let i=endLabs.length-2;i>=0;i--)if(endLabs[i].y>endLabs[i+1].y-gap)endLabs[i].y=endLabs[i+1].y-gap}endLabs.forEach(lb=>{if(Math.abs(lb.y-lb.y0)>3)g+=`<line x1="${lb.x0+4}" y1="${lb.y0}" x2="${lb.x0+9}" y2="${lb.y}" stroke="${lb.c}" stroke-width="1.2" opacity=".65" pointer-events="none"/>`;g+=`<text class="k" x="${lb.x0+10}" y="${lb.y+4}" style="fill:${lb.c}">${lb.txt}</text>`})}if(o.note){const n=o.note;g+=`<text x="${x(n.i)}" y="${y(n.v)-14}" text-anchor="middle" class="k">${n.t}</text>`}s.innerHTML=g};obs(s,draw)};

const stackBar=(el,parts)=>{const t=parts.reduce((a,p)=>a+p[1],0);$(el).innerHTML=`<div class="sbar">${parts.map(p=>`<i style="flex:${p[1]};background:${p[2]}" data-tip="${esc(`<b>${p[0]}</b><br>%${nf(p[1]/t*100,1)}`)}"></i>`).join('')}</div><div class="keys">${parts.map(p=>`<span><i style="background:${p[2]}"></i>${esc(p[0])} %${nf(p[1]/t*100,1)}</span>`).join('')}</div>`};
const dumb=(el,data,o)=>{const mn=o.min||0;const max=(o.max||Math.max(...data.flatMap(r=>[r[1],r[2]])))-mn;const P=v=>(v-mn)/max*100;$(el).innerHTML=data.map(r=>`<div class="drow" data-tip="${esc(`<b>${r[0]}</b><br>${o.a}: ${o.f(r[1])}<br>${o.b}: ${o.f(r[2])}${r[3]!=null?`<br>${o.c}: ${o.f(r[3])}`:''}`)}"><span>${esc(r[0])}</span><span class="dtrack"><i class="dl" style="left:${P(Math.min(r[1],r[2]))}%;width:${Math.abs(r[2]-r[1])/max*100}%"></i>${r[3]!=null?`<i class="dc" style="left:${P(r[3])}%"></i>`:''}<i class="da" style="left:${P(r[1])}%"></i><i class="db" style="left:${P(r[2])}%"></i></span><span class="n">${o.f(o.big==="b"?r[2]:r[1])}<small>${o.big==="b"?o.a+": "+o.f(r[1]):o.b+": "+o.f(r[2])}</small></span></div>`).join('')};
const srcs=(el,list)=>{if($(el))$(el).innerHTML=''};

/* Artı/eksi satır çubukları: eksiler sola (kırmızı), artılar sağa (koyu yeşil) */
const divRows=(el,data,o={})=>{const max=Math.max(...data.map(r=>Math.abs(r[1])));$(el).innerHTML=data.map(r=>{const v=r[1],w=Math.abs(v)/max*50;const tipT=`<b>${esc(r[0])}</b><br>${o.tipf?o.tipf(r):o.f(v)}`;return `<div class="row prow" data-tip="${esc(tipT)}"><span>${esc(r[0])}</span><span class="pbar"><b></b><i class="${v<0?'neg':'pos'}" style="width:${w}%;${v<0?'right:50%':'left:50%'}"></i></span><span class="n${v<0?' neg':''}">${o.f(v)}${o.sub?`<small>${o.sub(r)}</small>`:''}</span></div>`}).join('')};
/* Artı/eksi sütunlar */
const svgPN0=(id,cats,vals,o)=>{const s=$(id);const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W)return;const narrow=W<520;const mx=Math.max(0,...vals.filter(v=>v!=null)),mn=Math.min(0,...vals.filter(v=>v!=null));const step=nice((mx-mn)/4||1);const top=Math.ceil(mx*1.06/step)*step,bot=Math.floor(mn*1.06/step)*step;let maxAx=0;for(let v=bot;v<=top+1e-9;v+=step)maxAx=Math.max(maxAx,String(o.ax(v)).length);const L=Math.max(narrow?40:52,Math.ceil(maxAx*6.8+12)),R=8,T=18,B=28;const iw=W-L-R,ih=H-T-B;const y=v=>T+(top-v)/(top-bot||1)*ih;let g='';for(let v=bot;v<=top+1e-9;v+=step){g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(${Math.abs(v)<1e-9?'--base':'--rule'})"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${o.ax(v)}</text>`}const bw=iw/cats.length,bar=Math.min(24,bw*0.72);cats.forEach((c,i)=>{const cx=L+bw*i+bw/2,v=vals[i];if(v!=null){const y0=y(0),y1=y(v),h=Math.max(1,Math.abs(y1-y0));g+=`<rect x="${cx-bar/2}" y="${Math.min(y0,y1)}" width="${bar}" height="${h}" rx="2" fill="${v<0?(o.cn||'var(--red)'):(o.cp||'var(--teal)')}"${o.proj&&o.proj[i]?' fill-opacity=".45"':''} data-tip="${esc(`<b>${c}</b><br>${o.n||''}${o.n?': ':''}${o.f(v)}`)}"/>`;if(o.labels&&(!narrow||i===cats.length-1)){const lv=String(o.lf?o.lf(v):o.f(v));const lw=lv.length*3.6;const lx=cx+lw>W-2?W-2:cx-lw<L?L:cx;const la=cx+lw>W-2?'end':cx-lw<L?'start':'middle';g+=`<text class="k" x="${lx}" y="${v<0?y1+13:y1-5}" text-anchor="${la}">${lv}</text>`}}if(o.xAt?o.xAt(i,narrow,W):(o.every?((cats.length-1-i)%(narrow?o.every*2:o.every)===0):(!narrow||i%2===0||i===cats.length-1))){const xl=String(narrow&&o.short?o.short(c):c);const xw=xl.length*3.3;const xPos=cx+xw>W-2?W-2:cx-xw<2?2:cx;const xTa=cx+xw>W-2?'end':cx-xw<2?'start':'middle';g+=`<text x="${xPos}" y="${H-8}" text-anchor="${xTa}">${xl}</text>`}});s.innerHTML=g};obs(s,draw)};

/* Görünüm seçenekleri: TL tutarlarını 2026 fiyatına, dolara, kişi başına ya da milli gelire oranına çevirir.
   MK: yıllık seriler (y0'dan başlar). Kaynaklar ve yöntem: yontem.html#gorunum */
const MK=/*MK*/{"y0":2002,"est":2026,"gdp":[363,473,585,683,799,893,1009,1014,1176,1414,1590,1832,2062,2354,2630,3152,3806,4402,5142,7434,15326,27091,44676,63241,85346,111207],"usd":[1.5059,1.4926,1.4222,1.3408,1.4315,1.3025,1.2916,1.5476,1.5009,1.6694,1.7925,1.9006,2.1873,2.7185,3.0215,3.6485,4.8094,5.6697,7.0049,8.8869,16.5529,23.7529,32.7897,39.4681,46.8677,56.0519],"pop":[66003000,66795000,67599000,68435000,69295000,70158000,71052000,72039000,73142000,74224000,75176000,76148000,77182000,78218000,79278000,80313000,81407000,82579000,83385000,84147000,84980000,85326000,85518000,85825000,86321000,86856000],"cpi":[2.507,3.141,3.412,3.691,4.045,4.399,4.859,5.162,5.605,5.967,6.498,6.984,7.602,8.186,8.822,9.805,11.406,13.138,14.751,17.642,30.4,46.773,74.14,100,131.13,165.879],"defl":[1.884,2.323,2.61,2.794,3.055,3.246,3.636,3.839,4.104,4.446,4.77,5.065,5.452,5.882,6.36,7.068,8.251,9.419,10.807,13.974,27.323,45.978,73.258,100,130.642,163.367],"src":"Resmi makro göstergelerle (GSYH, kur, nüfus, TÜFE) hesaplanır."}/*MK*/;
const CPI_BASE=MK.cpi[2026-MK.y0]; // 131.13 (Kasım dahil 12 aylık TÜFE ortalaması; Aralık verisiyle kesinleşir)
const CV={cari:'Cari TL',reel:'2026 fiyatıyla',usd:'Dolar',kisi:'Kişi başı',gsyh:'Milli gelire oranı'};
const CVS={cari:'Cari',reel:'Reel',usd:'Dolar',kisi:'Kişi başı',gsyh:'% GSYH'};
const CVN={cari:'',reel:'2026 fiyatlarıyla (Kasım dahil 12 aylık TÜFE ortalamasıyla; Aralık verisiyle kesinleşir)',usd:'ABD doları (yıllık ortalama kur)',kisi:'kişi başına, 2026 fiyatlarıyla (eksen: bin TL)',gsyh:'milli gelire (GSYH) oranı, %'};
let cvMode='cari';try{cvMode=localStorage.getItem('khGorunum')||'cari'}catch(e){}
const cvRegMap=new Map();
const cvYear=c=>{c=String(c);let m=c.match(/(19|20)\d\d/);if(m)return +m[0];m=c.match(/(?:^|[\s\/'’])(\d\d)\*?$/);return m?2000+ +m[1]:null};
const cvU={btl:[1,'milyar'],mtl:[1e-3,'milyon'],ttl:[1e3,'trilyon'],tl:[1e-9,'']};
const cvDec=v=>{const a=Math.abs(v);return a<10?2:a<100?1:0};
const cvX=(v,y,m,cf,part)=>{if(v==null||m==='cari')return v;if(!MK||y==null)return null;const k=y-MK.y0,b=v*cvU[cf.u][0];const g=MK.gdp[k],x=MK.usd[k],p=MK.pop[k],d=MK.cpi[k];
 if(m==='reel')return d?v*CPI_BASE/d:null;if(m==='usd')return x?v/x:null;if(m==='kisi')return part||!p||!d?null:b*1e9/p*CPI_BASE/d;if(m==='gsyh')return part||!g?null:b/g*100;return null};
const cvFmt=(m,cf)=>{const w=cvU[cf.u][1],per=cf.per||'';
 if(m==='reel')return{f:v=>nf(v,cvDec(v))+(w?' '+w:'')+' TL'+per+' (2026 fiyatı)',ax:v=>nf(v,v%1?1:0),s:v=>nf(v,cvDec(v)>1?1:0)};
 if(m==='usd')return{f:v=>nf(v,cvDec(v))+(w?' '+w+' $':' $'+per),ax:v=>nf(v,v%1?1:0),s:v=>nf(v,cvDec(v)>1?1:0)};
 if(m==='kisi')return{f:v=>nf(v)+' TL/kişi (2026 fiyatı)',ax:v=>nf(v/1000,v%1000?(v%100?2:1):0),s:v=>Math.abs(v)>=10000?nf(v/1000,Math.abs(v)<1e5?1:0)+' bin':nf(v)};
 return{f:v=>'%'+nf(v,Math.abs(v)<1?2:1),ax:v=>'%'+nf(v,v%1?1:0),s:v=>'%'+nf(v,Math.abs(v)<1?2:1)}};
const cvSet=m=>{cvMode=m;try{localStorage.setItem('khGorunum',m)}catch(e){}cvRegMap.forEach(r=>r())};
const cvUI=(s,cf,render)=>{if(!s)return;const key=s.id||('cv'+cvRegMap.size);const modes=cf.modes||Object.keys(CV);const fig=s.closest('.fig')||s;
 let div=fig.previousElementSibling;
 if(!(div&&div.classList.contains('conv')&&div.dataset.for===key)){
  div=document.createElement('div');div.className='conv';div.dataset.for=key;div.setAttribute('role','group');div.setAttribute('aria-label','Tutarları göster');
  div.innerHTML=modes.map(m=>`<button type="button" data-m="${m}" title="${CV[m]}"><span class="cl">${CV[m]}</span><span class="cs" aria-hidden="true">${CVS[m]}</span></button>`).join('')+'<span class="cvn"></span>';
  fig.before(div);
  div.addEventListener('click',e=>{const b=e.target.closest('button');if(b)cvSet(b.dataset.m)});
 }
 const upd=()=>{const m=modes.includes(cvMode)?cvMode:'cari';div.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));const miss=render(m);div.querySelector('.cvn').innerHTML=m==='cari'?'':CVN[m]+(miss&2?' · yılın bir kısmını gösteren dönem bu görünümde boş':'')+(miss&1?' · bazı dönemler hesaplanamadı':'')+' · <a href="yontem.html#gorunum">nasıl?</a>'};
 cvRegMap.set(key,upd);upd()};

const csvQ=x=>/[",;\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;
const csvBuildTable=(cats,series)=>{const dec=Math.max(0,...series.flatMap(se=>se.v.map(v=>v==null?0:(String(v).split('.')[1]||'').length))).toString();const d=Math.min(+dec,2);
 return `<table class="lastnum"><thead><tr><th>Dönem</th>${series.map(se=>`<th class="num">${esc(se.n||'Değer')}</th>`).join('')}</tr></thead><tbody>${cats.map((c,i)=>`<tr><td>${esc(String(c))}</td>${series.map(se=>`<td class="num">${se.v[i]==null?'–':nf(se.v[i],d)}</td>`).join('')}</tr>`).join('')}</tbody></table>`};
const csvStore=new Map();
const csvReg=(id,cats,series,opt={})=>{const s=$(id);if(!s)return;csvStore.set(id,{cats,series,opt});s._csv={cats,series};
 const fig=s.closest('.fig')||s;let p=fig.nextElementSibling;
 const existingDl=(p&&p.classList.contains('src'))?p.querySelector(`.dls[data-for="${id}"]`):null;
 const existingBox=document.querySelector(`.ctbl[data-for="${id}"]`);
 if(existingBox)existingBox.innerHTML=csvBuildTable(cats,series);
 if(existingDl){s._csvA=existingDl.querySelector('.csvdl:not(.tbtn)');return}
 if(s._csvA&&s._csvA.isConnected)return;
 const a=document.createElement('button');a.type='button';a.className='csvdl';a.textContent='Veriyi indir (CSV)';
 const dl=document.createElement('span');dl.className='dls';dl.dataset.for=id;dl.append(a);if(p&&p.classList.contains('src')){p.append(dl)}else{const q=document.createElement('p');q.className='src';q.append(dl);fig.after(q)}
 s._csvA=a;
 const tb=document.createElement('button');tb.type='button';tb.className='csvdl tbtn';tb.textContent='Tablo olarak göster';tb.setAttribute('aria-expanded','false');if(!opt.rows)a.before(tb);
 tb.addEventListener('click',()=>{const curBox=document.querySelector(`.ctbl[data-for="${id}"]`);const open=tb.getAttribute('aria-expanded')==='true';if(open){if(curBox)curBox.remove();tb.setAttribute('aria-expanded','false');tb.textContent='Tablo olarak göster';return}
  const st=csvStore.get(id)||{cats,series};
  const box=document.createElement('div');box.className='tw ctbl';box.dataset.for=id;box.innerHTML=csvBuildTable(st.cats,st.series);
  tb.closest('p').after(box);tb.setAttribute('aria-expanded','true');tb.textContent='Tabloyu gizle'});
 const pg=document.createElement('button');pg.type='button';pg.className='csvdl';pg.textContent='Resim (PNG)';if(!opt.rows)a.after(pg);
 pg.addEventListener('click',()=>{const curS=$(id);pngSave(curS||s,(curS||s).closest('.fig')||fig)});
 const zb=document.createElement('button');zb.type='button';zb.className='csvdl zbtn';zb.textContent='⤢ Büyüt';zb.title='Tam ekranda büyüt ve incele';
 zb.addEventListener('click',()=>{const curS=$(id)||s;if(window.khZoomOpen)window.khZoomOpen(curS.closest('.fig')||curS)});
 (opt.rows?a:pg).after(zb);
 a.addEventListener('click',()=>{const st=csvStore.get(id)||{cats,series,opt};const curS=$(id)||s,curFig=curS.closest('.fig')||fig;let h=null,e=curFig;while(e&&!h&&e.tagName!=='SECTION'){let q=e.previousElementSibling;while(q&&!h){if(/^H[34]$/.test(q.tagName))h=q;else if(q.querySelector&&q.querySelector('.fig'))break;q=q.previousElementSibling}e=e.parentElement}if(!h)h=curFig.closest('section')?.querySelector('h2');const t=(h?h.textContent:id).trim();
  const num=v=>v==null||isNaN(v)?'':String(Math.round(v*1e4)/1e4);
  const L=[csvQ(t)].concat([(st.opt&&st.opt.rows)?'Kalem':'Dönem'].concat(st.series.map(se=>se.n||'Değer')).map(x=>csvQ(String(x))).join(','),st.cats.map((c,i)=>[csvQ(String(c))].concat(st.series.map(se=>num(se.v[i]))).join(',')),['Kamu Hesabı · '+location.href.split('#')[0].split('/').pop()+' · Cari değerler'].map(csvQ));
  const b=new Blob(['﻿'+L.join('\n')],{type:'text/csv;charset=utf-8'});khSave((t.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i',û:'u'})[c]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||id)+'.csv',b)})};
const cvP=(cf,cats)=>i=>(cf.partial||[]).some(x=>x===i||x===cats[i]);
const svgCols=(id,cats,series,o)=>{csvReg(id,cats,series);if(!o.conv)return svgCols0(id,cats,series,o);const cf=o.conv,part=cvP(cf,cats);
 cvUI($(id),cf,m=>{if(m==='cari'){svgCols0(id,cats,series,o);return 0}let miss=0;const F=cvFmt(m,cf);
  const ser=series.map(se=>({...se,v:se.v.map((v,i)=>{const r=cvX(v,cvYear(cats[i]),m,cf,part(i));if(v!=null&&r==null)miss|=part(i)&&(m==='kisi'||m==='gsyh')?2:1;return r})}));
  const tot=i=>o.stack?ser.reduce((a,se)=>a+(se.v[i]||0),0):Math.max(...ser.map(se=>se.v[i]||0));
  svgCols0(id,cats,ser,{...o,f:F.f,ax:F.ax,vmax:undefined,ref:undefined,sep:undefined,top:o.top?(i=>tot(i)?F.s(tot(i)):''):undefined,topY:tot});return miss})};
const svgPN=(id,cats,vals,o)=>{csvReg(id,cats,[{n:'Değer',v:vals}]);if(!o.conv)return svgPN0(id,cats,vals,o);const cf=o.conv,part=cvP(cf,cats);
 cvUI($(id),cf,m=>{if(m==='cari'){svgPN0(id,cats,vals,o);return 0}let miss=0;const F=cvFmt(m,cf);
  const vv=vals.map((v,i)=>{const r=cvX(v,cvYear(cats[i]),m,cf,part(i));if(v!=null&&r==null)miss|=part(i)&&(m==='kisi'||m==='gsyh')?2:1;return r});
  svgPN0(id,cats,vv,{...o,f:F.f,ax:F.ax,lf:F.s});return miss})};

/* site içi arama */
const srN=x=>String(x).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i',û:'u'})[c]).replace(/[’']/g,' ');
const srInit=()=>{const w=document.querySelector('.mast .wrap');if(!w||document.getElementById('srBtn'))return;
 const b=document.createElement('button');b.type='button';b.id='srBtn';b.className='srbtn';b.setAttribute('aria-label','Sitede ara');b.setAttribute('aria-haspopup','dialog');
 b.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Ara</span>';
 w.append(b);
 const d=document.createElement('dialog');d.className='srd';d.setAttribute('aria-label','Sitede ara');
 d.innerHTML='<form method="dialog" class="srf"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" id="srQ" placeholder="Sitede ara: KKM, Akkuyu, emekli aylığı…" autocomplete="off" aria-controls="srR" aria-describedby="srS"><button type="submit" class="srx" aria-label="Kapat">Esc</button></form><p id="srS" class="srs" role="status"></p><ol id="srR" class="srr"></ol>';
 document.body.append(d);const q=d.querySelector('#srQ'),R=d.querySelector('#srR'),S=d.querySelector('#srS');let IDX=null,res=[],sel=-1;
 const load=()=>new Promise(ok=>{if(window.KH_IDX)return ok(IDX=window.KH_IDX);const sc=document.createElement('script');sc.src='ara.js';sc.onload=()=>ok(IDX=window.KH_IDX||[]);sc.onerror=()=>{S.textContent='Arama dizini yüklenemedi.';ok(IDX=[])};document.head.append(sc)});
 const hl=(t,toks)=>{let o=esc(t);const n=srN(t);const marks=[];toks.forEach(k=>{let i=n.indexOf(k);while(i>=0){marks.push([i,i+k.length]);i=n.indexOf(k,i+k.length)}});if(!marks.length)return o;marks.sort((a,b)=>a[0]-b[0]);let r='',p=0;marks.forEach(([a,z])=>{if(a<p)return;r+=esc(t.slice(p,a))+'<mark>'+esc(t.slice(a,z))+'</mark>';p=z});return r+esc(t.slice(p))};
 const snip=(x,toks)=>{if(!x)return'';const n=srN(x);let i=Math.min(...toks.map(k=>{const j=n.indexOf(k);return j<0?1e9:j}));if(i===1e9)i=0;const a=Math.max(0,i-60);let t=x.slice(a,a+170);if(a>0)t='…'+t;if(a+170<x.length)t+='…';return t};
 const run=()=>{const v=q.value.trim();const toks=srN(v).split(/\s+/).filter(k=>k.length>1||/\d/.test(k));sel=-1;
  if(!toks.length){res=[];R.innerHTML='';S.textContent=v?'':'';return}
  res=IDX.map(e=>{const F=e.k==='f';const H=srN(F?e.x:e.h),T=srN(e.t),X=srN((F?e.h:(e.x||''))+' '+(e.s||'')+' '+(e.m||''));let sc=0;
   for(const k of toks){const re=new RegExp('(^|[^a-z0-9])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));let s1=0;
    if(H.includes(k))s1=F?(re.test(H)?6:3.5):(re.test(H)?10:6);else if(T.includes(k))s1=re.test(T)?7:4;else if(X.includes(k))s1=re.test(X)?3:1.5;else return null;sc+=s1}
   sc+=({s:4,d:3,b:2,g:0})[e.k]||0;return{e,sc}}).filter(Boolean).sort((a,b)=>b.sc-a.sc).slice(0,40);
  S.textContent=res.length?res.length+(res.length===40?'+':'')+' sonuç':'Sonuç yok. Başka bir kelime deneyin.';
  const kind={s:'Sayfa',b:'Bölüm',g:'Grafik',d:'Sözlük',f:'Not'};
  R.innerHTML=res.map(({e},i)=>`<li><a href="${e.p}${e.a?'#'+e.a:''}" id="sr${i}"><span class="srk">${kind[e.k]} · ${esc(e.t)}</span>${e.k==='f'?`<span class="srh srhf">${hl(snip(e.x,toks),toks)}</span><span class="srx2">${esc(e.h)}</span>`:`<span class="srh">${hl(e.h,toks)}</span>`}${e.k==='f'?'':e.k==='g'&&e.s?`<span class="srx2">${hl(e.s,toks)}</span>`:e.x?`<span class="srx2">${hl(snip(e.x,toks),toks)}</span>`:e.m&&e.k==='s'?`<span class="srx2">${hl(snip(e.m,toks),toks)}</span>`:''}</a></li>`).join('')};
 const mv=k=>{const a=R.querySelectorAll('a');if(!a.length)return;sel=(sel+k+a.length)%a.length;a.forEach((x,i)=>x.classList.toggle('on',i===sel));a[sel].scrollIntoView({block:'nearest'});q.setAttribute('aria-activedescendant','sr'+sel)};
 q.addEventListener('input',()=>{if(IDX)run();else load().then(run)});
 q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();mv(1)}else if(e.key==='ArrowUp'){e.preventDefault();mv(-1)}else if(e.key==='Enter'){e.preventDefault();const a=R.querySelectorAll('a');const t=a[sel<0?0:sel];if(t){d.close();location.href=t.getAttribute('href')}}});
 R.addEventListener('click',e=>{if(e.target.closest('a'))d.close()});
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 const open=()=>{if(!d.open){d.showModal();q.focus();q.select();load().then(()=>{if(q.value)run()})}};
 b.addEventListener('click',open);
 document.addEventListener('keydown',e=>{if((e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();open()}});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',srInit);else srInit();
const reHash=()=>{if(!location.hash)return;let t;try{t=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch(e){}if(t)t.scrollIntoView()};
window.addEventListener('load',()=>setTimeout(reHash,60));

/* ilgili sayfalar */
const REL={'kultur.html':['kurum-butce.html','egitim.html','sayistay.html','kit.html','dunya.html','belediyeler.html'],'arge.html':['tesvikler.html','vergi-harcamalari.html','egitim.html','savunma.html','dunya.html','kurum-butce.html'],'ulastirma.html':['yatirim.html','koi.html','kit.html','kosullu.html','iklim.html','kurum-butce.html'],'tasarruf.html':['butce-uygulama.html','kurum-butce.html','sayistay.html','calisanlar.html','ihale.html'],
'butce-uygulama.html':['kurum-butce.html','sayistay.html','yatirim.html','butce-simulatoru.html','vergiler.html','dunya.html','tasarruf.html'],
'sayistay.html':['dunya.html','belediyeler.html','kurum-butce.html','tvf.html','ozellestirme.html','butce-uygulama.html','kultur.html'],
'ozellestirme.html':['kit.html','tvf.html','belediyeler.html','koi.html','fon.html','sayistay.html','konut.html'],
'karsilastir.html':['yontem.html','enflasyon.html','butce-simulatoru.html','index.html'],'butce-simulatoru.html':['vergiler.html','borclanma.html','kurum-butce.html','vergim.html','yatirim.html'],
'fon.html':['sosyal-guvenlik.html','saglik.html','savunma.html','kosullu.html','tvf.html','ozellestirme.html','sayistay.html','konut.html'],'yatirim.html':['ulastirma.html','ihale.html','koi.html','kit.html','afet.html','belediyeler.html','tesvikler.html'],'kosullu.html':['borclanma.html','koi.html','kamu-bankalari.html','kit.html','afet.html','fon.html'],'dunya.html':['vergiler.html','borclanma.html','sosyal-guvenlik.html','egitim.html','calisanlar.html','sayistay.html','vergi-harcamalari.html'],'dis-ticaret.html':['vergiler.html','enerji.html','merkez-bankasi.html','kamu-bankalari.html','borclanma.html'],'kurum-butce.html':['vergim.html','saglik.html','egitim.html','savunma.html','borclanma.html','butce-simulatoru.html','butce-uygulama.html','kultur.html'],
'saglik.html':['sosyal-guvenlik.html','koi.html','kurum-butce.html','emeklilik.html','fon.html'],
'egitim.html':['arge.html','kurum-butce.html','calisanlar.html','il.html','sosyal-yardim.html','kultur.html'],
'savunma.html':['kurum-butce.html','adalet.html','tvf.html','ihale.html','fon.html'],
'adalet.html':['savunma.html','kurum-butce.html','calisanlar.html','vergiler.html'],
'ihale.html':['koi.html','kit.html','afet.html','kurum-butce.html','yatirim.html'],
'afet.html':['ihale.html','belediyeler.html','borclanma.html','kurum-butce.html','yatirim.html','konut.html'],
'sosyal-guvenlik.html':['emeklilik.html','saglik.html','sosyal-yardim.html','calisanlar.html','dunya.html','fon.html','vergi-aflari.html'],
'sosyal-yardim.html':['sosyal-guvenlik.html','emeklilik.html','belediyeler.html','il.html'],
'emeklilik.html':['sosyal-guvenlik.html','sosyal-yardim.html','calisanlar.html','vergim.html'],
'tarim.html':['enerji.html','kit.html','kamu-bankalari.html','il.html'],
'enerji.html':['kit.html','vergiler.html','tarim.html','koi.html','dis-ticaret.html','iklim.html'],
'belediyeler.html':['il.html','sosyal-guvenlik.html','afet.html','calisanlar.html','ozellestirme.html','sayistay.html','konut.html','iklim.html'],
'calisanlar.html':['kurum-butce.html','emeklilik.html','belediyeler.html','egitim.html'],
'vergiler.html':['vergim.html','enerji.html','il.html','borclanma.html','dis-ticaret.html','dunya.html','vergi-harcamalari.html','vergi-aflari.html'],
'vergim.html':['vergiler.html','kurum-butce.html','borclanma.html','sosyal-guvenlik.html','butce-simulatoru.html','vergi-harcamalari.html'],
'il.html':['belediyeler.html','vergiler.html','egitim.html','sosyal-yardim.html'],
'borclanma.html':['merkez-bankasi.html','kamu-bankalari.html','koi.html','vergiler.html','dunya.html','kosullu.html','butce-simulatoru.html'],
'merkez-bankasi.html':['borclanma.html','kamu-bankalari.html','tvf.html','vergiler.html','dis-ticaret.html'],
'kit.html':['ulastirma.html','enerji.html','tvf.html','tarim.html','koi.html','kosullu.html','ozellestirme.html'],
'tvf.html':['kit.html','kamu-bankalari.html','merkez-bankasi.html','enerji.html','fon.html','ozellestirme.html'],
'kamu-bankalari.html':['tvf.html','merkez-bankasi.html','borclanma.html','tarim.html','kosullu.html','tesvikler.html','konut.html'],
'koi.html':['ulastirma.html','saglik.html','ihale.html','borclanma.html','enerji.html','kosullu.html','yatirim.html'],
'yontem.html':['degisiklik.html','index.html','kurum-butce.html','vergim.html','enflasyon.html','karsilastir.html'],'degisiklik.html':['yontem.html','index.html','enerji.html','borclanma.html','takvim.html'],'konut.html':['fon.html','afet.html','ozellestirme.html','kamu-bankalari.html','belediyeler.html'],'vergi-aflari.html':['vergiler.html','vergi-harcamalari.html','sosyal-guvenlik.html','sayistay.html','dunya.html'],'iklim.html':['enerji.html','belediyeler.html','kurum-butce.html','borclanma.html','dunya.html'],
'tesvikler.html':['arge.html','vergi-harcamalari.html','kamu-bankalari.html','kosullu.html','yatirim.html','tarim.html'],'vergi-harcamalari.html':['arge.html','vergiler.html','vergim.html','dunya.html','kosullu.html','butce-simulatoru.html','tesvikler.html','vergi-aflari.html'],'enflasyon.html':['yontem.html','alim-gucu.html','vergim.html','butce-simulatoru.html','calisanlar.html','emeklilik.html','karsilastir.html'],'takvim.html':['karne.html','kurum-butce.html','borclanma.html','merkez-bankasi.html','sayistay.html','butce-simulatoru.html'],
'karne.html':['index.html','alim-gucu.html','butce-uygulama.html','vergiler.html','borclanma.html','takvim.html'],
'alim-gucu.html':['karne.html','cezalar.html','universiteler.html','enflasyon.html','vergim.html','emeklilik.html'],
'cezalar.html':['vergiler.html','vergi-inceleme.html','alim-gucu.html','adalet.html','butce-uygulama.html'],
'partiler.html':['kurum-butce.html','butce-uygulama.html','adalet.html','sayistay.html','karne.html'],
'universiteler.html':['egitim.html','arge.html','kurum-butce.html','alim-gucu.html','kultur.html'],
'tasinmazlar.html':['ozellestirme.html','tasarruf.html','konut.html','proje-maliyetleri.html','butce-uygulama.html'],
'ucuz-krediler.html':['kamu-bankalari.html','tarim.html','kit.html','kosullu.html','tesvikler.html'],
'vergi-inceleme.html':['vergi-aflari.html','vergiler.html','cezalar.html','sayistay.html','vergi-harcamalari.html'],
'madencilik.html':['enerji.html','iklim.html','ozellestirme.html','dis-ticaret.html','tasinmazlar.html'],
'belediye-sirketleri.html':['belediyeler.html','calisanlar.html','sayistay.html','sosyal-guvenlik.html','il.html'],
'dis-yardimlar.html':['dunya.html','afet.html','kurum-butce.html','dis-ticaret.html','adalet.html'],
'su-altyapi.html':['tarim.html','iklim.html','belediyeler.html','proje-maliyetleri.html','yatirim.html'],
'saglik-cepten.html':['saglik.html','sosyal-guvenlik.html','alim-gucu.html','koi.html','fon.html'],
'dijital-kamu.html':['vergiler.html','alim-gucu.html','arge.html','fon.html','kurum-butce.html'],
'proje-maliyetleri.html':['yatirim.html','ulastirma.html','su-altyapi.html','ihale.html','butce-uygulama.html']};
const relInit=()=>{const me=location.pathname.split('/').pop()||'index.html';const L=REL[me];const ft=document.querySelector('footer');if(!L||!ft||document.querySelector('.rel'))return;
 const names={};document.querySelectorAll('.mainnav a[href]').forEach(a=>{names[a.getAttribute('href')]=(a.querySelector('span')||a).textContent.trim()});names['index.html']='Genel Bakış';
 const sec=document.createElement('section');sec.className='band rel';sec.setAttribute('aria-label','İlgili Sayfalar');
 sec.innerHTML='<div class="wrap"><h2 class="nh">İlgili Sayfalar</h2><div class="rell">'+L.filter(f=>names[f]).map(f=>`<a href="${f}">${esc(names[f])} <span aria-hidden="true">→</span></a>`).join('')+'</div></div>';ft.before(sec)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',relInit);else relInit();


/* grafik PNG */
const pngSave=(s,fig)=>{const pr=document.createElement('i');pr.style.display='none';document.body.append(pr);const col=v=>{pr.style.color='';pr.style.color=v;return getComputedStyle(pr).color||'#888'};const cs={getPropertyValue:n=>col(`var(${n})`)};const rv=v=>v&&v.includes('var(')?v.replace(/var\((--[\w-]+)\)/g,(_,n)=>col(`var(${n})`)):v;
 const k=3,W=Math.round(s.clientWidth),H=Math.round(s.clientHeight);const cl=s.cloneNode(true);cl.setAttribute('xmlns','http://www.w3.org/2000/svg');cl.setAttribute('width',W*k);cl.setAttribute('height',H*k);if(!cl.getAttribute('viewBox'))cl.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const src=[s,...s.querySelectorAll('*')],dst=[cl,...cl.querySelectorAll('*')];
 dst.forEach((e,i)=>{const o=src[i];for(const at of ['fill','stroke','style','color','stop-color'])if(e.getAttribute(at))e.setAttribute(at,rv(e.getAttribute(at)));
  if(o instanceof SVGElement&&o.tagName!=='svg'){const c=getComputedStyle(o);if(/^(text|tspan)$/.test(o.tagName)){e.setAttribute('font-family','Inter, Helvetica, Arial, sans-serif');e.setAttribute('font-size',c.fontSize);e.setAttribute('font-weight',c.fontWeight);if(!e.getAttribute('fill')||e.getAttribute('fill').includes('currentColor'))e.setAttribute('fill',c.fill&&c.fill!=='none'?c.fill:c.color)}
   else{if(!e.getAttribute('fill')&&c.fill)e.setAttribute('fill',c.fill);if(!e.getAttribute('stroke')&&c.stroke&&c.stroke!=='none')e.setAttribute('stroke',c.stroke)}}});
 cl.querySelectorAll('pattern *').forEach(e=>{for(const at of ['fill','stroke'])if(e.getAttribute(at))e.setAttribute(at,rv(e.getAttribute(at)))});
 const xml=new XMLSerializer().serializeToString(cl);const img=new Image();const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
 const plainTxt=el=>[...el.childNodes].filter(n=>!(n.classList&&n.classList.contains('kh-ibtn'))).map(n=>n.textContent).join('').trim();
 const cvd=fig.previousElementSibling;const cvm=cvd&&cvd.classList.contains('conv')?cvd.querySelector('button[aria-pressed=true]')?.dataset.m:null;const t=csvHead(fig)+(cvm&&cvm!=='cari'?' — '+CVN[cvm]:'');let kq=fig.previousElementSibling;while(kq&&!kq.classList.contains('keys')&&!/^H[234]$/.test(kq.tagName))kq=kq.previousElementSibling;const leg=kq&&kq.classList.contains('keys')?[...kq.querySelectorAll('span')].map(sp=>[plainTxt(sp),getComputedStyle(sp.querySelector('i')||sp).backgroundColor]):[];
 img.onload=()=>{pr.remove();const P=36,fs=22,ink=cs.getPropertyValue('--ink').trim()||'#14161a',mute=cs.getPropertyValue('--mute').trim()||'#5d636b',bg=cs.getPropertyValue('--bg').trim()||'#ffffff',rule=cs.getPropertyValue('--rule').trim()||'#e3e5e8',accent='#c8102e';
  const CW=Math.max(W+P*2,960),inW=CW-P*2,svgX=P+Math.round((inW-W)/2);
  const c=document.createElement('canvas');const x=c.getContext('2d');
  x.font=`700 ${fs}px 'Libre Caslon Text', Georgia, serif`;
  const words=t.split(' '),lines=[];let cur='';words.forEach(w=>{const tt=cur?cur+' '+w:w;if(x.measureText(tt).width>inW&&cur){lines.push(cur);cur=w}else cur=tt});if(cur)lines.push(cur);
  x.font='500 13px Inter, Helvetica, Arial, sans-serif';const lrows=[];let lx=0,lr=[];leg.forEach(([tx,col])=>{const w=x.measureText(tx).width+30;if(lx+w>inW&&lr.length){lrows.push(lr);lr=[];lx=0}lr.push([tx,col,lx]);lx+=w});if(lr.length)lrows.push(lr);
  const barH=7,brandH=44,lh=lrows.length*22,th=lines.length*(fs+8)+10+lh+(lh?10:0),fh=46;
  const CH=barH+brandH+th+H+fh+P;
  c.width=CW*k;c.height=CH*k;x.scale(k,k);
  x.fillStyle=bg;x.fillRect(0,0,CW,CH);
  x.fillStyle=accent;x.fillRect(0,0,CW,barH);
  /* Üst marka şeridi */
  x.textBaseline='middle';
  x.fillStyle=accent;x.fillRect(P,barH+15,10,14);
  x.fillStyle=ink;x.font=`700 15px 'Libre Caslon Text', Georgia, serif`;x.fillText('KAMU HESABI',P+17,barH+22);
  const pgT=(document.title||'').replace('Kamu Hesabı: ','').replace('Kamu Hesabı','Genel Bakış');
  x.fillStyle=mute;x.font='500 12.5px Inter, Helvetica, Arial, sans-serif';x.textAlign='right';
  x.fillText(pgT+'  ·  Aralık 2026',CW-P,barH+22);x.textAlign='left';
  x.strokeStyle=rule;x.lineWidth=1;x.beginPath();x.moveTo(P,barH+brandH-4);x.lineTo(CW-P,barH+brandH-4);x.stroke();
  /* Başlık & Lejant */
  let yCur=barH+brandH+8;
  x.fillStyle=ink;x.font=`700 ${fs}px 'Libre Caslon Text', Georgia, serif`;x.textBaseline='top';
  lines.forEach((l,i)=>x.fillText(l,P,yCur+i*(fs+8)));
  yCur+=lines.length*(fs+8)+8;
  x.font='500 13px Inter, Helvetica, Arial, sans-serif';
  lrows.forEach((r,ri)=>r.forEach(([tx,col,lxx])=>{const yy=yCur+ri*22;x.fillStyle=col;x.fillRect(P+lxx,yy+2,11,11);x.fillStyle=ink;x.fillText(tx,P+lxx+17,yy)}));
  const chartY=barH+brandH+th;
  x.drawImage(img,svgX,chartY,W,H);
  /* Alt imza şeridi */
  const fy=chartY+H+14;
  x.strokeStyle=rule;x.beginPath();x.moveTo(P,fy);x.lineTo(CW-P,fy);x.stroke();
  x.fillStyle=mute;x.font='500 12px Inter, Helvetica, Arial, sans-serif';x.textBaseline='middle';
  x.fillText('Resmî kurumlardan bağımsız veri derlemesi · Kamu Hesabı',P,fy+20);
  x.textAlign='right';x.fillStyle=ink;x.font='600 12px Inter, Helvetica, Arial, sans-serif';
  x.fillText('mfgyatirim.github.io/kamu-hesabi',CW-P,fy+20);x.textAlign='left';
  c.toBlob(b=>{khSave((t.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g,q=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i',û:'u'})[q]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'grafik')+'.png',b)},'image/png')};
 img.onerror=()=>{pr.remove();alert('Resim oluşturulamadı.')};img.src=url};
/* tablo CSV */
const csvHead=el=>{let h=null,e=el;while(e&&!h&&e.tagName!=='SECTION'){let q=e.previousElementSibling;while(q&&!h){if(/^H[34]$/.test(q.tagName))h=q;else if(q.querySelector&&q.querySelector('.fig,table'))break;q=q.previousElementSibling}e=e.parentElement}if(!h)h=el.closest('section')?.querySelector('h2');return h?[...h.childNodes].filter(n=>!(n.classList&&n.classList.contains('kh-ibtn'))).map(n=>n.textContent).join('').trim():'tablo'};
const csvSave=(t,lines)=>{const b=new Blob(['﻿'+lines.join('\n')],{type:'text/csv;charset=utf-8'});khSave((t.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i',û:'u'})[c]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'tablo')+'.csv',b)};
const csvCell=x=>{x=x.replace(/\s+/g,' ').trim();const m=x.replace(/[−–]/g,'-').match(/^([+-]?)%?\s?([+-]?[\d.]+(?:,\d+)?)\s?%?$/);if(m&&/\d/.test(m[2])&&!/^\d{4}$/.test(m[2])&&!/\.\d{1,2}$/.test(m[2])){const v=m[2].replace(/\./g,'').replace(',','.').replace(/^\+/,'');return (m[1]==='-'&&!v.startsWith('-')?'-':'')+v}return csvQ(x)};
const tblInit=()=>{if(document.getElementById('csvBtn'))return;document.querySelectorAll('main table').forEach(tb=>{if(tb._csvA||tb.closest('.fig'))return;const w=tb.closest('.tw')||tb;
 const a=document.createElement('button');a.type='button';a.className='csvdl';a.textContent='Tabloyu indir (CSV)';tb._csvA=a;
 const zb=document.createElement('button');zb.type='button';zb.className='csvdl zbtn';zb.textContent='⤢ Büyüt';zb.title='Tabloyu tam ekranda büyüt';
 zb.addEventListener('click',()=>{if(window.khZoomOpen)window.khZoomOpen(w)});
 const dl=document.createElement('span');dl.className='dls';dl.append(a,zb);const p=w.nextElementSibling;if(p&&p.classList.contains('src'))p.append(dl);else{const q=document.createElement('p');q.className='src';q.append(dl);w.after(q)}
 a.addEventListener('click',()=>{const t=csvHead(w);const L=[csvQ(t)];tb.querySelectorAll('tr').forEach(tr=>{L.push([...tr.children].map(c=>csvCell(c.innerText||c.textContent)).join(','))});L.push(csvQ('Kamu Hesabı · '+location.href.split('#')[0].split('/').pop()));csvSave(t,L)})})};
const khIdle=(fn,t=120)=>{if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:t});else setTimeout(fn,t)};
window.addEventListener('DOMContentLoaded',()=>khIdle(tblInit,100));

/* sayfa son güncelleme etiketi (değişiklik günlüğünden) */
const UPD=/*UPD*/{"yontem.html":"2026-12-09","index.html":"2026-12-22","karne.html":"2026-12-22","butce-tahmini.html":"2026-12-15","alim-gucu.html":"2026-12-09","cezalar.html":"2026-12-09","partiler.html":"2026-12-09","universiteler.html":"2026-12-09","tasinmazlar.html":"2026-12-09","ucuz-krediler.html":"2026-12-09","vergi-inceleme.html":"2026-12-09","madencilik.html":"2026-12-09","belediye-sirketleri.html":"2026-12-09","dis-yardimlar.html":"2026-12-09","su-altyapi.html":"2026-12-09","saglik-cepten.html":"2026-12-09","dijital-kamu.html":"2026-12-09","proje-maliyetleri.html":"2026-12-09","karsilastir.html":"2026-12-09","kultur.html":"2026-12-22","arge.html":"2026-12-09","ulastirma.html":"2026-12-22","tasarruf.html":"2026-12-09","butce-uygulama.html":"2026-12-09","sosyal-guvenlik.html":"2026-12-09","sosyal-yardim.html":"2026-12-09","afet.html":"2026-12-09","emeklilik.html":"2026-12-09","calisanlar.html":"2026-12-09","egitim.html":"2026-12-09","konut.html":"2026-12-09","tesvikler.html":"2026-12-09","vergi-aflari.html":"2026-12-09","adalet.html":"2026-12-09","belediyeler.html":"2026-12-09","savunma.html":"2026-12-09","ihale.html":"2026-12-09","vergiler.html":"2026-12-13","enerji.html":"2026-12-14","iklim.html":"2026-12-09","tarim.html":"2026-12-09","borclanma.html":"2026-12-22","kamu-bankalari.html":"2026-12-09","merkez-bankasi.html":"2026-12-22","kosullu.html":"2026-12-09","tvf.html":"2026-12-09","kit.html":"2026-12-09","ozellestirme.html":"2026-12-09","english.html":"2026-12-09","vergi-harcamalari.html":"2026-12-09","degisiklik.html":"2026-12-22","enflasyon.html":"2026-12-09","vergim.html":"2026-12-09","takvim.html":"2026-12-22","sayistay.html":"2026-12-09","butce-simulatoru.html":"2026-12-22","fon.html":"2026-12-09","yatirim.html":"2026-12-09","koi.html":"2026-12-09","dunya.html":"2026-12-09","dis-ticaret.html":"2026-12-14","saglik.html":"2026-12-09","il.html":"2026-12-09","kurum-butce.html":"2026-12-22"}/*UPD*/;
const updInit=()=>{const pg=(location.pathname.split('/').pop()||'index.html');if(pg==='degisiklik.html')return;const d=UPD[pg];if(!d)return;const h=document.querySelector('main h1');if(!h)return;const AYS=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];const [y,m,g]=d.split('-').map(Number);const dek=h.nextElementSibling&&h.nextElementSibling.classList.contains('dek')?h.nextElementSibling:h;const e=document.createElement('p');e.className='upd';e.innerHTML=`Son güncelleme: <time datetime="${d}">${g} ${AYS[m-1]} ${y}</time> · <a href="degisiklik.html#g${d}">Ne değişti?</a>`;dek.insertAdjacentElement('afterend',e)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',updInit);else updInit();

/* tüm veri: veri.json'dan tarayıcıda zip (sıkıştırmasız) */
const zipMake=files=>{const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}
 const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
 const te=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(2026,11,9),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
 const u16=(v,a,i)=>{a[i]=v&255;a[i+1]=(v>>>8)&255},u32=(v,a,i)=>{u16(v&0xFFFF,a,i);u16(v>>>16,a,i+2)};
 for(const [name,text] of files){const nb=te.encode(name),db=te.encode(text),c=crc(db);
  const h=new Uint8Array(30+nb.length);u32(0x04034b50,h,0);u16(20,h,4);u16(0x0800,h,6);u16(0,h,8);u16(0,h,10);u16(dt,h,12);u32(c,h,14);u32(db.length,h,18);u32(db.length,h,22);u16(nb.length,h,26);u16(0,h,28);h.set(nb,30);
  const e=new Uint8Array(46+nb.length);u32(0x02014b50,e,0);u16(20,e,4);u16(20,e,6);u16(0x0800,e,8);u16(0,e,10);u16(0,e,12);u16(dt,e,14);u32(c,e,16);u32(db.length,e,20);u32(db.length,e,24);u16(nb.length,e,28);u32(off,e,42);e.set(nb,46);
  parts.push(h,db);cen.push(e);off+=h.length+db.length}
 const cs=cen.reduce((a,e)=>a+e.length,0),end=new Uint8Array(22);u32(0x06054b50,end,0);u16(files.length,end,8);u16(files.length,end,10);u32(cs,end,12);u32(off,end,16);
 return new Blob([...parts,...cen,end],{type:'application/zip'})};
document.addEventListener('click',async ev=>{const a=ev.target.closest&&ev.target.closest('a[data-zip]');if(!a)return;ev.preventDefault();if(a._busy)return;a._busy=1;const t0=a.textContent;a.textContent='Hazırlanıyor…';
 try{const r=await fetch('veri.json');const j=await r.json();const b=zipMake(j.dosyalar.map(([n,t])=>[j.ad+'/'+n,t]));khSave(j.ad+'.zip',b);a.textContent=t0}
 catch(e){a.textContent='İndirilemedi, tekrar deneyin'}a._busy=0});


/* renk açıklamasına tıklayınca seriyi gizle/göster */
const lgInit=()=>{const nz=x=>String(x||'').replace(/\s+/g,'').toLowerCase();
 document.querySelectorAll('main svg').forEach(sv=>{const ser=sv._ser0;if(!ser||ser.length<2||sv._lgB)return;const fig=sv.closest('.fig');if(!fig)return;
  let k=null,e=fig.previousElementSibling;while(e){if(e.classList.contains('keys')){k=e;break}if(e.matches('h2,h3,.fig,.g2,.g2e,table,.tw'))break;e=e.previousElementSibling}
  if(!k||k._lgB)return;const spans=[...k.querySelectorAll(':scope>span')];let hit=0;
  spans.forEach(sp=>{const ic=sp.querySelector('i');const col=ic?nz(ic.style.background||ic.style.backgroundColor):'';const txt=sp.textContent.trim();
   const se=ser.find(x=>col&&nz(x.c)===col)||ser.find(x=>nz(x.n)===nz(txt));if(!se)return;hit++;
   sp.classList.add('lgt');sp.setAttribute('role','button');sp.tabIndex=0;sp.setAttribute('aria-pressed','true');sp.title='Grafikte gizle / göster';
   const tg=()=>{sv._hid=sv._hid||new Set();const on=!sv._hid.has(se.n);if(on&&ser.filter(x=>!sv._hid.has(x.n)).length<=1)return;on?sv._hid.add(se.n):sv._hid.delete(se.n);sp.classList.toggle('off',on);sp.setAttribute('aria-pressed',String(!on));if(sv._draw)sv._draw()};
   sp.addEventListener('click',tg);sp.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();tg()}})});
  if(hit){k._lgB=1;sv._lgB=1;k.classList.add('lgk')}});
};
document.addEventListener('DOMContentLoaded',()=>khIdle(lgInit,140));
/* (hesap) etiketleri: tıklanınca formül ya da açıklama */
const hsInit=()=>{const root=document.querySelector('main');if(!root||root._hs)return;root._hs=1;
 const pop=document.createElement('div');pop.id='hsPop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Hesap açıklaması');pop.hidden=true;document.body.append(pop);
 const mk=f=>{const b=document.createElement('button');b.type='button';b.className='hs';b.textContent='hesap';b.setAttribute('aria-expanded','false');b.setAttribute('aria-haspopup','dialog');if(f)b.dataset.f=f;return b};
 root.querySelectorAll('span.hs[data-f]').forEach(sp=>{const b=mk(sp.dataset.f);sp.replaceWith(document.createTextNode('('),b,document.createTextNode(')'))});
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.includes('(hesap')&&!n.parentElement.closest('script,style,svg,button,textarea,option,title,#hsPop')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
 const ns=[];while(w.nextNode())ns.push(w.currentNode);
 ns.forEach(n=>{const parts=n.nodeValue.split(/\((hesap)(?=[;,)\s])/);if(parts.length<2)return;const fr=document.createDocumentFragment();parts.forEach((t,i)=>{if(i%2===0){if(t)fr.append(t)}else{fr.append('(',mk(null))}});n.replaceWith(fr)});
 let cur=null;const close=()=>{if(cur){cur.setAttribute('aria-expanded','false');cur=null}pop.hidden=true};
 const srcOf=b=>{let el=b.closest('li,.fg,p,h1,h2,h3,td,div');const sec=b.closest('section');if(!sec)return null;const all=[...sec.querySelectorAll('p.src')];if(!all.length)return null;const after=all.find(p=>el&&(el.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING));return after||all[all.length-1]};
 document.addEventListener('click',e=>{const b=e.target.closest('button.hs');if(!b){if(!e.target.closest('#hsPop'))close();return}
  if(cur===b){close();return}close();cur=b;b.setAttribute('aria-expanded','true');
  const f=b.dataset.f;
  pop.innerHTML=(f?`<div class="hf"><b>Nasıl hesaplandı</b><br>${f}</div>`:'')+`<div class="hm">${f?'':'<b>Sitenin hesabı</b><br>'}Bu rakam resmi verilerden yapılan bölme, toplama ya da fark hesabıyla türetildi.</div><div class="ha"><a href="yontem.html#isaretler">İşaretler hakkında</a></div>`;
  pop.hidden=false;const r=b.getBoundingClientRect();const pw=Math.min(360,innerWidth-16);pop.style.width=pw+'px';let x=r.left+scrollX;if(x+pw>scrollX+innerWidth-8)x=scrollX+innerWidth-8-pw;pop.style.left=Math.max(scrollX+8,x)+'px';pop.style.top=(r.bottom+scrollY+6)+'px';
  const a=pop.querySelector('a,button');if(a&&e.detail===0)a.focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur){const b=cur;close();b.focus()}});
 addEventListener('resize',close);
};
document.addEventListener('DOMContentLoaded',()=>khIdle(hsInit,120));

/* sayfayı PDF olarak indir: yerel vendor/html2canvas + vendor/jspdf (sıfır dış CDN) */
const ldS=u=>new Promise((ok,no)=>{if(document.querySelector(`script[src="${u}"]`)){ok();return}const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.append(e)});
const pdfTextCanvas=(left,right,opts={})=>{
 const c=document.createElement('canvas');const sc=4,w=opts.w||710,h=opts.h||26;c.width=w*sc;c.height=h*sc;
 const x=c.getContext('2d');x.scale(sc,sc);x.fillStyle=opts.bg||'#ffffff';x.fillRect(0,0,w,h);
 if(opts.bar){x.fillStyle='#c8102e';x.fillRect(0,0,w,4)}
 if(opts.topRule){x.fillStyle='#d5dae1';x.fillRect(0,0,w,1)}
 x.textBaseline='middle';const cy=opts.bar?h/2+2:h/2;
 if(left){x.fillStyle=opts.lc||'#464d56';x.font=opts.lf||'600 10.5px Inter,system-ui,sans-serif';x.textAlign='left';x.fillText(left,0,cy)}
 if(right){x.fillStyle=opts.rc||'#5d636b';x.font=opts.rf||'400 10px Inter,system-ui,sans-serif';x.textAlign='right';x.fillText(right,w,cy)}
 if(opts.botRule){x.fillStyle='#d5dae1';x.fillRect(0,h-1,w,1)}
 return c.toDataURL('image/png');
};
const pdfSave=async btn=>{if(btn._busy)return;btn._busy=1;const t0=btn.textContent;
 const root=document.documentElement;const oldCS=root.style.colorScheme;const oldThm=root.dataset.theme;const oldY=window.scrollY;
 const keep=[],styleKeep=[];let cancelled=false;

 /* Önce sakin ilerleme penceresini aç — kullanıcı arka plandaki mizanpaj/tema geçişini hiç görmez */
 const ov=document.createElement('div');ov.id='khPdfOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','PDF hazırlanıyor');
 ov.innerHTML='<div class="kh-pdf-box"><div class="kh-pdf-spin"></div><h3>PDF Raporu Hazırlanıyor</h3><p>Grafikler ve tablolar A4 baskı düzenine uyarlanıyor…</p><div class="kh-pdf-track"><div class="kh-pdf-bar" id="khPdfBar"></div></div><div class="kh-pdf-meta"><span id="khPdfStep">Başlatılıyor…</span><span id="khPdfPct">%0</span></div><button type="button" class="kh-pdf-cancel" id="khPdfCancel">İptal</button></div>';
 document.body.append(ov);
 const setProg=(pct,txt)=>{const b=document.getElementById('khPdfBar'),s=document.getElementById('khPdfStep'),p=document.getElementById('khPdfPct');if(b)b.style.width=Math.max(4,Math.min(100,pct))+'%';if(s&&txt)s.textContent=txt;if(p)p.textContent='%'+Math.round(pct)};
 ov.querySelector('#khPdfCancel').addEventListener('click',()=>{cancelled=true;setProg(100,'İptal ediliyor…')});
 /* Overlay'in ekrana boyanmasını bekle */
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));

 try{
  setProg(6,'PDF bileşenleri yükleniyor…');
  await ldS('vendor/html2canvas.min.js');await ldS('vendor/jspdf.umd.min.js');
  if(cancelled)return;
  if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  root.dataset.theme='light';root.style.colorScheme='light';root.classList.add('pdf-export');
  window.scrollTo(0,0);
  /* SVG ve layout'un 952px A4 genişliğinde yeniden çizilmesini bekle */
  await new Promise(r=>setTimeout(r,220));
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(cancelled)return;

  const pr=document.createElement('i');pr.style.display='none';document.body.append(pr);
  const col=v=>{pr.style.color='';pr.style.color=v;return getComputedStyle(pr).color||'#333'};
  const rv=v=>v.replace(/var\((--[\w-]+)\)/g,(_,n)=>col(`var(${n})`));
  document.querySelectorAll('main svg, main svg *').forEach(e=>{
   for(const at of ['fill','stroke']){const v=e.getAttribute(at);if(v&&v.includes('var(')){keep.push([e,at,v]);e.setAttribute(at,rv(v))}}
   if(/^(text|tspan)$/.test(e.tagName)){
    const cs=getComputedStyle(e);
    const curFill=e.getAttribute('fill');
    const isNeutral=!curFill||curFill.includes('var(')||curFill==='currentColor'||/^#?(fff|eee|ddd|ccc|bbb|aaa|999|888|777|666|555|444|333|222|111|000)/i.test(curFill)||/^rgb\(\s*\d+,\s*\d+,\s*\d+\)$/.test(curFill);
    if(isNeutral&&(!cs.fill||cs.fill==='none'||/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)/.test(cs.fill))){
     const m=(cs.fill||'').match(/rgb\(\s*(\d+),\s*(\d+),\s*(\d+)/);
     const grey=!m||(Math.max(+m[1],+m[2],+m[3])-Math.min(+m[1],+m[2],+m[3])<24);
     if(grey){keep.push([e,'fill',curFill]);e.setAttribute('fill',e.classList.contains('k')?'#111317':'#464d56')}
    }
    const hasHalo=cs.stroke&&cs.stroke!=='none'&&parseFloat(cs.strokeWidth||'0')>0;
    keep.push([e,'stroke',e.getAttribute('stroke')]);
    keep.push([e,'paint-order',e.getAttribute('paint-order')]);
    if(hasHalo){
     e.setAttribute('stroke',e.closest('.alt')?'#f7f8fa':'#ffffff');
     e.setAttribute('paint-order','stroke fill');
     if(!e.getAttribute('stroke-width')){keep.push([e,'stroke-width',null]);e.setAttribute('stroke-width',cs.strokeWidth||'3px')}
     if(!e.getAttribute('stroke-linejoin')){keep.push([e,'stroke-linejoin',null]);e.setAttribute('stroke-linejoin','round')}
    }else{
     e.setAttribute('stroke','none');
    }
    if(!e.getAttribute('font-family')){keep.push([e,'font-family',null]);e.setAttribute('font-family','-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif')}
    if(!e.getAttribute('font-size')){keep.push([e,'font-size',null]);e.setAttribute('font-size',cs.fontSize)}
    if(!e.getAttribute('font-weight')){keep.push([e,'font-weight',null]);e.setAttribute('font-weight',e.classList.contains('k')?'700':cs.fontWeight)}
   }
  });
  document.querySelectorAll('main [style*="var("]').forEach(e=>{
   const s=e.getAttribute('style');styleKeep.push([e,s]);e.setAttribute('style',rv(s));
  });
  pr.remove();

  const {jsPDF}=window.jspdf;
  const pdf=new jsPDF({unit:'mm',format:'a4',orientation:'landscape',compress:true});
  const PW=297,PH=210,M=9,CW=PW-2*M,TOP_P1=18.5,TOP=15,BOT=11,UH=PH-TOP-BOT;
  const ttl=document.title.replace(/^Kamu Hesabı:\s*/,'');
  const ds=new Date().toLocaleDateString('tr-TR');

  const coverUrl=pdfTextCanvas('KAMU HESABI'+(ttl&&ttl!=='Kamu Hesabı'?'  ·  '+ttl:''),ds,{w:1180,bar:true,botRule:true,h:32,lf:'700 13.5px "Libre Caslon Text",Georgia,serif',lc:'#111317',rf:'500 10.5px Inter,sans-serif',rc:'#464d56'});
  const runHeadUrl=pdfTextCanvas('Kamu Hesabı'+(ttl&&ttl!=='Kamu Hesabı'?' · '+ttl:''),ds,{w:1180,botRule:true,h:20,lf:'600 9.8px Inter,sans-serif',lc:'#464d56',rf:'500 9.5px Inter,sans-serif',rc:'#5d636b'});
  const addRunningHeader=p=>{if(p===1){pdf.addImage(coverUrl,'PNG',M,6,CW,9.5)}else{pdf.addImage(runHeadUrl,'PNG',M,6,CW,6.0)}};
  let page=1,y=TOP_P1;
  addRunningHeader(1);

  const ignoreEl=el=>el.matches&&el.matches('#khPdfOverlay,#khTop,#khInfoPop,.kh-ibtn,.shareb,.conv,.dls,#tip,.sub,.pdfb,.pdfpr,.pdfsep,.pdfrow,.ctbl,.seg-tabs,.hero-search-wrap,.topic-bar,.news-toggle,#khProg,.kh-unit-bar,.kh-new-bar,#khNotifPop,.zbtn,.live-strip,.preset-bar,.eco-bar');
  const khRasterSvg=(svgEl,sc)=>new Promise(res=>{try{
   const rc=svgEl.getBoundingClientRect();const w=Math.max(10,Math.round(rc.width)),h=Math.max(10,Math.round(rc.height));
   const cl=svgEl.cloneNode(true);cl.setAttribute('xmlns','http://www.w3.org/2000/svg');
   if(!cl.getAttribute('viewBox')){const ow=parseFloat(svgEl.getAttribute('width'))||w,oh=parseFloat(svgEl.getAttribute('height'))||h;cl.setAttribute('viewBox',`0 0 ${ow} ${oh}`)}
   const pxW=Math.round(w*sc),pxH=Math.round(h*sc);cl.setAttribute('width',String(pxW));cl.setAttribute('height',String(pxH));
   const src=[svgEl,...svgEl.querySelectorAll('*')],dst=[cl,...cl.querySelectorAll('*')];
   dst.forEach((e,i)=>{const o=src[i];if(!(o instanceof SVGElement)||o.tagName==='svg')return;const c=getComputedStyle(o);
    if(/^(text|tspan)$/.test(o.tagName)){e.setAttribute('font-family','-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif');e.setAttribute('font-size',c.fontSize);e.setAttribute('font-weight',c.fontWeight);if(c.textAnchor)e.setAttribute('text-anchor',c.textAnchor);if(c.dominantBaseline)e.setAttribute('dominant-baseline',c.dominantBaseline);if(!e.getAttribute('fill')||e.getAttribute('fill').includes('currentColor'))e.setAttribute('fill',c.fill&&c.fill!=='none'?c.fill:c.color);if(e.getAttribute('stroke')&&e.getAttribute('stroke')!=='none'){e.setAttribute('paint-order','stroke fill');e.setAttribute('stroke-linejoin','round')}}
    else{if(!e.getAttribute('fill')&&c.fill)e.setAttribute('fill',c.fill);if(!e.getAttribute('stroke')&&c.stroke&&c.stroke!=='none')e.setAttribute('stroke',c.stroke);if(!e.getAttribute('stroke-width')&&c.strokeWidth&&c.strokeWidth!=='1px')e.setAttribute('stroke-width',c.strokeWidth);if(!e.getAttribute('stroke-dasharray')&&c.strokeDasharray&&c.strokeDasharray!=='none')e.setAttribute('stroke-dasharray',c.strokeDasharray);if(!e.getAttribute('opacity')&&c.opacity&&c.opacity!=='1')e.setAttribute('opacity',c.opacity)}});
   const xml=new XMLSerializer().serializeToString(cl);const im=new Image();
   im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=pxW;cv.height=pxH;const cx=cv.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(im,0,0,pxW,pxH);const out=document.createElement('img');out.src=cv.toDataURL('image/png');out.width=w;out.height=h;out.style.width=w+'px';out.style.height=h+'px';out.style.maxWidth='100%';out.style.display='block';res(out)}catch(_){res(null)}};
   im.onerror=()=>res(null);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
  }catch(_){res(null)}});
  const cap=async(el,bg)=>{
   const sc=Math.max(1.85,Math.min(2.6,13200/Math.max(1,el.scrollHeight)));
   const swaps=[];
   for(const sv of [...el.querySelectorAll('svg')]){
    const r=sv.getBoundingClientRect();if(r.width<24||r.height<20)continue;
    const im=await khRasterSvg(sv,sc);
    if(im&&sv.parentNode){sv.parentNode.insertBefore(im,sv);const pd=sv.style.display;sv.style.display='none';swaps.push([sv,im,pd])}
   }
   const er=el.getBoundingClientRect();
   const bset=new Set();
   const hasSideChart=Boolean(el.querySelector('.g2 svg,.g2 .pdf-svg-raster,.g2e svg,.g2e img'));
   let theadBand=null;
   const tbls=[...el.querySelectorAll('table')];
   if(!hasSideChart&&tbls.length===1){
    const th=tbls[0].querySelector('thead');
    if(th){const hr=th.getBoundingClientRect();theadBand={top:Math.max(0,Math.round((hr.top-er.top)*sc)),height:Math.round(hr.height*sc)}}
   }
   if(!hasSideChart){
    el.querySelectorAll('tr,.row').forEach(row=>{const r=row.getBoundingClientRect();const b=Math.round((r.bottom-er.top)*sc);if(b>20)bset.add(b)});
   }
   const rowBreaks=[...bset].sort((a,b)=>a-b);
   try{
    const cv=await html2canvas(el,{scale:sc,backgroundColor:bg,logging:false,useCORS:true,imageTimeout:0,scrollX:0,scrollY:0,ignoreElements:ignoreEl});
    return {cv,rowBreaks,theadBand,hasSideChart};
   }finally{
    for(const [sv,im,pd] of swaps){im.remove();sv.style.display=pd}
   }
  };

  const secs=[...document.querySelectorAll('main section.band:not(.rel):not([data-no-pdf])')].filter(x=>x.offsetHeight>0);
  const units=[];
  for(const sec of secs){
   const bg=sec.classList.contains('alt')?'#f7f8fa':'#ffffff';
   const wrap=sec.querySelector('.wrap')||sec;
   const estHmm=(wrap.offsetHeight/Math.max(wrap.offsetWidth,1))*CW;
   if(estHmm<=UH*1.52){units.push({els:[wrap],bg,secGap:true});continue}
   const kids=[...wrap.children].filter(el=>el.offsetHeight>2&&!ignoreEl(el));
   let i=0;
   while(i<kids.length){
    const grp=[kids[i]];
    while(/^H[1-4]$/.test(grp[grp.length-1].tagName)||grp[grp.length-1].classList.contains('section-kicker')||grp[grp.length-1].classList.contains('dek')||grp[grp.length-1].classList.contains('keys')){
     if(i+1<kids.length){i++;grp.push(kids[i])}else break;
    }
    if(i+1<kids.length&&kids[i+1].matches('p.src,p.note')){i++;grp.push(kids[i])}
    units.push({els:grp,bg,secGap:i===kids.length-1});
    i++;
   }
  }

  for(let idx=0;idx<units.length;idx++){
   if(cancelled)return;
   setProg(10+(idx/Math.max(units.length,1))*82,`Slayt ${idx+1} / ${units.length} hazırlanıyor (Yatay A4)…`);
   await new Promise(r=>setTimeout(r,14));
   const u=units[idx];
   const items=[];
   for(const el of u.els){
    if(cancelled)return;
    const res=await cap(el,u.bg);
    const k=CW/res.cv.width;
    items.push({...res,k,hmm:res.cv.height*k});
   }
   const totalH=items.reduce((a,it)=>a+it.hmm,0)+(items.length-1)*1.8;
   const onFresh=y<=(page===1?TOP_P1+1:TOP+1);

   if(!onFresh&&totalH<=PH-BOT-y){
    pdf.setDrawColor(213,218,225);pdf.setLineWidth(0.25);pdf.line(M,y-1.2,PW-M,y-1.2);y+=1.8;
   }else if(!onFresh){
    pdf.addPage('a4','landscape');page++;addRunningHeader(page);y=TOP;
   }

   for(let j=0;j<items.length;j++){
    const {cv,k,hmm,rowBreaks,theadBand,hasSideChart}=items[j];
    const avail=PH-BOT-y;
    if(hmm<=avail){
     pdf.addImage(cv.toDataURL('image/png'),'PNG',M,y,CW,hmm,undefined,'MEDIUM');
     y+=hmm+2.2;continue;
    }
    if(y>(page===1?TOP_P1+1:TOP+1)){
     pdf.addPage('a4','landscape');page++;addRunningHeader(page);y=TOP;
    }
    const maxH=PH-BOT-y;
    if(hmm<=maxH*1.58||hasSideChart){
     const scFit=Math.min(1,maxH/hmm);
     const dw=CW*scFit,dh=hmm*scFit;
     pdf.addImage(cv.toDataURL('image/png'),'PNG',M+(CW-dw)/2,y,dw,dh,undefined,'MEDIUM');
     y+=dh+2.2;continue;
    }
    let off=0,cont=false;
    while(off<cv.height-4){
     if(cont){pdf.addPage('a4','landscape');page++;addRunningHeader(page);y=TOP}
     const room=PH-BOT-y;
     const headMm=(cont&&theadBand&&theadBand.height>8)?theadBand.height*k:0;
     const availPx=Math.max(40,Math.floor((room-headMm-1.5)/k));
     let ph=Math.min(cv.height-off,availPx);
     if(off+ph<cv.height&&rowBreaks.length){
      const cands=rowBreaks.filter(rb=>rb>off+36&&rb<=off+ph);
      if(cands.length)ph=cands[cands.length-1]-off;
     }
     if(ph<=16)ph=Math.min(cv.height-off,availPx);
     const outH=(cont&&theadBand?theadBand.height:0)+ph;
     const c=document.createElement('canvas');c.width=cv.width;c.height=outH;
     const cx=c.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.fillStyle=u.bg;cx.fillRect(0,0,c.width,outH);
     let dy=0;
     if(cont&&theadBand&&theadBand.height>8){cx.drawImage(cv,0,theadBand.top,cv.width,theadBand.height,0,0,cv.width,theadBand.height);dy=theadBand.height}
     cx.drawImage(cv,0,off,cv.width,ph,0,dy,cv.width,ph);
     pdf.addImage(c.toDataURL('image/png'),'PNG',M,y,CW,outH*k,undefined,'MEDIUM');
     y+=outH*k+2;off+=ph;cont=true;
    }
   }
   if(u.secGap)y+=3;
  }

  if(cancelled)return;
  setProg(96,'Sayfa numaraları ekleniyor…');
  const totalPages=pdf.getNumberOfPages();
  for(let p=1;p<=totalPages;p++){
   pdf.setPage(p);
   const footUrl=pdfTextCanvas('Kamu Hesabı · Resmi verilerin bağımsız derlemesi',`Sayfa ${p} / ${totalPages} · ${ds}`,{w:1180,topRule:true,h:18,lf:'400 9.5px Inter,sans-serif',lc:'#5d636b',rf:'600 9.5px Inter,sans-serif',rc:'#464d56'});
   pdf.addImage(footUrl,'PNG',M,PH-9.2,CW,5.2);
  }

  setProg(100,'İndirme başlatılıyor…');
  const fn='kamu-hesabi-'+(location.pathname.split('/').pop()||'index.html').replace('.html','')+'.pdf';
  await khSave(fn,pdf.output('blob'));
 }catch(e){console.warn(e);btn.textContent='PDF oluşturulamadı, tekrar deneyin';setTimeout(()=>{btn.textContent=t0},3500)}
 finally{
  styleKeep.forEach(([e,s])=>e.setAttribute('style',s));
  keep.forEach(([e,at,v])=>v==null?e.removeAttribute(at):e.setAttribute(at,v));
  root.classList.remove('pdf-export');
  if(oldThm)root.dataset.theme=oldThm;else delete root.dataset.theme;
  root.style.colorScheme=oldCS;
  window.scrollTo(0,oldY);
  ov.remove();
  if(btn.textContent!=='PDF oluşturulamadı, tekrar deneyin')btn.textContent=t0;
  btn._busy=0;
 }
};
const pdfInit=()=>{if(!document.querySelector('main section.band'))return;const mk=()=>{const b=document.createElement('button');b.type='button';b.className='csvdl pdfb';b.textContent='PDF indir';b.addEventListener('click',()=>pdfSave(b));return b};
 const mkPrint=()=>{const b=document.createElement('button');b.type='button';b.className='csvdl pdfpr';b.textContent='Yazdır (Vektörel PDF)';b.title='Sonsuz yakınlaştırmalı vektörel PDF için Yazdır penceresinde PDF olarak kaydet seçin';b.addEventListener('click',()=>{const r=document.documentElement,ot=r.dataset.theme,oc=r.style.colorScheme;let done=0;const rst=()=>{if(done)return;done=1;if(ot)r.dataset.theme=ot;else delete r.dataset.theme;r.style.colorScheme=oc};r.dataset.theme='light';r.style.colorScheme='light';addEventListener('afterprint',rst,{once:true});setTimeout(()=>{window.print();setTimeout(rst,400)},80)});return b};
 const mkShare=()=>{const b=document.createElement('button');b.type='button';b.className='csvdl shareb';b.textContent='Linki kopyala';b.addEventListener('click',async()=>{const u=location.href;try{await navigator.clipboard.writeText(u);b.textContent='✓ Kopyalandı'}catch(e){const ta=document.createElement('textarea');ta.value=u;document.body.append(ta);ta.select();try{document.execCommand('copy');b.textContent='✓ Kopyalandı'}catch(_){b.textContent='Kopyalanamadı'}ta.remove()}setTimeout(()=>{b.textContent='Linki kopyala'},2000)});return b};
 const dek=document.querySelector('main section .dek');if(dek){const u=dek.parentElement.querySelector('.upd');if(u){const sep=document.createElement('span');sep.className='pdfsep';sep.textContent=' · ';u.append(sep,mk(),' ',mkPrint(),' ',mkShare())}else{const p=document.createElement('p');p.className='upd pdfrow';p.append(mk(),' ',mkPrint(),' ',mkShare());dek.after(p)}}
 const fp=document.querySelector('footer p:last-child');if(fp){const b=mk();b.classList.add('fpdf');fp.append(' ',b)}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(pdfInit,30));else setTimeout(pdfInit,30);

/* erişilebilirlik: yatay kayan tablolar klavyeyle odaklanabilsin */
const twA=()=>document.querySelectorAll('.tw').forEach(w=>{const sc=w.scrollWidth>w.clientWidth+1;if(sc&&!w.hasAttribute('tabindex')){w.tabIndex=0;w.setAttribute('role','region');let h=null,e=w;while(e&&!h){let q=e.previousElementSibling;while(q&&!h){if(/^H[234]$/.test(q.tagName))h=q;q=q.previousElementSibling}e=e.parentElement;if(e&&e.tagName==='SECTION')break}w.setAttribute('aria-label',(h?h.textContent.trim():'Tablo')+' (yatay kaydırılabilir)')}else if(!sc&&w.getAttribute('role')==='region'){w.removeAttribute('tabindex');w.removeAttribute('role');w.removeAttribute('aria-label')}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(twA,60));else setTimeout(twA,60);
let twT;const twD=()=>{clearTimeout(twT);twT=setTimeout(twA,200)};addEventListener('resize',twD);if(window.MutationObserver){const twM=new MutationObserver(twD);const twS=()=>{const m=document.querySelector('main');if(m)twM.observe(m,{childList:true,subtree:true})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',twS);else twS()}
window.KH={MK,stackBar,dumb,srcs,$,nf,tr,esc,card,rows,svgCols,svgLines,nice,divRows,svgPN};
/* ana menü: dışarı tıklayınca ve Esc ile kapan, aynı anda tek menü */
document.addEventListener('click',e=>{document.querySelectorAll('.mainnav details[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;document.querySelectorAll('.mainnav details[open]').forEach(d=>{d.open=false;d.querySelector('summary').focus()})});
document.querySelectorAll('.mainnav details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('.mainnav details[open]').forEach(o=>{if(o!==d)o.open=false})}));


/* ==========================================================================
   Kamu Hesabı UX v2 — Tema düğmesi, hızlı arama API, yapışkan birim çubuğu
   ========================================================================== */
(()=>{
  const root=document.documentElement;
  const saved=localStorage.getItem('khTheme');
  if(saved==='light'||saved==='dark')root.dataset.theme=saved;

  const isDark=()=>{
    if(root.dataset.theme==='dark')return true;
    if(root.dataset.theme==='light')return false;
    return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
  };

  const sunSvg='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const moonSvg='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const initHeaderTools=()=>{
    const w=document.querySelector('.mast .wrap');
    const sr=document.getElementById('srBtn');
    if(!w||document.getElementById('khThm'))return;
    let box=w.querySelector('.hdr-tools');
    if(!box){box=document.createElement('div');box.className='hdr-tools';w.append(box)}
    if(sr){
      if(!sr.querySelector('kbd')){const k=document.createElement('kbd');k.textContent='Ctrl K';sr.append(k)}
      box.append(sr);
    }
    const bellSvg='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
    const nb=document.createElement('button');
    nb.type='button';nb.id='khNotifBtn';nb.className='notifbtn';
    nb.setAttribute('aria-label','Yeni veri bildirimleri');nb.setAttribute('aria-expanded','false');nb.setAttribute('aria-haspopup','dialog');nb.title='Veri bildirimleri';
    nb.innerHTML=bellSvg+'<i class="notif-dot" id="khNotifDot" hidden></i>';
    box.append(nb);

    const tb=document.createElement('button');
    tb.type='button';tb.id='khThm';tb.className='thmbtn';
    const sync=()=>{const d=isDark();tb.innerHTML=d?sunSvg:moonSvg;tb.setAttribute('aria-label',d?'Açık temaya geç':'Koyu temaya geç');tb.title=d?'Açık tema':'Koyu tema'};
    sync();
    tb.addEventListener('click',()=>{
      const next=isDark()?'light':'dark';
      root.dataset.theme=next;
      try{localStorage.setItem('khTheme',next)}catch(e){}
      sync();
    });
    box.append(tb);
    initNotifications(nb);
  };

  /* Yeni Veri Bildirimleri — data/bildirim.json'dan scripts/build.mjs ile eşitlenir */
  const KH_NOTIF=/*NOTIF*/{"id":"2026-12-22-v10","tarih":"2026-12-22","etiket":"TBMM & HMB Güncellendi","baslik":"7600 s. 2027 Bütçe Kanunu (27,31 tr TL), Kasım Borç Stoku (16,65 tr TL) & TCMB Rezervleri İşlendi","ozet":"21 Aralık'ta TBMM'de kabul edilen 7600 sayılı 2027 Bütçe Kanunu (27,31 tr TL gider, 23,44 tr TL gelir, −3,87 tr TL açık) ve 2025 Kesin Hesap Kanunu, HMB 30 Kasım borç stoku (16,65 tr TL, %50,1 TL / %49,9 döviz, vade 3,99 yıl) ve TCMB 11 Aralık rezervleri (144,30 mr $, swap hariç +3,10 mr $) ile 2027 Para Politikası Metni tüm ilgili sayfalara işlendi.","link":"karne.html","linkMetin":"Güncel Bütçe Karnesi & Borç verilerini incele →","yaklasan":[{"tarih":"2026-12-31","ad":"7600 s. 2027 Bütçe Kanunu Resmî Gazete yayımı & 3.Çeyrek AB Borç Stoku","kurum":"RG / HMB","sayfa":"borclanma.html"},{"tarih":"2027-01-04","ad":"Aralık 2026 TÜFE ve 2026 yıl sonu enflasyonu","kurum":"TÜİK","sayfa":"enflasyon.html"},{"tarih":"2027-01-15","ad":"2026 Tam Yıl Merkezi Yönetim Bütçe Gerçekleşmesi","kurum":"HMB","sayfa":"karne.html"},{"tarih":"2027-01-21","ad":"2027 yılının ilk PPK faiz kararı (2027'de 8 toplantı)","kurum":"TCMB","sayfa":"merkez-bankasi.html"}]}/*NOTIF*/;

  const fmtTrDate=iso=>{const AYS=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];const [y,m,g]=String(iso||'').split('-').map(Number);return g&&m?`${g} ${AYS[m-1]} ${y}`:iso};
  const relDay=iso=>{const now=new Date();const t0=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());const [y,m,g]=String(iso||'').split('-').map(Number);if(!y)return iso;const d=Math.round((Date.UTC(y,m-1,g)-t0)/86400000);if(d===0)return 'Bugün';if(d===1)return 'Yarın';if(d>1&&d<=14)return d+' gün sonra';if(d<0)return 'Yayınlandı';return fmtTrDate(iso)};

  const initNotifications=nb=>{
    if(!KH_NOTIF||!KH_NOTIF.id)return;
    const dot=document.getElementById('khNotifDot');
    let seen='',dismissed='';
    try{seen=localStorage.getItem('khNotifSeen')||'';dismissed=localStorage.getItem('khNotifBarDismissed')||''}catch(e){}
    if(dot&&seen!==KH_NOTIF.id)dot.hidden=false;

    /* Açılır bildirim paneli */
    let pop=document.getElementById('khNotifPop');
    if(!pop){
      pop=document.createElement('div');pop.id='khNotifPop';pop.className='kh-notif-pop';
      pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Yeni veri bildirimleri');pop.hidden=true;
      const _nw=new Date(),_td=_nw.getFullYear()+'-'+String(_nw.getMonth()+1).padStart(2,'0')+'-'+String(_nw.getDate()).padStart(2,'0');
      const upHtml=(KH_NOTIF.yaklasan||[]).filter(u=>!u.tarih||u.tarih>=_td).map(u=>`<li><a href="${esc(u.sayfa)}"><span><b>${esc(u.kurum)}</b> · ${esc(u.ad)}</span><small>${esc(relDay(u.tarih))}</small></a></li>`).join('');
      pop.innerHTML=`<div class="kh-notif-head"><strong>Veri Bildirimleri</strong><button type="button" class="kh-notif-close" aria-label="Kapat">×</button></div>`+
        `<div class="kh-notif-latest"><span class="kh-notif-badge">${esc(KH_NOTIF.etiket||'Yeni Veri')} · ${esc(fmtTrDate(KH_NOTIF.tarih))}</span><div class="kh-nt">${esc(KH_NOTIF.baslik)}</div><p>${esc(KH_NOTIF.ozet)}</p><a href="${esc(KH_NOTIF.link||'degisiklik.html')}">${esc(KH_NOTIF.linkMetin||'Neler değişti? →')}</a></div>`+
        (upHtml?`<div class="kh-notif-sub">Yaklaşan Resmi Veri Takvimi</div><ul class="kh-notif-list">${upHtml}</ul>`:'')+
        `<div class="kh-notif-foot"><a href="takvim.html">Tüm veri takvimi →</a><a href="degisiklik.html">Tüm güncellemeler →</a></div>`;
      document.body.append(pop);
      const closePop=()=>{pop.hidden=true;nb.setAttribute('aria-expanded','false')};
      pop.querySelector('.kh-notif-close').addEventListener('click',closePop);
      document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!nb.contains(e.target))closePop()});
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)closePop()});
      nb.addEventListener('click',()=>{
        const open=pop.hidden;pop.hidden=!open;nb.setAttribute('aria-expanded',String(open));
        if(open){if(dot)dot.hidden=true;try{localStorage.setItem('khNotifSeen',KH_NOTIF.id)}catch(e){}}
      });
    }

    /* Yeni veri gelince bir kez görünen kapatılabilir üst bildirim çubuğu */
    if(dismissed!==KH_NOTIF.id&&!document.getElementById('khNewBar')){
      const anchor=document.querySelector('.sub.band')||document.querySelector('header.mast');
      if(anchor){
        const bar=document.createElement('div');bar.id='khNewBar';bar.className='kh-new-bar';bar.setAttribute('role','status');
        bar.innerHTML=`<div class="kh-new-inner"><span class="kh-new-pill">${esc(KH_NOTIF.etiket||'Yeni Veri')}</span><span class="kh-new-msg"><b>${esc(fmtTrDate(KH_NOTIF.tarih))}:</b> ${esc(KH_NOTIF.baslik)} <a href="${esc(KH_NOTIF.link||'degisiklik.html')}">${esc(KH_NOTIF.linkMetin||'İncele →')}</a></span><button type="button" class="kh-new-x" aria-label="Bildirimi kapat">Kapat ×</button></div>`;
        anchor.after(bar);
        bar.querySelector('.kh-new-x').addEventListener('click',()=>{
          bar.remove();
          if(dot)dot.hidden=true;
          try{localStorage.setItem('khNotifBarDismissed',KH_NOTIF.id);localStorage.setItem('khNotifSeen',KH_NOTIF.id)}catch(e){}
        });
      }
    }
  };

  window.khOpenSearch=(prefill='')=>{
    const sr=document.getElementById('srBtn');
    if(sr)sr.click();
    setTimeout(()=>{
      const q=document.getElementById('srQ');
      if(q&&prefill){q.value=prefill;q.dispatchEvent(new Event('input',{bubbles:true}))}
      if(q)q.focus();
    },40);
  };

  const initUnitBar=()=>{
    if(!cvRegMap.size||document.getElementById('khUnitBar'))return;
    const sub=document.querySelector('.sub.band')||document.querySelector('header.mast');
    if(!sub)return;
    const bar=document.createElement('div');
    bar.id='khUnitBar';bar.className='kh-unit-bar';
    bar.setAttribute('role','region');bar.setAttribute('aria-label','Tüm grafiklerin birim görünümü');
    const modes=Object.keys(CV);
    bar.innerHTML='<div class="kh-unit-inner"><span class="kh-unit-label">Grafik birimi</span><div class="kh-unit-pills" role="group" aria-label="Birim seçimi">'+
      modes.map(m=>`<button type="button" data-m="${m}">${CV[m]}</button>`).join('')+
      '</div><span class="kh-unit-note" id="khUnitNote"></span></div>';
    sub.after(bar);
    document.body.classList.add('has-unit-bar');
    const syncBar=()=>{
      bar.querySelectorAll('button[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===cvMode)));
      const note=document.getElementById('khUnitNote');
      if(note)note.innerHTML=cvMode==='cari'?'Resmi cari TL tutarları':CVN[cvMode]+' · <a href="yontem.html#gorunum">Yöntem</a>';
    };
    bar.addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b)cvSet(b.dataset.m)});
    cvRegMap.set('__unitBar',syncBar);
    syncBar();
  };

  const initProgress=()=>{
    if(document.getElementById('khProg'))return;
    const p=document.createElement('div');p.id='khProg';p.setAttribute('aria-hidden','true');document.body.append(p);
    let topBtn=document.getElementById('khTop');
    if(!topBtn){
      topBtn=document.createElement('button');topBtn.type='button';topBtn.id='khTop';
      topBtn.setAttribute('aria-label','Yukarı çık');topBtn.title='Başa dön';
      topBtn.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>';
      topBtn.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
      document.body.append(topBtn);
    }
    const upd=()=>{const h=document.documentElement.scrollHeight-innerHeight;p.style.width=h>120?Math.min(100,Math.max(0,scrollY/h*100))+'%':'0';topBtn.classList.toggle('on',scrollY>520)};
    addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd,{passive:true});upd();
  };

  /* Grafik ve kavram bilgi kutucukları (i): tıklanınca sade Türkçe tanım */
  const KH_INFO=[
    [/ilans[ıi]z pazarl[ıi]k|21\/b/i,'İlansız pazarlık (21/b)','4734 sayılı Kamu İhale Kanunu\'nun 21/b maddesi uyarınca; doğal afet, salgın, can-mal kaybı tehlikesi, savunma/güvenlik veya öngörülemeyen acil durumlarda ilan yapılmadan, idarenin seçtiği en az üç firmanın davet edilmesiyle yapılan ihale usulüdür.'],
    [/tüm pazarl[ıi]k|pazarl[ıi]k usul/i,'Pazarlık usulü (4734 md. 21)','Açık ihalede teklif çıkmaması (21/a), acil ve öngörülemeyen durumlar (21/b), savunma-güvenlik (21/c), Ar-Ge (21/d), özgün/karmaşık teknik işler (21/e) ve eşik altı alımlar (21/f) gibi özel hallerde uygulanan istisnai ihale yöntemidir.'],
    [/doğrudan temin/i,'Doğrudan temin','Belirli parasal sınırın altındaki veya tek kaynaktan karşılanabilen alımlarda ihale komisyonu kurulmadan ve ilan yapılmadan doğrudan piyasa araştırmasıyla gerçekleştirilen alım yöntemidir.'],
    [/istisna al[ıi]m/i,'İstisna alımlar','4734 sayılı Kamu İhale Kanunu\'nun 3. maddesi veya özel kanunlarla standart ihale kurallarının dışına çıkarılan (KİT, enerji, savunma, TOKİ vb.) kamu alımlarıdır.'],
    [/aç[ıi]k ihale/i,'Açık ihale','Önceden ilan edilerek yeterlilik şartlarını taşıyan bütün isteklilerin teklif verebildiği, rekabetin en yüksek olduğu temel kamu ihalesi usulüdür.'],
    [/cari transfer/i,'Cari transferler','Devletin mal veya hizmet karşılığı olmadan yaptığı karşılıksız ödemelerdir: SGK açık finansmanı, sosyal yardımlar, belediyelere vergi payları, tarım destekleri ve KİT görevlendirme bedelleri bu kalemdedir.'],
    [/sermaye gider/i,'Sermaye giderleri','Yol, hastane, okul, baraj, bina, makine-teçhizat ve yazılım gibi kalıcı kamu yatırımlarına yapılan doğrudan bütçe harcamalarıdır.'],
    [/sermaye transfer/i,'Sermaye transferleri','Devletin yatırım veya sermaye birikimi amacıyla belediyelere, KİT\'lere, TOKİ\'ye veya afet konutu projelerine aktardığı karşılıksız sermaye ödemeleridir.'],
    [/mal ve hizmet al[ıi]m/i,'Mal ve hizmet alımı','Kamu kurumlarının elektrik, doğalgaz, kira, yakıt, ilaç, kırtasiye, temizlik, güvenlik, bakım-onarım ve danışmanlık gibi günlük işletme harcamalarıdır.'],
    [/sgk devlet primi|sosyal güvenlik devlet primi/i,'SGK devlet primi','Devletin kendi çalıştırdığı memur ve işçiler için işveren sıfatıyla Sosyal Güvenlik Kurumu\'na ödediği sigorta ve sağlık primleridir.'],
    [/borç verme/i,'Borç verme','Bütçeden KİT\'lere (sermaye artırımı dahil), belediyelere veya öğrencilere (KYK kredileri) geri ödenmek üzere aktarılan kaynaklardır.'],
    [/yedek ödenek/i,'Yedek ödenek','Yıl içinde ortaya çıkabilecek ek personel, yatırım veya afet ihtiyaçlarını karşılamak için Strateji ve Bütçe Başkanlığı bütçesinde tutulan ve yıl içinde kurumlara dağıtılan ödenektir.'],
    [/tamamlay[ıi]c[ıi] ödenek/i,'Tamamlayıcı ödenek','Yıl içinde bütçe ödeneğini aşan harcamaların, sonradan Kesin Hesap Kanunu ile TBMM onayına sunularak yasal hale getirilmesidir.'],
    [/gizli hizmet/i,'Gizli hizmet gideri','Devletin istihbarat, ulusal güvenlik ve dış politika kapsamındaki harcamaları için ayrılan, kurum ve harcama detayı yayımlanmayan (örtülü ödenek dahil) kalemdir.'],
    [/faiz d[ıi]ş[ıi] denge/i,'Faiz dışı denge','Bütçe gelirlerinden faiz hariç giderler çıkarıldığında kalan tutardır. Artı olması, devletin borç faizleri dışında kendi gelirleriyle giderlerini karşılayabildiğini gösterir.'],
    [/dolays[ıi]z/i,'Dolaysız vergiler','Gelir, kâr ve servet üzerinden doğrudan kişi veya şirketlerden alınan vergilerdir: Gelir vergisi, kurumlar vergisi, motorlu taşıtlar vergisi (MTV) ve veraset vergisi.'],
    [/dolayl[ıi]/i,'Dolaylı vergiler','Mal ve hizmetlerin fiyatına eklenerek tüketim sırasında toplanan vergilerdir: KDV, ÖTV, BSMV, damga vergisi, harçlar ve gümrük vergileri. Gelire bakılmaksızın herkes aynı oranda öder.'],
    [/gelir vergisi/i,'Gelir vergisi','Gerçek kişilerin ücret, ticari kazanç, kira ve menkul sermaye gelirleri üzerinden alınan vergidir. Türkiye\'de büyük bölümü maaşlardan kaynağında (stopajla) kesilir.'],
    [/kurumlar vergisi/i,'Kurumlar vergisi','Anonim, limited ve benzeri sermaye şirketlerinin yıllık safi kazançları üzerinden ödediği vergidir (genel oran %25; banka ve finans kurumlarında %30).'],
    [/ithalde kdv/i,'İthalde KDV','Yurt dışından Türkiye\'ye getirilen mallardan gümrük aşamasında tahsil edilen katma değer vergisidir.'],
    [/yurt içi kdv|dahilde kdv/i,'Yurt içi KDV','Türkiye içinde yapılan mal teslimleri ve hizmet satışlarından tahsil edilen katma değer vergisidir (iadeler düşülmüş net tutar).'],
    [/\bkdv\b/i,'Katma Değer Vergisi (KDV)','Mal ve hizmetlerin üretimden tüketime her aşamasında eklenen, nihai yükü tüketici üzerinde kalan dolaylı vergidir (genel oran %20; indirimli oranlar %1 ve %10).'],
    [/\bötv\b/i,'Özel Tüketim Vergisi (ÖTV)','Akaryakıt, motorlu taşıtlar, tütün, alkollü içecekler ve dayanıklı tüketim malları gibi belirli ürünlerden maktu veya oransal olarak alınan dolaylı vergidir.'],
    [/\bbsmv\b/i,'Banka ve Sigorta Muameleleri Vergisi (BSMV)','Banka kredilerinin faizleri, döviz/finans işlemleri ve sigorta poliçeleri üzerinden alınan dolaylı işlem vergisidir.'],
    [/vergi takozu/i,'Vergi takozu','Bir çalışanın işverene toplam maliyeti içinde gelir vergisi ile işçi ve işveren SGK primlerinin toplam payını gösteren OECD karşılaştırma ölçütüdür.'],
    [/vergi harcamas[ıi]/i,'Vergi harcaması','Devletin belirli sektörleri, yatırımları veya grupları desteklemek amacıyla muafiyet, istisna ve indirim yoluyla almaktan vazgeçtiği vergi tutarıdır.'],
    [/eşel mobil/i,'Eşel mobil sistemi','Uluslararası petrol fiyatı veya kur arttığında pompa fiyatının yükselmesini sınırlamak için akaryakıttaki ÖTV tutarının geçici olarak düşürülmesi uygulamasıdır.'],
    [/\bkkdf\b/i,'Kaynak Kullanımını Destekleme Fonu (KKDF)','Tüketici kredilerinin faizinden (%15) ve vadeli ithalattan kesilen, doğrudan genel bütçeye gelir yazılan vergi benzeri kesintidir.'],
    [/ab tan[ıi]ml[ıi] borç/i,'AB tanımlı genel yönetim borcu','Yalnızca merkezi yönetimi değil, belediyeleri, SGK\'yı ve bütçe dışı fonları da kapsayan; ülkeler arası kıyaslamada kullanılan konsolide brüt kamu borcu ölçütüdür.'],
    [/çevirme oran[ıi]/i,'Borç çevirme oranı','Hazine\'nin vadesi gelen anapara borcuna karşılık piyasadan yeniden ne kadar borçlandığını gösterir. %100\'ün üzeri net yeni borçlanmaya işaret eder.'],
    [/\bkkm\b|kur korumal[ıi]/i,'Kur Korumalı Mevduat (KKM)','TL mevduat getirisinin döviz kuru artışının altında kalması halinde aradaki farkın Hazine veya Merkez Bankası tarafından ödendiği mevduat uygulamasıdır.'],
    [/swap hariç|net rezerv/i,'Swap hariç net rezerv','Merkez Bankası\'nın net döviz ve altın rezervlerinden, yerli/yabancı bankalarla yapılan ödünç döviz takası (swap) yükümlülükleri düşüldükten sonra kalan kendi rezervidir.'],
    [/brüt rezerv/i,'Brüt uluslararası rezervler','Merkez Bankası\'nın kasasındaki toplam döviz ve altın varlıklarıdır; bankaların zorunlu karşılıklarını ve swap emanetlerini de içerir.'],
    [/\bcds\b|risk primi/i,'5 yıllık CDS (Risk primi)','Bir ülkenin dış borcunu ödeyememe riskine karşı yatırımcıların ödediği yıllık sigorta maliyetidir (baz puan cinsinden; 100 baz puan = %1).'],
    [/eurobond/i,'Eurobond','Hazine\'nin uluslararası piyasalarda dolar veya avro cinsinden ihraç ettiği uzun vadeli dış borçlanma tahvilleridir.'],
    [/\bköi\b|kamu-özel işbirliği/i,'Kamu-Özel İşbirliği (KÖİ)','Köprü, otoyol, havalimanı ve şehir hastanesi gibi büyük projelerin özel şirketlerce yapılıp işletildiği; devletin kira, hizmet bedeli veya trafik/yolcu garantisi verdiği modeldir.'],
    [/borç üstlenim/i,'Hazine borç üstlenim taahhüdü','KÖİ projelerinde sözleşmenin erken feshedilmesi durumunda özel şirketin dış kredisini Hazine\'nin üstlenmeyi taahhüt ettiği koşullu yükümlülüktür.'],
    [/\bkit\b|kamu işletme/i,'Kamu İktisadi Teşebbüsü (KİT)','BOTAŞ, EÜAŞ, TCDD, TMO, ÇAYKUR ve Eti Maden gibi sermayesi devlete ait ticari kamu kuruluşlarıdır.'],
    [/görevlendirme bedeli|görev zarar/i,'Görevlendirme bedeli','BOTAŞ, EÜAŞ veya TMO gibi KİT\'ler devlet politikası gereği maliyetinin altında satış yaptığında (ör. sübvansiyonlu elektrik/gaz) oluşan farkın bütçeden karşılanmasıdır.'],
    [/döner sermaye/i,'Döner sermaye','Devlet hastaneleri, üniversiteler ve bazı kamu kurumlarının sundukları hizmetlerden elde ettikleri geliri kendi bütçeleri içinde harcadıkları bütçe dışı işletmelerdir.'],
    [/bütçe d[ıi]ş[ıi] kurum/i,'Bütçe dışı kurumlar','Merkezi yönetim bütçe kanununun dışında kendi gelirleriyle harcama yapan döner sermayeler, fonlar (SSDF, SYDTF, İşsizlik Fonu) ve benzeri kamu birimleridir.'],
    [/\bssdf\b|savunma sanayii destekleme/i,'Savunma Sanayii Destekleme Fonu (SSDF)','Gelir ve kurumlar vergisi payları ile bedelli askerlik gibi gelirlerle beslenen, savunma sanayii projelerini finanse eden bütçe dışı fondur.'],
    [/\bsydtf\b|sosyal yard[ıi]mlaşma/i,'Sosyal Yardımlaşma ve Dayanışmayı Teşvik Fonu (SYDTF)','Vergi payları ve çeşitli kesintilerle finanse edilen, vakıflar aracılığıyla hanelere sosyal yardım dağıtan bütçe dışı fondur.'],
    [/\bkgf\b|kefalet/i,'Hazine Destekli Kefalet Sistemi (KGF / İGE)','Teminat eksiği olan işletmelere bankalardan kredi açılabilmesi için Hazine desteğiyle kefalet sağlanan sistemdir; ödenmeyen krediler tazmin edilir.'],
    [/4\/a|ssk/i,'4/a (SSK)','Özel sektörde veya kamuda hizmet akdiyle ücretli olarak çalışan işçilerin bağlı olduğu sosyal güvenlik statüsüdür.'],
    [/4\/b|bağ-kur/i,'4/b (Bağ-Kur)','Esnaf, serbest meslek sahipleri, şirket ortakları ve tarımda kendi hesabına çalışanların bağlı olduğu sosyal güvenlik statüsüdür.'],
    [/4\/c|emekli sand[ıi]ğ[ıi]/i,'4/c (Emekli Sandığı)','Kamu kurumlarında kadrolu devlet memuru olarak çalışanların bağlı olduğu sosyal güvenlik statüsüdür.'],
    [/aktif sigortal[ıi]|prim ödeyen/i,'Aktif sigortalı','Hâlen çalışarak SGK\'ya düzenli prim ödeyen sigortalı sayısıdır. Aktif/pasif oranı emeklilik sisteminin finansal dengesini gösterir.'],
    [/at[ıi]l işgücü/i,'Atıl işgücü oranı','Dar tanımlı işsizlere ek olarak zamana bağlı eksik istihdam edilenleri ve iş aramayı bırakmış ama çalışmaya hazır potansiyel işgücünü kapsayan geniş işsizlik ölçütüdür.'],
    [/kay[ıi]t d[ıi]ş[ıi]/i,'Kayıt dışı istihdam','Çalıştığı işten dolayı herhangi bir sosyal güvenlik kuruluşuna (SGK) kayıtlı olmayan çalışanların toplam istihdam içindeki payıdır.'],
    [/\bgss\b|genel sağlık/i,'Genel Sağlık Sigortası (GSS)','Tüm vatandaşların sağlık hizmetlerinden yararlanmasını sağlayan kamu sigortasıdır; geliri düşük hanelerin primini devlet öder.'],
    [/\bşartl[ıi] görüş/i,'Sayıştay şartlı görüşü','Denetlenen kamu idaresinin mali tablolarında belirli kalemlerde önemli hata veya eksiklik tespit edildiği, bu istisnalar dışında tabloların doğru olduğu anlamına gelir.'],
    [/olumlu görüş/i,'Sayıştay olumlu görüşü','Denetlenen kamu idaresinin mali tablolarının tüm önemli yönleriyle doğru ve güvenilir bilgi sunduğu anlamına gelir.'],
    [/istinaf/i,'İstinaf (Bölge Adliye Mahkemeleri)','İlk derece mahkemelerinin kararlarının hem hukuka hem vakıalara göre yeniden incelendiği ara üst yargı aşamasıdır.'],
    [/öncü dava/i,'AİHM öncü davası','Benzer ihlallerin kaynağı olan yapısal bir hukuki veya idari soruna işaret eden, çözümü için mevzuat ya da uygulama değişikliği gerektiren AİHM kararıdır.'],
    [/alan bazl[ıi]/i,'Alan bazlı tarım desteği','Çiftçilere ektikleri dekar başına ödenen mazot, gübre, toprak analizi, fındık ve sertifikalı tohum gibi desteklerdir.'],
    [/fark ödemesi/i,'Fark ödemesi (prim desteği)','Üreticiyi desteklemek amacıyla hububat, pamuk, ayçiçeği ve zeytinyağı gibi stratejik ürünlerde üretilen kilogram başına ödenen doğrudan primdir.'],
    [/\bpse\b|üretici destek tahmini/i,'OECD Üretici Destek Tahmini (PSE)','Bütçeden ödenen tarım desteklerine ek olarak gümrük vergileri ve piyasa düzenlemeleriyle çiftçiye sağlanan fiyat desteğini birlikte ölçen uluslararası göstergedir.'],
    [/son kaynak/i,'Son kaynak tedarik tarifesi','Yıllık elektrik tüketimi EPDK\'nın belirlediği sınırı aşan (2027\'de konutlarda 3.000 kWh) abonelerin sübvansiyonsuz piyasa maliyetinden elektrik ödediği tarifedir.'],
    [/d[ıi]şa bağ[ıi]ml[ıi]l[ıi]k/i,'Enerjide dışa bağımlılık','Bir ülkenin tükettiği toplam enerjinin (doğalgaz, petrol, kömür) ne kadarının ithalatla karşılandığını gösteren orandır.'],
    [/cari denge|cari aç[ıi]k/i,'Cari işlemler dengesi','Mal dış ticareti, turizm/hizmet gelirleri ve faiz/kâr transferleri dahil ülkenin dış dünyayla tüm gelir-gider farkıdır.'],
    [/net yutak/i,'Arazi kullanımı ve orman yutağı (LULUCF)','Ormanların ve toprak örtüsünün atmosferden emerek tuttuğu net sera gazı miktarıdır; toplam salımdan düşüldüğünde net salım bulunur.'],
    [/\bgsyh\b|milli gelir/i,'Gayrisafi Yurt İçi Hasıla (GSYH)','Bir ülkenin sınırları içinde bir yılda üretilen tüm mal ve hizmetlerin toplam parasal değeridir; kamu borcu ve harcamasının ekonomi büyüklüğüne oranında temel ölçüttür.'],
    [/\btüfe\b/i,'Tüketici Fiyat Endeksi (TÜFE)','Hanehalklarının tükettiği mal ve hizmet sepetindeki ortalama fiyat değişimini (tüketici enflasyonunu) ölçen TÜİK endeksidir.'],
    [/\bdask\b/i,'Doğal Afet Sigortaları Kurumu (DASK)','Konutlar için zorunlu deprem sigortasını yürüten ve hasar tazminatı ödeyen kamu tüzel kişiliğidir.'],
    [/gerçekleşme/i,'Bütçe gerçekleşmesi','Yıl başında planlanan ödenek veya tahminden farklı olarak, devletin ilgili dönemde fiilen harcadığı veya tahsil ettiği kesin tutardır.'],
    [/bütçe ödeneği|başlang[ıi]ç ödeneği|bütçe hedefi/i,'Başlangıç ödeneği / Bütçe hedefi','TBMM\'de kabul edilen Bütçe Kanunu ile yıl başında harcama yetkisi verilen (veya tahsil edilmesi hedeflenen) tutardır.'],
    [/bütçe teklifi|2027 teklif/i,'Bütçe teklifi','Cumhurbaşkanlığı tarafından Ekim ayında TBMM\'ye sunulan ve henüz kanunlaşma/görüşme sürecindeki gelecek yıl bütçe tasarısıdır.'],
    [/\btvf\b|varl[ıi]k fonu/i,'Türkiye Varlık Fonu (TVF)','Ziraat, Halkbank, VakıfBank, THY, BOTAŞ, TPAO, Türk Telekom ve Turkcell gibi stratejik kamu varlıklarını tek çatı altında yöneten kamu fonudur.'],
    [/yeniden değerleme|\bydo\b/i,'Yeniden Değerleme Oranı (YDO)','Her yıl Ekim ayında açıklanan 12 aylık ortalama üretici enflasyonuna (Yİ-ÜFE) göre belirlenen ve ertesi yılın harç, vergi dilimi, MTV ve trafik cezalarının artış tavanını belirleyen resmî orandır.'],
    [/\bimei\b/i,'IMEI kayıt harcı','Yurt dışından yolcu beraberinde getirilen cep telefonlarının Türkiye\'deki mobil şebekelerde kullanılabilmesi için devlete ödenen tek seferlik kayıt harcıdır.'],
    [/trafik.*ceza|idari para ceza|para ceza/i,'Para cezaları (05.3)','Merkezi yönetim bütçesinde vergi cezaları, trafik/çevre gibi idari para cezaları ve mahkemelerin kestiği adli para cezalarının toplandığı gelir kalemidir.'],
    [/tahakkuk|tahsilat/i,'Tahakkuk ve tahsilat farkı','Tahakkuk, devletin kestiği ve alacağı doğan toplam tutardır; tahsilat ise o yıl kasaya gerçekten giren nakit paradır. Ceza ve vergilerde iki tutar arasında büyük fark olabilir.'],
    [/hazine yard[ıi]m[ıi]|siyasi parti/i,'Siyasi partilere Hazine yardımı','2820 sayılı Kanun gereği son genel seçimde barajı aşan partilere genel bütçe gelirlerinin binde 2\'si oranında her yıl yapılan bütçe ödemesidir (yerel seçim yılında 2 kat, genel seçim yılında 3 kat).'],
    [/\btbmm\b/i,'TBMM bütçesi','Türkiye Büyük Millet Meclisi\'nin milletvekili ödenekleri, personel, yasama faaliyetleri, yerleşke ve idari giderlerini kapsayan genel bütçe ödeneğidir.'],
    [/\bkyk\b|burs.*kredi|lisans burs/i,'KYK burs ve öğrenim kredisi','Gençlik ve Spor Bakanlığı\'nın üniversite öğrencilerine her ay ödediği destektir. Burs karşılıksızdır; öğrenim kredisi ise mezuniyet sonrası geri ödenir (2022\'den beri faizsiz/anapara kadar).'],
    [/beyin göçü/i,'Yükseköğretim beyin göçü','Türkiye\'de lisans diploması aldıktan sonra yurt dışına yerleşen mezunların toplam mezunlara oranını ölçen TÜİK istatistiğidir.'],
    [/örgün öğrenci/i,'Örgün öğretim öğrencisi','Açık öğretim ve uzaktan eğitim hariç, kampüste yüz yüze ön lisans, lisans, yüksek lisans veya doktora eğitimi alan öğrenci sayısıdır.'],
    [/devlet üniversite|üniversiteler/i,'Devlet üniversitesi bütçesi','Özel bütçeli kamu idaresi statüsündeki 129 devlet üniversitesinin Hazine yardımı ve öz gelirlerinden oluşan yıllık harcama yetkisidir; büyük kısmı akademisyen maaşı ve üniversite hastanelerine gider.'],
    [/asgari ücret/i,'Net ve brüt asgari ücret','Bir işçiye yasal olarak ödenebilecek en düşük aylık ücrettir. Brüt ücretten SGK ve işsizlik primi kesilir; 2022\'den beri asgari ücret düzeyine kadar gelir ve damga vergisi alınmaz.'],
    [/en düşük emekli/i,'En düşük emekli aylığı (taban aylık)','Kök aylığı düşük kalan SSK ve Bağ-Kur emeklilerinin eline geçecek tutarın yasal bir tabana tamamlanmasıdır; aradaki fark Hazine tarafından bütçeden karşılanır.'],
    [/memur maaş|personel gider/i,'Personel giderleri','Merkezi yönetim kapsamındaki kadrolu memur, sözleşmeli personel ve kamu işçilerine ödenen maaş, ek ödeme ve tazminatların toplamıdır.'],
    [/faiz gider|faiz ödeme|borç faiz|iç borç faiz/i,'Faiz giderleri','Devletin önceki yıllarda aldığı iç ve dış borçlar için yatırımcılara ve bankalara ödediği faiz tutarıdır. Ana para ödemesi bu rakama dahil değildir; bütçe harcaması sayılmaz.'],
    [/bütçe aç[ıi]ğ[ıi]|bütçe dengesi/i,'Bütçe dengesi (açık / fazla)','Devletin bir yılda topladığı toplam gelirlerden yaptığı toplam harcamalar çıkarıldığında kalan farktır. Harcama gelirden fazlaysa bütçe açığı oluşur ve borçlanmayla kapatılır.'],
    [/borç stoku|iç borç|d[ıi]ş borç/i,'Merkezi yönetim borç stoku','Devletin yurt içi piyasalardan (iç borç) ve uluslararası piyasalardan (dış borç / eurobond) borçlanıp henüz vadesi gelmemiş toplam anapara borcudur.'],
    [/202[56] fiyat[ıi]|reel\s*tl|enflasyondan ar[ıi]nd/i,'Reel değer (2026 fiyatıyla)','Enflasyonun yarattığı şişkinliği temizleyip geçmiş yıllardaki tutarları bugünün (2026) alım gücüyle kıyaslamayı sağlayan hesaptır. 2026 yılı Kasım dahil 12 aylık TÜFE ortalamasıyla hesaplanır; Aralık verisiyle kesinleşir.'],
    [/cari\s*tl|cari fiyat/i,'Cari TL (Nominal değer)','O yılın kendi etiket fiyatlarıyla, enflasyondan arındırılmamış ham TL tutarıdır. Yüksek enflasyon yıllarında tek başına büyüme göstergesi olarak yanıltıcı olabilir.'],
    [/harçlar|pasaport|defter bedeli/i,'Harç ve değerli kağıt bedeli','Devletin sunduğu pasaport, ehliyet, tapu, noter ve yargı gibi resmî işlemlerden aldığı bedeldir. Pasaportta harç ve sabit defter bedeli ayrı toplanır.'],
    [/damga vergisi/i,'Damga vergisi','Sözleşmeler, maaş bordroları, ihale kararları ve resmî kâğıtlar üzerinden binde oranlarla veya maktu olarak alınan dolaylı vergidir.'],
    [/karş[ıi]lama oran[ıi]/i,'Gelirin gideri karşılama oranı','Bir ilde toplanan merkezi yönetim gelirlerinin, o ilde yapılan merkezi yönetim harcamalarına oranıdır. %100 üzeri o ilde harcanandan fazla gelir toplandığını gösterir.'],
    [/merkezi yönetim/i,'Merkezi yönetim bütçesi','Bakanlıklar (genel bütçe), üniversiteler/KGM/DSİ gibi özel bütçeli idareler ve BDDK/EPDK gibi düzenleyici kurumlardan oluşan ana devlet bütçesidir; belediyeler ve KİT\'ler dışındadır.'],
    [/kişi baş[ıi]/i,'Kişi başı tutar','Toplam kamu harcamasının, verginin veya borcun Türkiye nüfusuna (86,1 milyon) bölünmesiyle bulunan ortalama bireysel karşılıktır.'],
    [/ecrimisil/i,'Ecrimisil (Haksız işgal tazminatı)','Devlete ait Hazine arazilerinin veya taşınmazlarının idarenin izni olmadan kullanılması karşılığında Milli Emlak tarafından geriye dönük alınan işgal bedelidir.'],
    [/hazine taş[ıi]nmaz|milli emlak|\b2b\b/i,'Hazine taşınmazı ve 2B arazisi','Mülkiyeti devlete ait arazi, arsa ve binalar Milli Emlak tarafından yönetilir. 2B arazisi, bilim ve fen bakımından orman niteliğini kaybettiği için Hazine adına orman sınırları dışına çıkarılan alanlardır.'],
    [/kiralama gider|taşıt kiralama|bina kiralama/i,'Kamu kiralama giderleri (03.5.5)','Bakanlıkların ve kamu kurumlarının kendi mülkiyetinde olmayan hizmet binaları, taşıtlar ve personel servisleri için bütçeden ödediği kira bedelleridir.'],
    [/faiz fark[ıi]|faiz desteği|esnaf kredisi|tar[ıi]m kredisi/i,'Hazine faiz farkı desteği','Ziraat Bankası ve Halkbank\'ın çiftçi ve esnafa piyasa faizinin altında kredi vermesi sonucu oluşan faiz farkının Hazine bütçesinden ("görevlendirme gideri") bankalara ödenmesidir.'],
    [/\bvdk\b|matrah fark[ıi]|vergi inceleme/i,'Vergi Denetim Kurulu (VDK) ve matrah farkı','Hazine ve Maliye Bakanlığı\'na bağlı vergi müfettişlerinin yürüttüğü denetimlerdir. Matrah farkı, mükellefin eksik beyan ettiği tespit edilen kazanç tutarıdır; bunun üzerinden vergi ve ceza önerilir.'],
    [/tecil|taksitlendir/i,'6183 sayılı Kanun tecili','Vadesi geçmiş vergi veya prim borcunu tek seferde ödeyemeyen mükellefe belirli bir faiz karşılığında (7582 s. Kanunla 72 aya kadar) taksit imkânı tanınmasıdır.'],
    [/devlet hakk[ıi]/i,'Maden Devlet Hakkı','Yer altı kaynakları devlete ait olduğu için maden işletmelerinin her yıl satış tutarları üzerinden maden grubuna göre devlete ödediği kaynak kullanım payıdır.'],
    [/maden ruhsat|\bmapeg\b|\bmta\b/i,'Maden ruhsatı, MAPEG ve MTA','MAPEG maden arama ve işletme ruhsatlarını veren ve denetleyen kurum; MTA ise yer altı kaynaklarını araştıran kamu kuruluşudur.'],
    [/belediye şirket|\bbit\b/i,'Belediye İktisadi Teşebbüsü (BİT)','Belediyelerin sermayesinin tamamına veya çoğunluğuna sahip olduğu ticari şirketlerdir. Belediye işçilerinin yaklaşık %96\'sı (698 bin kişi) bu şirketlerde çalışır.'],
    [/\bilbank\b|iller bankas[ıi]/i,'İller Bankası (İLBANK)','Belediyelere ve il özel idarelerine altyapı (su, kanalizasyon, ulaşım) projeleri için kredi sağlayan ve merkezi bütçeden gelen vergi paylarını dağıtan kamu kalkınma bankasıdır.'],
    [/kalk[ıi]nma yard[ıi]m|\boda\b|\btika\b|\bytb\b/i,'Resmî Kalkınma Yardımı (ODA) ve TİKA','OECD DAC standartlarına göre bir devletin gelişmekte olan ülkelere veya sığınmacılara yaptığı kamu kaynaklı insani ve kalkınma harcamalarının toplamıdır. TİKA bu projeleri koordine eden kamu ajansıdır.'],
    [/kay[ıi]p-kaçak|kay[ıi]p kaçak/i,'Kayıp-kaçak su oranı','Belediyelerin arıtıp içme suyu şebekesine bastığı su ile sayaçlardan geçip faturalandırılan su arasındaki farktır; boru patlakları, eski şebekeler ve kaçak kullanımdan kaynaklanır.'],
    [/\bdsi\b|devlet su işleri|at[ıi]ksu/i,'DSİ ve atıksu arıtma','Devlet Su İşleri (DSİ) Türkiye\'nin baraj, gölet, içme suyu ve tarımsal sulama yatırımlarını yürüten özel bütçeli en büyük yatırım kurumlarından biridir.'],
    [/cepten sağlık|hanehalk[ıi] cebinden|kat[ıi]l[ıi]m pay[ıi]/i,'Cepten sağlık harcaması ve katılım payı','SGK veya özel sigorta dışında vatandaşın muayene katılım payı, özel hastane ilave ücreti, reçete/ilaç farkı ve diş/göz tedavisi için doğrudan kendi cebinden ödediği tutardır.'],
    [/\böiv\b|özel iletişim/i,'Özel İletişim Vergisi (ÖİV)','1999 depremi sonrası getirilip 2004\'te kalıcı hale getirilen; telefon, SMS ve internet faturalarından %10 oranında (yeni hat tesisinde 700 TL maktu) alınan vergidir.'],
    [/evrensel hizmet/i,'Evrensel Hizmet Fonu','5369 sayılı Kanun kapsamında telekomünikasyon şirketlerinin net satış hasılatından %1 kesilerek oluşturulan ve kırsal bölgelere iletişim altyapısı götürmeyi amaçlayan kamu fonudur.'],
    [/\bbtk\b|fiber/i,'BTK ve fiber altyapı','Bilgi Teknolojileri ve İletişim Kurumu (BTK), Türkiye\'de elektronik haberleşme ve internet sektörünü düzenleyen, operatörlerden aldığı paylarla bütçesi oluşan düzenleyici kurumdur.'],
    [/kamulaşt[ıi]rma|proje portföy|tamamlanma süresi/i,'Kamulaştırma ve Yatırım Programı','Devletin yol, baraj, demiryolu veya hastane yapımı için özel mülkiyetteki araziyi bedelini ödeyerek satın almasıdır. SBB Yatırım Programı tüm kamu projelerinin toplam bedelini ve yıllık ödeneklerini gösterir.'],
    [/itfa|borç servisi/i,'Borç servisi ve itfa takvimi','Devletin vadesi gelen tahvil ve krediler için ödediği anapara ve faiz tutarının toplamıdır. Anapara ödemesi yeni borçla çevrilir (bütçe gideri yazılmaz); bütçe açığını yalnızca faiz kısmı büyütür.'],
    [/anapara/i,'Anapara ödemesi (finansman)','Vadesi dolan devlet tahvillerinin borç aslıdır. Devlet muhasebesinde bütçe giderine ve bütçe açığına yazılmaz; Hazine\'nin yeni borçlanma ihtiyacı (finansman) tarafında izlenir.'],
    [/hazine nakit|nakit.*tahakkuk|tahakkuk köprü/i,'Hazine nakit dengesi ve tahakkuk farkı','Hazine nakit dengesi her ayın 7\'sinde kasaya giren-çıkan fiilî parayı, Muhasebat bütçesi ise ayın 15\'inde tahakkuk eden gelir-gideri açıklar. Emanet ve mahsup zamanlaması nedeniyle iki seri arasında aylık 20–50 milyar TL fark oluşabilir.'],
    [/mevsimsellik|yıl sonu s[ıi]çrama/i,'Aralık harcama sıçraması (mevsimsellik)','Yıl bitmeden ödeneklerin kullanılması ve müteahhit hakedişlerinin kapatılması nedeniyle yatırım ve mal-hizmet harcamaları Aralık ayında normal ayların 2–3 katına çıkar.'],
    [/deprem harcama|deprem hariç|çekirdek.*bütçe|tek seferlik şok/i,'Deprem hariç (çekirdek) bütçe dengesi','6 Şubat 2023 depremi ve KKM gibi geçici, tek seferlik şoklar bütçeden arındırıldığında geriye kalan kalıcı mali dengedir. Deprem harcaması 2023\'te GSYH\'nin %3,6\'sıyken 2026–2027\'de %0,7–0,8\'e, 2028\'de %0,2\'ye geriliyor.'],
    [/ihale.*faiz|aofm.*makas|bileşik faiz.*aofm/i,'İhale bileşik faizi vs TCMB AOFM makası','Hazine\'nin iç borçlanma ihalelerinde oluşan yıllık bileşik borçlanma faizi ile Merkez Bankası\'nın bankaları fonladığı ortalama faiz (AOFM) arasındaki farktır. Pozitif makas, piyasanın uzun vadede daha yüksek enflasyon veya risk primi fiyatladığını gösterir.'],
    [/itfa duvar[ıi]|12 ayl[ıi]k itfa/i,'12 aylık borç itfa duvarı','Önümüzdeki 12 ayda vadesi dolacak iç ve dış devlet borçlarının (anapara + faiz) ay bazında dağılımıdır. Ocak–Şubat ve Temmuz gibi yoğun itfa ayları Hazine\'nin ihale arzını ve tahvil faizleri üzerindeki baskıyı artırır.'],
    [/emanet.*avans|nakit.*bütçe.*makas|8 gün önceden/i,'Nakit–Bütçe makası (Emanetler & Avanslar)','Hazine nakit dengesi her ayın 7\'sinde, Muhasebat bütçesi ise ayın 15\'inde açıklanır. Tahakkuk etmiş ama kasadan henüz ödenmemiş harcamalar "emanetler" hesabında biriktiğinde nakit dengesi bütçeden daha iyi görünür; bu fark sonraki aylarda ek nakit çıkışı sinyali verir.'],
    [/kalan vadeye göre|guidotti|greenspan/i,'Kalan vadeli kısa vadeli dış borç & Guidotti–Greenspan','Orijinal vadesi ne olursa olsun önümüzdeki 12 ay içinde ödenmesi gereken tüm dış borç anapara tutarıdır (Eylül 2026: 240,2 mr $). Guidotti–Greenspan kuralı, Merkez Bankası brüt rezervlerinin bu 1 yıllık dış borcu en az %100 karşılamasını sağlıklı eşik kabul eder.'],
    [/rezerv şelale|brüt.*net.*swap/i,'TCMB rezerv şelalesi (Brüt → Net → Swap hariç)','Brüt rezerv kasadaki toplam altın ve dövizdir; bankaların zorunlu karşılıkları ve Hazine dövizleri düşülünce net rezerv, bankalarla yapılan ödünç döviz takasları (swap) düşülünce Merkez Bankası\'nın kendi öz rezervi (swap hariç net rezerv) bulunur.'],
    [/tl mevduat pay[ıi]|dolarizasyon/i,'TL mevduat payı (KKM sonrası)','Bankacılık sistemindeki toplam mevduat içinde Türk lirası hesapların payıdır. KKM\'nin sıfırlanmasıyla birlikte dolarizasyon gerilemiş, TL mevduat payı %61–62 bandına yükselmiştir (TCMB gerçek kişi eşiği %65).'],
    [/örtük.*destek|hane baş[ıi].*destek|sübvansiyon azalt[ıi]m/i,'Hane başı örtük enerji desteği & 2027 simülasyonu','Devletin elektrik ve doğalgazı maliyetinin altında fiyatlamasıyla ortalama bir hanenin aylık faturasından fiilen düşülen tutardır. Sübvansiyonun daraltılması BOTAŞ/EÜAŞ bütçe faturasını azaltırken elektrik ve gazın TÜFE sepetindeki ağırlığı (~%4,1) üzerinden enflasyona ilk tur artış yansıtır.'],
    [/kalibrasyon|sapma karnesi|ağırl[ıi]k kalibratörü/i,'Kalem bazlı sapma karnesi ve ağırlık kalibrasyonu','Resmî bütçe açıklandığında her gider ve vergi kaleminin model tahmininden yüzde kaç saptığını ölçer ve sapmanın yarısını (%50 sönümlemeli ağırlık) otomatik olarak gelecek ayların tahmin katsayılarına aktarır.']
  ];
  const findInfo=txt=>{
    const hits=[],used=new Set();
    for(const [re,t,d] of KH_INFO){if(re.test(txt)&&!used.has(t)){used.add(t);hits.push([t,d]);if(hits.length>=3)break}}
    return hits;
  };
  const infoInit=()=>{
    const root=document.querySelector('main');if(!root||root._khInfo)return;root._khInfo=1;
    const pop=document.createElement('div');pop.id='khInfoPop';pop.className='kh-ipop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Kavram açıklaması');pop.hidden=true;
    document.body.append(pop);
    let cur=null;
    const close=()=>{if(cur){cur.setAttribute('aria-expanded','false');cur=null}pop.hidden=true};
    const openPop=(btn,items)=>{
      if(cur===btn){close();return}
      close();cur=btn;btn.setAttribute('aria-expanded','true');
      pop.innerHTML=items.map(([t,d])=>`<div class="kh-ii"><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')+`<div class="kh-if"><a href="yontem.html#sozluk">Yöntem ve sözlük →</a><button type="button" class="kh-ix" aria-label="Kapat">Kapat</button></div>`;
      pop.querySelector('.kh-ix').addEventListener('click',close);
      pop.hidden=false;
      const r=btn.getBoundingClientRect();
      const pw=Math.min(340,innerWidth-16);
      pop.style.width=pw+'px';
      let x=r.left+scrollX-12;
      if(x+pw>scrollX+innerWidth-8)x=scrollX+innerWidth-8-pw;
      if(x<scrollX+8)x=scrollX+8;
      let y=r.bottom+scrollY+6;
      pop.style.left=x+'px';pop.style.top=y+'px';
    };
    const mkBtn=(items,label)=>{
      const b=document.createElement('button');b.type='button';b.className='kh-ibtn';
      b.textContent='i';b.title=label+' nedir?';
      b.setAttribute('aria-label',label+' hakkında bilgi');b.setAttribute('aria-expanded','false');b.setAttribute('aria-haspopup','dialog');
      b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();openPop(b,items)});
      b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.stopPropagation();e.preventDefault();openPop(b,items)}});
      return b;
    };
    const cleanSrc=el=>{if(!el)return'';return [...el.childNodes].filter(n=>!(n.classList&&(n.classList.contains('dls')||n.classList.contains('kh-ibtn')))).map(n=>n.textContent).join('').replace(/\s+/g,' ').trim()};
    /* 1. Grafik renk açıklamalarındaki (.keys > span) kavramların yanına (i) ekle */
    root.querySelectorAll('.keys > span').forEach(sp=>{
      if(sp.querySelector('.kh-ibtn'))return;
      const txt=sp.textContent.trim();
      if(!txt||txt.length<3||/^(T:|20\d\d|\*)/.test(txt))return;
      const hits=findInfo(txt);
      if(hits.length)sp.append(mkBtn([hits[0]],hits[0][0]));
    });
    /* 2. Özet KPI kartlarındaki (.fg .l) ekonomik terimlerin yanına (i) ekle */
    const attachKpi=()=>{
      root.querySelectorAll('.fg .l').forEach(lbl=>{
        if(lbl.querySelector('.kh-ibtn'))return;
        const hits=findInfo(lbl.textContent);
        if(hits.length)lbl.append(mkBtn([hits[0]],hits[0][0]));
      });
    };
    attachKpi();
    if(window.KH)window.KH.refreshInfo=attachKpi;
    /* 3. Her grafik / tablo başlığına (h3) mutlaka bilgi kutucuğu (i) ekle */
    root.querySelectorAll('main h3').forEach(h3=>{
      if(h3.querySelector('.kh-ibtn')||h3.closest('.route-card,.tool-card,.topic,.ks'))return;
      let next=h3.nextElementSibling,hasVisual=false,legTxt='',srcEl=null;
      for(let step=0;step<5&&next;step++){
        if(next.classList.contains('keys'))legTxt+=' '+next.textContent;
        if(next.matches('.fig,.rows,.tw,.sbar,.dumb,[id^="sb"],[id^="r"],[id^="ch"]')){hasVisual=true}
        if(hasVisual&&next.classList.contains('src')){srcEl=next;break}
        if(/^H[23]$/.test(next.tagName))break;
        next=next.nextElementSibling;
      }
      if(!hasVisual)return;
      const legTitles=new Set(findInfo(legTxt).map(x=>x[0]));
      let hits=findInfo(h3.textContent).filter(x=>!legTitles.has(x[0]));
      if(!hits.length){
        const st=cleanSrc(srcEl);
        if(st&&st.length>12)hits=[['Bu grafik / tablo neyi gösterir?',st.length>260?st.slice(0,257)+'…':st]];
        else hits=findInfo(h3.textContent+' '+legTxt);
      }
      if(hits.length){
        const btn=mkBtn(hits,hits[0][0]);
        h3.append(btn);
        if(h3.id){
          const mo=new MutationObserver(()=>{if(!h3.querySelector('.kh-ibtn'))h3.append(btn)});
          mo.observe(h3,{childList:true});
        }
      }
    });
    document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('.kh-ibtn'))close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){const b=cur;close();if(b)b.focus()}});
    addEventListener('scroll',()=>{if(!pop.hidden)close()},{passive:true});
  };

  /* Evrensel Tam Ekran Büyütme & Yakınlaştırma (Grafik, Tablo, Şema, Harita, Waffle) */
  let zMod=null,zAct=null,zLvl=100;
  const ensureZMod=()=>{
    if(zMod)return zMod;
    zMod=document.createElement('div');zMod.id='khZoomMod';zMod.className='kh-zmod';zMod.hidden=true;
    zMod.setAttribute('role','dialog');zMod.setAttribute('aria-modal','true');zMod.setAttribute('aria-label','Tam ekran görünüm');
    zMod.innerHTML='<div class="kh-zbox"><div class="kh-zhdr"><h3 class="kh-ztit" id="khZTit"></h3><div class="kh-zctl"><button type="button" class="kh-zb" id="khZOut" aria-label="Küçült">−</button><span class="kh-zpct" id="khZPct">%100</span><button type="button" class="kh-zb" id="khZIn" aria-label="Yakınlaştır">+</button><button type="button" class="kh-zb" id="khZFit">Sığdır</button><button type="button" class="kh-zb close" id="khZClose" aria-label="Kapat">✕ Kapat</button></div></div><div class="kh-zleg" id="khZLeg"></div><div class="kh-zbody" id="khZBody"><div class="kh-zstage" id="khZStage"></div></div></div>';
    document.body.append(zMod);
    const applyZ=()=>{
      const st=$('khZStage');if(!st)return;
      $('khZPct').textContent='%'+zLvl;
      st.style.width=zLvl===100?'100%':(zLvl+'%');
      st.style.fontSize=zLvl>100?(zLvl+'%'):'';
      requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
    };
    $('khZIn').addEventListener('click',()=>{zLvl=Math.min(175,zLvl+25);applyZ()});
    $('khZOut').addEventListener('click',()=>{zLvl=Math.max(75,zLvl-25);applyZ()});
    $('khZFit').addEventListener('click',()=>{zLvl=100;applyZ()});
    $('khZClose').addEventListener('click',khZoomClose);
    zMod.addEventListener('click',e=>{if(e.target===zMod)khZoomClose()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&zAct)khZoomClose()});
    return zMod;
  };
  const khZoomClose=()=>{
    if(!zAct)return;
    const {el,ph}=zAct;zAct=null;
    if(ph&&ph.parentNode){ph.parentNode.insertBefore(el,ph);ph.remove()}
    if(zMod)zMod.hidden=true;
    document.body.style.overflow='';
    requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
  };
  const khZoomOpen=(el,titleOverride)=>{
    if(!el)return;
    if(zAct)khZoomClose();
    ensureZMod();
    zLvl=100;
    const tit=titleOverride||csvHead(el)||'Görsel Görünüm';
    $('khZTit').textContent=tit;
    $('khZPct').textContent='%100';
    const legHost=$('khZLeg');legHost.innerHTML='';
    let prev=el.previousElementSibling;
    for(let k=0;k<3&&prev;k++){
      if(prev.classList.contains('keys')){const cl=prev.cloneNode(true);cl.querySelectorAll('.kh-ibtn').forEach(x=>x.remove());legHost.append(cl);break}
      if(/^H[234]$/.test(prev.tagName))break;
      prev=prev.previousElementSibling;
    }
    const ph=document.createElement('div');ph.className='kh-zph';ph.style.height=Math.max(40,el.offsetHeight)+'px';
    el.parentNode.insertBefore(ph,el);
    const st=$('khZStage');st.innerHTML='';st.style.width='100%';st.style.fontSize='';st.append(el);
    zAct={el,ph};
    zMod.hidden=false;
    document.body.style.overflow='hidden';
    requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));const sv=el.querySelector('svg');if(sv&&sv._draw)sv._draw()});
  };
  window.khZoomOpen=khZoomOpen;
  window.khZoomClose=khZoomClose;
  const zoomInit=()=>{
    const root=document.querySelector('main');if(!root)return;
    const attachExtra=(target,title)=>{
      if(!target||target._khZ||target.closest('#khZoomMod'))return;
      const nx=target.nextElementSibling;
      if(nx&&nx.classList.contains('src')&&nx.querySelector('.zbtn')){target._khZ=1;return}
      if(target.parentElement&&target.parentElement.querySelector(':scope > .dls .zbtn, :scope > .src .zbtn')){
        if(target.matches('.fig,.tw,.rows')){target._khZ=1;return}
      }
      target._khZ=1;
      const zb=document.createElement('button');zb.type='button';zb.className='csvdl zbtn';zb.textContent='⤢ Büyüt';zb.title='Tam ekranda büyüt';
      zb.addEventListener('click',()=>khZoomOpen(target,title));
      const dl=document.createElement('span');dl.className='dls';dl.append(zb);
      if(nx&&nx.classList.contains('src'))nx.append(dl);
      else{const q=document.createElement('p');q.className='src';q.append(dl);target.after(q)}
    };
    root.querySelectorAll('.waf').forEach(w=>attachExtra(w,'Bütçe Dağılımı (100 Kare Izgara)'));
    root.querySelectorAll('.sbar').forEach(sb=>attachExtra(sb.parentElement||sb));
    root.querySelectorAll('.dumb').forEach(db=>attachExtra(db));
    root.querySelectorAll('.fig').forEach(f=>{
      const nx=f.nextElementSibling;
      if(!(nx&&nx.classList.contains('src')&&nx.querySelector('.zbtn')))attachExtra(f);
    });
    root.querySelectorAll('svg[id*="map" i],svg[id*="harita" i],.mapwrap').forEach(m=>{
      const host=m.closest('.fig,.mapwrap')||m;
      attachExtra(host,'Türkiye 81 İl Haritası');
    });
  };

  /* 2 Saatlik Otomatik Canlı Veri Hidrasyonu (data/hmb-aylik.json → 64 sayfanın tamamı)
     GitHub Actions yeni HMB Muhasebat / Borç / TÜİK TÜFE / TCMB FX verisini işlediğinde
     elle HTML düzenlemeden tüm sayfaları anında günceller. */
  const initLiveHmbSync=()=>{
    const BAKED_KEY=202611,BAKED_CPI='2026-11',BAKED_BORC='2026 Kasım',BAKED_BORC_YM='2026-11';
    const SIM=/[?&]sim_live=1(?:&|$)/.test(location.search);
    const AY_CASE={OCAK:'Ocak',ŞUBAT:'Şubat',MART:'Mart',NİSAN:'Nisan',MAYIS:'Mayıs',HAZİRAN:'Haziran',TEMMUZ:'Temmuz',AĞUSTOS:'Ağustos',EYLÜL:'Eylül',EKİM:'Ekim',KASIM:'Kasım',ARALIK:'Aralık'};
    const AY_KISA={OCAK:'Oca',ŞUBAT:'Şub',MART:'Mar',NİSAN:'Nis',MAYIS:'May',HAZİRAN:'Haz',TEMMUZ:'Tem',AĞUSTOS:'Ağu',EYLÜL:'Eyl',EKİM:'Eki',KASIM:'Kas',ARALIK:'Ara'};
    const AY_SIRA=['OCAK','ŞUBAT','MART','NİSAN','MAYIS','HAZİRAN','TEMMUZ','AĞUSTOS','EYLÜL','EKİM','KASIM','ARALIK'];
    const normK=s=>String(s||'').toLocaleUpperCase('tr-TR').replace(/[İI]/g,'I').replace(/Ğ/g,'G').replace(/Ü/g,'U').replace(/Ş/g,'S').replace(/Ö/g,'O').replace(/Ç/g,'C').replace(/[^A-Z0-9]+/g,' ').trim();
    const fmtMr=v=>v==null?'–':Math.abs(v)>=1000?nf(v/1000,2)+' tr TL':nf(v,Math.abs(v)<10?2:1)+' mr TL';
    const fmtSgnMr=v=>v==null?'–':(v>=0?'+':'−')+(Math.abs(v)>=1000?nf(Math.abs(v)/1000,2)+' tr TL':nf(Math.abs(v),1)+' mr TL');
    const fmtPct=(a,b)=>a!=null&&b>0?'%'+nf(a/b*100,1):null;
    const fmtYoy=(a,p)=>a!=null&&p>0?(a>=p?'+':'−')+'%'+nf(Math.abs((a/p-1)*100),1):null;

    fetch('data/hmb-aylik.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{
      if(!d||!d.ytd)return;
      window.KH_LIVE=d;
      try{document.dispatchEvent(new CustomEvent('kh:live',{detail:d}))}catch(e){}
      const yrNum=Number(d.year)||0,mCnt=Number(d.months_count)||0;
      const liveKey=yrNum*100+mCnt;
      const budNew=SIM||(liveKey>BAKED_KEY);
      const borcNew=SIM||Boolean(d.borc&&((d.borc.stok_ym&&d.borc.stok_ym>BAKED_BORC_YM)||(d.borc.vade_label&&d.borc.vade_label!==BAKED_BORC)));
      const cpiNew=SIM||Boolean(d.live_macro&&d.live_macro.cpi_period&&d.live_macro.cpi_period>BAKED_CPI);
      const lawNew=Boolean(d.butce_kanunu&&(d.butce_kanunu.rg_hit||d.butce_kanunu.sbb_published));
      if(!budNew&&!borcNew&&!cpiNew&&!lawNew)return;

      const ayUp=String(d.latest_month||'').toLocaleUpperCase('tr-TR');
      const ayAd=AY_CASE[ayUp]||d.latest_month||'Son Ay';
      const ayKisa=AY_KISA[ayUp]||ayAd.slice(0,3);
      const donem=mCnt===12?`${yrNum} Tam Yıl`:mCnt===1?`Ocak ${yrNum}`:`Ocak–${ayAd} ${yrNum}`;
      const donemKisa=mCnt===12?`${yrNum} Tam Yıl`:mCnt===1?`Oca ${yrNum}`:`Oca–${ayKisa} ${yrNum}`;
      const pIso=(d.parsed_at||'').slice(0,10)||'2026-12-15';
      const pTr=fmtTrDate(pIso);
      const y=d.ytd,b=d.bud||{},py=d.prev_ytd||{};
      const lastM=(d.monthly&&d.monthly[d.latest_month])||{};
      const sgkYtd=y.sgk_primi!=null?y.sgk_primi:Math.max(0,+(y.faiz_haric-y.personel-y.mal_hizmet-y.cari_transfer-y.sermaye-y.sermaye_transfer-y.borc_verme).toFixed(2));
      const sgkBud=b.sgk_primi!=null?b.sgk_primi:(b.faiz_haric?Math.max(0,+(b.faiz_haric-b.personel-b.mal_hizmet-b.cari_transfer-b.sermaye-b.sermaye_transfer-b.borc_verme).toFixed(2)):0);

      /* 1. Alt bilgi tarihini tüm 64 sayfada güncelle */
      const ft=document.querySelector('footer');
      if(ft&&/Rakamlar .*? itibarıyla/.test(ft.innerHTML)){
        ft.innerHTML=ft.innerHTML.replace(/Rakamlar .*? itibarıyla/,`Rakamlar ${esc(pTr)} itibarıyla`);
      }

      /* 2. Üst bildirim çubuğu & zil panelini canlı veriye geçir */
      const liveId=`live-${yrNum}-${mCnt}-${(d.borc&&(d.borc.stok_ym||d.borc.vade_label))||''}-${(d.live_macro&&d.live_macro.cpi_period)||''}-${lawNew?'rg':''}`;
      let liveTitle='',liveSum='',liveLink='karne.html',liveLinkTxt=`${ayAd} ${yrNum} Bütçe Karnesi →`;
      if(budNew){
        const mDengeTxt=lastM.denge!=null?`${fmtSgnMr(lastM.denge)} ${lastM.denge>=0?'Fazla':'Açık'}`:fmtSgnMr(y.denge);
        liveTitle=`${ayAd} ${yrNum} Bütçesi (${mDengeTxt}) Otomatik İşlendi — ${donem} Canlı`;
        liveSum=`HMB Muhasebat ${donem} (${mCnt} ay) kesin gerçekleşmeleri otomatik çekildi: gider ${fmtMr(y.gider)}${b.gider?` (${fmtPct(y.gider,b.gider)})`:''}, gelir ${fmtMr(y.gelir)}${b.gelir?` (${fmtPct(y.gelir,b.gelir)})`:''}, vergi ${fmtMr(y.vergi)}${b.vergi?` (${fmtPct(y.vergi,b.vergi)})`:''}, bütçe dengesi ${fmtSgnMr(y.denge)}, faiz dışı denge ${fmtSgnMr(y.faiz_disi_denge)}.`;
      }else if(cpiNew){
        const lm=d.live_macro;
        liveTitle=`TÜİK ${lm.cpi_period} Enflasyonu (%${nf(lm.cpi_yoy,2)} Yıllık) Otomatik Güncellendi`;
        liveSum=`TCMB / TÜİK resmî tüketici enflasyonu (${lm.cpi_period}): yıllık %${nf(lm.cpi_yoy,2)}, aylık %${nf(lm.cpi_mom,2)}. TCMB satış kurları (${lm.fx_date||'güncel'}): USD ${nf(lm.usd_sell,4)} TL, EUR ${nf(lm.eur_sell,4)} TL.`;
        liveLink='enflasyon.html';liveLinkTxt='Enflasyon sayfasına git →';
      }else if(borcNew){
        const vv=d.borc.vade_vals||[];
        const bLbl=d.borc.stok_label||d.borc.vade_label||'Güncel';
        liveTitle=`HMB ${bLbl} Merkezi Yönetim Borç Stoku${d.borc.toplam_bn?' ('+fmtMr(d.borc.toplam_bn)+')':''} Otomatik Güncellendi`;
        liveSum=`HMB Kamu Finansmanı (${bLbl}): ${d.borc.toplam_bn?'toplam stok '+fmtMr(d.borc.toplam_bn)+' (iç '+fmtMr(d.borc.ic_borc_bn)+', dış '+fmtMr(d.borc.dis_borc_bn)+'; %'+nf(d.borc.tl_pct||0,1)+' TL / %'+nf(d.borc.doviz_pct||0,1)+' döviz), ':''}ortalama kalan vade ${nf(vv[2]||0,2)} yıl (iç ${nf(vv[0]||0,2)} / dış ${nf(vv[1]||0,2)}).`;
        liveLink='borclanma.html';liveLinkTxt='Borçlanma sayfasına git →';
      }else if(lawNew){
        const bk=d.butce_kanunu;
        liveTitle=`${bk.target_year||'2027'} Yılı Bütçe Kanunu Resmî Gazete / SBB\'de Yayımlandı`;
        liveSum=`Resmî Gazete ve SBB otomatik takipçisi ${bk.target_year||'2027'} Yılı Merkezi Yönetim Bütçe Kanunu yayımını tespit etti. Kesin (A) ve (B) cetveli kalemleri işleniyor.`;
        liveLink='karne.html';liveLinkTxt='Bütçe Karnesine git →';
      }
      const pop=$('khNotifPop');
      if(pop&&liveTitle){
        const lat=pop.querySelector('.kh-notif-latest');
        if(lat)lat.innerHTML=`<span class="kh-notif-badge">Otomatik Canlı Senkron · ${esc(pTr)}</span><div class="kh-nt">${esc(liveTitle)}</div><p>${esc(liveSum)}</p><a href="${esc(liveLink)}">${esc(liveLinkTxt)}</a>`;
      }
      let seen='',dismissed='';
      try{seen=localStorage.getItem('khNotifSeen')||'';dismissed=localStorage.getItem('khNotifBarDismissed')||''}catch(e){}
      const dot=$('khNotifDot');if(dot&&seen!==liveId)dot.hidden=false;
      if(dismissed!==liveId&&liveTitle){
        let bar=$('khNewBar');
        if(!bar){
          const anchor=document.querySelector('.sub.band')||document.querySelector('header.mast');
          if(anchor){bar=document.createElement('div');bar.id='khNewBar';bar.className='kh-new-bar';bar.setAttribute('role','status');anchor.after(bar)}
        }
        if(bar){
          bar.innerHTML=`<div class="kh-new-inner"><span class="kh-new-pill">Canlı Veri</span><span class="kh-new-msg"><b>${esc(pTr)}:</b> ${esc(liveTitle)} <a href="${esc(liveLink)}">${esc(liveLinkTxt)}</a></span><button type="button" class="kh-new-x" aria-label="Bildirimi kapat">Kapat ×</button></div>`;
          bar.querySelector('.kh-new-x').addEventListener('click',()=>{bar.remove();if(dot)dot.hidden=true;try{localStorage.setItem('khNotifBarDismissed',liveId);localStorage.setItem('khNotifSeen',liveId)}catch(e){}});
        }
      }

      /* Kurum lookup yardımcısı (Türkçe duyarsız + kısa ad eşleştirme) */
      const kIdx={};
      Object.entries(d.kurumlar||{}).forEach(([k,v])=>{kIdx[normK(k)]={name:k,ytd:v[0]/1000,bud:v[1]/1000,ytdMn:v[0],budMn:v[1],scope:v[2]}});
      const findK=q=>{
        const nq=normK(q);
        if(kIdx[nq])return kIdx[nq];
        for(const [k,v] of Object.entries(kIdx)){if(k.includes(nq)||nq.includes(k))return v}
        return null;
      };
      const mkCard=(label,val,sub,cls='')=>({label,val,sub,cls});
      const recCard=(label,obj,opts={})=>{
        if(!obj||obj.ytd==null)return null;
        const parts=[];
        if(obj.bud>0)parts.push(`Ödeneğin ${fmtPct(obj.ytd,obj.bud)}'i`);
        if(obj.last!=null)parts.push(`${ayAd}: ${fmtMr(obj.last)}`);
        if(obj.prev>0)parts.push(`Yıllık ${fmtYoy(obj.ytd,obj.prev)}`);
        return mkCard(label,fmtMr(obj.ytd),parts.join(' · ')||`${donem} kesin`,opts.cls||'');
      };
      const kurumCard=(label,q)=>{
        const k=findK(q);if(!k)return null;
        const parts=[];
        if(k.bud>0)parts.push(`Bütçenin ${fmtPct(k.ytd,k.bud)}'i (${fmtMr(k.bud)})`);
        parts.push(`${donem} gerçekleşme`);
        return mkCard(label,fmtMr(k.ytd),parts.join(' · '));
      };
      const mountLiveBox=(title,cards,footNote,anchorSel)=>{
        const valid=(cards||[]).filter(Boolean);
        if(!valid.length)return;
        const old=$('khLiveBox');if(old)old.remove();
        const sec=document.querySelector(anchorSel||'main > section:first-of-type .wrap');
        if(!sec)return;
        const box=document.createElement('div');
        box.id='khLiveBox';box.className='kh-live-box';
        box.innerHTML=`<div class="kh-live-hd"><div class="kh-live-title"><span class="kh-live-pill">Canlı Resmî Veri</span><span>${esc(title)}</span></div><span class="kh-live-meta">${esc(donem)} (${mCnt} ay) · Güncelleme: ${esc(pTr)}</span></div>`+
          `<div class="kh-live-grid">${valid.map(c=>`<div class="kh-live-card"><div class="kl">${esc(c.label)}</div><div class="kv${c.cls?' '+c.cls:''}">${esc(c.val)}</div>${c.sub?`<div class="kd">${esc(c.sub)}</div>`:''}</div>`).join('')}</div>`+
          `<p class="kh-live-foot"><span>${esc(footNote||'HMB Muhasebat resmî bülteninden otomatik senkronize edildi (2 saatlik kontrol).')}</span><span><a href="karne.html">Aylık Bütçe Karnesi →</a> · <a href="kurum-butce.html">231 Kurum Bütçesi →</a></span></p>`;
        const target=sec.querySelector('#liveStrip')||sec.querySelector('#figs')||sec.querySelector('#kpiCards')||sec.querySelector('.dek')||sec.querySelector('h1');
        if(target&&target.parentNode===sec)target.after(box);
        else sec.prepend(box);
      };

      const page=(location.pathname.split('/').pop()||'index.html').toLowerCase();

      /* 3. SAYFA-ÖZEL TAM HİDRASYON (karne, kurum-butce, universiteler) */
      if(page==='karne.html'&&budNew){
        const kkr=document.querySelector('#ozet .section-kicker');
        if(kkr)kkr.textContent=`AYLIK BÜTÇE KARNESİ · ${ayAd.toUpperCase()} ${yrNum} CANLI BÜLTENİ`;
        const h1=document.querySelector('#ozet h1');
        if(h1)h1.textContent=`${donem} döneminde ${fmtMr(y.gider)} harcandı, ${fmtMr(y.gelir)} toplandı; bütçe dengesi ${fmtSgnMr(y.denge)}`;
        const lm=d.live_macro||{};
        const figs=$('figs');
        if(figs){
          figs.innerHTML=[
            card(`${donem} harcama`,fmtMr(y.gider),`${b.gider?yrNum+' ödeneğinin '+fmtPct(y.gider,b.gider)+"'i · ":''}${ayAd} tek ay ${fmtMr(lastM.gider)}`),
            card(`${donem} gelir`,fmtMr(y.gelir),`Vergi tahsilatı ${fmtMr(y.vergi)}${b.vergi?' ('+fmtPct(y.vergi,b.vergi)+')':''}`),
            card(`${mCnt} aylık bütçe dengesi`,fmtSgnMr(y.denge),`Faiz dışı denge ${fmtSgnMr(y.faiz_disi_denge)}`),
            card(`Faiz ödemesi, ${mCnt} ay`,fmtMr(y.faiz),`${b.faiz?'Ödeneğin '+fmtPct(y.faiz,b.faiz)+"'i · ":''}vergilerin %${nf(y.faiz/y.vergi*100,1)}'i`),
            card(`Yıllık enflasyon (${lm.cpi_period||'TÜFE'})`,lm.cpi_yoy!=null?'%'+nf(lm.cpi_yoy,2):'%30,08',`TÜFE, TÜİK/TCMB · aylık %${nf(lm.cpi_mom||0,2)}`),
            card(`Ortalama borç vadesi (${(d.borc&&d.borc.vade_label)||'HMB'})`,d.borc&&d.borc.vade_vals?nf(d.borc.vade_vals[2],2)+' yıl':'4,01 yıl',d.borc&&d.borc.vade_vals?`İç ${nf(d.borc.vade_vals[0],2)} yıl · Dış ${nf(d.borc.vade_vals[1],2)} yıl`:'HMB Kamu Finansmanı')
          ].join('');
        }
        const mKeys=AY_SIRA.filter(k=>d.monthly&&d.monthly[k]);
        if($('chAy')&&mKeys.length){
          const am=mKeys.map(k=>AY_KISA[k]),av=mKeys.map(k=>d.monthly[k].gider),avgB=b.gider?b.gider/12:1581.6;
          svgCols('chAy',am,[{n:'Harcama',c:'var(--slate)',v:av}],{f:v=>nf(v,1)+' milyar TL',ax:v=>nf(v),ref:{v:avgB,t:`Aylık ödenek ortalaması (${nf(avgB,0)} mr)`,x:'l'},top:i=>i===av.length-1?nf(av[i],0):'',topY:i=>av[i]});
          const ayH2=document.querySelector('#aylik h2');
          if(ayH2)ayH2.textContent=`Aylık harcama ${ayAd}'da ${fmtMr(lastM.gider)} oldu; ${donem} döneminde ödeneğin ${fmtPct(y.gider,b.gider)||'—'} kullanıldı`;
        }
        if($('rKal')&&b.gider){
          const ic=d.ekod&&d.ekod.ic_faiz;
          const kList=[
            ['Borç verme',y.borc_verme,b.borc_verme],
            ic&&ic.bud>0?['İç borç faizi',ic.ytd,ic.bud]:null,
            sgkBud>0?['SGK devlet primi',sgkYtd,sgkBud]:null,
            ['Mal ve hizmet alımı',y.mal_hizmet,b.mal_hizmet],
            ['Faiz giderleri (toplam)',y.faiz,b.faiz],
            ['Personel giderleri',y.personel,b.personel],
            ['Cari transferler',y.cari_transfer,b.cari_transfer],
            ['Sermaye giderleri (yatırım)',y.sermaye,b.sermaye],
            ['Sermaye transferleri',y.sermaye_transfer,b.sermaye_transfer]
          ].filter(x=>x&&x[1]!=null&&x[2]>0).map(x=>[x[0],+(x[1]/x[2]*100).toFixed(1),`${nf(x[1],1)} / ${nf(x[2],1)} mr`]).sort((a,b)=>b[1]-a[1]);
          if(kList.length)rows('rKal',kList,{f:v=>'%'+nf(v,1),c:'var(--teal)',hc:'var(--red)',hl:r=>r[1]>=95,max:Math.max(115,...kList.map(r=>r[1])),sub:r=>r[2]});
        }
        if($('rTax')&&d.gelir_detay){
          const gd=d.gelir_detay;
          const tSpec=[['BSMV',gd.bsmv],['Gelir vergisi',gd.gelir_v],['Kurumlar vergisi',gd.kurumlar_v],['Harçlar',gd.harclar],['Dahilde KDV',gd.dahilde_kdv],['İthalde KDV',gd.ithalde_kdv],['Damga vergisi',gd.damga],['ÖTV',gd.otv_top]];
          const tList=tSpec.filter(x=>x[1]&&x[1].bud>0).map(([nm,o])=>[nm,+(o.ytd/o.bud*100).toFixed(1),`${nf(o.ytd,1)} / ${nf(o.bud,1)} mr`]).sort((a,b)=>b[1]-a[1]);
          if(tList.length)rows('rTax',tList,{f:v=>'%'+nf(v,1),c:'var(--slate)',hc:'var(--red)',hl:r=>r[1]>=100,max:Math.max(115,...tList.map(r=>r[1])),sub:r=>r[2]});
        }
        if($('tInst')&&d.kurumlar){
          const budFb={'Karayolları Genel Müdürlüğü':389.2,'Çalışma ve Sosyal Güvenlik Bakanlığı':447.9,'Diyanet İşleri Başkanlığı':174.4,'Ulaştırma ve Altyapı Bakanlığı':525.3,'Yüksek Öğrenim Kurumları Top.':651.0,'Sağlık Bakanlığı':1474.9,'Emniyet Genel Müdürlüğü':554.5,'Adalet Bakanlığı':389.6,'Milli Eğitim Bakanlığı':1944.0,'Milli Savunma Bakanlığı':822.9,'Hazine ve Maliye Bakanlığı':8890.3,'Afet ve Acil Durum Yönetimi Başkanlığı':373.5};
          const instRows=Object.entries(budFb).map(([kn,fb])=>{
            const f=findK(kn);if(!f)return null;
            const bv=f.bud>0?f.bud:(yrNum===2026?fb:0);
            const disp=kn==='Yüksek Öğrenim Kurumları Top.'?'Üniversiteler (toplam)':kn==='Afet ve Acil Durum Yönetimi Başkanlığı'?'AFAD':kn;
            return [disp,f.ytd,bv];
          }).filter(Boolean).sort((a,b)=>(b[2]?b[1]/b[2]:0)-(a[2]?a[1]/a[2]:0));
          const th=$('tInst').querySelector('thead th:nth-child(2)');
          if(th)th.innerHTML=`${esc(donemKisa)}<br>milyar TL`;
          $('tInst').tBodies[0].innerHTML=instRows.map(r=>{const p=r[2]>0?r[1]/r[2]*100:null;return `<tr><td>${esc(r[0])}</td><td class="num">${nf(r[1],1)}</td><td class="num">${r[2]>0?nf(r[2],1):'–'}</td><td class="num"${p>100?' style="color:var(--red);font-weight:700"':''}>${p!=null?'%'+nf(p,1):'–'}</td></tr>`}).join('');
        }
        if(window.KH&&window.KH.refreshInfo)window.KH.refreshInfo();
        return;
      }

      if(page==='kurum-butce.html'&&budNew){
        const th=$('tOdak')&&$('tOdak').querySelector('thead th:nth-child(6)');
        if(th)th.innerHTML=`${yrNum}<br>${esc(mCnt===12?'Tam Yıl':donemKisa)}`;
        if($('tOdak')){
          $('tOdak').querySelectorAll('tbody tr').forEach(trEl=>{
            const nm=trEl.cells[0]?trEl.cells[0].textContent.trim():'';
            const q=/Yükseköğretim/i.test(nm)?'Yüksek Öğrenim Kurumları Top.':nm;
            const f=findK(q);
            if(f&&trEl.cells[5])trEl.cells[5].textContent=nf(f.ytdMn,f.ytdMn<100?1:0);
          });
        }
        mountLiveBox(`${donem} Kurum Bütçeleri Canlı Özeti (${d.kurumlar_count||231} Kurum)`,[
          mkCard(`Merkezi Yönetim (${donem})`,fmtMr(y.gider),b.gider?`Ödeneğin ${fmtPct(y.gider,b.gider)}'i`:''),
          kurumCard('Hazine ve Maliye Bakanlığı','Hazine ve Maliye Bakanlığı'),
          kurumCard('Milli Eğitim Bakanlığı','Milli Eğitim Bakanlığı'),
          kurumCard('Sağlık Bakanlığı','Sağlık Bakanlığı'),
          kurumCard('Milli Savunma Bakanlığı','Milli Savunma Bakanlığı'),
          kurumCard('Karayolları (KGM)','Karayolları Genel Müdürlüğü')
        ],`Odak kurum tablosundaki (24 kurum) ${donemKisa} sütunu ${d.kurumlar_count||231} kurumluk canlı HMB Muhasebat dosyalarından otomatik güncellendi.`);
        return;
      }

      if(page==='universiteler.html'&&budNew){
        const u=d.universiteler||{};
        const th=$('tUni')&&$('tUni').querySelector('thead th:nth-child(4)');
        if(th)th.innerHTML=`${yrNum}<br>${esc(mCnt===12?'Tam Yıl':donemKisa)}`;
        if($('tUni')){
          $('tUni').querySelectorAll('tbody tr').forEach(trEl=>{
            const nm=trEl.cells[0]?trEl.cells[0].textContent.trim().replace('Üni.','Üniversitesi'):'';
            const f=findK(nm);
            if(f&&trEl.cells[3])trEl.cells[3].textContent=nf(f.ytd,2);
          });
        }
        mountLiveBox(`${donem} Devlet Üniversiteleri Canlı Gerçekleşmesi`,[
          mkCard(`${u.count||128} Devlet Üniversitesi Toplam`,fmtMr(u.total_bn),u.bud_bn?`Ödeneğin ${fmtPct(u.total_bn,u.bud_bn)}'i (${fmtMr(u.bud_bn)})`:''),
          kurumCard('Gençlik ve Spor (KYK dahil)','Gençlik ve Spor Bakanlığı'),
          kurumCard('YÖK','Yükseköğretim Kurulu'),
          u.top15&&u.top15[0]?mkCard('1. '+u.top15[0][0],fmtMr(u.top15[0][1]),`Ödenek: ${fmtMr(u.top15[0][2])}`):null
        ],`Aşağıdaki en büyük 15 üniversite tablosu ${donem} canlı HMB Muhasebat özel bütçe gerçekleşmeleriyle otomatik güncellendi.`);
        return;
      }

      /* 4. TÜM DİĞER 60 SAYFA İÇİN DEKLARATİF SEKTÖR / MAKRO CANLI KART KAYDI */
      const gd=d.gelir_detay||{},ek=d.ekod||{},fk=d.fkod||{},pr=d.program||{},lm=d.live_macro||{};
      const baseSummary=()=>[
        mkCard(`${donem} Harcama`,fmtMr(y.gider),`${b.gider?'Ödeneğin '+fmtPct(y.gider,b.gider)+"'i · ":''}${ayAd}: ${fmtMr(lastM.gider)}`),
        mkCard(`${donem} Gelir`,fmtMr(y.gelir),`Vergi: ${fmtMr(y.vergi)}${b.vergi?' ('+fmtPct(y.vergi,b.vergi)+')':''}`),
        mkCard(`${mCnt} Aylık Bütçe Dengesi`,fmtSgnMr(y.denge),`${ayAd} tek ay: ${fmtSgnMr(lastM.denge)}`,y.denge<0?'neg':'pos'),
        mkCard(`Faiz Ödemesi (${mCnt} ay)`,fmtMr(y.faiz),`Faiz dışı denge: ${fmtSgnMr(y.faiz_disi_denge)}`)
      ];
      const MAP={
        'index.html':()=>({t:`${donem} Merkezi Yönetim Bütçesi Canlı Özeti`,c:[...baseSummary(),mkCard(`TCMB USD / EUR (${lm.fx_date||'Canlı'})`,lm.usd_sell?`${nf(lm.usd_sell,2)} / ${nf(lm.eur_sell,2)} TL`:'–',lm.cpi_yoy!=null?`TÜFE (${lm.cpi_period}): %${nf(lm.cpi_yoy,2)}`:'')]}),
        'vergiler.html':()=>({t:`${donem} Merkezi Yönetim Vergi Tahsilatı`,c:[mkCard('Toplam Vergi',fmtMr(y.vergi),`${b.vergi?'Hedefin '+fmtPct(y.vergi,b.vergi)+"'i · ":''}${ayAd}: ${fmtMr(lastM.vergi)}`),recCard('Gelir Vergisi',gd.gelir_v),recCard('Kurumlar Vergisi',gd.kurumlar_v),recCard('Dahilde KDV',gd.dahilde_kdv),recCard('İthalde KDV',gd.ithalde_kdv),recCard('ÖTV Toplam',gd.otv_top)]}),
        'borclanma.html':()=>({always:borcNew,t:`${(d.borc&&d.borc.stok_label)||donem} Borç Stoku, Döviz Yapısı & Faiz Ödemeleri`,c:[d.borc&&d.borc.toplam_bn?mkCard(`Merkezi Borç Stoku (${d.borc.stok_label})`,fmtMr(d.borc.toplam_bn),`İç ${fmtMr(d.borc.ic_borc_bn)} · Dış ${fmtMr(d.borc.dis_borc_bn)}`):null,d.borc&&d.borc.doviz_pct!=null?mkCard(`Döviz / TL Payı (${d.borc.stok_label})`,`%${nf(d.borc.doviz_pct,1)} Döviz`,`TL %${nf(d.borc.tl_pct,1)} · Sabit %${nf(d.borc.sabit_pct||0,1)} / Değ. %${nf(d.borc.degisken_pct||0,1)}`):null,d.borc&&d.borc.vade_vals?mkCard(`Ortalama Kalan Vade (${d.borc.vade_label})`,nf(d.borc.vade_vals[2],2)+' yıl',`İç borç ${nf(d.borc.vade_vals[0],2)} yıl · Dış borç ${nf(d.borc.vade_vals[1],2)} yıl`):null,mkCard(`Toplam Faiz (${donem})`,fmtMr(y.faiz),`${b.faiz?'Ödeneğin '+fmtPct(y.faiz,b.faiz)+"'i · ":''}${ayAd}: ${fmtMr(lastM.faiz)}`,'neg')]}),
        'butce-uygulama.html':()=>({t:`${donem} Ekonomik Sınıflandırma Gerçekleşmesi`,c:[mkCard('Toplam Gider',fmtMr(y.gider),b.gider?`Ödeneğin ${fmtPct(y.gider,b.gider)}'i`:''),mkCard('Personel + SGK Primi',fmtMr(y.personel+sgkYtd),b.personel?`Personel ${fmtPct(y.personel,b.personel)}`:''),mkCard('Cari Transferler',fmtMr(y.cari_transfer),b.cari_transfer?`Ödeneğin ${fmtPct(y.cari_transfer,b.cari_transfer)}'i`:''),mkCard('Sermaye Gideri (Yatırım)',fmtMr(y.sermaye),b.sermaye?`Ödeneğin ${fmtPct(y.sermaye,b.sermaye)}'i`:''),mkCard('Borç Verme',fmtMr(y.borc_verme),b.borc_verme?`Ödeneğin ${fmtPct(y.borc_verme,b.borc_verme)}'i`:''),recCard('Gizli Hizmet (03.4.50)',ek.gizli_hizmet)]}),
        'butce-tahmini.html':()=>({t:`Resmî ${ayAd} ${yrNum} Muhasebat Gerçekleşmesi (Canlı Doğrulama)`,c:[mkCard(`${ayAd} Toplam Gelir`,fmtMr(lastM.gelir),`${donem} kümülatif: ${fmtMr(y.gelir)}`),mkCard(`${ayAd} Vergi Geliri`,fmtMr(lastM.vergi),`${donem} kümülatif: ${fmtMr(y.vergi)}`),mkCard(`${ayAd} Faiz Dışı Gider`,fmtMr(lastM.faiz_haric),`${donem} kümülatif: ${fmtMr(y.faiz_haric)}`),mkCard(`${ayAd} Faiz Gideri`,fmtMr(lastM.faiz),`${donem} kümülatif: ${fmtMr(y.faiz)}`),mkCard(`${ayAd} Bütçe Dengesi`,fmtSgnMr(lastM.denge),`${donem} kümülatif: ${fmtSgnMr(y.denge)}`,lastM.denge<0?'neg':'pos')]}),
        'egitim.html':()=>({t:`${donem} Eğitim Bütçesi Canlı Gerçekleşmesi`,c:[kurumCard('Milli Eğitim Bakanlığı','Milli Eğitim Bakanlığı'),recCard('Eğitim Hizmetleri (Fonksiyonel)',fk['9']),recCard('İlköğretim & Okul Öncesi',fk['9.1']),recCard('Ortaöğretim',fk['9.2']),recCard('Yükseköğretim',fk['9.4'])]}),
        'saglik.html':()=>({t:`${donem} Sağlık Bütçesi Canlı Gerçekleşmesi`,c:[kurumCard('Sağlık Bakanlığı','Sağlık Bakanlığı'),recCard('Sağlık Hizmetleri (Fonksiyonel)',fk['7']),recCard('Hastane Hizmetleri',fk['7.3']),recCard('Halk Sağlığı',fk['7.4']),recCard('SGK Sağlık Primi Transferi',ek.sgk_saglik_primi)]}),
        'saglik-cepten.html':()=>({t:`${donem} Sağlık & SGK Primi Canlı Özeti`,c:[kurumCard('Sağlık Bakanlığı','Sağlık Bakanlığı'),recCard('Hastane Hizmetleri (Fonksiyonel)',fk['7.3']),recCard('SGK Sağlık Primi (Ödeme Gücü Olmayan)',ek.sgk_saglik_primi),kurumCard('TİTCK (İlaç Kurumu)','Türkiye İlaç ve Tıbbi Cihaz Kurumu')]}),
        'savunma.html':()=>({t:`${donem} Savunma & Güvenlik Canlı Gerçekleşmesi`,c:[kurumCard('Milli Savunma Bakanlığı','Milli Savunma Bakanlığı'),kurumCard('Jandarma Genel Komutanlığı','Jandarma Genel Komutanlığı'),kurumCard('MİT Başkanlığı','Milli İstihbarat Teşkilatı Başkanlığı'),recCard('Savunma Hizmetleri (Fonksiyonel)',fk['2']),recCard('Gizli Hizmet Gideri',ek.gizli_hizmet)]}),
        'adalet.html':()=>({t:`${donem} Adalet & İç Güvenlik Canlı Gerçekleşmesi`,c:[kurumCard('Adalet Bakanlığı','Adalet Bakanlığı'),kurumCard('Emniyet Genel Müdürlüğü','Emniyet Genel Müdürlüğü'),kurumCard('İçişleri Bakanlığı','İçişleri Bakanlığı'),recCard('Kamu Düzeni ve Güvenlik (Fkod 03)',fk['3']),recCard('Hukuk ve Adalet Programı',pr.hukuk_adalet)]}),
        'ulastirma.html':()=>({t:`${donem} Ulaştırma & Altyapı Canlı Gerçekleşmesi`,c:[kurumCard('Ulaştırma ve Altyapı Bakanlığı','Ulaştırma ve Altyapı Bakanlığı'),kurumCard('Karayolları Genel Müdürlüğü','Karayolları Genel Müdürlüğü'),recCard('Karayolu Programı',pr.karayolu),recCard('Demiryolu Programı',pr.demiryolu),recCard('Yol Kamulaştırma',ek.yol_kam)]}),
        'tarim.html':()=>({t:`${donem} Tarım Destekleri Canlı Gerçekleşmesi`,c:[kurumCard('Tarım ve Orman Bakanlığı','Tarım ve Orman Bakanlığı'),recCard('Tarımsal Destekleme Toplam',ek.tarim_destek),recCard('Bitkisel Üretim Desteği',ek.tarim_bitkisel),recCard('Hayvancılık Desteği',ek.tarim_hayvancilik),recCard('Ziraat Faiz Farkı Desteği',ek.ziraat_faiz)]}),
        'ucuz-krediler.html':()=>({t:`${donem} Hazine Faiz Farkı (Ucuz Kredi) Yükü`,c:[recCard('Mali Kurumlar Görevlendirme Toplam',ek.mali_kurum_gorev),recCard('Ziraat Bankası (Tarım Kredisi)',ek.ziraat_faiz),recCard('Halkbank (Esnaf Kredisi)',ek.halkbank_faiz)]}),
        'kamu-bankalari.html':()=>({t:`${donem} Kamu Bankaları Hazine Görevlendirme Akışı`,c:[recCard('Mali Kurumlar Görevlendirme Toplam',ek.mali_kurum_gorev),recCard('Ziraat Bankası Faiz Farkı',ek.ziraat_faiz),recCard('Halkbank Faiz Farkı',ek.halkbank_faiz),kurumCard('BDDK Harcaması','Bankacılık Düzenleme ve Denetleme Kurumu')]}),
        'sosyal-guvenlik.html':()=>({t:`${donem} Bütçeden SGK'ya Aktarılan Kaynak`,c:[mkCard('SGK Toplam Bütçe Transferi',fmtMr(ek.sgk_toplam&&ek.sgk_toplam.ytd),'Görevlendirme + Hazine yardımı (İŞKUR hariç)'),recCard('SGK Görevlendirme Giderleri',ek.sgk_gorev),recCard('SGK Devlet Katkısı',ek.sgk_devlet_katkisi),recCard('SGK Prim Teşvikleri',ek.sgk_prim_tesvik),recCard('Emekli Bayram İkramiyesi',ek.bayram_ikramiyesi)]}),
        'emeklilik.html':()=>({t:`${donem} Emeklilik, SGK & BES Canlı Gerçekleşmesi`,c:[mkCard('SGK Toplam Bütçe Transferi',fmtMr(ek.sgk_toplam&&ek.sgk_toplam.ytd),`${donem} kesin`),recCard('Emekli Bayram İkramiyesi',ek.bayram_ikramiyesi),recCard('SGK Açık Finansmanı',ek.sgk_acik_fin),recCard('BES Devlet Katkısı',ek.bes_devlet_katkisi)]}),
        'sosyal-yardim.html':()=>({t:`${donem} Sosyal Yardım & Koruma Canlı Gerçekleşmesi`,c:[kurumCard('Aile ve Sosyal Hizmetler Bakanlığı','Aile ve Sosyal Hizmetler Bakanlığı'),recCard('Sosyal Koruma (Fkod 10)',fk['10']),recCard('Yoksullukla Mücadele Programı',pr.yoksulluk),recCard('SGK Sağlık Primi (Yeşil Kart/GSS)',ek.sgk_saglik_primi)]}),
        'afet.html':()=>({t:`${donem} Afet & Kentsel Dönüşüm Canlı Gerçekleşmesi`,c:[kurumCard('AFAD','Afet ve Acil Durum Yönetimi Başkanlığı'),kurumCard('Kentsel Dönüşüm Başkanlığı','Kentsel Dönüşüm Başkanlığı'),kurumCard('Çevre, Şehircilik ve İklim Bak.','Çevre, Şehircilik ve İklim Değişikliği Bakanlığı'),recCard('Afet & Şehircilik Programı',pr.afet_sehircilik)]}),
        'konut.html':()=>({t:`${donem} İskân, Kentsel Dönüşüm & Tapu Harcı`,c:[recCard('İskân ve Toplum Refahı (Fkod 06)',fk['6']),recCard('İskân İşleri (Fkod 06.1)',fk['6.1']),kurumCard('Kentsel Dönüşüm Başkanlığı','Kentsel Dönüşüm Başkanlığı'),recCard('Tapu Harcı Tahsilatı',gd.tapu_harci)]}),
        'tasarruf.html':()=>({t:`${donem} Tasarruf Tedbirleri Kapsamındaki Kalemler`,c:[recCard('Temsil ve Tanıtma (03.6)',ek.temsil),recCard('Taşıt Kiralama (Tüm Kodlar)',ek.tasit_kira_tum),recCard('Bina Kiralama',ek.bina_kira),recCard('Personel Servisi Kiralama',ek.servis_kira),recCard('Taşıt Alımları (06.1.40)',ek.tasit_alim),recCard('Yolluklar Toplam (03.3)',ek.yolluk)]}),
        'tasinmazlar.html':()=>({t:`${donem} Hazine Taşınmaz Satışları & Kiralamalar`,c:[recCard('Taşınmaz Satış Geliri',gd.tasinmaz_satis),recCard('2B Arazi Satışı',gd.iki_b_satis),recCard('Ecrimisil Geliri',gd.ecrimisil),recCard('İrtifak Hakkı Geliri',gd.irtifak),recCard('Toplam Kamu Kiralama Gideri',ek.kiralar)]}),
        'ozellestirme.html':()=>({t:`${donem} Özelleştirme & Taşınmaz Gelirleri`,c:[recCard('Özelleştirme Fonu Aktarımı',gd.ozellestirme_fon),recCard('Taşınmaz Satış Geliri',gd.tasinmaz_satis),recCard('2B Arazi Satışı',gd.iki_b_satis),kurumCard('Özelleştirme İdaresi','Özelleştirme İdaresi Başkanlığı')]}),
        'yatirim.html':()=>({t:`${donem} Kamu Yatırımları (Sermaye) Gerçekleşmesi`,c:[mkCard('Sermaye Giderleri (Doğrudan Yatırım)',fmtMr(y.sermaye),`${b.sermaye?'Ödeneğin '+fmtPct(y.sermaye,b.sermaye)+"'i · ":''}${ayAd}: ${fmtMr(lastM.sermaye)}`),mkCard('Sermaye Transferleri',fmtMr(y.sermaye_transfer),b.sermaye_transfer?`Ödeneğin ${fmtPct(y.sermaye_transfer,b.sermaye_transfer)}'i`:''),recCard('Kamulaştırma Toplam',ek.kamulastirma),kurumCard('Karayolları (KGM)','Karayolları Genel Müdürlüğü'),kurumCard('Devlet Su İşleri (DSİ)','Devlet Su İşleri Genel Müdürlüğü')]}),
        'proje-maliyetleri.html':()=>({t:`${donem} Kamulaştırma & Yatırım Akışı`,c:[recCard('Kamulaştırma Toplam (06.4)',ek.kamulastirma),recCard('Yol Kamulaştırması',ek.yol_kam),recCard('Baraj / DSİ Kamulaştırması',ek.baraj_kam),mkCard('Sermaye Giderleri Toplam',fmtMr(y.sermaye),b.sermaye?`Ödeneğin ${fmtPct(y.sermaye,b.sermaye)}'i`:'')]}),
        'su-altyapi.html':()=>({t:`${donem} DSİ & Su Altyapısı Canlı Gerçekleşmesi`,c:[kurumCard('Devlet Su İşleri (DSİ)','Devlet Su İşleri Genel Müdürlüğü'),recCard('Baraj Kamulaştırması',ek.baraj_kam),kurumCard('Orman Genel Müdürlüğü','Orman Genel Müdürlüğü'),kurumCard('Türkiye Su Enstitüsü','Türkiye Su Enstitüsü')]}),
        'kultur.html':()=>({t:`${donem} Kültür, Spor ve Din Canlı Gerçekleşmesi`,c:[kurumCard('Diyanet İşleri Başkanlığı','Diyanet İşleri Başkanlığı'),kurumCard('Gençlik ve Spor Bakanlığı','Gençlik ve Spor Bakanlığı'),kurumCard('Kültür ve Turizm Bakanlığı','Kültür ve Turizm Bakanlığı'),recCard('Din Hizmetleri Programı',pr.din_hizmetleri),recCard('Spor Programı',pr.spor)]}),
        'iklim.html':()=>({t:`${donem} Çevre & İklim Bütçesi Canlı Gerçekleşmesi`,c:[kurumCard('İklim Değişikliği Başkanlığı','İklim Değişikliği Başkanlığı'),recCard('Çevre Koruma (Fkod 05)',fk['5']),recCard('Çevre Koruma Programı',pr.cevre_koruma),kurumCard('Doğa Koruma ve Milli Parklar','Doğa Koruma ve Milli Parklar Genel Müdürlüğü')]}),
        'cezalar.html':()=>({t:`${donem} Para Cezaları & Harç Tahsilatı`,c:[recCard('Trafik Para Cezaları',gd.trafik_cezasi),recCard('Müsadere Gelirleri',gd.musadere),recCard('Harçlar Toplam',gd.harclar),recCard('Tapu Harcı',gd.tapu_harci)]}),
        'dijital-kamu.html':()=>({t:`${donem} ÖİV, BTK & Siber Güvenlik Canlı Verisi`,c:[recCard('Özel İletişim Vergisi (ÖİV)',gd.oiv),kurumCard('BTK Harcaması','Bilgi Teknolojileri ve İletişim Kurumu'),kurumCard('Siber Güvenlik Başkanlığı','Siber Güvenlik Başkanlığı'),kurumCard('RTÜK Harcaması','Radyo ve Televizyon Üst Kurulu')]}),
        'arge.html':()=>({t:`${donem} Ar-Ge, TÜBİTAK & Bilim Harcamaları`,c:[kurumCard('TÜBİTAK','Türkiye Bilimsel ve Teknolojik Araştırma Kurumu'),kurumCard('Sanayi ve Teknoloji Bakanlığı','Sanayi ve Teknoloji Bakanlığı'),recCard('SGK Ar-Ge Prim Teşviki',ek.sgk_arge_tesvik),kurumCard('Türkiye Uzay Ajansı','Türkiye Uzay Ajansı Başkanlığı')]}),
        'dis-ticaret.html':()=>({t:`${donem} Dış Ticaret Vergileri Canlı Tahsilatı`,c:[recCard('İthalde Alınan KDV',gd.ithalde_kdv),recCard('Gümrük Vergileri',gd.gumruk),recCard('Ek Mali Yükümlülük',gd.ek_mali_yuk),kurumCard('Ticaret Bakanlığı','Ticaret Bakanlığı')]}),
        'dis-yardimlar.html':()=>({t:`${donem} Dışişleri, TİKA, YTB & Göç İdaresi`,c:[kurumCard('Dışişleri Bakanlığı','Dışişleri Bakanlığı'),kurumCard('Göç İdaresi Başkanlığı','Göç İdaresi Başkanlığı'),kurumCard('TİKA','Türk İşbirliği ve Koordinasyon Ajansı Başkanlığı'),kurumCard('YTB','Yurtdışı Türkler ve Akraba Topluluklar Başkanlığı')]}),
        'enerji.html':()=>({t:`${donem} Enerji Bütçesi & Akaryakıt ÖTV`,c:[kurumCard('Enerji ve Tabii Kaynaklar Bak.','Enerji ve Tabii Kaynaklar Bakanlığı'),recCard('Petrol ve Doğalgaz ÖTV',gd.otv_petrol),recCard('Kamu Elektrik Gideri',ek.elektrik),kurumCard('EPDK','Enerji Piyasası Düzenleme Kurumu'),kurumCard('TENMAK','Türkiye Enerji, Nükleer ve Maden Araştırma Kurumu')]}),
        'madencilik.html':()=>({t:`${donem} MTA, MAPEG & Enerji Bakanlığı`,c:[kurumCard('MTA','Maden Tetkik ve Arama Genel Müdürlüğü'),kurumCard('MAPEG','Maden ve Petrol İşleri Genel Müdürlüğü'),kurumCard('Enerji ve Tabii Kaynaklar Bak.','Enerji ve Tabii Kaynaklar Bakanlığı')]}),
        'calisanlar.html':()=>({t:`${donem} Kamu Personel & SGK Primi Harcaması`,c:[mkCard(`Personel Giderleri (${donem})`,fmtMr(y.personel),`${b.personel?'Ödeneğin '+fmtPct(y.personel,b.personel)+"'i · ":''}${ayAd}: ${fmtMr(lastM.personel)}`),mkCard(`SGK Devlet Primi (${donem})`,fmtMr(sgkYtd),sgkBud?`Ödeneğin ${fmtPct(sgkYtd,sgkBud)}'i`:''),mkCard('Toplam Personel Payı',`%${nf((y.personel+sgkYtd)/y.gider*100,1)}`,`Merkezi yönetim giderinin %${nf((y.personel+sgkYtd)/y.gider*100,1)}'i`)]}),
        'enflasyon.html':()=>({always:cpiNew,t:`TCMB / TÜİK Canlı Enflasyon & Kur (${lm.cpi_period||donem})`,c:[mkCard(`Yıllık TÜFE (${lm.cpi_period||'Son'})`,lm.cpi_yoy!=null?'%'+nf(lm.cpi_yoy,2):'–',lm.cpi_mom!=null?`Aylık değişim: %${nf(lm.cpi_mom,2)}`:''),mkCard(`TCMB USD Satış (${lm.fx_date||'Canlı'})`,lm.usd_sell?nf(lm.usd_sell,4)+' TL':'–','Resmî TCMB döviz satış'),mkCard(`TCMB EUR Satış (${lm.fx_date||'Canlı'})`,lm.eur_sell?nf(lm.eur_sell,4)+' TL':'–','Resmî TCMB döviz satış'),...baseSummary().slice(0,2)]}),
        'alim-gucu.html':()=>({always:cpiNew,t:`Canlı TÜFE & Kur Göstergeleri (${lm.cpi_period||donem})`,c:[mkCard(`Yıllık TÜFE (${lm.cpi_period||'Son'})`,lm.cpi_yoy!=null?'%'+nf(lm.cpi_yoy,2):'–',lm.cpi_mom!=null?`Aylık: %${nf(lm.cpi_mom,2)}`:''),mkCard(`TCMB USD (${lm.fx_date||'Canlı'})`,lm.usd_sell?nf(lm.usd_sell,4)+' TL':'–','Resmî TCMB satış'),recCard('Harçlar Tahsilatı',gd.harclar),recCard('Gelir Vergisi',gd.gelir_v)]}),
        'merkez-bankasi.html':()=>({always:cpiNew,t:`TCMB Günlük Kur, TÜFE & Bütçe Dengesi (${lm.fx_date||donem})`,c:[mkCard(`TCMB USD Satış (${lm.fx_date||'Canlı'})`,lm.usd_sell?nf(lm.usd_sell,4)+' TL':'–','Resmî TCMB today.xml'),mkCard(`TCMB EUR Satış (${lm.fx_date||'Canlı'})`,lm.eur_sell?nf(lm.eur_sell,4)+' TL':'–','Resmî TCMB today.xml'),mkCard(`Yıllık TÜFE (${lm.cpi_period||'Son'})`,lm.cpi_yoy!=null?'%'+nf(lm.cpi_yoy,2):'–',lm.cpi_mom!=null?`Aylık: %${nf(lm.cpi_mom,2)}`:''),mkCard(`${donem} Bütçe Dengesi`,fmtSgnMr(y.denge),`${ayAd}: ${fmtSgnMr(lastM.denge)}`,y.denge<0?'neg':'pos')]}),
        'vergi-inceleme.html':()=>({t:`${donem} GİB & Vergi Tahsilatı Canlı Özeti`,c:[kurumCard('Gelir İdaresi Başkanlığı','Gelir İdaresi Başkanlığı'),mkCard('Toplam Vergi',fmtMr(y.vergi),b.vergi?`Hedefin ${fmtPct(y.vergi,b.vergi)}'i`:''),recCard('Gelir Vergisi',gd.gelir_v),recCard('Kurumlar Vergisi',gd.kurumlar_v)]}),
        'tesvikler.html':()=>({t:`${donem} Prim & Tarım Teşvikleri Canlı Özeti`,c:[recCard('SGK Prim Teşvikleri',ek.sgk_prim_tesvik),recCard('SGK Ar-Ge Teşviki',ek.sgk_arge_tesvik),recCard('Tarımsal Destekler',ek.tarim_destek),kurumCard('KOSGEB','Küçük ve Orta Ölçekli İşletmeleri Geliştirme ve Destekleme İdaresi Başkanlığı')]}),
        'partiler.html':()=>({t:`${donem} TBMM & Cumhurbaşkanlığı Bütçe Gerçekleşmesi`,c:[kurumCard('TBMM','Türkiye Büyük Millet Meclisi'),kurumCard('Cumhurbaşkanlığı','Cumhurbaşkanlığı'),mkCard('Genel Bütçe Vergi Bazı',fmtMr(y.vergi),'Hazine yardımı kanunen genel bütçe gelirine endeksli')]}),
        'ihale.html':()=>({t:`${donem} Kamu İhale Kurumu & Yatırım Harcaması`,c:[kurumCard('Kamu İhale Kurumu','Kamu İhale Kurumu'),mkCard('Mal ve Hizmet Alımı',fmtMr(y.mal_hizmet),b.mal_hizmet?`Ödeneğin ${fmtPct(y.mal_hizmet,b.mal_hizmet)}'i`:''),mkCard('Sermaye Giderleri',fmtMr(y.sermaye),b.sermaye?`Ödeneğin ${fmtPct(y.sermaye,b.sermaye)}'i`:'')]}),
        'sayistay.html':()=>({t:`${donem} Sayıştay & Merkezi Yönetim Bütçe Özeti`,c:[kurumCard('Sayıştay','Sayıştay'),...baseSummary().slice(0,3)]}),
        'english.html':()=>({t:`Live Official Budget Actuals (${donem})`,c:[mkCard('Total Expenditure',fmtMr(y.gider),b.gider?`${fmtPct(y.gider,b.gider)} of annual budget`:''),mkCard('Total Revenue',fmtMr(y.gelir),`Tax revenue: ${fmtMr(y.vergi)}`),mkCard('Budget Balance',fmtSgnMr(y.denge),`Primary balance: ${fmtSgnMr(y.faiz_disi_denge)}`,y.denge<0?'neg':'pos'),mkCard('Interest Payments',fmtMr(y.faiz),b.faiz?`${fmtPct(y.faiz,b.faiz)} of budget`:'')]})
      };
      const spec=(MAP[page]&&MAP[page]())||(budNew?{t:`${donem} Merkezi Yönetim Bütçesi Canlı Özeti`,c:baseSummary()}:null);
      if(spec&&(budNew||spec.always)){
        mountLiveBox(spec.t,spec.c,page==='english.html'?'Auto-synced every 2 hours from Republic of Türkiye Ministry of Treasury & Finance (HMB Muhasebat) official tables.':undefined);
      }
    }).catch(()=>{});
  };

  const boot=()=>{const ft=document.querySelector('footer');if(ft&&/1[345] Aralık 2026/.test(ft.innerHTML))ft.innerHTML=ft.innerHTML.replace(/1[345] Aralık 2026/,'22 Aralık 2026');
    initHeaderTools();
    initProgress();
    initLiveHmbSync();
    khIdle(()=>{initUnitBar();infoInit();zoomInit()},180);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
