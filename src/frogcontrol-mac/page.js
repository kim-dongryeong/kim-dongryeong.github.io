// The FrogControl for Mac page: a small simulated Mac, driven by keys in photographs of a keyboard.
import { GEO } from './geo.js';
const T = JSON.parse(document.getElementById('words').textContent), LANG = document.documentElement.lang, DIR = '/frogcontrol-mac/img/';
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
function hot(plate,geo,label,tab,tag='button'){const b=box(geo.t),x=geo.u||0,y=b.h*(plate===kb&&phone.matches?geo.f?.29:.24:.16),h=el(tag,'hot',plate);if(tag==='button'){h.type='button';h.setAttribute('aria-label',label);if(!tab)h.tabIndex=-1}else h.setAttribute('aria-hidden','true');/* a press with the mouse leaves the focus alone, so that 1, F2 and Space on the real keyboard keep working after it */
 h.addEventListener('mousedown',e=>{e.preventDefault();document.activeElement?.blur?.()});h.style.cssText=`left:${b.l-x}%;top:${b.t-y}%;width:${b.w+2*x}%;height:${b.h+2*y}%`;return h}
for(const n in GEO){const k=GEO[n].k,one=k['1']||k.F1||k.S,u=one?box(one.t).w*.155:0;for(const i in k)k[i].u=u}
function plate(node){const n=node.dataset.plate,g=GEO[n].k,down=node.dataset.down,only=node.dataset.only,ids=!only?Object.keys(g):only==='space'?['space','caps']:[...only,'caps'],keys={},lazy=[];let caps=0
 for(const id of ids){if(!g[id])continue;keys[id]={};lazy.push(()=>{keys[id].dn=cut(node,grow(g[id].p),id==='caps'&&node.dataset.caps||(n==='wasd'&&id==='W'?'wasd2':down),'dn')})}
 /* the pictures of pressed keys load when the section comes near */
 const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();lazy.forEach(f=>f())}},{rootMargin:'500px'});o.observe(node)
 const me={node,keys,set(id,on){if(id==='caps'){caps=Math.max(0,caps+(on?1:-1));on=caps>0}keys[id]?.dn?.classList.toggle('is',on)},hot(id,label,tab,fn){const h=hot(node,g[id],label,tab);h.addEventListener('click',()=>{done(node);chord([me],id,fn)});return h}};return me}
/* CapsLock goes down first and comes up last, around whatever the second key does */
async function chord(ps,id,fn){ps.forEach(p=>p.set('caps',true));await rest(90);if(id)ps.forEach(p=>p.set(id,true));const up=rest(id?190:0).then(()=>id&&ps.forEach(p=>p.set(id,false)));await fn();await up;await rest(200);ps.forEach(p=>p.set('caps',false))}
const rest=ms=>new Promise(r=>setTimeout(r,ms))

/* ══════════ hero ══════════ */
const desk=$('#desk'),kb=$('.kb'),ptr=$('#ptr'),cap=$('#cap'),pond=$('#pond'),card=$('#card'),trail=$('#trail'),roll=$('#roll'),thumb=$('#thumb'),turn=$('#turn span')
/* the simulated screen: a wide one, and a smaller one with bigger windows for phones */
/* one arrangement for all scenes: each scene starts from what the last one left behind */
const WIDE={W:680,H:388,at:{photo:[200,84],mail:[396,58],list:[30,46],doc:[256,34],map:[114,40]},from:[246,98],home:[318,296],SET:[['photo','mail','list'],['photo','mail','list'],['photo','list','mail'],['photo','list','mail'],['list','mail','photo']]}
const SMALL={W:440,H:320,at:{photo:[20,46],mail:[168,36],list:[12,38],doc:[62,32],map:[20,30]},from:[150,88],home:[250,262],SET:[['mail','list'],['mail','list'],['list','mail'],['photo','mail'],['mail','photo']]}
let M,W,H
{let d='';const w=400,h=170;for(let i=0;i<=96;i++){const t=i/96*Math.PI*2,c=Math.cos(t),s=Math.sin(t);d+=(i?'L':'M')+(w/2+w/2*Math.sign(c)*Math.abs(c)**(2/(w/84))).toFixed(1)+' '+(h/2+h/2*Math.sign(s)*Math.abs(s)**(2/(h/84))).toFixed(1)}$('#pebble').setAttribute('d',d+'Z')}
{const C=['#A9D8F8','#FFD24A','#BFEDB6','#FFB38A'];for(let r=0;r<3;r++)T.doc.forEach(([h,p],i)=>{el('h4','',roll).textContent=h;el('p','',roll).textContent=p;if(i%2)el('div','fig',roll).style.background=C[(i+r)%4]})}
const wins=Object.fromEntries($$('.win').map(w=>[w.dataset.w,{w,x:0,y:0}]));let z=1
const put=(n,x,y,glide)=>{const o=wins[n];o.w.classList.toggle('glide',!!glide&&!still);o.x=x;o.y=y;o.w.style.transform=`translate(${x/10}em,${y/10}em)`}
const front=n=>{wins[n].w.style.zIndex=++z}
const show=(n,on)=>{wins[n].on=!!on;wins[n].w.style.opacity=on?1:0;wins[n].w.style.visibility=on?'visible':'hidden'}
const ghost=$('#ghost'),leave=n=>{const o=wins[n];ghost.style.cssText=`width:${o.w.offsetWidth}px;height:${o.w.offsetHeight}px;transform:translate(${o.x/10}em,${o.y/10}em)`;ghost.style.zIndex=++z;o.w.style.zIndex=++z;ghost.classList.add('is')},settle=()=>ghost.classList.remove('is')
let px=300,py=220;const point=(x,y)=>{px=x;py=y;ptr.style.transform=`translate(${x/10}em,${y/10}em)`}
const MAIN=['caps','1','2','3','space','F1','F2','F3','S','W'],label=id=>T.keys[id]||(id[0]==='F'?+id.slice(1)>4?T.emptyKey:fill(T.winkey,id.slice(1)):spots[id]?fill(T.spot,id):T.emptyKey),title=id=>`${id==='caps'?'CapsLock':id==='space'?'Space':id==='tab'?'Tab':id}: ${label(id)}`
/* the hero keyboard. Wide and phone screens have their own photograph */
const K={k:{},build(){const p=phone.matches,g=GEO[p?'phone':'hero'].k,f=p?'s':'h',o=box(g.caps.p),low=i=>/^(\d|[ASDFGHJKL]|space|return)$/.test(i)
  $$('.k,.hot',kb).forEach(e=>e.remove());this.k={};this.g=g;this.f=f;this.typing=false
  for(const id in g){const q=g[id];if(!q.p)continue;const b=box(q.p),d=Math.hypot(b.l-o.l,(b.t-o.t)*.5),on=cut(kb,q.p,f+'1','on');on.style.setProperty('--d',id==='caps'?'0ms':Math.round(40+d*(p?7:4.2))+'ms');this.k[id]={on};if(q.v&&id!=='caps')this.k[id].hi=cut(kb,q.v,f+'1','hi')}
  for(const id in g)if(g[id].p&&id!=='caps')this.k[id].dn=cut(kb,grow(g[id].p),f+(low(id)?'2b':'2a'),'dn')
  for(const id of [...MAIN,...Object.keys(g).filter(k=>g[k].p&&!MAIN.includes(k))])if(g[id])press(id,g[id])
  kb.classList.toggle('held',held)},
 /* the mint letter keys, only needed when somebody types */
 letters(){if(this.typing)return;this.typing=true;const low=i=>/^(\d|[ASDFGHJKL]|return)$/.test(i);for(const id in this.g){const g=this.g[id],y=g.y;if(!y)continue;(this.k[id]||={}).lit=cut(kb,y,this.f+(id==='space'?'3s':low(id)?'3b':'3a'),'lit');const z=1+(id==='space'?4:id==='return'||/^[ASDFGHJKL]$/.test(id)?2:/^\d$/.test(id)?0:/^[QWERTYUIOP]$/.test(id)?1:3);this.k[id].lit.style.zIndex=z;this.k[id].ty=cut(kb,g.d,this.f+(id==='space'?'4s':low(id)?'4b':'4a'),'dn');this.k[id].ty.style.zIndex=z}},
 hold(v){kb.classList.toggle('held',v);if(!v){this.up();this.only()}},
 /* every key up again: a scene that is cut short never leaves one down */
 up(){for(const i in this.k){this.k[i].dn?.classList.remove('is');this.k[i].ty?.classList.remove('is')}},
 /* these keys (and CapsLock) keep their colour, the others step back */
 only(ids){kb.classList.toggle('only',!!ids);if(ids)for(const i in this.k)this.k[i].hi?.classList.toggle('is',ids.includes(i))},
 set(i,v){this.k[i]?.dn?.classList.toggle('is',v)},
 tap(i,ms=190){this.set(i,true);setTimeout(()=>this.set(i,false),ms)},
 /* a letter goes down and stays mint, so that a still picture shows what was typed */
 type(i,ms=130){const k=this.k[i];if(!k)return;k.lit?.classList.remove('is');k.ty?.classList.add('is');setTimeout(()=>{k.ty?.classList.remove('is');if(kb.classList.contains('typing'))k.lit?.classList.add('is')},ms)},
 open(v){kb.classList.toggle('typing',v);if(v)this.k.space?.lit?.classList.add('is');else $$('.lit.is',kb).forEach(e=>e.classList.remove('is'))}}
