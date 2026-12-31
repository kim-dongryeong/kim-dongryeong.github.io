// The Shortcut Viewer page: a small simulated Mac, driven by keys in photographs of a keyboard.
import { GEO } from './geo.js';
const T = JSON.parse(document.getElementById('words').textContent), LANG = document.documentElement.lang, DIR = '/shortcut-viewer/img/';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(hover:none)').matches,phone=matchMedia('(max-width:599px)')
const el=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p&&p.append(e);return e}
const io=(t)=>t<.5?8*t**4:1-(-2*t+2)**4/2,fill=(s,n)=>s.replaceAll('#',n)
/* our own words only: [[CapsLock]] and [1] become keys */
const keysOf=s=>s.replace(/\[\[(.+?)\]\]/g,'<kbd class="g">$1</kbd>').replace(/\[(.+?)\]/g,'<kbd>$1</kbd>')

/* ── a photographed keyboard: one picture per state, cut key by key ── */
function box(p){const x=p.map(a=>a[0]),y=p.map(a=>a[1]),l=Math.max(0,Math.min(...x)),t=Math.max(0,Math.min(...y));return{l,t,w:Math.min(100,Math.max(...x))-l,h:Math.min(100,Math.max(...y))-t}}
const poly=(p,b)=>`polygon(${p.map(([x,y])=>`${((x-b.l)/b.w*100).toFixed(1)}% ${((y-b.t)/b.h*100).toFixed(1)}%`)})`
function cut(plate,p,src,cls){const b=box(p),k=el('i','k '+cls,plate);k.style.cssText=`left:${b.l}%;top:${b.t}%;width:${b.w}%;height:${b.h}%;clip-path:${poly(p,b)};background-image:url(${DIR}${LANG}/${src}.avif);background-size:${1e4/b.w}% ${1e4/b.h}%;background-position:${b.w>99.9?0:b.l/(100-b.w)*100}% ${b.h>99.9?0:b.t/(100-b.h)*100}%`;return k}
/* a hair wider than the key, so the raised key under the pressed one never peeks out */
const grow=p=>{const b=box(p),x=b.l+b.w/2,y=b.t+b.h/2,e=.22;return p.map(p=>[p[0]+Math.sign(p[0]-x)*e,p[1]+Math.sign(p[1]-y)*e])}
/* the place to press reaches to the middle of the gap between two keys */
function hot(plate,geo,label,tab,tag='button'){const b=box(geo.t),x=geo.u||0,y=b.h*(plate===kb&&phone.matches?geo.f?.29:.24:.16),h=el(tag,'hot',plate);if(tag==='button'){h.type='button';h.setAttribute('aria-label',label);if(!tab)h.tabIndex=-1}else h.setAttribute('aria-hidden','true');h.style.cssText=`left:${b.l-x}%;top:${b.t-y}%;width:${b.w+2*x}%;height:${b.h+2*y}%`;return h}
for(const n in GEO){const k=GEO[n].k,one=k['1']||k.F1||k.S,u=one?box(one.t).w*.155:0;for(const i in k)k[i].u=u}
function plate(node){const n=node.dataset.plate,g=GEO[n].k,down=node.dataset.down,only=node.dataset.only,keys={},lazy=[]
 for(const id in g){if(only&&only!=='space'&&!only.includes(id)||only==='space'&&id!=='space'||id==='caps'&&n==='mid')continue;keys[id]={};lazy.push(()=>{keys[id].dn=cut(node,grow(g[id].p),n==='wasd'&&id==='W'?'wasd2':down,'dn')})}
 /* the pictures of pressed keys load when the section comes near */
 const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();lazy.forEach(f=>f())}},{rootMargin:'500px'});o.observe(node)
 return{node,keys,set(id,on){keys[id]?.dn?.classList.toggle('is',on)},tap(id,ms=170){this.set(id,true);setTimeout(()=>this.set(id,false),ms)},hot(id,label,tab,fn){const h=hot(node,g[id],label,tab);h.addEventListener('click',()=>{this.tap(id);fn()});return h}}}

