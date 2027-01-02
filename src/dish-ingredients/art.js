// The drawings of the Dish Ingredients page: food pieces, a pot with layers, the day's tray and a lunch box. All plain SVG.
const f=n=>Math.round(n).toLocaleString('en-US');
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const C={meat:'#cf5a50',veg:'#6ba548',carb:'#e6b653',fat:'#f4dd84',water:'#b5dcec',spice:'#e0701f',salt:'#6a4433'};
export function rnd(s){return()=>(s=(s*16807)%2147483647)/2147483647}

const grains=(seed,n,w,h,a,b,dy=-1)=>{const r=rnd(seed);let o='';for(let i=0;i<n;i++){const q=r()*6.28,d=Math.sqrt(r());o+=`<ellipse transform="translate(${(Math.cos(q)*d*w).toFixed(1)} ${(Math.sin(q)*d*h+dy).toFixed(1)}) rotate(${(r()*180).toFixed(0)})" rx="${a}" ry="${b}" fill="${['#ffffff','#fffdf6','#eadfc4','#ffffff','#f6eeda'][i%5]}"/>`}return o};
const S={
chicken:`<ellipse cy="6" rx="22" ry="14" fill="#8f3a33" opacity=".22"/><path d="M-21 1Q-22-13-7-15Q10-18 19-8Q25 2 17 11Q5 18-10 15Q-20 12-21 1z" fill="#cf5a50"/><path d="M-18-1Q-17-12-5-13Q10-15 17-6Q10-9-3-7Q-14-5-18-1z" fill="#ec9788"/><path d="M-10 3Q0-2 11 1M-7 9Q2 5 12 7" stroke="#f0a99c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
curried:`<ellipse cy="7" rx="23" ry="14" fill="#8a5a12" opacity=".22"/><path d="M-22 4Q-24-10-10-14Q8-19 19-8Q26 3 17 12Q4 19-11 16Q-21 13-22 4z" fill="#cf5a50"/><path d="M-22 2Q-24-10-10-14Q8-19 19-8Q24-1 20 4Q14 0 10 6Q5 12 0 4Q-5-1-9 6Q-14 13-22 2z" fill="#eda93a"/><path d="M-13-6Q-4-13 8-10" stroke="#ffe09a" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
egg:`<ellipse cy="6" rx="21" ry="14" fill="#1b377a" opacity=".16"/><ellipse rx="21" ry="15" fill="#fff"/><path d="M-21 0A21 15 0 0 0 21 0Q12 11 0 11Q-12 11-21 0z" fill="#dfe6f3"/><ellipse cx="1" cy="-1" rx="11" ry="8" fill="#f2b024"/><ellipse cx="-2" cy="-3.5" rx="4.5" ry="2.4" fill="#ffe08a"/>`,
tofu:`<path d="M-19-4L-2-13L20-6L20 8L2 17L-19 9z" fill="#e5dcc0"/><path d="M-19-4L-2-13L20-6L2 4z" fill="#fffaf0"/><path d="M2 4L20-6V8L2 17z" fill="#d6caa6"/>`,
potato:`<path d="M-15-3L-1-11L16-5L16 7L2 14L-15 7z" fill="#dfa63a"/><path d="M-15-3L-1-11L16-5L2 3z" fill="#f7d77e"/><path d="M2 3L16-5V7L2 14z" fill="#c98e27"/>`,
zuke:`<ellipse cy="5" rx="19" ry="13" fill="#345e1f" opacity=".3"/><ellipse rx="19" ry="13.5" fill="#4b8a2d"/><ellipse cy="-1" rx="15.5" ry="10.5" fill="#d9ecb0"/><g fill="#a9cd74"><ellipse cx="-6" cy="-2" rx="2.6" ry="1.5"/><ellipse cx="5" cy="-4" rx="2.6" ry="1.5"/><ellipse cx="1" cy="3" rx="2.6" ry="1.5"/><ellipse cx="8" cy="2" rx="2" ry="1.3"/></g>`,
leaf:`<path d="M-20 8Q-24-6-10-11Q4-18 20-9Q18 8 4 12Q-10 16-20 8z" fill="#5a9a38"/><path d="M-20 8Q-8 2 20-9Q8-15-5-12Q-19-8-20 8z" fill="#83bd5b"/><path d="M-19 8Q-2 1 15-6M-6 3L-4-8M3-1L8 7" stroke="#d6ecb9" stroke-width="2" fill="none" stroke-linecap="round"/>`,
broc:`<path d="M-5 0h10l3 15h-15z" fill="#a9cf7c"/><g fill="#4e8d31"><circle cx="-10" cy="-1" r="9"/><circle cx="10" cy="-1" r="9"/><circle cy="-7" r="11"/></g><g fill="#7ab653"><circle cx="-11" cy="-4" r="4"/><circle cx="-1" cy="-11" r="5"/><circle cx="9" cy="-4" r="4"/></g>`,
carrot:`<ellipse cy="4" rx="16" ry="11" fill="#9a4410" opacity=".3"/><ellipse rx="16" ry="11.5" fill="#dd6a1c"/><ellipse cy="-1" rx="13" ry="9" fill="#f4934a"/><ellipse cy="-1" rx="5" ry="3.4" fill="#ffbd7d"/>`,
onion:`<path d="M-19 7Q-16-11 1-11Q18-11 19 6Q13 1 9 6Q6-3 0-3Q-7-3-10 6Q-14 2-19 7z" fill="#f2efd2" stroke="#c9cf98" stroke-width="1.6"/>`,
rice:`<ellipse cy="5" rx="27" ry="14" fill="#a5792a" opacity=".1"/><path d="M-27 4Q-24-13-2-14Q22-14 27 3Q20 13 0 13Q-20 13-27 4z" fill="#faefd0"/>${grains(77,34,22,11,4.9,2.1)}`,
/* a bowl of rice turned over: 130 x 100 */
dome:`<ellipse cy="22" rx="64" ry="33" fill="#7c5410" opacity=".2"/><path d="M-62 10Q-62-46 0-47Q62-46 62 10Q58 42 0 43Q-58 42-62 10z" fill="#e7dcc0"/><path d="M-60 6Q-60-45 0-46Q60-45 60 6Q54 34 0 35Q-54 34-60 6z" fill="#fbf6e8"/>${grains(41,150,55,36,5.6,2.3,-6)}<g fill="#3c3226">${[[-14,-22],[2,-28],[10,-16],[-4,-12],[16,-26],[-20,-10],[4,-20]].map(([x,y],i)=>`<ellipse transform="translate(${x} ${y}) rotate(${i*47})" rx="2.5" ry="1.4"/>`).join('')}</g>`,
fish:`<ellipse cy="33" rx="22" ry="6" fill="#7c5410" opacity=".3"/><path d="M-9-40H9V-24Q20-18 20-6V28Q20 34 12 34H-12Q-20 34-20 28V-6Q-20-18-9-24z" fill="#8a4a24"/><path d="M-9-24Q-20-18-20-6V28Q-20 34-12 34H-8V-12Q-7-20 0-24z" fill="#b56a38"/><rect x="-11" y="-46" width="22" height="12" rx="4" fill="#1f45b0"/><rect x="-20" y="-3" width="40" height="23" fill="#fff"/><path d="M-12 9Q-4 1 6 8L12 4V14L6 10Q-4 16-12 9z" fill="#1f45b0"/>`,
drop:`<ellipse cy="3" rx="21" ry="13" fill="#b8901c" opacity=".3"/><path d="M-21 0Q-20-13-4-13Q7-16 15-9Q25-2 17 8Q7 14-6 12Q-20 11-21 0z" fill="#efc93f"/><path d="M-16-2Q-14-9-3-9Q6-11 12-6Q4-5-4-4Q-12-3-16-2z" fill="#fff3ba"/><circle cx="9" cy="4" r="3" fill="#ffe88d"/>`,
/* 도마 위 재료 100x100 */
pork:`<ellipse cx="0" cy="26" rx="44" ry="12" fill="#7c5410" opacity=".3"/><path d="M-44-12Q-40-32-14-31L30-34Q46-32 45-12L43 14Q41 29 20 28L-26 29Q-45 28-44 10z" fill="#d9685d"/><path d="M-44-12Q-40-32-14-31L30-34Q46-32 45-12Q28-21 2-17Q-26-12-44-12z" fill="#fff0e8"/><path d="M-44 2Q-20-5 4-2Q26 1 44-5L44 3Q24 9 2 6Q-22 3-44 10z" fill="#ffe3d8"/><path d="M-43 19Q-18 12 6 17Q26 20 42 14L40 20Q22 27 4 23Q-20 19-41 24z" fill="#f6c6b8"/>`,
kimchi:`<ellipse cy="27" rx="45" ry="12" fill="#7c5410" opacity=".3"/><path d="M-45 10Q-47-12-28-18Q-22-35 0-32Q24-36 32-17Q49-10 44 11Q40 30 2 30Q-42 31-45 10z" fill="#d84a28"/><path d="M-36 6Q-34-14-14-15Q-4-6-14 6Q-22 18-36 6zM2-22Q20-28 27-12Q22 0 8-3Q-4-8 2-22zM8 8Q24-2 36 8Q34 22 16 22Q2 20 8 8z" fill="#f4a468"/><path d="M-30 2Q-20-8-12-12M7-14Q16-16 23-12M14 15Q24 8 32 10" stroke="#fff0d0" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-20 20Q-8 12 2 20M-6-26Q-2-20-6-14" stroke="#7fae46" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#a82c14"><circle cx="-24" cy="-4" r="2"/><circle cx="18" cy="-8" r="2"/><circle cx="26" cy="14" r="2"/><circle cx="-4" cy="6" r="2"/></g>`,
onionW:`<ellipse cy="29" rx="34" ry="9" fill="#7c5410" opacity=".3"/><path d="M0-38Q6-26 24-18Q42-6 36 14Q28 32 0 32Q-28 32-36 14Q-42-6-24-18Q-6-26 0-38z" fill="#e9a94a"/><path d="M0-36Q-4-20-20-8Q-32 4-24 22Q-34 18-36 8Q-40-8-22-18Q-6-26 0-36z" fill="#f8d28c"/><path d="M0-34Q2-10 0 31M2-32Q20-12 20 26" stroke="#c07f26" stroke-width="2" fill="none"/>`,
leekW:`<ellipse cy="24" rx="44" ry="7" fill="#7c5410" opacity=".3"/><g transform="rotate(-14)"><path d="M-46 4Q-46-5-36-5H6V13H-36Q-46 13-46 4z" fill="#f7f8e6"/><path d="M-46 7Q-44 13-36 13H6V7z" fill="#dfe5bd"/><path d="M4-5L46-17L40-3L48 4L40 10L46 24L4 13z" fill="#4c8c30"/><path d="M4-5L46-17L40-5L6 3z" fill="#77b350"/></g>`,
tofuW:`<ellipse cy="27" rx="42" ry="10" fill="#7c5410" opacity=".3"/><path d="M-42-8L-8-26L42-14V12L8 32L-42 18z" fill="#ece2c6"/><path d="M-42-8L-8-26L42-14L8 5z" fill="#fffcf2"/><path d="M8 5L42-14V12L8 32z" fill="#d8cba6"/>`,
waterW:`<ellipse cy="33" rx="30" ry="7" fill="#7c5410" opacity=".3"/><path d="M29-18Q48-18 46 0Q45 14 27 14" fill="none" stroke="#9fc6dc" stroke-width="6"/><path d="M-32-32H32L26 30Q0 40-26 30z" fill="#fff" opacity=".82"/><path d="M-29-10Q0-2 29-10L25 28Q0 37-25 28z" fill="#8cc8e2"/><ellipse cy="-10" rx="29" ry="6" fill="#c9eaf6"/><ellipse cy="-32" rx="32" ry="7" fill="none" stroke="#9fc6dc" stroke-width="3"/><path d="M-20 4h10M-19 16h10" stroke="#1f45b0" stroke-width="2.5"/>`,
chili:`<ellipse cx="-6" cy="22" rx="30" ry="7" fill="#7c5410" opacity=".3"/><path d="M8 4L44-28" stroke="#9fb0ce" stroke-width="8" stroke-linecap="round"/><path d="M8 3L44-29" stroke="#eef3fc" stroke-width="4" stroke-linecap="round"/><ellipse cx="-8" cy="10" rx="28" ry="17" fill="#a9b9d4"/><ellipse cx="-8" cy="7" rx="28" ry="16" fill="#eef3fc"/><path d="M-32 6Q-22-16-6-15Q8-14 16 6Q6 18-8 18Q-24 18-32 6z" fill="#d9481c"/><path d="M-24 2Q-16-11-5-11Q0-4-10-1Q-18 1-24 2z" fill="#f17a3e"/>`,
cabbage:`<ellipse cy="29" rx="40" ry="9" fill="#7c5410" opacity=".3"/><path d="M-40 4Q-40-34 0-34Q40-34 40 4Q38 32 0 32Q-38 32-40 4z" fill="#86bd58"/><path d="M-30 2Q-30-27 2-28Q30-24 30 4Q28 25 0 26Q-28 25-30 2z" fill="#b9dc8c"/><path d="M0 28Q-2-4 6-26M-1 14Q-16 6-24-8M1 6Q16 0 25-10" stroke="#f2f8de" stroke-width="4" fill="none" stroke-linecap="round"/>`};
export const DEFS = Object.entries(S).map(([k,v])=>`<g id="i-${k}">${v}</g>`).join('')+
`<linearGradient id="wall" x1="0" x2="1"><stop offset="0" stop-color="#c9d6ef"/><stop offset=".16" stop-color="#fff"/><stop offset=".72" stop-color="#fdfeff"/><stop offset="1" stop-color="#b9c9e8"/></linearGradient>
<linearGradient id="inw" x1="0" x2="1"><stop offset="0" stop-color="#b7c7e6"/><stop offset=".35" stop-color="#e4ecfb"/><stop offset="1" stop-color="#c5d3ee"/></linearGradient>
<filter id="blur" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="9"/></filter><filter id="blur2"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="potin"><path d="M63 74L74 268Q78 326 140 332Q210 339 280 332Q342 326 346 268L357 74z"/></clipPath>`;
export const use=(id,x,y,s=1,r=0)=>`<use href="#i-${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s.toFixed(2)})"/>`;