const say=([k,t])=>{cap.firstElementChild.innerHTML=keysOf(k);cap.lastElementChild.textContent=t;cap.classList.remove('off')}
const clickAt=()=>{ptr.classList.remove('click');void ptr.offsetWidth;ptr.classList.add('click')}
let left=600,tick;const clock=$('#clock'),prog=$('#prog'),fmt=s=>`${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`
const timer=(on,all=600,name)=>{card.classList.toggle('is',on);clearInterval(tick);if(on){left=all;$('span',card).textContent=name||T.pasta;const f=()=>{clock.textContent=left>=3600?`${left/3600|0}:${fmt(left%3600)}`:fmt(left);prog.style.transform=`scaleX(${left/all})`};f();tick=setInterval(()=>{if(paused&&!user)return;left=Math.max(0,left-1);f()},1000)}}
T.pasta=$('span',card).textContent
let sy=0;const rollTo=y=>{const max=Math.max(1,roll.scrollHeight-roll.parentNode.clientHeight);sy=Math.max(0,Math.min(1,y));const em=parseFloat(getComputedStyle(roll).fontSize);roll.style.transform=`translateY(${-sy*max/em}em)`;thumb.style.transform=`translateY(${sy*(W<500?18:21)}em)`}
/* the middle of a thing on the little screen, in its own units */
const mid=(e,fx=.6,fy=.6)=>{const r=e.getBoundingClientRect(),d=desk.getBoundingClientRect(),s=W/d.width;return[(r.left-d.left+r.width*fx)*s,(r.top-d.top+r.height*fy)*s]}
const spots={1:()=>mid($('.send')),2:()=>mid($('.music b')),3:()=>mid($$('.ck',desk)[2],.05,.6)}
const tapped=n=>{if(n==3)return $$('.ck',desk)[2].classList.toggle('on');const t=desk.querySelector(`[data-spot="${n}"]`);t.classList.add('hit');if(n==1)t.firstChild.data=T.sent;clearTimeout(t.t);t.t=setTimeout(()=>{t.classList.remove('hit');if(n==1)t.firstChild.data=T.send},1500)}
/* a spot the visitor saved clicks whatever is under it */
const pressSpot=n=>{if(n<4)return tapped(n);const[x,y]=spots[n](),r=desk.getBoundingClientRect(),hit=document.elementsFromPoint(r.left+x*r.width/W,r.top+y*r.width/W).find(e=>e.closest?.('.send,.music b,.ck'));if(hit){const s=hit.closest('[data-spot]');s?tapped(s.dataset.spot):hit.closest('.ck').classList.toggle('on')}}
/* the path goes around the message, not through its words */
const arc=(a,b,n)=>n==1&&a[1]>b[1]+40&&a[0]<b[0]?[b[0],a[1]+14]:[(a[0]+b[0])/2,(a[1]+b[1])/2-Math.min(90,Math.hypot(a[0]-b[0],a[1]-b[1])*.3)]
const q=(a,m,b,t)=>[(1-t)**2*a[0]+2*(1-t)*t*m[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*m[1]+t*t*b[1]]

/* one run at a time: starting another cancels the one before */
let run=0;class Stop extends Error{}
const ticket=()=>{const me=++run;return{
 wait:ms=>new Promise((r,j)=>{let left=still?0:ms,last=performance.now();const f=()=>{if(me!==run)return j(new Stop);const n=performance.now();if((user||!paused)&&!asleep)left-=n-last;last=n;left<=0?r():setTimeout(f,Math.min(30,Math.max(4,left)))};f()}),
 tween:(ms,fn,e=io)=>new Promise((r,j)=>{if(still){fn(1);return r()}let g=0,last=performance.now();const f=n=>{if(me!==run)return j(new Stop);if((user||!paused)&&!asleep)g+=Math.max(0,n-last);last=n;const t=Math.min(1,g/ms);fn(e(t));t<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)})}}
let paused=false,asleep=false,user=false,held=true,scene=0
async function hop(t,n,stay){const a=[px,py],b=spots[n](),m=arc(a,b,n);trail.setAttribute('d',`M${a}Q${m} ${b}`);trail.classList.add('is')
 await t.tween(360,k=>point(...q(a,m,b,k)));if(stay){await t.wait(300);return trail.classList.remove('is')}clickAt();pressSpot(n);await t.wait(520);await t.tween(360,k=>point(...q(b,m,a,k)));trail.classList.remove('is')}
const hold=v=>{held=v;K.hold(v);desk.classList.toggle('holding',v)}
const place=(n,at)=>{wins[n].w.style.width=wins[n].w.style.height='';put(n,...at)}
/* what a scene needs that is not there yet comes in while CapsLock is up: out, placed, in again. Nothing slides by itself */
async function layout(i,t){settle();K.open(false);ptr.classList.remove('press','roll');pond.classList.remove('is');trail.classList.remove('is');timer(false);desk.classList.remove('b1','b2','bF');$$('.ck',desk).forEach((c,j)=>c.classList.toggle('on',j<2));$$('.pin',desk).forEach(p=>p.remove());for(const n of'4567890')delete spots[n]
 const set=M.SET[i],at=n=>n==='list'&&i===0?M.from:M.at[n],now=Object.keys(wins).filter(n=>wins[n].on).sort((a,b)=>wins[a].w.style.zIndex-wins[b].w.style.zIndex)
 const same=now.join()===set.join()&&set.every(n=>{const o=wins[n],p=at(n);return o.x===p[0]&&o.y===p[1]&&!o.w.style.width})
 if(!same){const moved=[...new Set([...now,...set])].filter(n=>!wins[n].on||!set.includes(n)||now.indexOf(n)!==set.indexOf(n)||wins[n].x!==at(n)[0]||wins[n].y!==at(n)[1]||wins[n].w.style.width);if(t)await t.wait(220);moved.forEach(n=>show(n,0));if(t)await t.wait(150);for(const n of set){place(n,at(n));front(n);show(n,1)}rollTo(0);if(t)await t.wait(170)}
 else if(t)await t.wait(240)
 $('#q').textContent='';$('#a').textContent=T.typed;$('#a').className=''}
const goTo=(t,b,ms=460)=>{const a=[px,py];return t.tween(ms,k=>point(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k))}
const wantsMap=s=>s.length>2&&(T.find.startsWith(s.trim().toLowerCase())||/shortcut|viewer|단축키|뷰어/i.test(s))
const write=s=>{const Q=$('#q'),A=$('#a'),p=T.parts.find(p=>s.includes(p));Q.textContent='';A.className='';A.textContent=T.typed;if(p){const at=s.indexOf(p);Q.append(s.slice(0,at));el('b','',Q).textContent=p;Q.append(s.slice(at+p.length));A.textContent='10:00';A.className='pv'}else{Q.append(s);if(wantsMap(s))A.textContent=T.findSub}}
/* type a line, one key after the other */
async function typeIn(t,keys){K.letters();K.set('space',true);await t.wait(110);K.open(true);pond.classList.add('is');await t.wait(380);hold(false);await t.wait(220);for(const [k,s] of keys){K.type(k);write(s);await t.wait(LANG==='ko'?120:85)}await t.wait(480);K.type('return',240);await t.wait(170);pond.classList.remove('is')}
let lit=0
const openMap=()=>{const m=$('#map2');if(!m.childElementCount)for(const r of['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM']){const d=el('div','',m);for(const k of r){const u=T.viewer[0][k],b=el('i',u?u.map(x=>'c'+x[0]).join(' ')+(u.length>1?' two':''):'c4',d);b.textContent=k;if(k==='D')b.classList.add('me')}}const A=wins.map.w;A.classList.remove('lit');clearTimeout(lit);lit=setTimeout(()=>{if(!wins.map.on)return;A.classList.add('lit');say(T.mapFree)},still?0:1500);place('map',M.at.map);front('map');show('map',1);if(!still)wins.map.w.animate([{scale:.95,opacity:0},{scale:1,opacity:1}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'})}
/* the five scenes. CapsLock is down when they start, and each leaves its result on the screen */
const PLAY=[
 async t=>{const o=wins.list,w=[o.x,o.y],to=M.at.list,d=[to[0]-w[0],to[1]-w[1]],g=[w[0]+110,w[1]+112];await goTo(t,g,360);K.only([]);ptr.classList.add('press');await t.wait(240);leave('list');trail.classList.add('is')
  await t.tween(1100,k=>{const x=d[0]*k,y=d[1]*k+Math.sin(k*3.14)*12;trail.setAttribute('d',`M${g}L${g[0]+x} ${g[1]+y}`);point(g[0]+x,g[1]+y);put('list',w[0]+x,w[1]+y)})},
 async t=>{K.only(['space']);await typeIn(t,T.type);say(T.timerDone);timer(true)},
 async t=>{/* first the one time you save it, then the click */
  await goTo(t,spots[1]());K.only(['1']);K.set('ctrl',true);await t.wait(90);K.set('1',true);desk.classList.add('b1');await t.wait(800);K.set('1',false);K.set('ctrl',false);await t.wait(250);await goTo(t,M.home);await t.wait(150)
  for(const n of['1','2']){say(n==='1'?T.click1:T.cap2);if(n==='2')desk.classList.add('b2');K.only([n]);await t.wait(n==='1'?250:420);K.set(n,true);await t.wait(110);const h=hop(t,n);h.catch(()=>{});await t.wait(900);K.set(n,false);await h;await t.wait(n==='1'?500:0)}},
 async t=>{K.only(['F2']);desk.classList.add('bF');await t.wait(500);K.set('F2',true);await t.wait(90);front('photo');if(!still)wins.photo.w.animate([{scale:.94},{scale:1}],{duration:300,easing:'cubic-bezier(.23,1,.32,1)'});await t.wait(700);K.set('F2',false)},
 async t=>{K.only(['space']);await typeIn(t,T.type2);say(T.mapDone);openMap()}]
const STAY=[1500,3200,900,1700,4800]
const marks=$$('.scenes [data-scene]'),mark=i=>marks.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
/* a round: everything settles while CapsLock is up, CapsLock goes down alone and the colours open, then the second key */
const busyKeys=v=>kb.classList.toggle('acting',v)
async function play(i,first){const t=ticket();user=typing=false;ear.disabled=true;K.up();turn.textContent=touch?T.turnTouch:T.turn;desk.classList.remove('live');try{for(;;){scene=i
  if(first){first=false;await t.wait(900)}else{busyKeys(true);if(held){hold(false);await t.wait(300)}cap.classList.add('off');await layout(i,t);mark(i);say(T.cap[i]);hold(true);await t.wait(700);await PLAY[i](t)}
  busyKeys(false);if(still)return;await t.wait(STAY[i]);busyKeys(true);if(held)hold(false);await t.wait(450);i=(i+1)%PLAY.length}}catch(e){if(!(e instanceof Stop))throw e}}
const setPaused=v=>{paused=v;kb.classList.toggle('paused',v);$('.scenes').classList.toggle('paused',v);$('#play').setAttribute('aria-label',v?T.play:T.pause)}
marks.forEach((b,i)=>b.addEventListener('click',()=>{setPaused(still);mark(i);play(i)}))
$('#play').addEventListener('click',()=>{if(user||still){setPaused(still);play(user?scene:(scene+1)%5)}else setPaused(!paused)})
new IntersectionObserver(e=>{asleep=!e[0].isIntersecting},{threshold:.15}).observe($('.hero'))

/* the visitor takes over */
let typing=false,text='',realCaps=false,jumping=false
function mine(){if(user)return;run++;user=true;setPaused(true);busyKeys(false);mark(-1);cap.setAttribute('aria-live','polite');settle();K.up();K.only();K.open(false);for(const n in wins)if(wins[n].on&&wins[n].w.style.opacity!=='1')show(n,1);trail.classList.remove('is');ptr.classList.remove('press','roll');pond.classList.remove('is');desk.classList.add('live')}
const latch=v=>{mine();if(v){if(typing)stopTyping();else K.open(false)}hold(v);turn.textContent=v?T.turn2:touch?T.turnTouch:T.turn;say(v?T.yours:T.free);caps?.setAttribute('aria-pressed',v)}
const stopTyping=()=>{typing=false;ear.disabled=true;text='';K.open(false);pond.classList.remove('is');say(T.free)}
function finish(){const s=text.trim()||T.type.at(-1)[1],d=read(s);K.type('return',220);typing=false;ear.disabled=true;pond.classList.remove('is');setTimeout(()=>typing||user&&held||K.open(false),1500);text='';if(wantsMap(s)&&d.t==='note'){openMap();return say(T.mapDone)}if(d.t==='timer'){timer(true,Math.max(1,Math.round((d.end-Date.now())/1e3)),nameOf(d)||' ');say(T.timerUp)}else say(T.noteUp)}
/* CapsLock + Control + number on a real keyboard: this spot, from now on */
function save(id){const at=[px,py];mine();spots[id]=()=>at;$(`.pin[data-n="${id}"]`,desk)?.remove();const p=el('em','pin y',desk);p.dataset.n=p.textContent=id;p.style.cssText=`left:${at[0]/12}em;top:${at[1]/12}em`;K.tap('ctrl',400);K.tap(id,400);say(T.saved.map(s=>fill(s,id)))}
async function act(id,stay){mine();if(typing)stopTyping();if(!held)latch(true);turn.textContent=T.turn2;K.up();K.tap(id,spots[id]?620:190)
 if('1234567890'.includes(id)){if(!spots[id])return say(T.empty.map(s=>fill(s,id)));if(jumping)return;const w={1:'mail',3:'list'}[id];if(w){if(!wins[w].on||lost(w))place(w,M.at[w]);show(w,1);front(w)}say(stay?T.went.map(s=>fill(s,id)):[`[[CapsLock]] [${id}]`,label(id)]);jumping=true;try{await hop(ticket(),id,stay)}catch(e){}trail.classList.remove('is');jumping=false;return}
 if(id==='space'){K.letters();document.activeElement?.blur?.();hold(false);K.open(true);turn.textContent=touch?T.turnTouch:T.turn;timer(false);pond.classList.add('is');$('#q').textContent=text='';$('#a').textContent=T.typed;$('#a').className='';say(touch?T.cap[1]:T.typeNow);typing=true;ear.disabled=false;ear.value='';if(!touch)ear.focus({preventScroll:true})
  if(touch){const t=ticket();try{await t2(500);for(const [k,s] of T.type){if(!typing)return;K.type(k);write(s);text=s;await t2(110)}await t2(400);if(typing)finish()}catch(e){}}return}
 if('WASD'.includes(id)){say([`[[CapsLock]] [${id}]`,label(id)]);if(!wins.doc.on||lost('doc'))place('doc',M.at.doc);show('doc',1);front('doc');if('AD'.includes(id))return;const a=sy,b=sy+(id==='S'?.3:-.3);try{await ticket().tween(380,k=>rollTo(a+(b-a)*k))}catch(e){}return}
 const m={F1:'list',F2:'photo',F3:'mail',F4:'doc'}[id];if(m){say([`[[CapsLock]] [${id}]`,label(id)]);if(!lost(m)&&wins[m].on&&topWin()===m)show(m,0);else{if(!wins[m].on||lost(m))place(m,M.at[m]);show(m,1);front(m)}return}
 if(id[0]==='F'&&id!=='F10')return say(T.noWin.map(s=>fill(s,id)))
 const n=topWin(),name=id==='tab'?'Tab':id;say([`[[CapsLock]] [${name}]`,label(id)])
 if(id==='E'&&n)put(n,px-120,py-60,true);if(id==='R'&&n){const o=wins[n],e=box2(o.w);point(o.x+e.w/2,o.y+e.h/2)}if('ZXC'.includes(id))clickAt()}
const t2=rest,lost=n=>{const o=wins[n],b=box2(o.w);return o.x+b.w<70||o.x>W-70||o.y>H-30||o.y<10}
const box2=e=>{const s=desk.clientWidth/W;return{w:e.offsetWidth/s,h:e.offsetHeight/s}}
const topWin=()=>Object.keys(wins).filter(n=>wins[n].on).sort((a,b)=>wins[b].w.style.zIndex-wins[a].w.style.zIndex)[0]
let caps=null
/* the keys worth trying are real buttons; the others can be pressed too, but stay out of the way of a keyboard or a screen reader */
function press(id,g){const h=hot(kb,{t:g.t,u:g.u,f:/^F\d/.test(id)},title(id),true,MAIN.includes(id)?'button':'span');if(id!=='caps'){h.title=title(id);h.addEventListener('click',e=>act(id,e.shiftKey));return}
 caps=h;h.setAttribute('aria-pressed','false');let t0=0,was=false
 h.addEventListener('pointerdown',e=>{if(e.button)return;t0=performance.now();was=user&&held;latch(true);h.setPointerCapture(e.pointerId)})
 h.addEventListener('pointerup',()=>{if(was||performance.now()-t0>450)latch(false)})
 h.addEventListener('pointercancel',()=>latch(false))
 h.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)latch(!(user&&held))}})}