/* ══════════ hero ══════════ */
const desk=$('#desk'),kb=$('.kb'),ptr=$('#ptr'),cap=$('#cap'),pond=$('#pond'),card=$('#card'),trail=$('#trail'),roll=$('#roll'),thumb=$('#thumb'),turn=$('#turn span')
/* the simulated screen: a wide one, and a smaller one with bigger windows for phones */
const WIDE={W:680,H:388,at:[62,186],LAY:[{photo:[330,48],mail:[36,150],list:[248,92],top:['mail','photo','list'],to:[42,52]},{photo:[176,44],mail:[398,140],list:[34,50],top:['photo','mail','list']},{photo:[330,96],mail:[392,44],list:[40,70],top:['mail','photo','list']},{photo:[176,82],mail:[352,140],list:[52,56],top:['photo','list','mail']},{photo:[20,48],mail:[24,150],list:[40,120],doc:[256,34],top:['photo','list','mail','doc']}],pt:[[352,212],[150,196],[222,322],[420,250],[470,230]]}
const SMALL={W:440,H:320,LAY:[{photo:[100,40],mail:[170,140],list:[150,84],top:['photo','mail','list'],to:[18,44]},{photo:[14,36],mail:[164,70],list:[30,60],top:['list','photo','mail']},{photo:[90,60],mail:[160,40],list:[16,60],top:['mail','photo','list']},{photo:[24,44],mail:[160,124],list:[70,72],top:['photo','list','mail']},{photo:[8,40],mail:[10,130],doc:[62,32],top:['photo','mail','doc']}],pt:[[250,190],[80,190],[220,290],[230,220],[300,190]]}
let M,W,H
{let d='';const w=400,h=170;for(let i=0;i<=96;i++){const t=i/96*Math.PI*2,c=Math.cos(t),s=Math.sin(t);d+=(i?'L':'M')+(w/2+w/2*Math.sign(c)*Math.abs(c)**(2/(w/84))).toFixed(1)+' '+(h/2+h/2*Math.sign(s)*Math.abs(s)**(2/(h/84))).toFixed(1)}$('#pebble').setAttribute('d',d+'Z')}
{const C=['#A9D8F8','#FFD24A','#BFEDB6','#FFB38A'];for(let r=0;r<3;r++)T.doc.forEach(([h,p],i)=>{el('h4','',roll).textContent=h;el('p','',roll).textContent=p;if(i%2)el('div','fig',roll).style.background=C[(i+r)%4]})}
const wins=Object.fromEntries($$('.win').map(w=>[w.dataset.w,{w,x:0,y:0}]));let z=1
const put=(n,x,y,glide)=>{const o=wins[n];o.w.classList.toggle('glide',!!glide&&!still);o.x=x;o.y=y;o.w.style.transform=`translate(${x/10}em,${y/10}em)`}
const front=n=>{wins[n].w.style.zIndex=++z}
const show=(n,on)=>{wins[n].w.style.opacity=on?1:0;wins[n].w.style.visibility=on?'visible':'hidden'}
const ghost=$('#ghost'),leave=n=>{const o=wins[n];ghost.style.cssText=`width:${o.w.offsetWidth}px;height:${o.w.offsetHeight}px;transform:translate(${o.x/10}em,${o.y/10}em)`;ghost.style.zIndex=++z;o.w.style.zIndex=++z;ghost.classList.add('is')},settle=()=>ghost.classList.remove('is')
let px=300,py=220;const point=(x,y)=>{px=x;py=y;ptr.style.transform=`translate(${x/10}em,${y/10}em)`}
const MAIN=['caps','1','2','3','space','F1','F2','F3','S','W'],label=id=>T.keys[id]||(id[0]==='F'?fill(T.winkey,id.slice(1)):fill(T.spot,id)),title=id=>`${id==='caps'?'CapsLock':id==='space'?'Space':id==='tab'?'Tab':id}: ${label(id)}`
/* the hero keyboard. Wide and phone screens have their own photograph */
const K={k:{},build(){const p=phone.matches,g=GEO[p?'phone':'hero'].k,f=p?'s':'h',o=box(g.caps.p),low=i=>/^(\d|[ASDFGHJKL]|space|return)$/.test(i)
  $$('.k,.hot',kb).forEach(e=>e.remove());this.k={};this.g=g;this.f=f;this.typing=false
  for(const id in g){const q=g[id];if(!q.p)continue;const b=box(q.p),d=Math.hypot(b.l-o.l,(b.t-o.t)*.5),on=cut(kb,q.p,f+'1','on');on.style.setProperty('--d',id==='caps'?'0ms':Math.round(30+d*(p?6:3.4))+'ms');this.k[id]={on}}
  for(const id in g)if(g[id].p&&id!=='caps')this.k[id].dn=cut(kb,grow(g[id].p),f+(low(id)?'2b':'2a'),'dn')
  for(const id of [...MAIN,...Object.keys(g).filter(k=>g[k].p&&!MAIN.includes(k))])if(g[id])press(id,g[id])
  kb.classList.toggle('held',held)},
 /* the mint letter keys, only needed when somebody types */
 letters(){if(this.typing)return;this.typing=true;const low=i=>/^(\d|[ASDFGHJKL]|return)$/.test(i);for(const id in this.g){const g=this.g[id],y=g.y;if(!y)continue;(this.k[id]||={}).lit=cut(kb,y,this.f+(id==='space'?'3s':low(id)?'3b':'3a'),'lit');const z=1+(id==='space'?4:id==='return'||/^[ASDFGHJKL]$/.test(id)?2:/^\d$/.test(id)?0:/^[QWERTYUIOP]$/.test(id)?1:3);this.k[id].lit.style.zIndex=z;this.k[id].ty=cut(kb,g.d,this.f+(id==='space'?'4s':low(id)?'4b':'4a'),'dn');this.k[id].ty.style.zIndex=z}},
 hold(v){kb.classList.toggle('held',v);if(!v)for(const i in this.k)this.k[i].dn?.classList.remove('is')},
 set(i,v){this.k[i]?.dn?.classList.toggle('is',v)},
 tap(i,ms=190){this.set(i,true);setTimeout(()=>this.set(i,false),ms)},
 /* a letter goes down and stays mint, so that a still picture shows what was typed */
 type(i,ms=130){const k=this.k[i];if(!k)return;k.lit?.classList.remove('is');k.ty?.classList.add('is');setTimeout(()=>{k.ty?.classList.remove('is');if(kb.classList.contains('typing'))k.lit?.classList.add('is')},ms)},
 open(v){kb.classList.toggle('typing',v);if(v)this.k.space?.lit?.classList.add('is');else $$('.lit.is',kb).forEach(e=>e.classList.remove('is'))}}
