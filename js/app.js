/*! Copyright © 2026 Fartak Control. All rights reserved. */
'use strict';
const TYPES=['TD','ANSI EI','ANSI VI','ANSI I','ANSI STI','ANSI STEI','ANSI LTEI','ANSI LTVI','ANSI LTI','IEC EI','IEC VI','IEC I','IEC LTI'];
const COEFF=[null,[6.407,.025,2],[2.855,.0712,2],[.0086,.0185,.02],[.00172,.0037,.02],[1.281,.005,2],[64.07,.25,2],[28.55,.712,2],[.086,.185,.02],[80,0,2],[13.5,0,1],[.14,0,.02],[120,0,1]];
const f=Math.fround, UINT32=4294967295, TIME_MAX=UINT32/1000, FLOAT_MAX=3.4028234663852886e38;
function tripMs(type,pickup,multiplier,minimum,maximum,adder,definite,current){
 if(!Number.isInteger(type)||type<0||type>=13||!Number.isInteger(pickup)||pickup<1||pickup>65535||!Number.isInteger(current)||current<0||current>65535||[minimum,maximum,adder,definite].some(v=>!Number.isInteger(v)||v<0||v>UINT32)||!Number.isFinite(multiplier)||multiplier<0)return null;
 if(type===0)return definite;if(current<=pickup)return maximum;
 const values=COEFF[type];
 if(values.some(v=>!Number.isFinite(v)||v<0)||values[0]<=0||values[2]<=0)return null;
 const tm=f(multiplier),ratio=f(current/pickup),[a,b,p]=values.map(f),den=f(f(Math.pow(ratio,p))-1);
 const t=type>=9?f(f(1000*f(a*tm))/den):f(f(f(f(a/den)+b)*tm)*1000);
 if(!Number.isFinite(t))return null;
 return Math.min(maximum,Math.max(minimum,(Math.trunc(t)+adder)>>>0));
}
function pyRound(v){const lo=Math.floor(v),d=v-lo;return d===.5?lo+(lo%2):Math.round(v)}
function calculate(e,i){if(!Number.isFinite(i)||i<0||i>65535)return null;return tripMs(TYPES.indexOf(e.type),Math.trunc(e.pickup),e.tm,pyRound(e.tmin*1000),pyRound(e.tmax*1000),pyRound(e.ta*1000),pyRound(e.td*1000),Math.trunc(i))}
const $=id=>document.getElementById(id), colors=['#eb4034','#dfa81b','#0a782d','#0732f2','#eb2fd8','#828182'];
const titles={OC:'Phase Overcurrent (OC)',EF:'Earth Fault Overcurrent (EF)',NPS:'Negative Phase Sequence (NPS)',SEF:'Sensitive Earth Fault (SEF)'};
const names=['Delayed +','Fast Trip +','Highset +','Delayed -','Fast Trip -','Highset -'];
const defaults={test:100,x0:1,x1:6000,y0:.01,y1:120,lx:'log',ly:'log'};
let groups,group='OC',selected=0,settings={...defaults},view=null,base=null,geometry=null,showAll=false;
const pickupDefaults={OC:300,EF:240,NPS:120,SEF:15};
function init(){groups=Object.fromEntries(Object.keys(titles).map(g=>[g,(g==='SEF'?['SEF+','SEF-']:names).map((name,i)=>({name,on:(g==='OC'||g==='EF')&&i===0,type:'TD',resetReference:{},pickup:pickupDefaults[g],tm:1,min:1,maxMode:false,max:5,tmin:0,tmax:120,ta:0,td:g==='SEF'?10:0,reset:.05}))]));settings={...defaults};view=null;base=null;selected=0;group='OC';}
const elems=()=>groups[group],cur=()=>elems()[selected];
const RESET_D=[null,3,1.346,.46,.092,.6,30,13.46,4.6];
function resetRef(e){return {ir:0,clm:1,irm:1,...e.resetReference[e.type],d:RESET_D[TYPES.indexOf(e.type)],r:.998}}
function resetEstimate(e){const q=resetRef(e),mult=group==='OC'&&selected%3!==2?Math.max(q.clm,q.irm):1,imin=e.pickup*e.min*mult;return q.ir<imin&&imin>0?1000*q.d/(1-q.r*q.ir/imin):null}
function updateFormula(){const reset=$('resetEstimate');if(reset){const t=resetEstimate(cur());reset.textContent=t===null?'N/A':`${fmt(t)} ms`}}