/* windows on the little Mac */
const at=e=>{const r=desk.getBoundingClientRect(),s=W/r.width;return[Math.max(0,Math.min(W-2,(e.clientX-r.left)*s)),Math.max(0,Math.min(H-2,(e.clientY-r.top)*s))]}
/* near an edge the outline shows where the window will go, as in the app */
const BAR=23,zone=p=>p[0]<8?[0,BAR,W/2,H-BAR]:p[0]>W-10?[W/2,BAR,W/2,H-BAR]:p[1]<4?[0,BAR,W,H-BAR]:null
const edge=p=>{const z=zone(p);grab.z=z;const[x,y,w,h]=z||[grab.x,grab.y,grab.w,grab.h];ghost.style.width=w/10+'em';ghost.style.height=h/10+'em';ghost.style.transform=`translate(${x/10}em,${y/10}em)`}
let grab=null
desk.addEventListener('pointermove',e=>{if(!user||jumping)return;const p=at(e);point(...p);if(grab&&!grab.size)edge(p);if(grab){const dx=p[0]-grab.p[0],dy=p[1]-grab.p[1];if(grab.size){const w=Math.max(150,grab.w+dx*grab.sx),h=Math.max(110,grab.h+dy*grab.sy);grab.o.w.style.width=w/10+'em';grab.o.w.style.height=h/10+'em';put(grab.n,grab.x+(grab.sx<0?grab.w-w:0),grab.y+(grab.sy<0?grab.h-h:0))}else put(grab.n,grab.x+dx,grab.y+dy)}})
desk.addEventListener('pointerdown',e=>{const w=e.target.closest('.win'),was=held;if(!user){mine();latch(was)}if(!w)return;const n=w.dataset.w,o=wins[n],p=at(e);point(...p);front(n);const bar=e.target.closest('.tb');if(!held&&!bar){say(T.holdFirst);clickAt();if(e.target.closest('.send'))pressSpot(1);return}
 e.preventDefault();desk.setPointerCapture(e.pointerId);const b=box2(w);grab={n,o,p,x:o.x,y:o.y,w:b.w,h:b.h,size:e.button===2,sx:p[0]>o.x+b.w/2?1:-1,sy:p[1]>o.y+b.h/2?1:-1};leave(n);if(e.pointerType==='mouse')ptr.classList.add('press')})