const say=([k,t])=>{cap.firstElementChild.innerHTML=keysOf(k);cap.lastElementChild.textContent=t;cap.style.marginTop='';if(phone.matches){const h=cap.offsetHeight,one=Math.ceil(parseFloat(getComputedStyle(cap).minHeight));if(h>one+3)cap.style.marginTop=-17-h+one+'px'}}
const clickAt=()=>{ptr.classList.remove('click');void ptr.offsetWidth;ptr.classList.add('click')}
let left=600,tick;const clock=$('#clock'),prog=$('#prog'),fmt=s=>`${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`
const timer=(on,all=600,name)=>{card.classList.toggle('is',on);clearInterval(tick);if(on){left=all;$('span',card).textContent=name||T.pasta;const f=()=>{clock.textContent=left>=3600?`${left/3600|0}:${fmt(left%3600)}`:fmt(left);prog.style.transform=`scaleX(${left/all})`};f();tick=setInterval(()=>{left=Math.max(0,left-1);f()},1000)}}
T.pasta=$('span',card).textContent
let sy=0;const rollTo=y=>{const max=Math.max(1,roll.scrollHeight-roll.parentNode.clientHeight);sy=Math.max(0,Math.min(1,y));const em=parseFloat(getComputedStyle(roll).fontSize);roll.style.transform=`translateY(${-sy*max/em}em)`;thumb.style.transform=`translateY(${sy*(W<500?18:21)}em)`}
/* the middle of a thing on the little screen, in its own units */
const mid=(e,fx=.6,fy=.6)=>{const r=e.getBoundingClientRect(),d=desk.getBoundingClientRect(),s=W/d.width;return[(r.left-d.left+r.width*fx)*s,(r.top-d.top+r.height*fy)*s]}
const spots={1:()=>mid($('.send')),2:()=>mid($('.music b')),3:()=>mid($$('.ck',desk)[2],.05,.6)}
const pressSpot=n=>{if(n==3){$$('.ck',desk)[2].classList.toggle('on');return}const t=desk.querySelector(`[data-spot="${n}"]`);t.classList.add('hit');if(n==1)t.textContent=T.sent;clearTimeout(t.t);t.t=setTimeout(()=>{t.classList.remove('hit');if(n==1)t.textContent=T.send},1500)}
const arc=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2-Math.min(90,Math.hypot(a[0]-b[0],a[1]-b[1])*.3)]
const q=(a,m,b,t)=>[(1-t)**2*a[0]+2*(1-t)*t*m[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*m[1]+t*t*b[1]]

/* one run at a time: starting another cancels the one before */
let run=0;class Stop extends Error{}
const ticket=()=>{const me=++run;return{
 wait:ms=>new Promise((r,j)=>{let left=still?0:ms,last=performance.now();const f=()=>{if(me!==run)return j(new Stop);const n=performance.now();if((user||!paused)&&!asleep)left-=n-last;last=n;left<=0?r():setTimeout(f,Math.min(30,Math.max(4,left)))};f()}),
 tween:(ms,fn,e=io)=>new Promise((r,j)=>{if(still){fn(1);return r()}let g=0,last=performance.now();const f=n=>{if(me!==run)return j(new Stop);if((user||!paused)&&!asleep)g+=Math.max(0,n-last);last=n;const t=Math.min(1,g/ms);fn(e(t));t<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)})}}
let paused=false,asleep=false,user=false,held=true,scene=0
async function hop(t,n){const a=[px,py],b=spots[n](),m=arc(a,b);trail.setAttribute('d',`M${a}Q${m} ${b}`);trail.classList.add('is')
 await t.tween(320,k=>point(...q(a,m,b,k)));clickAt();pressSpot(n);await t.wait(520);await t.tween(320,k=>point(...q(b,m,a,k)));trail.classList.remove('is')}
const hold=v=>{held=v;K.hold(v)}
function layout(i,glide=true){settle();const L=M.LAY[i];K.open(false);ptr.classList.remove('press','roll');pond.classList.remove('is');trail.classList.remove('is');timer(false);$$('.ck',desk).forEach((c,j)=>c.classList.toggle('on',j<2));for(const n of['photo','mail','list','doc']){show(n,!!L[n]);wins[n].w.style.width=wins[n].w.style.height='';if(L[n])put(n,...L[n],glide&&!(n==='doc'))}L.top.forEach(front);rollTo(0);$('#q').textContent='';$('#a').textContent=T.typed;$('#a').className='';point(...M.pt[i])}
const write=s=>{const Q=$('#q'),p=T.parts.find(p=>s.includes(p));Q.textContent='';if(p){const at=s.indexOf(p);Q.append(s.slice(0,at));el('b','',Q).textContent=p;Q.append(s.slice(at+p.length));$('#a').textContent='10:00';$('#a').className='pv'}else Q.append(s)}
/* each scene starts with CapsLock already down and leaves its result on the screen */
const PLAY=[
 async t=>{const o=wins.list,w=[o.x,o.y],a=[px,py],d=[M.LAY[0].to[0]-w[0],M.LAY[0].to[1]-w[1]];ptr.classList.add('press');await t.wait(260);o.w.classList.remove('glide');leave('list');trail.classList.add('is')
  await t.tween(1100,k=>{const x=d[0]*k,y=d[1]*k+Math.sin(k*3.14)*12;trail.setAttribute('d',`M${a}L${a[0]+x} ${a[1]+y}`);point(a[0]+x,a[1]+y);put('list',w[0]+x,w[1]+y)});await t.wait(1500)},
 async t=>{for(const n of['1','2']){if(n==='2')say(T.cap2);K.set(n,true);await t.wait(110);const h=hop(t,n);h.catch(()=>{});await t.wait(900);K.set(n,false);await h;await t.wait(n==='1'?450:900)}},
 async t=>{K.letters();K.open(true);K.set('space',true);await t.wait(110);pond.classList.add('is');await t.wait(300);K.set('space',false);hold(false);await t.wait(260);for(const [k,s] of T.type){K.type(k);write(s);await t.wait(LANG==='ko'?125:90)}await t.wait(350);K.type('return',220);await t.wait(160);pond.classList.remove('is');timer(true);await t.wait(3000)},
 async t=>{K.set('F2',true);await t.wait(90);front('photo');if(!still)wins.photo.w.animate([{scale:.94},{scale:1}],{duration:300,easing:'cubic-bezier(.23,1,.32,1)'});await t.wait(500);K.set('F2',false);await t.wait(2000)},
 async t=>{ptr.classList.add('roll');await t.wait(200);for(let i=0;i<2;i++){const a=sy;await t.tween(900,k=>rollTo(a+.42*k),k=>1-(1-k)**3);await t.wait(350)}await t.wait(1100)}]
const marks=$$('.scenes [data-scene]'),mark=i=>marks.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
/* CapsLock stays down from scene to scene, so that no still picture shows an empty keyboard; it comes up only while the timer is typed, and the colours open again after that */
async function play(i,first){const t=ticket();user=typing=false;turn.textContent=T.turn;desk.classList.remove('live');try{for(;;){scene=i
  if(first){first=false;await t.wait(1900)}else{mark(i);say(T.cap[i]);layout(i);hold(true);await t.wait(760);await PLAY[i](t)}
  if(still){if(i!==2)hold(true);return}i=(i+1)%PLAY.length}}catch(e){if(!(e instanceof Stop))throw e}}
const setPaused=v=>{paused=v;$('.scenes').classList.toggle('paused',v);$('#play').setAttribute('aria-label',v?T.play:T.pause)}
marks.forEach((b,i)=>b.addEventListener('click',()=>{setPaused(still);play(i)}))
$('#play').addEventListener('click',()=>{if(user||still){setPaused(still);play(user?scene:(scene+1)%5)}else setPaused(!paused)})
new IntersectionObserver(e=>{asleep=!e[0].isIntersecting},{threshold:.15}).observe($('.hero'))

/* the visitor takes over */
let typing=false,text='',realCaps=false,jumping=false
function mine(){if(user)return;run++;user=true;setPaused(true);mark(-1);cap.setAttribute('aria-live','polite');settle();K.open(false);trail.classList.remove('is');ptr.classList.remove('press','roll');pond.classList.remove('is');desk.classList.add('live');for(const n in wins)wins[n].w.classList.remove('glide')}
const latch=v=>{mine();if(v){if(typing)stopTyping();else K.open(false)}hold(v);turn.textContent=v?T.turn2:T.turn;say(v?T.yours:T.free);caps?.setAttribute('aria-pressed',v)}
const stopTyping=()=>{typing=false;ear.blur();text='';K.open(false);pond.classList.remove('is')}
function finish(){const s=text.trim()||T.type.at(-1)[1],d=read(s);K.type('return',220);typing=false;ear.blur();pond.classList.remove('is');setTimeout(()=>typing||user&&held||K.open(false),1500);text='';if(d.t==='timer'){timer(true,Math.max(1,Math.round((d.end-Date.now())/1e3)),cap1(d.name)||' ');say(T.timerUp)}else say(T.noteUp)}
async function act(id){mine();if(typing)stopTyping();if(!held)latch(true);turn.textContent=T.turn2;K.tap(id,spots[id]?620:190)
 if('1234567890'.includes(id)){if(!spots[id])return say(T.empty.map(s=>fill(s,id)));if(jumping)return;show('mail',1);show('list',1);if(!M.LAY[scene].list)put('list',30,60);if(id==1)front('mail');if(id==3)front('list');say([`[[CapsLock]] [${id}]`,label(id)]);jumping=true;try{await hop(ticket(),id)}catch(e){}trail.classList.remove('is');jumping=false;return}
 if(id==='space'){K.letters();document.activeElement?.blur?.();hold(false);K.open(true);turn.textContent=T.turn;timer(false);pond.classList.add('is');$('#q').textContent=text='';$('#a').textContent=T.typed;$('#a').className='';say(touch?T.cap[2]:T.typeNow);typing=true;ear.value='';if(!touch)ear.focus({preventScroll:true})
  if(touch){const t=ticket();try{await t2(500);for(const [k,s] of T.type){if(!typing)return;K.type(k);write(s);text=s;await t2(110)}await t2(400);if(typing)finish()}catch(e){}}return}
 if('WASD'.includes(id)){say([`[[CapsLock]] [${id}]`,label(id)]);if(!wins.doc.x)put('doc',...M.LAY[4].doc);show('doc',1);front('doc');if('AD'.includes(id))return;const a=sy,b=sy+(id==='S'?.3:-.3);try{await ticket().tween(380,k=>rollTo(a+(b-a)*k))}catch(e){}return}
 const m={F1:'list',F2:'photo',F3:'mail',F4:'doc'}[id];if(m){say([`[[CapsLock]] [${id}]`,label(id)]);if(m==='doc'&&!wins.doc.x)put('doc',...M.LAY[4].doc);const o=wins[m];if(topWin()===m)show(m,0);else{show(m,1);front(m)}return}
 if(id[0]==='F'&&id!=='F10')return say(T.noWin.map(s=>fill(s,id)))
 const n=topWin(),name=id==='tab'?'Tab':id;say([`[[CapsLock]] [${name}]`,label(id)])
 if(id==='E'&&n)put(n,px-120,py-60,true);if(id==='R'&&n){const o=wins[n],e=box2(o.w);point(o.x+e.w/2,o.y+e.h/2)}if('ZXC'.includes(id))clickAt()}
const t2=ms=>new Promise(r=>setTimeout(r,ms))
const box2=e=>{const s=desk.clientWidth/W;return{w:e.offsetWidth/s,h:e.offsetHeight/s}}
const topWin=()=>Object.keys(wins).filter(n=>wins[n].w.style.visibility!=='hidden').sort((a,b)=>wins[b].w.style.zIndex-wins[a].w.style.zIndex)[0]
let caps=null
/* the keys worth trying are real buttons; the others can be pressed too, but stay out of the way of a keyboard or a screen reader */
function press(id,g){const h=hot(kb,{t:g.t,u:g.u,f:/^F\d/.test(id)},title(id),true,MAIN.includes(id)?'button':'span');if(id!=='caps'){h.title=title(id);h.addEventListener('click',()=>act(id));return}
 caps=h;h.setAttribute('aria-pressed','false');let t0=0,was=false
 h.addEventListener('pointerdown',e=>{if(e.button)return;t0=performance.now();was=user&&held;latch(true);h.setPointerCapture(e.pointerId)})
 h.addEventListener('pointerup',()=>{if(was||performance.now()-t0>450)latch(false)})
 h.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)latch(!(user&&held))}})}