/* ---------- the pot: layers from top to bottom, { g: grams, c: colour, bits } ---------- */
const ELL=(y,a,b)=>`M${210-a} ${y}a${a} ${b} 0 0 1 ${2*a} 0a${a} ${b} 0 0 1 ${-2*a} 0z`;
export function pot(el,layers,o={}){ // layers: 위에서 아래로 {g,c,bits}
 const r=rnd(o.seed||5), tot=o.full||layers.reduce((a,l)=>a+l.g,0), H=222, Y1=330;
 const bits=(l)=>{let out='';for(let row=0;row<4;row++)for(let i=0;i<8;i++){const x=78+i*38+(row%2)*19+(r()-.5)*12,sag=30*(1-((x-210)/150)**2);if(x>352)continue;const y=row*25+15+sag+(r()-.5)*7;
  if(l.k==='water'){if(i%2)continue;out+=`<path d="M${x-15} ${y}q7-6 15 0t15 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`}
  else if(l.k==='dot')out+=`<circle cx="${x}" cy="${y-6}" r="2.6" fill="#ffc58d"/>`;
  else if(l.bits)out+=use(l.bits[Math.floor(r()*l.bits.length)],x,y,.86,(r()-.5)*36)}return out};
 el.innerHTML=`<ellipse cx="216" cy="342" rx="170" ry="20" fill="#1b377a" opacity=".34" filter="url(#blur)"/>
 <g fill="none" stroke-linecap="round"><path d="M54 122H30Q12 122 12 142V150Q12 170 32 170H56M366 122H390Q408 122 408 142V150Q408 170 388 170H364" stroke="#163387" stroke-width="17"/><path d="M54 120H30Q13 120 13 140V147Q13 166 32 166H56M366 120H390Q407 120 407 140V147Q407 166 388 166H364" stroke="#1f45b0" stroke-width="14"/><path d="M50 116H31Q20 117 17 127M370 116H389Q399 117 402 126" stroke="#8ea9ef" stroke-width="3.5"/></g>
 <path d="M49 70L60 270Q64 338 134 346Q210 354 286 346Q356 338 360 270L371 70z" fill="url(#wall)"/>
 <path d="M60 270Q64 338 134 346Q210 354 286 346Q356 338 360 270Q350 322 284 334Q210 343 136 334Q70 322 60 270z" fill="#9fb3dc" opacity=".55"/>
 <ellipse cx="210" cy="70" rx="158" ry="39" fill="url(#inw)"/><g clip-path="url(#potin)"><path d="M50 60H370V350H50z" fill="url(#inw)"/><path class="old" d="" fill="none" stroke="#1f45b0" stroke-width="2.5" stroke-dasharray="2 8" stroke-linecap="round" opacity="0"/>
 <g class="all"><path class="surf" fill="${o.surf||'#e9a83c'}"/><g class="float">${(o.float||[]).map((b,i,a)=>use(b,110+i*200/(a.length-1),(i%2?-9:5),.72,(r()-.5)*40)).join('')}</g>
 ${layers.map(l=>`<g class="ly"><path fill="${l.c}"/><path fill="none" stroke="#fff" stroke-width="2.5" opacity=".85"/><g class="bt">${bits(l)}</g></g>`).join('')}</g>
 <path d="M86 110L96 262Q98 296 118 308" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".5"/><path d="M335 130L329 230" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".38"/></g>
 <path d="M50 70A160 40 0 0 1 370 70" fill="none" stroke="#1f45b0" stroke-width="12"/>${o.nofront?'':FRONT}`;
 const ly=[...el.querySelectorAll('.ly')],surf=el.querySelector('.surf'),fl=el.querySelector('.float'),old=el.querySelector('.old'),all=el.querySelector('.all');
 const curve=y=>`M40 ${y}Q210 ${y+62} 380 ${y}V380H40z`;
 const api={top:0,set(k){const h=H*k;let y=Y1-h-22*clamp(k*6,0,1);api.top=y;all.style.display=k<.004?'none':'';
  const w=150-9*(1-k);surf.setAttribute('d',ELL(y,w+4,31));fl.setAttribute('transform',`translate(0 ${y})`);
  if(k<.995&&!o.noold){const yy=Y1-H-22;old.setAttribute('d',`M50 ${yy}Q210 ${yy+62} 370 ${yy}`);old.setAttribute('opacity',.55)}else old.setAttribute('opacity',0);
  layers.forEach((l,i)=>{const p=ly[i].children;p[0].setAttribute('d',curve(y));p[1].setAttribute('d',`M40 ${y}Q210 ${y+62} 380 ${y}`);p[2].setAttribute('transform',`translate(0 ${y})`);y+=h*l.g/tot})}};
 api.set(1);return api}