const drop=()=>{if(grab?.z){const[x,y,w,h]=grab.z,o=grab.o.w;if(!still){o.classList.add('snap');setTimeout(()=>o.classList.remove('snap'),260)}o.style.width=w/10+'em';o.style.height=h/10+'em';put(grab.n,x,y)}grab=null;settle();ptr.classList.remove('press')};desk.addEventListener('pointerup',drop);desk.addEventListener('pointercancel',drop);desk.addEventListener('contextmenu',e=>e.preventDefault())
desk.addEventListener('wheel',e=>{if(!user||!held||!wins.doc.on)return;e.preventDefault();rollTo(sy+e.deltaY/2400)},{passive:false})
/* the real keyboard, as far as a browser tells us */
const idOf=e=>e.code==='Space'?'space':e.code==='Enter'?'return':/^F\d/.test(e.key)?e.key:e.code.replace(/Key|Digit/,'')
/* what is typed goes through a real, unseen input, so that Hangul is put together by the Mac itself */
const ear=el('input','ear',$('.kb'));ear.type='text';ear.maxLength=22;ear.tabIndex=-1;ear.autocomplete='off';ear.spellcheck=false;ear.disabled=true;ear.setAttribute('aria-label',T.typeNow[1]);ear.addEventListener('blur',e=>{if(typing&&e.relatedTarget)stopTyping()})
ear.addEventListener('keydown',e=>{if(!typing)return;if(e.key==='Escape')return stopTyping();if(e.key==='Enter'){if(!e.isComposing){e.preventDefault();finish()}return}if(!e.metaKey&&!e.ctrlKey)K.type(idOf(e))})
ear.addEventListener('input',()=>{if(!typing)return;text=ear.value;const d=read(text),t=d.t==='timer';$('#q').textContent=text;$('#a').className=t?'pv':'';$('#a').textContent=t?long(Math.round((d.end-Date.now())/1e3)):wantsMap(text)?T.findSub:T.typed})
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName)||asleep)return
 if(e.key==='CapsLock'){latch(true);realCaps=true;return}
 if(e.metaKey||e.altKey)return
 const id=idOf(e)
 if(typing){if(e.key==='Escape')stopTyping();else if(!touch&&!e.ctrlKey&&e.key.length===1)ear.focus({preventScroll:true});return}
 if(!user||!held)return
 if(e.ctrlKey){if(/^\d$/.test(id)){e.preventDefault();save(id)}return}
 /* a focused button keeps its own Space and Enter; F5, F11 and the other keys of the browser stay the browser's */
 if((id==='space'||id==='return')&&e.target.closest?.('button,a')||/^F/.test(id)&&id.length>1&&!/^F([1-4]|10)$/.test(id))return
 if(K.k[id]?.on&&id!=='caps'&&id!=='ctrl'){e.preventDefault();act(id,e.shiftKey)}})