/* windows on the little Mac */
const at=e=>{const r=desk.getBoundingClientRect(),s=W/r.width;return[(e.clientX-r.left)*s,(e.clientY-r.top)*s]}
let grab=null
desk.addEventListener('pointermove',e=>{if(!user||jumping)return;const p=at(e);point(...p);if(grab){const dx=p[0]-grab.p[0],dy=p[1]-grab.p[1];if(grab.size){const w=Math.max(150,grab.w+dx*grab.sx),h=Math.max(110,grab.h+dy*grab.sy);grab.o.w.style.width=w/10+'em';grab.o.w.style.height=h/10+'em';put(grab.n,grab.x+(grab.sx<0?grab.w-w:0),grab.y+(grab.sy<0?grab.h-h:0))}else put(grab.n,grab.x+dx,grab.y+dy)}})
desk.addEventListener('pointerdown',e=>{const w=e.target.closest('.win'),was=held;if(!user){mine();latch(was)}if(!w)return;const n=w.dataset.w,o=wins[n],p=at(e);point(...p);front(n);const bar=e.target.closest('.tb');if(!held&&!bar){say(T.holdFirst);clickAt();if(e.target.closest('.send'))pressSpot(1);return}
 e.preventDefault();desk.setPointerCapture(e.pointerId);const b=box2(w);grab={n,o,p,x:o.x,y:o.y,w:b.w,h:b.h,size:e.button===2,sx:p[0]>o.x+b.w/2?1:-1,sy:p[1]>o.y+b.h/2?1:-1};leave(n);if(e.pointerType==='mouse')ptr.classList.add('press')})