export const FRONT=`<path d="M50 70A160 40 0 0 0 370 70" fill="none" stroke="#163387" stroke-width="12" transform="translate(0 2.5)"/><path d="M50 70A160 40 0 0 0 370 70" fill="none" stroke="#1f45b0" stroke-width="12"/><path d="M74 92Q120 107 176 109" fill="none" stroke="#9db5f3" stroke-width="3.5" stroke-linecap="round"/>`;
/* ---------- the tray ---------- */
let NAMES={};export const nameTray=(n)=>{NAMES=n};
export function tray(el,o={}){
 const cp=o.size==='compact', bare=o.size==='bare', L=bare?18:cp?66:42, W1=cp?128:bare?124:154, W2=cp?136:bare?128:164, y2=28+W1+L, H=y2+W2+L+(bare?8:16), Z=W1/124;
 el.setAttribute('viewBox',`0 0 600 ${H+16}`);
 const well={p:[28,28,226,W1,[5,4,5]],f:[268,28,116,W1,[2,2,2]],v:[398,28,174,W1,[5,5,5,5]],c:[28,y2,322,W2,[2,4]]};
 const pieces={p:o.p||['egg','egg','tofu','chicken','chicken','tofu','chicken','chicken','chicken','chicken','curried','curried','curried','curried'],f:Array(6).fill('drop'),v:['leaf','leaf','broc','leaf','zuke','leaf','broc','leaf','leaf','broc','zuke','carrot','onion','zuke','carrot','zuke','onion','carrot','zuke','carrot'],c:['dome','dome','potato','potato','potato','potato']};
 const r=rnd(31), kx=466, ky=y2+W2/2, slots={};
 let g=`<rect x="14" y="26" width="584" height="${H-6}" rx="46" fill="#1b377a" opacity=".36" filter="url(#blur)"/><rect x="4" y="14" width="592" height="${H-2}" rx="46" fill="#163387"/><rect x="4" y="4" width="592" height="${H-2}" rx="46" fill="#1f45b0"/><rect x="12" y="12" width="576" height="${H-18}" rx="38" fill="#fff"/><path d="M15 ${H-44}Q17 ${H-9} 60 ${H-8}H540Q583 ${H-9} 585 ${H-44}Q580 ${H-13} 538 ${H-12}H62Q20 ${H-13} 15 ${H-44}z" fill="#cfdbf3"/><path d="M56 7.5H330" stroke="#8ea9ef" stroke-width="2.5" stroke-linecap="round"/>`;
 for(const k in well){const[x,y,w,h,rows]=well[k];
  g+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="24" fill="#a9bbdf"/><rect x="${x}" y="${y+7}" width="${w}" height="${h-7}" rx="22" fill="#e1e9f8"/>`;
  const ss=[];rows.forEach((n,ri)=>{for(let i=0;i<n;i++){const pw=w/Math.max(...rows);ss.push([x+w/2+(i-(n-1)/2)*pw*.88+(r()-.5)*7,y+(k==='v'?12:9)+(ri+.5)*(h-(k==='v'?22:20))/rows.length+(r()-.5)*(k==='c'?6:8)])}});
  if(k==='c'){ss.length=0;const m=y+h/2;ss.push([x+66,m+2],[x+182,m+2],[x+266,m-46],[x+292,m-22],[x+266,m+4],[x+292,m+30])}else ss.sort((a,b)=>a[0]-b[0]);const sc={p:1.06,f:1.02,v:.94,c:.86}[k]*(Z>1?1.13:1);
  g+=ss.map(([a,b])=>`<ellipse cx="${a.toFixed(1)}" cy="${(b+2).toFixed(1)}" rx="${k==='c'&&a<x+230?50:13}" ry="${k==='c'&&a<x+230?36:8}" fill="#bccbe8"/>`).join('');
  const html=ss.map(([a,b],i)=>({b,h:`<g data-k="${k}" data-i="${i}" transform="translate(${a.toFixed(1)} ${b.toFixed(1)})"><g><use href="#i-${pieces[k][i]}" transform="rotate(${((r()-.5)*(pieces[k][i]==='egg'||pieces[k][i]==='tofu'||pieces[k][i]==='potato'||pieces[k][i]==='broc'?8:50)).toFixed(0)}) scale(${sc})"/></g></g>`})).sort((a,b)=>a.b-b.b).map(x=>x.h).join('');g+=html}
 const R=Math.min(W2/2-15,70);g+=`<ellipse cx="${kx}" cy="${ky}" rx="106" ry="${W2/2}" fill="#a9bbdf"/><ellipse cx="${kx}" cy="${ky+4}" rx="102" ry="${W2/2-4}" fill="#eef3fd"/><g fill="none" stroke-width="17" transform="rotate(-90 ${kx} ${ky+2})"><circle cx="${kx}" cy="${ky+2}" r="${R}" stroke="#c9d6ee"/>${['p','c','f'].map(k=>`<circle class="arc" data-a="${k}" cx="${kx}" cy="${ky+2}" r="${R}" pathLength="100" stroke="${{p:C.meat,c:C.carb,f:'#f4cf4f'}[k]}"/>`).join('')}</g>${bare?'':`<text x="${kx}" y="${ky+8}" text-anchor="middle" font-size="${cp?27:31}" font-weight="850" fill="#1f45b0" data-l="k"></text><text x="${kx}" y="${ky+28}" text-anchor="middle" font-size="16" font-weight="650" fill="#465881" data-l="kg"></text>`}`;
 if(!bare){const lab=(k,x,w,y)=>cp?`<text x="${x+w/2}" y="${y+27}" text-anchor="middle" font-size="24" font-weight="700" fill="#12244d">${NAMES[k]}</text><text x="${x+w/2}" y="${y+55}" text-anchor="middle" font-size="${k==='f'?24:26}" font-weight="850" fill="#1f45b0" data-l="${k}"></text>`:`<text x="${x+6}" y="${y+28}" font-size="19" font-weight="700" fill="#12244d">${NAMES[k]}</text><text x="${x+w-4}" y="${y+28}" text-anchor="end" font-size="${k==='f'?17:21}" font-weight="850" fill="#1f45b0" data-l="${k}"></text>`;
  for(const k in well)g+=lab(k,well[k][0],well[k][2],well[k][1]+well[k][3]);g+=`<text x="${kx}" y="${y2+W2+(cp?28:28)}" text-anchor="middle" font-size="${cp?24:19}" font-weight="700" fill="#12244d">${NAMES.k}</text>`}
 el.innerHTML=g;
 const P={};el.querySelectorAll('[data-k]').forEach(e=>(P[e.dataset.k]??=[])[e.dataset.i]=e.firstChild);
 const arcs=[...el.querySelectorAll('.arc')],lb={};el.querySelectorAll('[data-l]').forEach(e=>lb[e.dataset.l]=e);
 return{centers:{p:[144,92],v:[483,92],c:[190,y2+W2/2]},set(v,goal){for(const k in P){const n=P[k].length,a=v[k]/goal[k]*n;P[k].forEach((e,i)=>{const q=clamp(a-i,0,1);e.setAttribute('transform',`scale(${q<.06?0:(.35+.65*q).toFixed(2)})`)})}
  const per={p:4,c:4,f:9},sum=v.p*4+v.c*4+v.f*9||1,all=clamp(v.k/goal.k,0,1)*100;let at=0;arcs.forEach(e=>{const q=v[e.dataset.a]*per[e.dataset.a]/sum*all;e.setAttribute('stroke-dasharray',`${q.toFixed(2)} 200`);e.setAttribute('stroke-dashoffset',(-at).toFixed(2));at+=q});
  if(lb.k){lb.k.textContent=f(v.k);lb.kg.textContent=`/ ${f(goal.k)}kcal`;lb.k.setAttribute('fill',v.k>goal.k*1.005?'#b5340f':'#1f45b0')}
  for(const k in lb){if(k[0]==='k')continue;const t=`${f(v[k])}/${f(goal[k])}g`;lb[k].textContent=t;lb[k].setAttribute('fill',k!=='v'&&k!=='p'&&v[k]>goal[k]*1.005?'#b5340f':'#1f45b0')}}}}

/* ---------- one day's protein: ten places, so a missing one is a gap ---------- */
export function cell(part,seed){const r=rnd(seed),what=['chicken','curried','egg','tofu','chicken','curried','chicken','tofu','curried','egg'];let g='<rect x="2" y="2" width="136" height="216" rx="26" fill="#a9bbdf"/><rect x="2" y="8" width="136" height="210" rx="24" fill="#eef3fd"/>';
 for(let i=0;i<10;i++){const row=4-Math.floor(i/2),x=40+(i%2)*60+(r()-.5)*8,y=32+row*42,q=clamp(part*10-i,0,1);g+=`<ellipse cx="${x}" cy="${y+3}" rx="19" ry="11" fill="#c3d0ea"/>`;if(q>.06)g+=use(what[(i+seed)%10],x,y,1.12*(.4+.6*q),(r()-.5)*30)}
 return`<svg viewBox="0 0 140 220" aria-hidden="true">${g}</svg>`}