addEventListener('keyup',e=>{if(e.key==='CapsLock'&&realCaps){realCaps=false;latch(false)}})
/* start in the middle of a move: the first thing on the screen is already a result */
function start(){M=phone.matches?SMALL:WIDE;W=M.W;H=M.H;$('svg.trail',desk).setAttribute('viewBox',`0 0 ${W} ${H}`);for(const n in wins)show(n,0);K.build();scene=0;layout(0);const L=M.at.list,o=M.from,a=[o[0]+110,o[1]+112],b=[L[0]+110,L[1]+112];leave('list');put('list',...L);trail.setAttribute('d',`M${a}L${b}`);trail.classList.add('is');point(...b);ptr.classList.add('press');mark(0);say(T.cap[0]);hold(true);K.only([]);user=false;setPaused(still);busyKeys(false);if(!still)play(0,true).catch(()=>{});else turn.textContent=touch?T.turnTouch:T.turn}
/* ══════════ sections ══════════ */
/* move */
const pm=plate($('.move .plate')),loose=$$('[data-loose]');let lz=4;hot(pm.node,GEO.move.k.caps,'CapsLock',false,'span').addEventListener('click',()=>chord([pm],0,()=>rest(300)))
/* hold a window by its top left corner, whatever corner the style sheet placed it by, so that resizing keeps the opposite corner still */
const pin=n=>{if(n.style.right==='auto')return;const l=n.offsetLeft,t=n.offsetTop;Object.assign(n.style,{left:l+'px',top:t+'px',right:'auto',bottom:'auto'})}
const drag=(node,on)=>{let o=null,x=0,y=0;node.addEventListener('contextmenu',e=>e.preventDefault());node.addEventListener('pointerdown',e=>{if(e.button===1)return;e.preventDefault();node.setPointerCapture(e.pointerId);done(node);on?.(true);node.classList.add('drag');node.style.zIndex=++lz;const r=node.getBoundingClientRect();pin(node);o={px:e.clientX,py:e.clientY,x,y,size:e.button===2,w:r.width,h:r.height,sx:e.clientX>r.left+r.width/2?1:-1,sy:e.clientY>r.top+r.height/2?1:-1}})
 node.addEventListener('pointermove',e=>{if(!o)return;const dx=e.clientX-o.px,dy=e.clientY-o.py;if(o.size){const w=Math.max(180,o.w+dx*o.sx),h=Math.max(130,o.h+dy*o.sy);node.style.width=w+'px';node.style.height=h+'px';x=o.x+(o.sx<0?o.w-w:0);y=o.y+(o.sy<0?o.h-h:0)}else{x=o.x+dx;y=o.y+dy}node.style.transform=`translate(${x}px,${y}px)`})
 const end=()=>{if(o){o=null;node.classList.remove('drag');on?.(false)}};node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);return{to(a,b){x=a;y=b;node.style.transform=`translate(${x}px,${y}px)`},grow(w,h){pin(node);node.style.width=w+'px';node.style.height=h+'px'}}}