const drop=()=>{grab=null;settle();ptr.classList.remove('press')};desk.addEventListener('pointerup',drop);desk.addEventListener('pointercancel',drop);desk.addEventListener('contextmenu',e=>e.preventDefault())
desk.addEventListener('wheel',e=>{if(!user||!held||wins.doc.w.style.visibility==='hidden')return;e.preventDefault();rollTo(sy+e.deltaY/2400)},{passive:false})
/* the real keyboard, as far as a browser tells us */
const idOf=e=>e.code==='Space'?'space':e.code==='Enter'?'return':/^F\d/.test(e.key)?e.key:e.code.replace(/Key|Digit/,'')
/* what is typed goes through a real, unseen input, so that Hangul is put together by the Mac itself */
const ear=el('input','ear',$('.kb'));ear.type='text';ear.maxLength=22;ear.tabIndex=-1;ear.autocomplete='off';ear.spellcheck=false;ear.setAttribute('aria-label',T.typeNow[1])
ear.addEventListener('keydown',e=>{if(!typing)return;if(e.key==='Escape')return stopTyping();if(e.key==='Enter'){if(!e.isComposing){e.preventDefault();finish()}return}if(!e.metaKey&&!e.ctrlKey)K.type(idOf(e))})
ear.addEventListener('input',()=>{if(!typing)return;text=ear.value;const d=read(text),t=d.t==='timer';$('#q').textContent=text;$('#a').className=t?'pv':'';$('#a').textContent=t?long(Math.round((d.end-Date.now())/1e3)):T.typed})
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey||asleep)return
 if(typing&&!touch)ear.focus({preventScroll:true})
 if(typing)return
 if(e.key==='CapsLock'){latch(true);realCaps=true;return}
 if(user&&held&&!e.target.closest?.('button,a')){const id=idOf(e);if(K.k[id]?.on&&id!=='caps'){e.preventDefault();act(id)}}})
