(()=>{
'use strict';
const city=document.querySelector('.city-view');
if(!city||!window.rough||!window.tl9Map||!window.tl9Stack)return;
const {el,Pen,proj,mainPlate,ZONE,TH,C,CAM_ISO}=window.tl9Map;
const {picture,read,orbit,W,CX,T,slope}=window.tl9Stack, S0=46;
const book=read(document.querySelector('#series-list').content);
const series={[book.home]:book};
const homes=[...city.children].map(node=>{
 const href=node.getAttribute('href'),key=node.dataset.icon;
 const zone=node.dataset.zone;
 const blocks=series[href]?.blocks||Array.from({length:Number(node.dataset.height||1)},(_,i)=>({n:i+1,zone:zone||'lock',live:!!href}));
 return {href,key,zone,blocks,title:node.textContent.trim()};
});
const en=document.documentElement.lang.startsWith('en');
function nine(top){
 const icon=top.querySelector('.ic__in');
 icon.replaceChildren();
 el('path',{d:'M117.42 186.20L117.42 186.20Q113.51 186.37 110.11 183.99Q106.71 181.61 106.88 178.55L106.88 178.55Q105.52 171.24 108.07 152.12Q110.62 132.99 110.45 128.57L110.45 128.57L110.79 117.18Q101.44 127.38 95.32 130.95L95.32 130.95Q95.15 131.12 91.41 133.33Q87.67 135.54 86.73 136.05Q85.80 136.56 82.48 138.34Q79.17 140.13 77.47 140.64Q75.77 141.15 73.05 142.09Q70.33 143.02 68.03 143.19Q65.74 143.36 63.70 143.19L63.70 143.19Q53.50 142.34 48.91 138.52Q44.32 134.69 41.26 127.21L41.26 127.21Q38.37 121.77 39.30 111.91Q40.24 102.05 45.85 97.46L45.85 97.46Q53.50 86.75 65.31 79.02Q77.13 71.28 89.88 68.39L89.88 68.39Q96.34 67.37 105.27 68.31Q114.19 69.24 118.95 73.83L118.95 73.83L122.18 77.06Q123.71 79.27 124.14 81.56Q124.56 83.86 124.48 87.26Q124.39 90.66 124.39 92.02L124.39 92.02Q124.39 93.04 126.60 98.48L126.60 98.48L126.60 122.11Q126.60 122.45 126.00 124.92Q125.41 127.38 125.41 127.55L125.41 127.55Q125.24 134.18 123.28 155.18Q121.33 176.17 121.16 182.46L121.16 182.46Q120.82 182.80 120.39 183.74Q119.97 184.67 119.55 185.27Q119.12 185.86 118.53 186.20Q117.93 186.54 117.42 186.20ZM81.38 122.79L81.38 122.79Q83.42 121.60 91.33 116.08Q99.23 110.55 101.27 108.34L101.27 108.34Q103.99 105.11 105.35 101.37Q106.71 97.63 106.88 95.08Q107.05 92.53 107.22 86.75L107.22 86.75Q106.03 85.05 104.08 84.29Q102.12 83.52 100.50 83.44Q98.89 83.35 96.08 83.44Q93.28 83.52 92.09 83.52L92.09 83.52Q68.46 90.49 59.79 103.92L59.79 103.92Q59.62 104.26 59.11 105.11L59.11 105.11Q52.99 115.65 56.22 119.90L56.22 119.90Q59.62 134.86 81.38 122.79Z',fill:'var(--cd)','fill-rule':'evenodd',transform:'rotate(45) scale(.193 .25) translate(-82.5 -127)'},icon);
}
function stack(parent,h,x,y,k){
 const host=el('g',{class:'tl9-floors','data-state':'closed','aria-hidden':'true'},parent);
 const roof={n:0,zone:h.zone||{nine:'os',radar:'app',pulse:'deploy',next:'lock'}[h.key],live:!!h.href,icon:{radar:9,pulse:6}[h.key]};
 const fig=picture(host,[roof,...h.blocks],h.blocks,-1,{zones:{}},{W,CX,step:T,zgap:0,topgap:0,overview:true});
 host.setAttribute('transform','translate('+x+' '+y+') scale('+k+') translate('+(-CX)+' '+(6-fig.HF)+')');
 // The folded bookmark already contains the plates, shading, lock and icons.
 // Give the building a single link, hide its internal labels and request trail.
 for(const {a} of fig.els.slice().reverse())host.append(a);
 fig.svg.remove();
 for(const {a} of fig.els){
   const zone=[...a.classList].find(name=>name.startsWith('z-')).slice(2);
   a.style.setProperty('--facet','url(#city-side-'+zone+')');
 }
 const top=fig.els[0].a;
 top.classList.add('roof');
 if(h.key==='nine')nine(top);
 if(h.zone){
   const icon=top.querySelector('.ic__in');
   icon.replaceChildren();
   const marks={
    home:'M-12 0 L0 -11 L12 0 M-9 -2 V10 H-3 V3 H3 V10 H9 V-2',
    dash:'M-12 9 V-10 H12 V9 Z M-9 4 L-4 -1 L0 2 L7 -5 M-4 12 H4 M0 9 V12',
    about:'M-5 -6 A5 5 0 1 1 5 -6 A5 5 0 1 1 -5 -6 M-10 10 Q-10 2 0 2 Q10 2 10 10 Z'
   };
   el('path',{d:marks[h.key],stroke:'var(--cd)','stroke-width':1.7,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'},icon);
 }
 host.style.setProperty('--count',h.blocks.length);
}
// One light for the whole map. It comes from the left: the right faces are darker, a shadow lies on the platform
// to the right of the building and starts at its base. A higher building throws a longer one.
const SUN=[.8,-1.2];
function pad(P,u0,v0,u1,v1,r,d=0){
 const pts=[];
 for(const [u,v,from] of [[u1-r,v0+r,-90],[u1-r,v1-r,0],[u0+r,v1-r,90],[u0+r,v0+r,180]])
  for(let i=0;i<=6;i++){
   const t=(from+i*15)*Math.PI/180,away=SUN[0]*Math.cos(t)+SUN[1]*Math.sin(t)>1e-6?d:0;
   pts.push(P(u+r*Math.cos(t)+SUN[0]*away,v+r*Math.sin(t)+SUN[1]*away,0));
  }
 return pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
}
function shadow(parent,P,[u,v],unit,floors){
 const side=2*S0*unit, r=6*unit, g=el('g',{class:'cast','clip-path':'url(#city-ground)'},parent);
 el('polygon',{points:pad(P,u-side,v-side,u,v,r,floors*T*unit*.22+.7),fill:'url(#city-cast)'},g);
 el('polygon',{points:pad(P,u-side,v-side,u+.3,v+.3,r),class:'contact'},g);
 return g;
}
let current;
function layout(){
 const widthPx=city.getBoundingClientRect().width;
 if(!widthPx)return;
 const phone=widthPx<680;
 const fontSize=phone?Math.max(15,Math.ceil(12*408/widthPx)):20;
 if(fontSize===current)return;
 collapse();current=fontSize;
 const width=phone?408:1060, x=width/2,y=phone?141:359;
 const k=(x-(phone?4:14))/(100*C);
 // At 45 degrees azimuth the projected edge slope is sin(elevation).
 const cam={a:CAM_ISO.a,e:Math.asin(slope)};
 const P=proj(k,x,y-proj(k,0,0,cam)(50,50)[1],cam);
 const svg=el('svg',{viewBox:'0 '+(phone?-29:-12)+' '+width+' '+Math.ceil(P(100,100,-TH)[1]+(phone?46:20)),role:'group','aria-label':en?'Blog map':'Карта блога'},null);
 const pen=Pen(svg);
 mainPlate(svg,pen,P,{u0:0,v0:0,u1:100,v1:100,h0:-TH,h1:0},ZONE.infra,{
   cls:'city-platform',side:'url(#city-side-platform)',top:'var(--city-platform-top)',
   hatch:'var(--city-platform-hatch)',stroke:'var(--city-platform-edge)'
 });
 // The same side colour as the navigation. Shade just the face away from the light.
 const defs=el('defs',{class:'tl9-floors'},svg);
 const zones=new Set(['lock','os','app','deploy',...homes.flatMap(h=>[h.zone,...h.blocks.map(b=>b.zone)]).filter(Boolean)]);
 for(const z of zones){
   const grad=el('linearGradient',{id:'city-side-'+z,class:'z-'+z},defs);
   el('stop',{offset:'49%','stop-color':'var(--side)'},grad);
   el('stop',{offset:'51%','stop-color':'color-mix(in srgb,var(--side) 80%,#152232)'},grad);
 }
 const rear=16, side=phone?75:77;
 // A dot on the facade, a bend and the outer end of the label rule.
 const notes=phone?{
   next:[183,31,147,-5,7], nine:[101,79,123,40,7], radar:[308,71,283,40,401],
   home:[196,113,184,137,117], dash:[123,166,95,216,7],about:[285,166,313,216,401],
   pulse:[218,195,268,246,322]
 }:{
   next:[481,68,431,26,252], nine:[159,204,120,106,16],radar:[901,182,940,106,1044],
   home:[500,285,449,325,351],dash:[315,427,217,525,60],about:[745,427,843,525,1000],
   pulse:[566,504,652,589,732]
 };
 const ground=el('linearGradient',{id:'city-side-platform',class:'city-platform'},defs);
 el('stop',{offset:'50%','stop-color':'var(--city-platform-side)'},ground);
 el('stop',{offset:'50%','stop-color':'var(--city-platform-shade)'},ground);
 const cast=el('linearGradient',{id:'city-cast'},defs);
 el('stop',{offset:'45%',class:'cast-near'},cast);
 el('stop',{offset:'100%',class:'cast-far'},cast);
 el('polygon',{points:pad(P,0,0,100,100,6)},el('clipPath',{id:'city-ground'},defs));
 // Grid positions on the same board. All routes follow its two axes.
 const front=88, hub=38, low=phone?86:88;
 const coords={next:[rear,rear],nine:[rear,side],radar:[side,rear],pulse:[front,front],
   home:[hub,hub],dash:[low-36,low],about:[low,low-36]};
 const route=(from,to,ink,dashed=false)=>{
  dashed ||= homes.some(h=>!h.href&&(h.key===from||h.key===to));
  const [u,v]=coords[from], [a,b]=coords[to];
  const points=[[u,v]];
  if(u!==a&&v!==b)points.push(from==='home'||to==='home'||to==='about'?[u,b]:[a,v]);
  points.push([a,b]);
  const pts=points.map(([i,j])=>P(i-5,j-5,0));
  ink='color-mix(in srgb,'+ink+' 80%,var(--md-default-fg-color))';
  pen.line(svg,pts,{stroke:ink,sw:phone?1.55:2.1,dash:dashed?[6,6]:undefined});
  if(!dashed)el('polyline',{points:pts.join(' '),fill:'none',stroke:ink,class:'packet','stroke-width':phone?3.5:5,'stroke-linecap':'round','stroke-dasharray':'2 178'},svg);
 };
 route('nine','next','#81878d',true);route('next','radar','#81878d',true);
 route('nine','home','#337695');route('home','radar','#227964');
 route('nine','dash','#1a6097');route('dash','pulse','#675297');
 route('pulse','about','#af651d');route('about','radar','#217552');
 const shade=el('g',{},svg);
 for(const h of homes.slice().sort((a,b)=>P(...coords[a.key])[1]-P(...coords[b.key])[1])){
   const [px,py]=P(...coords[h.key]);
   const link=el(h.href?'a':'g',{href:h.href,class:'sky'+(h.zone?' small':''),'data-icon':h.key,'aria-label':h.title?h.title+(h.href?'':en?', closed':', пока закрыто'):en?'Closed for now':'Пока закрыто','aria-disabled':h.href?null:'true',role:h.href?null:'img'},svg);
   const size=h.zone ? (phone ? .23 : .65) : (phone ? .32 : .88);
   if(h.href){
     // The empty space between plates and their names is part of the link.
     const reach=phone?54:108;
     el('rect',{x:px-reach/2,y:py-reach*.7,width:reach,height:reach,fill:'transparent'},link);
   }
   link.cast=shadow(shade,P,coords[h.key],size/k,h.blocks.length+1);
   stack(link,h,px,py,size);
   if(series[h.href])connect(link,h);
   if(!h.title)continue;
   const [ax,ay,bx,by,end]=notes[h.key],right=end>bx;
   const callout=el('g',{class:'callout'},link);
   const name=el('text',{class:'building-name',x:end,y:by-(phone?6:8),'text-anchor':right?'end':'start','font-size':fontSize},callout);
   name.textContent=h.title;
   const points=[[ax,ay],[bx,by],[end,by]].join(' ');
   el('polyline',{points,class:'leader',fill:'none','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},callout);
   el('circle',{cx:ax,cy:ay,r:phone?2.45:3.6,class:'pin'},callout);
 }
 city.replaceChildren(svg);
}
// The map and the articles use the same picture(), floor data and fold animation.
let open=null,leaveTimer,enterTimer,ignoreUntil=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const folding=new Map();
function removeStack(state){
 const {link,panel}=state;
 if(folding.get(link)!==state)return;
 folding.delete(link);
 link.classList.remove('unfolded');link.cast.classList.remove('off');
 for(const m of state.motions)m.cancel();
 panel.remove();
}
function collapse(immediate=false){
 clearTimeout(enterTimer);clearTimeout(leaveTimer);
 if(!open)return;
 const state=open,{panel,link,motions}=state;
 open=null;
 folding.set(link,state);
 link.setAttribute('aria-expanded','false');
 city.classList.remove('reading');
 if(immediate||reduce.matches||!motions.length){removeStack(state);return}
 panel.inert=true;
 panel.classList.add('folding');
 for(const m of motions)m.reverse();
 const id=++state.run;
 motions[0].finished.then(()=>{if(state.run===id)removeStack(state)},()=>{});
}
function clearStacks(){
 collapse(true);
 for(const state of folding.values())removeStack(state);
}
function resume(link){
 const state=folding.get(link);
 if(!state||open)return;
 folding.delete(link);open=state;state.run++;
 state.panel.inert=false;
 state.panel.classList.remove('folding');
 link.setAttribute('aria-expanded','true');
 city.classList.add('reading');
 for(const m of state.motions)m.reverse();
}
function later(){
 clearTimeout(leaveTimer);
 leaveTimer=setTimeout(()=>{if(open&&!open.touch&&!open.panel.matches(':hover,:focus-within')&&!open.link.matches(':hover'))collapse()},125);
}
function connect(link,h){
 link.setAttribute('aria-expanded','false');
 link.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&performance.now()>ignoreUntil&&folding.has(link))resume(link);
 });
 link.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse'||open?.link===link||performance.now()<ignoreUntil||folding.has(link))return;
   clearTimeout(enterTimer);
   enterTimer=setTimeout(()=>expand(link,h,false),170);
 });
 link.addEventListener('pointerleave',()=>{clearTimeout(enterTimer);if(open?.link===link)later()});
 link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   expand(link,h,true);
   if(!e.detail&&open)open.links[0].focus({preventScroll:true});
 });
}
function expand(link,h,touch){
 if(open?.link===link)return;
 collapse();
 if(folding.has(link)){resume(link);return}
 const {blocks,t,home}=series[h.href],bounds=link.querySelector('.tl9-floors').getBoundingClientRect();
 const panel=document.createElement('nav');
 panel.className='tl9-floors sky-nav';panel.dataset.state='closed';
 panel.setAttribute('aria-label',h.title);
 const deck=[{n:0,zone:'meta',icon:{radar:9,pulse:6}[h.key],name:t.about,top:t.series,note:t.motto,href:home,live:true},...blocks];
 const gutter=8;
 const limit=Math.max(0,...Array.from(document.querySelectorAll('.md-header,.md-tabs'),n=>n.getBoundingClientRect().bottom));
 const titleEnd=document.querySelector('article h1')?.getBoundingClientRect().bottom||0;
 const safe=Math.max(limit,titleEnd)+gutter;
 const foot=document.querySelector('.md-footer')?.getBoundingClientRect().top??innerHeight;
 const avail=Math.min(innerHeight,foot)-safe-gutter;
 if(avail<200){if(touch)location.assign(h.href);return}
 const step=Math.max(37,Math.min(46,Math.floor((avail-145)/blocks.length)));
 const pic=picture(panel,deck,blocks,-1,t,{W,CX,step,zgap:8,topgap:8,axis:'right'});
 pic.tok.remove();
 if(h.key==='nine')nine(pic.els[0].a);
 // The other articles of the chosen section: dots around its plate and their names in the box.
 const orbs=deck.map((b,i)=>b.posts&&orbit(pic,i,b,t.articles.soon));
 const side=document.createElement('div');side.className='sky-caption';
 const title=document.createElement('a'),caption=document.createElement('b'),note=document.createElement('span'),close=document.createElement('button');
 title.href=home;title.textContent=h.title;close.textContent='×';close.type='button';
 close.setAttribute('aria-label',en?'Close':'Закрыть');
 const dismiss=()=>{ignoreUntil=performance.now()+520;collapse();link.focus({preventScroll:true})};
 close.onclick=dismiss;
 const posts=document.createElement('ul');
 side.append(title,close,caption,note,posts);panel.append(side);
 const links=[];
 let shown=0,aim=0;
 function select(i){
   const b=deck[i];
   caption.textContent=(i?i+' · ':'')+b.name;
   note.textContent=b.note||'';
   for(const f of pic.els)f.a.classList.toggle('is-here',f===pic.els[i]);
   shown=i;
   orbs.forEach((o,q)=>o?.on(q===i));
   posts.className='sky-posts z-'+b.zone;
   posts.replaceChildren(...(b.posts||[]).map((p,k)=>{
     const li=document.createElement('li'),a=document.createElement('a'),dot=orbs[i].dots[k].node;
     a.href=p.slug+'.html';a.textContent=p.title;li.append(a);
     const light=on=>{li.classList.toggle('is-hl',on);dot.classList.toggle('is-hl',on)};
     li.onpointerenter=dot.onpointerenter=()=>light(true);
     li.onpointerleave=dot.onpointerleave=()=>light(false);
     return li;
   }));
 }
 pic.els.forEach(({a},i)=>{
   if(!deck[i].live)return;
   links.push(a);
   a.setAttribute('tabindex',i?'-1':'0');
   // The way from a plate to the names crosses other plates: they wait for the pointer to stay.
   a.addEventListener('pointerenter',e=>{clearTimeout(aim);if(e.pointerType==='mouse'&&!touch)aim=setTimeout(()=>select(i),orbs.some(Boolean)?110:0)});
   a.addEventListener('pointerleave',()=>clearTimeout(aim));
   a.addEventListener('focus',()=>select(i));
 });
 select(0);
 const scale=Math.min(1.24,avail/pic.H,(innerWidth-158)/W);
 const w=Math.floor(W*scale),height=Math.floor(pic.H*scale);
 const mid=bounds.x+bounds.width/2,compact=innerWidth<620;
 const textWidth=Math.min(222,innerWidth-w-2*gutter);
 const reverse=!compact&&mid+w/2+textWidth>innerWidth;
 const left=Math.max(gutter,Math.min(mid-CX*scale-(reverse?textWidth:0),innerWidth-w-textWidth-gutter));
 const top=Math.max(safe,Math.min(bounds.y+bounds.height/2-height*.5,safe+avail-height));
 panel.style.cssText='--room:'+height+'px;left:'+left+'px;top:'+top+'px;width:'+(w+textWidth)+'px;height:'+height+'px;--tower:'+w+'px';
 if(reverse)panel.classList.add('reverse');
 if(compact){
   // Pair the existing floor titles with their plate, even on a short screen.
   side.className='sky-index';
   side.replaceChildren(close);
   deck.forEach((b,i)=>{
     const item=document.createElement(b.live?'a':'span');
     if(b.live){item.href=b.href;item.tabIndex=-1}
     else item.setAttribute('aria-disabled','true');
     item.className='z-'+(b.live?b.zone:'lock');
     item.textContent=b.name;
     if(b.posts){
       // No room for an orbit here: the same dots stand after the name.
       const row=document.createElement('i');row.className='row-dots';
       row.append(...orbs[i].dots.map((_,k)=>{const d=document.createElement('i');if(b.posts[k])d.className='is-out';return d}));
       item.append(row);
     }
     const cy=(pic.ys[i]+(i?28:0))/pic.H*100;
     item.style.top=cy+'%';
     item.style.height=Math.floor(step*scale)+'px';
     side.append(item);
     if(b.live)item.onpointerenter=()=>select(i);
   });
 }
 document.body.append(panel);
 if(!compact&&orbs.some(Boolean)){
   panel.classList.add('has-dots');
   // The box keeps one height for all sections.
   let tall=0;deck.forEach((b,i)=>{select(i);tall=Math.max(tall,side.offsetHeight)});
   side.style.minHeight=tall+'px';select(0);
   if(!reduce.matches)requestAnimationFrame(function sway(now){if(!panel.isConnected)return;orbs[shown]?.put(now);requestAnimationFrame(sway)});
 }
 const motions=[];
 open={link,panel,links,touch,motions,run:0};
 panel.addEventListener('pointerenter',()=>clearTimeout(leaveTimer));
 panel.addEventListener('pointerleave',later);
 panel.addEventListener('focusout',e=>{if(open?.panel===panel&&e.relatedTarget&&!panel.contains(e.relatedTarget))collapse()});
 panel.addEventListener('keydown',e=>{
   const i=links.indexOf(document.activeElement);
   const index={ArrowUp:Math.max(i-1,0),ArrowDown:Math.min(i+1,links.length-1),Home:0,End:links.length-1}[e.key];
   if(index!==undefined){e.preventDefault();links[index].focus({preventScroll:true})}
 });
 link.setAttribute('aria-expanded','true');
 link.classList.add('unfolded');link.cast.classList.add('off');city.classList.add('reading');
 const origin=pic.svg.getBoundingClientRect();
 const k=Math.min(bounds.width/159,avail/pic.HF);
 const fromTop=Math.max(safe,Math.min(bounds.top,safe+avail-k*pic.HF));
 const dx=(mid-origin.left-CX*k)/scale;
 panel.dataset.state='open';
 if(!reduce.matches){
   const animate={duration:490,easing:'cubic-bezier(.36,.03,.24,1)',fill:'both'};
   const move=(node,frames)=>motions.push(node.animate(frames,animate));
   pic.els.forEach(({a},i)=>{
     const dy=(fromTop-origin.top+k*(pic.ys[0]+i*T-pic.ys[i]))/scale;
     move(a,[{transform:'translate('+dx+'px,'+dy+'px) scale('+(k/scale)+')'},{transform:'none'}]);
   });
   const reveal=[{opacity:0},{opacity:0,offset:.46},{opacity:1}];
   move(pic.svg.querySelector('.axis'),reveal);
   move(side,reveal);
   for(const node of pic.svg.querySelectorAll('.txt,.floor:not(.z-meta) .ic'))move(node,reveal);
   move(panel,[{opacity:0},{opacity:1,offset:.16},{opacity:1}]);
   for(const node of [link,link.cast])move(node,[{opacity:1},{opacity:0,offset:.16},{opacity:0}]);
 }

}
document.addEventListener('pointerdown',e=>{if(open&&!open.panel.contains(e.target)&&!open.link.contains(e.target))collapse()},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&open){const {link}=open;ignoreUntil=performance.now()+120;collapse();link.focus({preventScroll:true})}
});
addEventListener('resize',clearStacks);
addEventListener('scroll',clearStacks,{passive:true});
addEventListener('pagehide',clearStacks);

layout();city.dispatchEvent(new Event('city-ready'));new ResizeObserver(layout).observe(city);
})();