const slide=loose.map(n=>{n.style.touchAction='none';return drag(n,v=>pm.set('caps',v))})
/* each section shows itself once when most of it is on the screen. A press anywhere stops it */
const shows=[],done=n=>{const s=n.closest('section');for(const a of shows)if(a.s===s)a.off=true}
addEventListener('pointerdown',()=>shows.forEach(a=>{if(a.on)a.off=true}),true)
const once=(s,fn)=>{const a={s,on:false,off:false};shows.push(a);const o=new IntersectionObserver(e=>{const r=e.at(-1);if(r.intersectionRect.height<.55*Math.min(r.boundingClientRect.height,innerHeight))return;o.disconnect();if(a.off)return;a.on=true;fn(a).finally(()=>{a.on=false})},{threshold:[...Array(21).keys()].map(i=>i/20)});o.observe(s)}
/* first the left button moves the window, then the right button makes it bigger: the corner under the pointer follows, the opposite one stays */
once($('.move'),async a=>{const w=loose[0],h=$('.hand'),small=innerWidth<=760,far=small?Math.min(90,innerWidth-40-w.offsetWidth):-Math.min(150,innerWidth*.1),dy=small?-26:34,put=(b,on)=>{h.classList.toggle('l',b==='l'&&on);h.classList.toggle('r',b==='r'&&on)};await rest(still?0:350);if(a.off)return;h.classList.add('is');pm.set('caps',true);await rest(still?0:320);put('l',true);w.style.zIndex=++lz
 await P.tween(900,k=>{if(!a.off)slide[0].to(far*k,dy*k)});await rest(still?0:220);put('l',false)
 const W=w.offsetWidth,H=w.offsetHeight,dw=small?Math.min(36,innerWidth-20-w.getBoundingClientRect().right):Math.min(110,innerWidth*.07),dh=small?24:54;await rest(still?0:420);if(!a.off){put('r',true);await rest(still?0:160);await P.tween(800,k=>{if(!a.off)slide[0].grow(W+dw*k,H+dh*k)});await rest(still?0:260)}
 put('r',false);h.classList.remove('is');pm.set('caps',false)})
/* F keys */
const pf=plate($('.fkeys .plate')),sheets=$$('.sheet');let fz=3
for(const k of['F1','F2','F3','F4'])pf.hot(k,k==='F4'?fill(T.noWinLine,k):`${k}: ${label(k)}`,true,()=>{const s=sheets.find(s=>s.dataset.f===k);if(!s){$('.hint').textContent=fill(T.noWinLine,k);return}$('.hint').textContent=`${k}: ${label(k)}`;const top=!s.classList.contains('away')&&(+s.style.zIndex===fz||k==='F3'&&fz===3&&!s.style.zIndex);if(top){s.classList.add('away');s.style.zIndex=''}else{lift(s)}})
const lift=s=>{sheets.forEach(o=>o.classList.remove('up'));s.classList.remove('away');s.style.zIndex=++fz;s.classList.add('up');setTimeout(()=>s.classList.remove('up'),220)}
once($('.fkeys'),async a=>{await rest(still?0:500);if(!a.off)await chord([pf],'F1',async()=>{lift(sheets[0]);$('.hint').textContent=`F1: ${label('F1')}`})})
/* spots */
const lineFocus=()=>line.focus({preventScroll:innerWidth>760}),[pa,pb]=$$('.plate.mid').map(plate),field=$('#field'),arrow=$('#arrow'),lp=$('.flight path');let ax=.5,ay=.8,saved=0,busy=false
const apos=()=>[ax*field.clientWidth,ay*field.clientHeight],aput=(x,y)=>{arrow.style.transform=`translate(${x}px,${y}px)`};const home=()=>{const n=innerWidth<=760;ax=n?.46:.62;ay=n?.72:.84;aput(...apos())};home();addEventListener('resize',home)
const plain=ticketless=>({tween:(ms,fn)=>new Promise(r=>{if(still){fn(1);return r()}const s=performance.now(),f=n=>{const t=Math.min(1,Math.max(0,n-s)/ms);fn(io(t));t<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)}),wait:ms=>new Promise(r=>setTimeout(r,ms))}),P=plain()
async function far(n,a0){const f=$(`[data-far="${n}"]`);if(!f){$('#tally').textContent=fill(T.emptyLine,n);return}if(busy)return;busy=true;const fr=field.getBoundingClientRect(),r=$('b',f).getBoundingClientRect(),a=apos(),b=[r.left-fr.left+r.width*.72,r.top-fr.top+r.height*.6],W0=field.clientWidth,H0=field.clientHeight,m=innerWidth>760&&n!=2?[W0*.02,H0*1.1]:[b[0],a[1]];lp.setAttribute('d',`M${a}Q${m} ${b}`);lp.classList.add('is')
 await P.tween(360,k=>aput(...q(a,m,b,k)));const B=$('b',f);f.classList.add('hit');B.textContent=B.dataset.b;saved+=Math.round(2*Math.hypot(a[0]-b[0],a[1]-b[1]));$('#tally').textContent=fill(T.tally,saved.toLocaleString(T.locale));await P.wait(460);await P.tween(360,k=>aput(...q(b,m,a,k)));lp.classList.remove('is');busy=false;setTimeout(()=>{f.classList.remove('hit');B.textContent=B.dataset.a},900)}