addEventListener('keyup',e=>{if(e.key==='CapsLock'&&realCaps){realCaps=false;latch(false)}})
/* start in the middle of a move: the first thing on the screen is already a result */
function start(){M=phone.matches?SMALL:WIDE;W=M.W;H=M.H;$('svg.trail',desk).setAttribute('viewBox',`0 0 ${W} ${H}`);K.build();scene=0;layout(0,false);const L=M.LAY[0],o=L.list,a=[...M.pt[0]];leave('list');put('list',...L.to);const b=[a[0]+L.to[0]-o[0],a[1]+L.to[1]-o[1]];trail.setAttribute('d',`M${a}L${b}`);trail.classList.add('is');point(...b);ptr.classList.add('press');mark(0);say(T.cap[0]);hold(true);user=false;setPaused(false);if(still)setPaused(true);else play(0,true).catch(()=>{})}
/* ══════════ sections ══════════ */
/* move */
const pm=plate($('.move .plate')),loose=$$('[data-loose]');let lz=4;hot(pm.node,GEO.move.k.caps,'CapsLock',false,'span').addEventListener('click',()=>pm.tap('caps',400))
const drag=(node,on)=>{let o=null,x=0,y=0;node.addEventListener('contextmenu',e=>e.preventDefault());node.addEventListener('pointerdown',e=>{if(e.button===1)return;e.preventDefault();node.setPointerCapture(e.pointerId);on?.(true);node.classList.add('drag');node.style.zIndex=++lz;const r=node.getBoundingClientRect();o={px:e.clientX,py:e.clientY,x,y,size:e.button===2,w:r.width,h:r.height,sx:e.clientX>r.left+r.width/2?1:-1,sy:e.clientY>r.top+r.height/2?1:-1}})
 node.addEventListener('pointermove',e=>{if(!o)return;const dx=e.clientX-o.px,dy=e.clientY-o.py;if(o.size){const w=Math.max(180,o.w+dx*o.sx),h=Math.max(130,o.h+dy*o.sy),L=getComputedStyle(node).right!=='auto';node.style.width=w+'px';node.style.height=h+'px';x=o.x+(o.sx>0?w-o.w:0);y=o.y+(o.sy>0?h-o.h:0)}else{x=o.x+dx;y=o.y+dy}node.style.transform=`translate(${x}px,${y}px)`})
 const end=()=>{if(o){o=null;node.classList.remove('drag');on?.(false)}};node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end)}