const field=(id,label,value,min,max,step,wide=false)=>`<label class="field ${wide?'wide':''}">${label}<input id="${id}" type="number" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${value}" required></label>`;
const selectField=(id,label,value,opts,wide=false)=>`<label class="field ${wide?'wide':''}">${label}<select id="${id}">${opts.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${t}</option>`).join('')}</select></label>`;
function renderTabs(){ $('tabs').innerHTML=Object.keys(titles).map(g=>`<button type="button" class="${g===group?'active':''}" aria-pressed="${g===group}" data-group="${g}">${g}</button>`).join('');$('chartTitle').textContent=titles[group];}
function renderStages(){ $('stages').innerHTML=elems().map((e,i)=>`<div class="stage ${i===selected?'active':''}"><input aria-label="Show ${e.name}" data-on="${i}" type="checkbox" ${e.on?'checked':''}><span class="dot" style="background:${colors[i]}"></span><button type="button" data-stage="${i}" aria-pressed="${i===selected}">${e.name}</button><span class="type">${e.type}</span></div>`).join('');$('toggleAll').textContent=elems().every(e=>e.on)?'Hide all':'Show all'; }
function renderEditor(){
 const e=cur(),td=e.type==='TD',high=group!=='SEF'&&selected%3===2,fast=group!=='SEF'&&selected%3===1,n=TYPES.indexOf(e.type),ansi=n>0&&n<9;
 $('editTitle').textContent=e.name+' settings';let html='';
 if(group!=='SEF'&&!high)html+=selectField('type','TCC type',e.type,TYPES.map(t=>[t,t]),true);
 html+=field('pickup','Pickup (A)',e.pickup,group==='SEF'?1:high?3:10,group==='SEF'?80:high?16000:1280,1,true);
 if(td){html+=field('td','Trip time (ms)',pyRound(e.td*1000),0,high?2000:120000,10,true)}
 else{
  html+=field('tm','Time multiplier (TM)',e.tm,.01,15,.01)+field('min','Min. current multiplier (MIN)',e.min,1,5,.01);
  if(fast){html+=`<label class="check"><input type="checkbox" id="maxMode" ${e.maxMode?'checked':''}> Maximum current mode</label>`;if(e.maxMode)html+=field('max','Max. current multiplier (ImaxM)',e.max,1.1,10,.01,true)}
  html+=field('tmin','Definite minimum (ms)',pyRound(e.tmin*1000),0,10000,10)+field('tmax','Max. trip time (ms)',pyRound(e.tmax*1000),1000,120000,10)+field('ta','Time adder (ms)',pyRound(e.ta*1000),0,2000,10,true);
 }
 if(td||!ansi)html+=field('reset','Fault reset time (ms)',pyRound(e.reset*1000),0,10000,10,true);
 if(!td){
  if(ansi){const q=resetRef(e);html+='<div class="coefficientHead"><b>Disk reset (NOJA reference)</b></div>'+field('refI','Reset current (A)',q.ir,0,65535,'any',true);if(group==='OC'&&!high)html+=field('refCLM','Operational CL multiplier',q.clm,1,20,'any')+field('refIRM','Operational IR multiplier',q.irm,1,20,'any');html+='<div class="formulaBox"><span class="formulaTitle">Calculated reset time</span><strong id="resetEstimate"></strong></div>'}
 }
 $('editor').innerHTML=html;updateFormula();
}
function renderView(){const s=settings;$('test').value=s.test;$('viewFields').innerHTML=field('x0','Min. current (A)',s.x0,1,65534,1)+field('x1','Max. current (A)',s.x1,2,65535,1)+selectField('lx','Current scale',s.lx,[['log','Log10'],['lin','Linear']],true)+field('y0','Min. time (ms)',pyRound(s.y0*1000),1,UINT32-1,1)+field('y1','Max. time (ms)',pyRound(s.y1*1000),2,UINT32,1)+selectField('ly','Time scale',s.ly,[['log','Log10'],['lin','Linear']],true)}
function updateBase(){const s=settings;const b=[s.x0,Math.max(s.x0+1,s.x1),s.y0,Math.max(s.ly==='log'?s.y0*1.001:s.y0+.001,s.y1)];if(!base||b.some((v,i)=>v!==base[i])){base=b;view=b.slice()}}
const tx=(v,log)=>log?Math.log10(v):v,inv=(v,log)=>log?10**v:v,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function range(e){const p=Math.max(1,e.pickup);return [p*(e.type==='TD'?1:Math.max(1,e.min)),e.type!=='TD'&&e.maxMode?p*Math.max(1.1,e.max):Infinity]}
function domainState(e,i){if(!Number.isFinite(i)||i<0||i>65535)return 'Invalid test current';if(e.pickup<=0)return 'Invalid pickup';if(e.type!=='TD'&&e.tmin>e.tmax)return 'Invalid time limits';const [lo,hi]=range(e);if(i<e.pickup)return 'Below pickup';if(i<lo)return 'Below minimum current';if(i>hi)return 'Timer paused (MAX)';return 'Within curve range'}
function operatingTime(e,i){return domainState(e,i)==='Within curve range'?calculate(e,i):null}
function tripLabel(e,i){const state=domainState(e,i),t=operatingTime(e,i);return t!==null?`${t.toLocaleString('en-US')} ms`:state==='Timer paused (MAX)'?'Paused':state.startsWith('Below')?'No trip':'N/A'}
function fmt(v){return Number.isFinite(v)?Number(v.toPrecision(5)).toLocaleString('en-US',{maximumFractionDigits:8}):'—'}
function results(){updateFormula();const e=cur(),i=settings.test,[lo,hi]=range(e);$('trip').textContent=tripLabel(e,i);$('tripState').textContent=domainState(e,i)+(e.on?'':' · Curve hidden');$('comparison').hidden=false;$('multiple').textContent=e.pickup>0?`${fmt(i/e.pickup)} ×`:'—';$('domain').textContent=`${fmt(lo)}–${hi===Infinity?'∞':fmt(hi)} A`;$('results').innerHTML=elems().map((v,j)=>({v,j})).filter(({v,j})=>v.on||j===selected).map(({v,j})=>{const t=operatingTime(v,i);return `<tr><td><span class="dot" style="display:inline-block;background:${colors[j]}"></span> ${v.name}${v.on?'':' (hidden)'}</td><td>${v.type}</td><td>${t===null?'—':t.toLocaleString('en-US')}</td><td>${domainState(v,i)}</td></tr>`}).join('')}
function ticks(low,high,log){if(!log)return Array.from({length:6},(_,i)=>[low+(high-low)*i/5,true,true]);const out=[],span=Math.log10(high)-Math.log10(low);for(let e=Math.floor(Math.log10(low));e<=Math.ceil(Math.log10(high));e++)for(let m=1;m<=9;m++){let v=10**e*m;if(v>=low&&v<=high)out.push([v,m===1,m===1||span<=1.15||(span<=2.1&&[2,5].includes(m))])}return out}
function tickLabel(v){return v>=1000?`${Number((v/1000).toPrecision(4))}k`:String(Number(v.toPrecision(3)))}
const ns='http://www.w3.org/2000/svg';function svg(tag,attr={},content=''){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);if(content)n.textContent=content;return n}
function draw(){updateBase();const plot=$('plot'),W=Math.max(280,plot.clientWidth),H=Math.max(300,plot.clientHeight),L=W<450?53:66,R=W-14,T=15,B=H-50,w=R-L,h=B-T,[x0,x1,y0,y1]=view,lx=settings.lx==='log',ly=settings.ly==='log';const X=v=>L+w*(tx(clamp(v,x0,x1),lx)-tx(x0,lx))/(tx(x1,lx)-tx(x0,lx)),Y=v=>B-h*(tx(clamp(v,y0,y1),ly)-tx(y0,ly))/(tx(y1,ly)-tx(y0,ly));geometry={L,R,T,B,w,h,lx,ly};plot.setAttribute('viewBox',`0 0 ${W} ${H}`);plot.replaceChildren();const add=(tag,attr,text)=>plot.appendChild(svg(tag,attr,text));add('rect',{x:0,y:0,width:W,height:H,fill:'#fff'});add('rect',{x:L,y:T,width:w,height:h,fill:'#f8fbfc'});for(const [v,major,label] of ticks(x0,x1,lx)){const x=X(v);add('line',{x1:x,x2:x,y1:T,y2:B,stroke:major?'#cbd8de':'#e8eef1'});if(label)add('text',{x,y:B+18,'text-anchor':'middle',fill:'#526773','font-size':W<450?10:12},tickLabel(v))}for(const [v,major,label] of ticks(y0,y1,ly)){const y=Y(v);add('line',{x1:L,x2:R,y1:y,y2:y,stroke:major?'#cbd8de':'#e8eef1'});if(label)add('text',{x:L-7,y:y+4,'text-anchor':'end',fill:'#526773','font-size':W<450?10:12},tickLabel(v*1000))}add('rect',{x:L,y:T,width:w,height:h,fill:'none',stroke:'#718792','stroke-width':1.2});add('text',{x:(L+R)/2,y:H-9,'text-anchor':'middle',fill:'#244556','font-size':12},`Current (A) · ${lx?'Log10':'Linear'}`);add('text',{x:15,y:(T+B)/2,'text-anchor':'middle',transform:`rotate(-90 15 ${(T+B)/2})`,fill:'#244556','font-size':12},`Trip time (ms) · ${ly?'Log10':'Linear'}`);const defs=add('defs',{}),clip=svg('clipPath',{id:'clipPlot'});clip.appendChild(svg('rect',{x:L+1,y:T+1,width:w-2,height:h-2}));defs.appendChild(clip);const g=add('g',{'clip-path':'url(#clipPlot)'});elems().forEach((e,j)=>{if(!e.on||e.pickup<=0||(e.type!=='TD'&&e.tmin>e.tmax))return;const [lo,hi]=range(e),start=Math.max(x0,lo),end=Math.min(x1,hi);if(start>=end)return;let d='';for(let n=0;n<360;n++){const i=inv(tx(start,lx)+n/359*(tx(end,lx)-tx(start,lx)),lx),ms=calculate(e,i);if(ms===null)continue;const t=Math.max(ly?y0*1.02:0,Math.min(y1,ms/1000));d+=`${d?'L':'M'}${X(i).toFixed(3)} ${Y(t).toFixed(3)} `}if(d)g.appendChild(svg('path',{d,fill:'none',stroke:colors[j],'stroke-width':2.2,'stroke-linejoin':'round'}))});if(settings.test>=x0&&settings.test<=x1){const x=X(settings.test);g.appendChild(svg('line',{x1:x,x2:x,y1:T,y2:B,stroke:'#087abb','stroke-dasharray':'4 5',opacity:.6}));}if(!elems().some(e=>e.on))add('text',{x:(L+R)/2,y:(T+B)/2,'text-anchor':'middle',fill:'#60717d','font-size':13},'Enable an element to plot its curve');$('legend').innerHTML=elems().map((e,j)=>e.on?`<span><i class="line" style="background:${colors[j]}"></i>${e.name} · ${e.type}</span>`:'').join('');results()}
function refresh(){renderTabs();renderStages();renderEditor();renderView();draw()}
function valid(el){return el.value!==''&&el.checkValidity()&&Number.isFinite(Number(el.value))}
$('tabs').addEventListener('click',ev=>{const g=ev.target.dataset.group;if(g){group=g;selected=0;refresh()}});
$('stages').addEventListener('click',ev=>{if(ev.target.dataset.stage!==undefined){selected=Number(ev.target.dataset.stage);renderStages();renderEditor();draw()}});$('stages').addEventListener('change',ev=>{if(ev.target.dataset.on!==undefined){elems()[Number(ev.target.dataset.on)].on=ev.target.checked;renderStages();draw()}});
$('toggleAll').onclick=()=>{const enable=!elems().every(e=>e.on);elems().forEach(e=>e.on=enable);renderStages();draw()};
$('editor').addEventListener('input',ev=>{
 const el=ev.target,e=cur();if(el.type==='checkbox'){e[el.id]=el.checked;renderEditor()}
 else if(el.tagName==='SELECT'){e[el.id]=el.value;renderEditor();renderStages()}
 else{if(!valid(el)){$('error').textContent='Enter a valid value within the supported range.';$('trip').textContent='N/A';$('tripState').textContent='Invalid setting';return}const v=Number(el.value),r={refI:'ir',refCLM:'clm',refIRM:'irm'};if(el.id in r){e.resetReference[e.type]={...resetRef(e),[r[el.id]]:v}}else e[el.id]=v/(['td','tmin','tmax','ta','reset'].includes(el.id)?1000:1)}
 $('error').textContent='';draw();
});
$('test').addEventListener('input',ev=>{const el=ev.target;if(!valid(el)){$('error').textContent='Enter a valid test current.';$('trip').textContent='N/A';$('tripState').textContent='Invalid test current';return}settings.test=Number(el.value);$('error').textContent='';draw()});
$('viewFields').addEventListener('input',ev=>{const el=ev.target;if(el.tagName==='SELECT'){settings[el.id]=el.value;base=null}else{if(!valid(el)){$('error').textContent='Enter a valid axis or test-point value.';return}settings[el.id]=Number(el.value)/(['y0','y1'].includes(el.id)?1000:1)}$('error').textContent=(settings.x1<=settings.x0||settings.y1<=settings.y0)?'Upper axis bound adjusted to exceed lower bound.':'';draw()});
function zoom(factor,ax=.5,ay=.5,axis=$('zoomAxis').value){if(!view)return;const zoomOne=(i,log,a)=>{let low=tx(view[i],log),high=tx(view[i+1],log),bl=tx(base[i],log),bh=tx(base[i+1],log),span=high-low,newSpan=Math.min(bh-bl,Math.max((bh-bl)*1e-6,span*factor)),newLow=clamp(low+a*(span-newSpan),bl,bh-newSpan);view[i]=inv(newLow,log);view[i+1]=inv(newLow+newSpan,log)};if(axis!=='y')zoomOne(0,settings.lx==='log',ax);if(axis!=='x')zoomOne(2,settings.ly==='log',ay);draw()}
$('zoomIn').onclick=()=>zoom(.75);$('zoomOut').onclick=()=>zoom(1/.75);$('resetZoom').onclick=()=>{view=base.slice();draw()};$('resetAll').onclick=()=>{init();resetPanels();$('error').textContent='';refresh()};
const plot=$('plot');function pointer(ev){const r=plot.getBoundingClientRect(),g=geometry;return [clamp((ev.clientX-r.left-g.L)/g.w,0,1),clamp((g.B-(ev.clientY-r.top))/g.h,0,1)]}
plot.addEventListener('wheel',ev=>{ev.preventDefault();const [x,y]=pointer(ev);zoom(ev.deltaY<0?.8:1.25,x,y,ev.shiftKey&&!ev.ctrlKey?'x':ev.ctrlKey&&!ev.shiftKey?'y':'both')},{passive:false});plot.addEventListener('dblclick',()=>$('resetZoom').click());let pointers=new Map(),lastDistance=null;plot.addEventListener('pointerdown',ev=>{plot.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,ev)});plot.addEventListener('pointermove',ev=>{if(pointers.has(ev.pointerId)){pointers.set(ev.pointerId,ev);if(pointers.size===2){const [a,b]=[...pointers.values()],dist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(lastDistance&&dist>0){const [x,y]=pointer({clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2});zoom(lastDistance/dist,x,y)}lastDistance=dist;return}}const [x,y]=pointer(ev),[x0,x1,y0,y1]=view,lx=geometry.lx,ly=geometry.ly;const I=inv(tx(x0,lx)+x*(tx(x1,lx)-tx(x0,lx)),lx),t=inv(tx(y0,ly)+y*(tx(y1,ly)-tx(y0,ly)),ly),trip=tripLabel(cur(),I);$('cursor').textContent=`Cursor: ${fmt(I)} A · ${fmt(t*1000)} ms | ${cur().name}: ${trip}`});for(const name of ['pointerup','pointercancel','lostpointercapture'])plot.addEventListener(name,ev=>{pointers.delete(ev.pointerId);lastDistance=null});
$('saveSvg').onclick=()=>{const clone=plot.cloneNode(true);clone.setAttribute('width',plot.clientWidth);clone.setAttribute('height',plot.clientHeight);clone.setAttribute('font-family','Segoe UI, Arial, sans-serif');const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`DEVolf-${group}-TCC.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function resetPanels(){document.querySelectorAll(".fold").forEach(panel=>panel.open=true)}
resetPanels();
init();refresh();new ResizeObserver(draw).observe(plot);