for(const n of'1234567890')pa.hot(n,`${n}: ${label(n)}`,+n&&n<4,()=>{pb.set('caps',true);return far(n).finally(()=>pb.set('caps',false))})
once($('.spots'),async a=>{await rest(still?0:300);for(const n of'12')if(!a.off)await chord([pa,pb],n,()=>far(n))})
/* type it */
const afloat=$('#afloat'),line=$('#line');pb.hot('space',title('space'),true,async()=>{pa.set('caps',true);setTimeout(()=>pa.set('caps',false),390);lineFocus()})
const cards=[]
/* the same rules as the app: lengths, clock times, or else a note */
function read(s){let m;const now=Date.now(),t=s.trim(),len=(n,name)=>n>0&&n<=864e2*7?{t:'timer',name,end:now+n*1e3,all:n}:{t:'note',text:s},rest=m=>(t.slice(0,m.index).trim()+' '+t.slice(m.index+m[0].length).trim()).trim()
 const at=(h,min,step)=>{const d=new Date;d.setHours(h,min,0,0);while(+d<=now)d.setTime(+d+step*36e5);return d},until=(d,m)=>({t:'timer',sky:1,at:d,name:rest(m),end:+d,all:(d-now)/1e3})
 if(m=t.match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/))return len(m[3]?m[1]*3600+m[2]*60+ +m[3]:m[1]*60+ +m[2],'')
 if(/^[1-9]\d{0,2}(\.\d+)?$/.test(t))return len(t*60,'')
 if(m=t.match(/\bhalf an hour\b|(?<!\d\s?시간\s?)반\s?시간/i))return len(1800,rest(m))
 if(m=t.match(/(?:\b(?:until|till|by|at)\s+)?\b(noon|midnight)\b|(정오|자정)(?:까지|에)?/i))return until(at(/noon|정오/i.test(m[0])?12:0,0,24),m)
 if(m=t.match(/(?:\b(?:until|till|by|at)\s+)?(?<!\d)(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i))return m[1]>0&&m[1]<13?until(at(m[1]%12+(/p/i.test(m[3])?12:0),+(m[2]||0),24),m):{t:'note',text:s}
 if(m=t.match(/(?:(오전|새벽|아침|오후|저녁|밤|낮)\s*)?(?<!\d)(\d{1,2})시(?!간)\s*(?:([0-5]?\d)분|(반))?\s*(?:까지|에)?/)){const h=+m[2],min=m[4]?30:+(m[3]||0);if(h>24)return{t:'note',text:s};if(m[1])return until(at(h%12+(/오전|새벽|아침/.test(m[1])?0:12),min,24),m);if(h>12||!h)return until(at(h,min,24),m)
  /* a bare "3시" in the evening is not three at night */
  let d=at(h%12,min,12);if(d.getHours()<6&&d-now>4*36e5)d=at(h%12+12,min,24);return until(d,m)}
 const U=/^\s*(?:and\s+)?(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s|시간|분|초)(?![a-z])(\s*반)?/i;m=t.match(/(?<![\d.])\d+(?:\.\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s|시간|분|초)(?![a-z])/i)
 if(m){let at=m.index,n=0,x;while(x=t.slice(at).match(U)){const u=/^(h|시)/i.test(x[2])?3600:/^(m|분)/i.test(x[2])?60:1;n+=x[1]*u+(x[3]?u/2:0);at+=x[0].length;const bare=u===3600&&t.slice(at).match(/^\d{1,2}(?![\d:])(?!\s*(?:m|s|분|초))/i);if(bare){n+=bare[0]*60;at+=bare[0].length}}return len(n,(t.slice(0,m.index).trim()+' '+t.slice(at).replace(/^\s*(타이머|timer|for)\b/i,'').trim()).trim())}
 if(/^(clock|시계)$/i.test(t))return{t:'clock'};return{t:'note',text:s}}