loose.forEach(n=>{n.style.touchAction='none';drag(n,v=>pm.set('caps',v))})
/* F keys */
const pf=plate($('.fkeys .plate')),sheets=$$('.sheet');let fz=3
for(const k of['F1','F2','F3','F4'])pf.hot(k,k==='F4'?fill(T.noWinLine,k):`${k}: ${label(k)}`,true,()=>{const s=sheets.find(s=>s.dataset.f===k);if(!s){$('.hint').textContent=fill(T.noWinLine,k);return}$('.hint').textContent=`${k}: ${label(k)}`;const top=!s.classList.contains('away')&&(+s.style.zIndex===fz||k==='F3'&&fz===3&&!s.style.zIndex);if(top){s.classList.add('away');s.style.zIndex=''}else{sheets.forEach(o=>o.classList.remove('up'));s.classList.remove('away');s.style.zIndex=++fz;s.classList.add('up');setTimeout(()=>s.classList.remove('up'),220)}})
/* spots */
const [pa,pb]=$$('.plate.mid').map(plate),field=$('#field'),arrow=$('#arrow'),lp=$('.flight path');let ax=.5,ay=.8,saved=0,busy=false
const apos=()=>[ax*field.clientWidth,ay*field.clientHeight],aput=(x,y)=>{arrow.style.transform=`translate(${x}px,${y}px)`};const home=()=>{const n=innerWidth<=760;ax=n?.46:.5;ay=n?.72:.8;aput(...apos())};home();addEventListener('resize',home)
const plain=ticketless=>({tween:(ms,fn)=>new Promise(r=>{if(still){fn(1);return r()}const s=performance.now(),f=n=>{const t=Math.min(1,Math.max(0,n-s)/ms);fn(io(t));t<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)}),wait:ms=>new Promise(r=>setTimeout(r,ms))}),P=plain()
async function far(n){const f=$(`[data-far="${n}"]`);if(!f){$('#tally').textContent=fill(T.emptyLine,n);return}if(busy)return;busy=true;const fr=field.getBoundingClientRect(),r=$('b',f).getBoundingClientRect(),a=apos(),b=[r.left-fr.left+r.width*.72,r.top-fr.top+r.height*.6],m=[b[0],a[1]];lp.setAttribute('d',`M${a}Q${m} ${b}`);lp.classList.add('is')
 await P.tween(360,k=>aput(...q(a,m,b,k)));const B=$('b',f);f.classList.add('hit');B.textContent=B.dataset.b;saved+=Math.round(2*Math.hypot(a[0]-b[0],a[1]-b[1]));$('#tally').textContent=fill(T.tally,saved.toLocaleString(T.locale));await P.wait(460);await P.tween(360,k=>aput(...q(b,m,a,k)));lp.classList.remove('is');busy=false;setTimeout(()=>{f.classList.remove('hit');B.textContent=B.dataset.a},900)}