const nameOf=d=>d.name?cap1(d.name):d.at?fill(T.until,d.at.toLocaleTimeString(LANG==='ko'?'ko-KR':'en-US',{hour:'numeric',minute:'2-digit'})):''
const cap1=s=>s&&s[0].toUpperCase()+s.slice(1),long=s=>s>=3600?`${s/3600|0}:${fmt(s%3600)}`:fmt(s)
function float(s){const d=read(s),n=el('div','fcard '+(d.t==='note'?'note':d.t==='clock'?'clk':d.sky?'sky':''),afloat);if(d.t==='note')el('strong','',n).textContent=cap1(d.text);else{if(d.t==='timer'&&nameOf(d))el('span','',n).textContent=nameOf(d);d.b=el('b','',n);if(d.t==='timer')d.u=el('u','',el('i','',n));else el('span','',n).textContent=new Date().toLocaleDateString(T.locale,{weekday:'short',month:'short',day:'numeric'})}d.n=n;drag(n);cards.push(d);while(cards.length>4)cards.shift().n.remove();lay();beat()}
const lay=()=>{const P=innerWidth<=760?[[0,0],[24,46],[2,77],[42,92]]:[[0,0],[22,40],[2,68],[40,92]];cards.forEach((c,i)=>{c.n.style.left=P[i][0]+'%';c.n.style.top=P[i][1]*.98+'%';c.n.style.zIndex=i+1})}
const beat=()=>cards.forEach(c=>{if(c.t==='timer'){const s=Math.max(0,Math.round((c.end-Date.now())/1e3));c.b.textContent=long(s);c.u.style.transform=`scaleX(${Math.min(1,s/c.all)})`}else if(c.t==='clock')c.b.textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})})
setInterval(beat,1000);afloat.textContent='';JSON.parse(line.dataset.first).forEach(float);cards[0].n.classList.add('big')
$('#ask').addEventListener('submit',e=>{e.preventDefault();const v=line.value.trim()||line.placeholder;float(v);line.value=''});$$('.ideas button').forEach(b=>b.addEventListener('click',()=>{line.value=b.textContent;float(b.textContent);line.value=''}))
/* scroll */
const ps=plate($('.scroll .plate')),tape=$('#tape');let row=0,anim=0;for(let i=1;i<=400;i++){const r=el('i',i%5===0||i===1?'t':'',tape);r.textContent=r.className?i:''}
const flick=d=>{const a=row,b=Math.max(0,Math.min(384,Math.round(row+d))),me=++anim,s=performance.now();row=b;$('#at').textContent=fill(T.at,b+1);const f=n=>{if(me!==anim)return;const t=still?1:Math.min(1,Math.max(0,n-s)/620);tape.style.transform=`translateY(${-48*(a+(b-a)*(1-(1-t)**3))}px)`;if(t<1)requestAnimationFrame(f)};requestAnimationFrame(f);return rest(still?0:640)}
const slow=()=>flick(row>=384?-384:3),fast=()=>chord([ps],0,()=>flick(row>=384?-384:12)),mark2=b=>{b.classList.add('go');setTimeout(()=>b.classList.remove('go'),700)}
/* tap n times, then hold: level n+1 goes n+1 times as far as holding alone, as in the app */
let tapping=0;const tapHold=async(n,off=()=>false)=>{const me=++tapping;for(let i=0;i<n;i++){if(me!==tapping||off())return;ps.set('caps',true);await rest(still?0:80);ps.set('caps',false);await rest(still?0:110)}if(me!==tapping||off())return;const d=12*(n+1);return chord([ps],0,()=>flick(row+d>384?-384:d))}
for(const b of $$('[data-taps]'))b.addEventListener('click',()=>{mark2(b);tapHold(+b.dataset.taps)})
$('#slow').addEventListener('click',slow);$('#fast').addEventListener('click',fast)
once($('.scroll'),async a=>{await rest(still?0:350);if(a.off)return;mark2($('#slow'));await slow();await rest(still?0:500);if(a.off)return;mark2($('#fast'));await fast();await rest(still?0:600);if(a.off)return;mark2($('[data-taps="3"]'));await tapHold(3,()=>a.off)})
for(const k of'WASD')ps.hot(k,title(k),true,()=>flick(k==='W'?-12:k==='S'?12:0))
/* free shortcuts: lay the apps over each other; what nobody uses is green, and can become yours */
{const B=$('#board'),ks=$$('.keys button',B),picks=$$('.pick button',B),apps=$$('.who button',B),combo=$('#combo'),uses=$('#uses'),num=$('#count');let layer=0,key='J';const on=[1,1,1,1],mine=[{},{},{}]
 const used=k=>(T.viewer[layer][k]||[]).filter(([a])=>on[a]),mineOf=k=>mine[layer][k]
 const tell=()=>{const u=used(key),m=mineOf(key);combo.innerHTML=[...T.layers[layer].split(' + '),key].map(k=>`<kbd>${k}</kbd>`).join(' ');uses.textContent='';combo.className=m?'my':u.length?'':'open'
  if(m!==undefined&&!u.length){el('p','',uses).append(T.mine+' ',Object.assign(el('b'),{textContent:T.jobs[m]}));const b=el('button','btn line',uses);b.type='button';b.textContent=T.undo;b.addEventListener('click',()=>{delete mine[layer][key];draw();back()})}
  else if(u.length){el('p','',uses).textContent=u.length>1?T.and:T.one;const l=el('ul','',uses);u.forEach(([a,s])=>{const i=el('li','',l);el('i','c'+a,i);el('b','',i).textContent=T.apps[a];i.append(' '+s)})}
  else{el('p','',uses).textContent=T.isFree;el('p','give',uses).textContent=T.give;const l=el('div','jobs',uses);T.jobs.forEach((j,i)=>{const b=el('button','btn line',l);b.type='button';b.textContent=j;b.addEventListener('click',()=>{mine[layer][key]=i;draw();back()})})}
  ks.forEach(k=>{const me=k.dataset.k===key;k.setAttribute('aria-pressed',me);k.tabIndex=me?0:-1})}
 const back=()=>ks.find(k=>k.dataset.k===key).focus({preventScroll:true})
 const draw=()=>{let n=0;for(const k of ks){const id=k.dataset.k,u=used(id),m=u.length?undefined:mineOf(id),free=!u.length&&m===undefined;n+=free;k.className=free?'open':m!==undefined?'my':'';k.children[1].innerHTML=u.map(([a])=>`<i class="c${a}"></i>`).join('');k.lastElementChild.textContent=m!==undefined?T.short[m]:u.length?u[0][1]:'';k.setAttribute('aria-label',`${id}: ${m!==undefined?T.jobs[m]:u.length?u.map(([a,s])=>T.apps[a]+', '+s).join('; '):T.isFree}`)}
  num.textContent=n;$('#unit').textContent=T.count[n===1?1:0];picks.forEach((p,i)=>p.setAttribute('aria-pressed',i===layer));apps.forEach((p,i)=>p.setAttribute('aria-pressed',!!on[i]));tell()}
 picks.forEach((p,i)=>p.addEventListener('click',()=>{layer=i;draw()}))
 apps.forEach((p,i)=>p.addEventListener('click',()=>{on[i]=on[i]?0:1;draw()}))
 ks.forEach((k,i)=>{k.addEventListener('click',()=>{key=k.dataset.k;tell()});k.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:10,ArrowUp:-10}[e.key];if(!d)return;e.preventDefault();const n=ks[Math.max(0,Math.min(ks.length-1,i+d))];key=n.dataset.k;tell();n.focus()})})
 /* shown once: the apps come one by one, and the green keys get fewer. A press or a key ends it first */
 let demo=!still;const live=v=>num.parentElement.setAttribute('aria-live',v?'polite':'off'),full=()=>{if(!demo)return;demo=false;on.fill(1);draw();live(1)}
 for(const e of['pointerdown','keydown','focusin'])B.addEventListener(e,full,true)
 if(demo){on.fill(0);live(0)}
 once(B,async a=>{for(let i=0;i<4;i++){await rest(i?700:900);if(!demo)return;if(a.off)return full();on[i]=1;draw()}full()})
 draw()}
/* end */
const pe=$('.end .plate'),eh=hot(pe,GEO.end.k.caps,'CapsLock',false,'span'),wake=v=>pe.classList.toggle('held',v)
eh.addEventListener('pointerdown',()=>wake(true));for(const e of['pointerup','pointercancel','pointerleave','blur'])eh.addEventListener(e,()=>wake(false));

start();phone.addEventListener('change',()=>{run++;start()})
if(/[?&]demo\b/.test(location.search))window.__demo={T,say,play,K,latch,act,read,go:i=>play(i),stop:()=>setPaused(true),geo:GEO}