for(const n of'1234567890')pa.hot(n,`${n}: ${label(n)}`,+n&&n<4,()=>far(n))
/* type it */
const afloat=$('#afloat'),line=$('#line');pb.hot('space',title('space'),true,()=>line.focus({preventScroll:innerWidth>760}))
const cards=[];function read(s){let m
 if(m=s.match(/^(.*?)(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b\s*(.*)$/i)||s.match(/^(.*?)(\d+(?:\.\d+)?)\s*(시간|분|초)\s*(.*)$/)){const n=+m[2]*(/^(h|시)/i.test(m[3])?3600:/^(m|분)/i.test(m[3])?60:1);if(n>0&&n<86400)return{t:'timer',name:(m[1]+m[4]).trim(),end:Date.now()+n*1e3,all:n}}
 const when=(h,min,step)=>{const d=new Date;d.setHours(h,min,0,0);while(d<Date.now())d.setTime(+d+step*36e5);return d}
 if(m=s.match(/^(.*?)\b(\d{1,2})(?::(\d\d))?\s*(am|pm)\b\s*(.*)$/i)){const d=when(+m[2]%12+(/p/i.test(m[4])?12:0),+(m[3]||0),24);return{t:'timer',sky:1,name:(m[1]+m[5]).trim(),end:+d,all:(d-Date.now())/1e3}}
 if(m=s.match(/^(.*?)(오전|오후)?\s*(\d{1,2})시\s*(?:(\d{1,2})분|(반))?에?\s*(.*)$/)){const d=when(+m[3]%12+(m[2]==='오후'?12:0),m[5]?30:+(m[4]||0),m[2]?24:12);return{t:'timer',sky:1,name:(m[1]+m[6]).trim(),end:+d,all:(d-Date.now())/1e3}}
 if(/^(clock|시계)$/i.test(s.trim()))return{t:'clock'};return{t:'note',text:s}}
const cap1=s=>s&&s[0].toUpperCase()+s.slice(1),long=s=>s>=3600?`${s/3600|0}:${fmt(s%3600)}`:fmt(s)
function float(s){const d=read(s),n=el('div','fcard '+(d.t==='note'?'note':d.t==='clock'?'clk':d.sky?'sky':''),afloat);if(d.t==='note')el('strong','',n).textContent=cap1(d.text);else{if(d.t==='timer'&&d.name)el('span','',n).textContent=cap1(d.name);d.b=el('b','',n);if(d.t==='timer')d.u=el('u','',el('i','',n));else el('span','',n).textContent=new Date().toLocaleDateString(T.locale,{weekday:'short',month:'short',day:'numeric'})}d.n=n;drag(n);cards.push(d);while(cards.length>4)cards.shift().n.remove();lay();beat()}
const lay=()=>{const P=[[0,0],[34,31],[4,60],[42,86]];cards.forEach((c,i)=>{c.n.style.left=P[i][0]+'%';c.n.style.top=P[i][1]*.98+'%';c.n.style.zIndex=i+1})}
const beat=()=>cards.forEach(c=>{if(c.t==='timer'){const s=Math.max(0,Math.round((c.end-Date.now())/1e3));c.b.textContent=long(s);c.u.style.transform=`scaleX(${Math.min(1,s/c.all)})`}else if(c.t==='clock')c.b.textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})})
setInterval(beat,1000);JSON.parse(line.dataset.first).forEach(float)
$('#ask').addEventListener('submit',e=>{e.preventDefault();const v=line.value.trim()||line.placeholder;float(v);line.value=''});$$('.ideas button').forEach(b=>b.addEventListener('click',()=>{line.value=b.textContent;float(b.textContent);line.value=''}))
line.addEventListener('focus',()=>pb.tap('space'))
/* scroll */
const ps=plate($('.scroll .plate')),tape=$('#tape');let row=0,anim=0;for(let i=1;i<=400;i++){const r=el('i',i%5===0||i===1?'t':'',tape);r.textContent=r.className?i:''}
const flick=(d,key)=>{const a=row,b=Math.max(0,Math.min(384,Math.round(row+d))),me=++anim,s=performance.now();row=b;$('#at').textContent=fill(T.at,b+1);if(key)ps.set(key,true);const f=n=>{if(me!==anim)return;const t=still?1:Math.min(1,Math.max(0,n-s)/620);tape.style.transform=`translateY(${-48*(a+(b-a)*(1-(1-t)**3))}px)`;if(t<1)requestAnimationFrame(f)};requestAnimationFrame(f);if(key)setTimeout(()=>ps.set(key,false),240)}
$('#slow').addEventListener('click',()=>flick(row>=384?-384:3));$('#fast').addEventListener('click',()=>flick(row>=384?-384:12))
for(const k of'WASD')ps.hot(k,title(k),true,()=>flick(k==='W'?-12:k==='S'?12:0,k))
/* every other shortcut: which app uses which key */
{const B=$('#board'),ks=$$('.keys button',B),picks=$$('.pick button',B),combo=$('#combo'),uses=$('#uses'),only=$('#onlyfree');let layer=0,key='D'
 const tell=()=>{const u=T.viewer[layer][key];combo.innerHTML=[...T.layers[layer].split(' + '),key].map(k=>`<kbd>${k}</kbd>`).join(' ');uses.textContent='';if(!u||u.length>1)el('p',u?'':'free',uses).textContent=u?T.and:T.isFree;if(u){const l=el('ul','',uses);u.forEach(([a,s])=>{const i=el('li','',l);el('i','c'+a,i);el('b','',i).textContent=T.apps[a];i.append(' '+s)})}
  ks.forEach(k=>{const me=k.dataset.k===key;k.setAttribute('aria-pressed',me);k.tabIndex=me?0:-1})}
 const draw=()=>{for(const k of ks){const u=T.viewer[layer][k.dataset.k];k.className=u?u.map(x=>'c'+x[0]).join(' ')+(u.length>1?' two':''):'c4';k.lastElementChild.textContent=u?u[0][1]:'';k.setAttribute('aria-label',`${k.dataset.k}: ${u?u.map(([a,s])=>T.apps[a]+', '+s).join('; '):T.isFree}`)}picks.forEach((p,i)=>p.setAttribute('aria-pressed',i===layer));tell()}
 picks.forEach((p,i)=>p.addEventListener('click',()=>{layer=i;draw()}))
 only.addEventListener('click',()=>{const v=B.classList.toggle('only');only.setAttribute('aria-pressed',v);if(v&&T.viewer[layer][key]){key=ks.find(k=>!T.viewer[layer][k.dataset.k]).dataset.k;tell()}})
 ks.forEach((k,i)=>{k.addEventListener('click',()=>{key=k.dataset.k;tell()});k.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:10,ArrowUp:-10}[e.key];if(!d)return;e.preventDefault();const n=ks[Math.max(0,Math.min(ks.length-1,i+d))];key=n.dataset.k;tell();n.focus()})})
 draw()}
/* end */
const pe=plate($('.end .plate')),eh=hot(pe.node,GEO.end.k.caps,'CapsLock',false,'span'),wake=v=>{pe.set('caps',v);pe.node.classList.toggle('held',v)}
eh.addEventListener('pointerdown',()=>wake(true));for(const e of['pointerup','pointercancel','pointerleave','blur'])eh.addEventListener(e,()=>wake(false));

start();phone.addEventListener('change',()=>{run++;start()})
if(/[?&]demo\b/.test(location.search))window.__demo={T,say,play,K,latch,act,go:i=>play(i),geo:GEO}
