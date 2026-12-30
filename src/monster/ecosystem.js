/* Monster Aquarium – the living system (pure logic, no DOM). Runs in the page and in Node. */
function createEcosystem(seed0,layout,action0){
"use strict";
let seed=(seed0>>>0)||20261204;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const rr=(a,b)=>a+(b-a)*rnd(),clamp=(v,a,b)=>v<a?a:v>b?b:v,pick=a=>a[Math.floor(rnd()*a.length)];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- species ----------
   lvl: rank in the food chain; n: size the population tends to; min: below this, newcomers swim in;
   eats: preference per prey species; dodge: chance to evade a lunge; cruise/sprint in units per second (1 unit ≈ 10 cm) */
const SP={
 prism :{lvl:1,n:13,min:8 ,max:17,len:[.42,.50],cruise:.55,sprint:1.9 ,turn:5.0,dodge:.66,life:[600,1000],clutch:[3,4],care:30,grow:50,incub:[14,20],hr:[-.1,2.9],meal:.8,col:[.45,.9,1.0]},
 shrimp:{lvl:1,n:4 ,min:3 ,max:6 ,len:[.40,.47],cruise:.24,sprint:2.3 ,turn:4.0,dodge:.68,life:[600,1000],clutch:[2,3],care:30,grow:50,incub:[14,20],hr:[-.1,2.4],meal:.7,col:[1.0,.55,.2]},
 puffer:{lvl:1,n:2 ,min:2 ,max:3 ,len:[.48,.56],cruise:.20,sprint:.85 ,turn:2.2,dodge:.20,life:[700,1100],clutch:[1,2],care:34,grow:55,incub:[16,22],hr:[0,2.5],meal:1.0,col:[1.0,.8,.15]},
 squid :{lvl:1,n:3 ,min:2 ,max:4 ,len:[.68,.80],cruise:.30,sprint:2.5 ,turn:3.0,dodge:.55,life:[600,1000],clutch:[2,2],care:32,grow:55,incub:[15,22],hr:[0,2.8],meal:1.0,col:[.8,.4,1.0]},
 blade :{lvl:2,keep:2,n:2 ,min:2 ,max:3 ,len:[1.05,1.22],cruise:.46,sprint:2.35,turn:2.5,dodge:.52,life:[600,1000],clutch:[1,2],care:48,grow:60,incub:[18,24],hr:[0,2.7],meal:1.2,col:[.4,.75,1.0],
         eats:{prism:1.0,shrimp:.9,squid:.6,puffer:.22,horror:.9,maw:.5},sight:5.0,stamina:5.5,hunger:70,reach:.092,digest:[12,22]},
 maw   :{lvl:3,keep:2,n:2 ,min:2 ,max:3 ,len:[1.35,1.52],cruise:.22,sprint:2.15,turn:1.8,dodge:.38,life:[700,1100],clutch:[1,1],care:52,grow:70,incub:[20,26],hr:[0,2.2],meal:1.3,col:[.35,1.0,.8],
         eats:{prism:.7,shrimp:.6,squid:.8,puffer:.3,blade:.8,horror:.9},sight:4.5,stamina:3.4,hunger:80,reach:.082,digest:[14,26]},
 horror:{lvl:4,keep:1,n:1 ,min:1 ,max:2 ,len:[1.92,2.08],cruise:.28,sprint:2.4 ,turn:1.7,dodge:0  ,life:[700,1100],clutch:[1,2],care:60,grow:95,incub:[22,30],hr:[.15,2.3],meal:1.6,col:[1.0,.3,.7],
         eats:{blade:.9,maw:.9,squid:.8,puffer:.35,prism:.3},sight:7.0,stamina:4.0,hunger:80,reach:.048,digest:[16,30]}
};
/* ---------- the two tanks ----------
   wide: 32:9, 12 x 3.375 units. tall: 16:9, 8 x 4.5 units - narrower, so the animals are a little
   smaller and fewer, and large fish separate vertically as well as sideways */
const WORLDS={
 wide:{size:1,pace:1,pop:{},
  humps:[[.55,-4.4,1.9,.2],[.62,4.7,1.7,.25]],
  spawnX:5,spawnZ:[1.1,2.6],xm:5.95,top:3.28,mid:1.9,
  schools:[{x:-1.6,y:.7,z:1.9},{x:2.0,y:1.1,z:1.6}],schoolX:4.3,schoolZ:[1.15,2.55],
  shrimp0:[-4.6,9.2],squid0:[-4.5,9],squidZ:[1.6,2.7],horror0:[-3.4,.55,1.9],maw0:[[3.6,1.2,1.75,3.05],[-1.2,1.9,1.25,.1]],
  shrimpX:5.5,shrimpStep:2.2,roamX:5,roamStep:5,roamZ:[1.0,2.75],bigX:[-4.6,9.2],bigZ:[1.1,2.65],sideX:2.7,sideZ:[1.35,2.65],farGoal:4,
  fade:5.5,out:7,enter:6.1,enterZ:[1.4,2.5],visit:6.9,visitZ:[1.6,2.2],welcome:3,welcomeZ:[1.3,2.3],foodTop:3,
  NEST:{ /* spawning grounds on rocks and coral of the rendered landscape: x, depth, height */
 prism  :[[-1.51,0.21,0.49],[3.13,0.71,0.85],[-0.08,0.52,0.6]],
 shrimp :[[0.32,0.33,0.43],[-3.78,0.33,0.69],[1.56,0.21,0.36]],
 puffer :[[2.08,0.58,0.81],[-0.55,1.27,0.78],[-5.18,0.39,1.13]],
 squid  :[[-2.43,0.58,0.87],[5.28,0.9,1.24],[0.83,0.9,0.52]],
 blade  :[[2.42,0.96,1.24],[-2.14,0.39,0.52],[-0.91,0.77,0.57]],
 maw    :[[-3.63,1.21,1.38],[5.7,0.96,1.49]],
 horror :[[4.15,0.64,1.38],[-4.64,1.08,1.34]]
},
  /* crevices where small prey can vanish (the depth places them behind rock, skull or coral) */
  REFUGE:[[-4.55,2.0,1.05],[-3.35,1.8,.86],[-5.55,1.15,.80],[-2.45,1.05,.62],[2.35,1.2,.72],[3.45,1.75,1.05],[4.35,.75,.78],[5.75,1.7,1.15],[-.35,4.4,1.05]]},
 tall:{size:.86,pace:.9,pop:{prism:{n:10,min:7,max:13},shrimp:{n:3,min:2,max:4},puffer:{n:2,min:1,max:3},squid:{n:2,min:2,max:3}},
  humps:[[.55,-2.933,1.267,.2],[.62,3.133,1.133,.25]],
  spawnX:3.3,spawnZ:[1.2,3.5],xm:3.97,top:4.36,mid:2.4,
  schools:[{x:-1.1,y:.7,z:2.8},{x:1.3,y:1.1,z:1.9}],schoolX:2.8,schoolZ:[1.3,3.5],
  shrimp0:[-3.1,6.2],squid0:[-3,6],squidZ:[1.9,3.6],horror0:[-1.9,.55,2.9],maw0:[[2.2,1.2,3.1,3.05],[-.7,1.7,1.35,.1]],
  shrimpX:3.6,shrimpStep:1.8,roamX:3.35,roamStep:3.4,roamZ:[1.0,3.75],bigX:[-3.0,6.0],bigZ:[1.15,3.7],sideX:.9,sideZ:[1.35,3.7],farGoal:2.8,
  fade:3.7,out:5.2,enter:4.35,enterZ:[1.6,3.4],visit:4.9,visitZ:[2.0,3.2],welcome:2,welcomeZ:[1.5,3.3],foodTop:4.1,
  NEST:{
 prism  :[[-1.3,0.58,0.76],[2.05,0.71,0.9],[-0.06,0.52,0.61]],
 shrimp :[[0.2,0.39,0.43],[-2.6,0.02,0.71],[1.07,0.39,0.69]],
 puffer :[[1.22,0.96,1.18],[-0.41,1.27,0.77],[-3.52,0.46,1.12]],
 squid  :[[-1.67,0.39,0.73],[3.51,0.58,1.56],[0.61,0.96,0.55]],
 blade  :[[1.57,0.96,1.39],[-1.15,0.21,0.48],[-0.45,0.33,0.46]],
 maw    :[[-2.77,0.9,1.24],[3.39,0.9,0.87]],
 horror :[[2.71,0.27,0.96],[-3.13,-0.05,0.97]]
},
  REFUGE:[[-3.05,2.0,1.05],[-2.08,1.8,.86],[-3.78,1.15,.8],[-1.55,1.05,.6],[1.12,1.15,.68],[2.1,1.72,.95],[2.72,.75,.74],[3.92,1.7,1.12],[-.3,4.4,1.05]]}
};
const W=WORLDS[layout]||WORLDS.wide,TALL=W===WORLDS.tall;
for(const k in SP){const S=SP[k];Object.assign(S,W.pop[k]);
 if(W.size!==1){S.len=S.len.map(v=>v*W.size);S.cruise*=W.pace;S.sprint*=W.pace}}
const NEST=W.NEST,REFUGE=W.REFUGE;

const fish=[],clutches=[],pairs=[],scraps=[],food=[],fx=[];
const stats={t:0,targets:{},hunts:{},catches:{},eaten:{},births:{},immigr:{},aged:{},spat:0,ink:0,courtships:0,eggsEaten:0,hatched:0};
const inc=(o,k,n=1)=>{o[k]=(o[k]||0)+n};
let T=0,uid=0,huntCalm=6,wasHunting=false,nextLove=6,visitT=rr(55,90),lastHunter=null;
/* ---------- action: how often a feeding scene happens (0 = seldom, 1 = one after another) ---------- */
let A=0,scene=null,schoolT=null,lastPrey=null,scavCool=8,rid=0;
/* hunters on their way to a leftover */
const scavs=[];
/* what is left of eaten animals; it stays in the water until another hunter takes it */
const remains=[];
const BASE={};for(const k in SP)BASE[k]={n:SP[k].n,min:SP[k].min,max:SP[k].max};
function setAction(v){A=clamp(+v||0,0,1);
 for(const k in SP){const b=BASE[k],S=SP[k];
  if(k==='prism'||k==='squid'||k==='shrimp'){S.n=Math.round(b.n*(1+.2*A));S.max=Math.round(b.max*(1+.2*A));S.min=Math.round(b.min*(1+.2*A))}}}
setAction(action0);

const floorH=(x,y)=>{let h=.3+.15*clamp(y,-1,6.5);for(const [a,c,w,o] of W.humps)h+=a*Math.exp(-(((x-c)/w)**2))*clamp(y/3+o,0,1);return h};

function make(k,o={}){
 const S=SP[k];
 const f={id:++uid,k,S,x:o.x??rr(-W.spawnX,W.spawnX),y:o.y??rr(.3,2.3),z:o.z??rr(...W.spawnZ),yaw:o.yaw??(rnd()<.5?rr(-.3,.3):Math.PI+rr(-.3,.3)),pitch:0,
  full:rr(S.len[0],S.len[1]),len:0,growth:o.growth??1,age:o.age??0,life:rr(S.life[0],S.life[1]),v:S.cruise,
  hunger:rr(.1,.6),state:'roam',st:0,target:null,threat:null,phase:rr(0,6.3),amp:.03,bend:0,jaw:0,jawGoal:0,
  puff:0,flash:0,love:0,alpha:o.alpha??1,off:[rr(-1,1),rr(-1,1),rr(-1,1)],roamT:0,goal:null,cool:rr(0,4),flick:0,inkCool:rr(0,5),mate:rr(8,50),
  parent:o.parent||null,careT:o.care??0,guard:null,hidden:false,gone:false,school:o.school??0,dodgeT:0,dodgeDir:null,blind:0,stam:S.stamina||3,scale:1,held:null};
 f.len=f.full*sizeOf(f.growth);
 fish.push(f);return f;
}
const sizeOf=g=>.30+.70*g;
const isAdult=f=>f.growth>=.92;
const alive=f=>!f.gone&&f.state!=='boss'&&f.state!=='dead'&&f.state!=='eaten'&&f.state!=='held';
const count=k=>{let n=0;for(const f of fish)if(f.k===k&&alive(f)&&f.state!=='leave')n++;return n};
const eggsOf=k=>{let n=0;for(const c of clutches)if(c.k===k)n+=c.n;return n};

const schools=W.schools.map((s,i)=>({...s,t:i*5}));

function populate(){
 for(const k in SP){const S=SP[k];
  for(let i=0;i<S.n;i++){
   const o={age:rr(0,S.life[0]*.5)};
   if(k==='prism'){const c=schools[0];o.x=c.x+rr(-1.1,1.1);o.z=c.z+rr(-.45,.45);o.y=c.y+rr(-.35,.45)}
   if(k==='shrimp'){o.x=W.shrimp0[0]+W.shrimp0[1]*(i+rr(.2,.8))/S.n;o.y=rr(-.1,1.2);o.z=floorH(o.x,o.y)+rr(.15,.6)}
   if(k==='squid'){o.x=W.squid0[0]+W.squid0[1]*(i+rr(.2,.8))/S.n;o.z=rr(...W.squidZ)}
   if(k==='horror'){[o.x,o.y,o.z]=W.horror0;o.yaw=.05}
   if(k==='maw'){[o.x,o.y,o.z,o.yaw]=W.maw0[i?1:0]}
   const f=make(k,o);if(S.keep)f.resident=true;
  }
 }
 /* start in the middle of life: a few young, one clutch */
 for(const k of ['blade','prism']){const p=fish.find(f=>f.k===k);
  for(let i=0;i<(k==='blade'?1:2);i++){const j=make(k,{x:p.x+rr(-.5,.5),y:p.y+rr(-.2,.2),z:p.z+rr(-.3,.3),growth:rr(.05,.2),parent:p,care:rr(30,45)});j.hunger=.1;j.state='follow'}
  if(k==='blade'){p.careT=50;p.state='tend'}}
 layEggs('maw',NEST.maw[0],1,null,rr(30,40));
 for(const f of fish)if(f.S.eats&&isAdult(f))f.hunger=rr(.35,.8);
 startCourtship(true);
}

/* ---------- effects (drawn by the page) ---------- */
function burst(type,x,y,z,n,col,pow=1){for(let i=0;i<n&&fx.length<900;i++){
 const a=rr(0,6.283),b=rr(-1,1),s=rr(.1,1)*pow;
 const e={type,x:x+rr(-.04,.04),y:y+rr(-.04,.04),z:z+rr(-.04,.04),vx:Math.cos(a)*s*.55,vy:b*s*.25,vz:Math.sin(a)*s*.45,t:0,life:1,size:.02,col,p:rr(0,6.3)};
 if(type==='scale'){e.life=rr(1.2,3);e.size=rr(.014,.034)}
 else if(type==='bubble'){e.life=rr(1,2.4);e.size=rr(.012,.045);e.vz=Math.abs(e.vz)}
 else if(type==='cloud'){e.life=rr(2.2,4);e.size=rr(.16,.38)*pow;e.vx*=.25;e.vz*=.2}
 else if(type==='blood'){e.life=rr(3.2,5.5);e.vx*=.22;e.vz=e.vz*.18+.012}
 else if(type==='ink'){e.life=rr(3.4,5.6);e.size=rr(.18,.56);e.vx*=1.35;e.vz*=1.1}
 else if(type==='spark'){e.life=rr(.8,2);e.size=rr(.018,.05);e.vz=e.vz*.4+.12}
 else if(type==='flash'){e.life=.45;e.size=rr(.18,.3);e.vx=e.vy=e.vz=0}
 else if(type==='sand'){e.life=rr(1,2);e.size=rr(.06,.14);e.vz=Math.abs(e.vz)*.3}
 fx.push(e)}}
function scrap(x,y,z,col){if(scraps.length<40)scraps.push({x,y,z,vx:rr(-.15,.15),life:rr(35,60),size:rr(.025,.055),col,p:rr(0,6.3),rot:rr(0,6.3)})}

/* ---------- reproduction ---------- */
function layEggs(k,site,n,guard,incub){
 const S=SP[k];
 const c={k,x:site[0]+rr(-.08,.08),y:site[1],z:site[2],site,n,t:incub??rr(S.incub[0],S.incub[1]),total:0,age:0,guard,eggs:[]};
 c.total=c.t;
 const r=(k==='horror'?.065:k==='maw'?.052:k==='blade'?.045:k==='squid'?.042:.03)*W.size;
 for(let i=0;i<n*3;i++)c.eggs.push({dx:rr(-1,1)*r*3.2,dz:rr(-.6,1)*r*2.1,dy:rr(-.05,.05),r:r*rr(.8,1.15),p:rr(0,6.3)});
 clutches.push(c);
 if(guard){guard.state='guard';guard.st=0;guard.guard=c;guard.target=null}
 return c;
}
function wantsYoung(k){const S=SP[k];return count(k)+eggsOf(k)+pairs.filter(p=>p.k===k).length*S.clutch[0]*.7<S.n}
function startCourtship(force){
 /* the emptiest niche courts first */
 const cands=[];
 for(const k in SP){const S=SP[k],have=count(k)+eggsOf(k);
  if(S.lvl===4||pairs.some(p=>p.k===k))continue;
  if(have>=S.max)continue;
  const ad=fish.filter(f=>f.k===k&&isAdult(f)&&f.mate<=0&&(f.state==='roam'||f.state==='rest')&&f.careT<=0);
  if(ad.length<2)continue;
  let w=Math.max(0,(S.n-have)/S.n)+(force?.06:0);
  if(S.lvl>1)w*=1.5;
  if(w>0)cands.push({k,ad,w});
 }
 if(!cands.length)return false;
 let sum=cands.reduce((a,c)=>a+c.w,0),r=rnd()*sum,c=cands[0];
 for(const q of cands){r-=q.w;if(r<=0){c=q;break}}
 const a=pick(c.ad);let b=null,bd=1e9;
 for(const o of c.ad)if(o!==a){const d=Math.hypot(o.x-a.x,o.y-a.y,o.z-a.z);if(d<bd){bd=d;b=o}}
 const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,busy=s=>pairs.some(p=>p.site===s)||clutches.some(q=>q.site===s)?9:0;
 const sites=[...NEST[c.k]].sort((u,v)=>Math.hypot(u[0]-mx,u[2]-mz)+busy(u)-Math.hypot(v[0]-mx,v[2]-mz)-busy(v));
 const site=sites[rnd()<.72||sites.length<2?0:1];
 const p={k:c.k,a,b,site,t:0,phase:'meet',dur:rr(6,8.5),ang:rr(0,6.3),sparkT:0};
 pairs.push(p);
 for(const f of [a,b]){f.state='court';f.st=0;f.pair=p;f.target=null}
 stats.courtships++;
 return true;
}
function endPair(p){for(const f of [p.a,p.b]){if(f.pair===p){f.pair=null;f.love=0;if(f.state==='court'){f.state='roam';f.roamT=0}f.mate=rr(40,80);if(f.visitor&&alive(f)){f.state='leave';f.st=0}}}const i=pairs.indexOf(p);if(i>=0)pairs.splice(i,1)}
function stepPairs(dt){
 for(let i=pairs.length-1;i>=0;i--){const p=pairs[i];
  if(!alive(p.a)||!alive(p.b)||p.a.state!=='court'||p.b.state!=='court'){endPair(p);continue}
  p.t+=dt;
  const cx=p.site[0],cy=p.a.len>1?Math.min(p.site[1],.4):p.site[1],cz=p.site[2]+.28+p.a.len*(p.a.len>1?.32:.22);
  if(p.phase==='meet'){
   const near=Math.hypot(p.a.x-cx,p.a.z-cz)<p.a.len*1.1+.45&&Math.hypot(p.b.x-cx,p.b.z-cz)<p.b.len*1.1+.45;
   if(near){p.phase='dance';p.t=0}else if(p.t>(p.k==='horror'?45:24)){stats.lost=(stats.lost||0)+1;endPair(p)}
  }else{
   p.ang+=dt*(1.9-.35*SP[p.k].lvl*.5);
   p.a.love=p.b.love=Math.min(1,p.t/1.5);
   p.sparkT-=dt;if(p.sparkT<0){p.sparkT=.3;burst('spark',(p.a.x+p.b.x)/2+rr(-.2,.2),(p.a.y+p.b.y)/2,(p.a.z+p.b.z)/2+rr(-.15,.15),1,SP[p.k].col,.3)}
   if(p.t>p.dur){
    const S=SP[p.k],n=Math.round(rr(S.clutch[0],S.clutch[1]));
    burst('spark',cx,cy,cz-.1,16,S.col,.8);burst('flash',cx,cy,cz-.1,1,S.col);
    const g=p.a.visitor?p.b:p.b.visitor?p.a:rnd()<.5?p.a:p.b,other=g===p.a?p.b:p.a;endPair(p);const c=layEggs(p.k,p.site,n,g);c.second=other;
   }
  }
 }
}
function hatch(c){
 const S=SP[c.k];
 const free=o=>o&&alive(o)&&isAdult(o)&&o.careT<=0&&(o.state==='roam'||o.state==='rest'||o.state==='guard');
 let g=c.guard&&alive(c.guard)&&c.guard.guard===c?c.guard:null;
 if(!g){if(free(c.second))g=c.second;else{let bd=1e9;for(const o of fish)if(o.k===c.k&&free(o)){const d=Math.hypot(o.x-c.x,o.z-c.z);if(d<bd){bd=d;g=o}}}}
 const room=Math.max(1,S.max-count(c.k)+(S.lvl===1?1:0)),n=Math.min(c.n,room);
 for(let i=0;i<n;i++){
  const j=make(c.k,{x:c.x+rr(-.15,.15),y:c.y+rr(-.1,.1),z:c.z+rr(0,.2),growth:0,parent:g,care:g?S.care*rr(.85,1.2):0,school:g?g.school:undefined});
  j.hunger=.15;j.state=g?'follow':'roam';
 }
 inc(stats.births,c.k,n);stats.hatched+=n;
 burst('bubble',c.x,c.y,c.z,8,S.col,.5);burst('spark',c.x,c.y,c.z+.05,12,S.col,.6);burst('flash',c.x,c.y,c.z,1,S.col);
 if(g){if(g.guard&&g.guard!==c)g.guard.guard=null;g.state='tend';g.st=0;g.guard=null;g.careT=S.care*1.15}
}
function stepClutches(dt){
 for(let i=clutches.length-1;i>=0;i--){const c=clutches[i];c.t-=dt;c.age+=dt;
  if(c.guard&&(!alive(c.guard)||c.guard.guard!==c||!['guard','flee','hide'].includes(c.guard.state)))c.guard=null;
  if(c.n<=0){clutches.splice(i,1);if(c.guard){c.guard.guard=null;c.guard.state='roam'}continue}
  if(c.t<=0){clutches.splice(i,1);hatch(c)}
 }
}

/* ---------- helpers for behaviour ---------- */
const mouth=f=>{const cp=Math.cos(f.pitch),r=f.len*(f.k==='maw'?.40:f.k==='horror'?.43:.45),down=f.k==='maw'?.11:f.k==='horror'?.12:.04;
 return{x:f.x+Math.cos(f.yaw)*cp*r,y:f.y+Math.sin(f.yaw)*cp*r,z:f.z+Math.sin(f.pitch)*r-f.len*down}};
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*.8,a.z-b.z);
function canEat(p,q){
 if(!p.S.eats||p===q||p.k===q.k)return 0;
 const pref=p.S.eats[q.k];if(!pref)return 0;
 if(q.len>p.len*(q.S.lvl>p.S.lvl?.52:.80))return 0;   /* higher ranks are only vulnerable while young */
 return pref*(q.growth<.6?1.15:1);
}
function threatens(p,q){return alive(p)&&isAdultish(p)&&canEat(p,q)>0}
const isAdultish=f=>f.growth>.55;

function pickTarget(f){
 let best=null,bs=0;
 for(const q of fish){
  if(!alive(q)||q.hidden||q.alpha<.8)continue;const pref=canEat(f,q);if(!pref)continue;
  const d=dist(f,q);if(d>f.S.sight)continue;
  let chasers=0;for(const o of fish)if(o!==f&&o.target===q)chasers++;
  let s=pref/(d*d*.35+d*.4+.6)*(chasers?(chasers>1?.15:.55):1)*rr(.65,1.35);
  const ahead=Math.cos(wrap(Math.atan2(q.y-f.y,q.x-f.x)-f.yaw));s*=1+.3*ahead;
  if(q.S.lvl>1)s*=f.k==='horror'?1.7:1.35;
  if(q.k==='puffer'||(q.S.lvl>1&&count(q.k)<=q.S.min))continue;
  s*=(.25+q.len*q.len*2.2)*(q.k===lastPrey?.45:1)*(q.S.lvl>1?.5:1);
  if(q.state==='court')s*=.18;else if(q.state==='guard')s*=.45;
  if(q.parent&&q.careT>0&&alive(q.parent)&&dist(q,q.parent)<1.2)s*=.45;
  /* a thinned out species is hard to find */
  s*=clamp((count(q.k)-q.S.min*.6)/(q.S.n-q.S.min*.6),.12,1.5);
  if(q.k==='puffer'&&q.puff>.6)s*=.55;
  /* now and then a hunter is foolish enough to try a spiny ball */
  if(q.k==='puffer'&&d<1.9&&rnd()<.16)s+=2.5;
  if(s>bs){bs=s;best=q}
 }
 return best;
}
function startHunt(f,t){inc(stats.targets,t.k);f.state='stalk';f.st=0;f.target=t;f.stam=f.S.stamina*rr(.8,1.25)*(1+A);inc(stats.hunts,f.k)}
function endHunt(f,cool){f.state='rest';f.st=0;f.target=null;f.cool=cool??rr(2,4.5)}

function caught(p,q){
 inc(stats.catches,p.k);
 const M=mouth(p);
 burst('scale',M.x,M.y,M.z,q.len>.8?20:11,q.S.col,.9);burst('bubble',M.x,M.y,M.z,6,q.S.col,.8);
 if(q.k==='puffer'){q.puff=1;p.state='gag';p.st=0;p.target=q;q.state='held';q.st=0;q.held=p;return}
 /* big predators sometimes fight their way free */
 if(q.S.lvl>=2&&isAdult(q)&&rnd()<(q.k==='maw'?(p.k==='horror'?.45:.3):(p.k==='horror'?.4:.2))){
  q.dodgeT=.9;q.state='flee';q.st=0;q.threat=p;q.dodgeDir=[q.x-p.x,0,q.z-p.z+.3];q.v=q.S.sprint*1.4;q.jawGoal=1;burst('cloud',M.x,M.y,M.z,5,[.5,.12,.16],.7);endHunt(p,rr(3,5));p.v*=.3;return}
 q.state='held';q.st=0;q.held=p;q.target=null;
 const big=q.len>p.len*.36;
 p.state=big?'chew':'gulp';p.st=0;p.target=q;p.chewDur=big?clamp(1.4+q.len*1.1,1.8,3.2):.8;p.bite=0;
}
function swallow(p,q){
 q.gone=true;q.held=null;inc(stats.eaten,q.k);
 const v=clamp(q.len/p.len*1.5*q.S.meal,.22,.85);p.hunger=Math.max(0,p.hunger-v);
 const M=mouth(p);burst('scale',M.x,M.y,M.z,8,q.S.col,.5);
 if(q.len>.55){for(let i=0;i<3;i++)scrap(M.x+rr(-.1,.1),M.y,M.z-rr(0,.1),q.S.col)}
 /* a parent shares the catch with its young */
 for(const j of fish)if(j.parent===p&&j.careT>0&&alive(j)){j.feast=3.5;j.hunger=Math.max(0,j.hunger-.4)}
 if(fish.some(j=>j.parent===p&&j.careT>0))for(let i=0;i<4;i++)scrap(M.x+rr(-.15,.15),M.y+rr(-.08,.08),M.z+rr(-.1,.05),q.S.col);
 p.state='rest';p.st=0;p.target=null;p.cool=rr(p.S.digest[0],p.S.digest[1]);
}

/* ---------- remains: pieces of eaten animals ---------- */
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
/* where the body is cut, along the model: 0 = tail tip, 1 = snout */
const CUTS={prism:[.40,.52,.64,.78],shrimp:[.31,.42,.53,.64],squid:[.22,.36,.50,.61,.755],blade:[.30,.42,.53,.64,.76],maw:[.28,.41,.54,.70],horror:[.29,.42,.55,.71],puffer:[.33,.5,.68]};
/* thick middle slices also split lengthwise, along the spine: height of that split */
const SPLIT={prism:.018,blade:.022,maw:.05,horror:.03,puffer:.02};
const DORSAL={prism:1,blade:1,maw:1,horror:1,squid:1};
/* part of the body between the cuts x0 and x1; mode 0 all of it, 1 only the back fin, 2 without the back fin */
function remain(q,x0,x1,mode,o={}){
 const a=Math.max(x0,.0),b=Math.min(x1,1),pivot=(a+b)/2;
 const r={id:++rid,k:q.k,len:q.len,growth:q.growth,x:q.x,y:q.y,z:q.z,yaw:q.yaw,pitch:0,roll:0,vx:0,vz:0,wp:rr(-.25,.25),wr:rr(-.5,.5),
  x0,x1,pivot,mode,seed:rr(0,6.28),age:0,meal:q.meal||0,claimed:null,inMouth:false,gone:false,leaving:false,
  size:q.len*Math.max(.12,Math.min(.6,b-a))*(mode===1?.6:1),phase:q.phase||0,
  /* both sides of a tear share its shape: seed and slant at either end, height and side of a lengthwise split */
  s0:o.s0??rr(0,6.28),s1:o.s1??rr(0,6.28),k0:o.k0??rr(-.2,.2),k1:o.k1??rr(-.2,.2),zs:o.zs||0,side:o.side||0,sz:o.sz||0};
 if(r.side)r.size*=.8;
 remains.push(r);return r;
}
function stepRemains(dt){
 for(let i=remains.length-1;i>=0;i--){const r=remains[i];
  if(r.gone){remains.splice(i,1);continue}
  if(r.inMouth)continue; /* a piece keeps drifting until teeth close on it */
  r.age+=dt;
  const damp=Math.exp(-dt*.7);r.vx*=damp;
  if(r.leaving){r.vz+=(.16-r.vz)*Math.min(1,dt);r.vx+=(r.x<0?-.10:.10)*dt;
   if(r.z>W.top+.6||Math.abs(r.x)>W.xm+1){remains.splice(i,1);continue}}
  else r.vz+=(-.022-r.vz)*Math.min(1,dt*.6);
  r.x+=(r.vx+Math.sin(T*.31+r.seed)*.018)*dt;r.z+=(r.vz+Math.sin(T*.57+r.seed*2)*.008)*dt;
  if(!r.leaving){r.x=clamp(r.x,-W.xm,W.xm);r.y+=(clamp(r.y,-.1,.9)-r.y)*Math.min(1,dt*.5);if(r.dy){r.y+=r.dy*dt;r.dy*=damp}}
  const fl=floorH(r.x,r.y)+.10+r.size*.3;
  if(r.z<fl&&!r.leaving){r.z=fl;r.vz=0;r.wp*=Math.exp(-dt*2);r.wr*=Math.exp(-dt*2)}
  r.pitch+=r.wp*dt*.6;r.roll+=r.wr*dt*.6;r.wp*=Math.exp(-dt*.12);r.wr*=Math.exp(-dt*.12);
 }
 /* a very full tank: the oldest pieces drift out of the picture (they are never faded away) */
 const free=remains.filter(r=>!r.claimed&&!r.leaving);
 if(free.length>20)free.sort((a,b)=>b.age-a.age)[0].leaving=true;
}

/* ---------- the catch: a lunge, one big bite, most of the prey goes down at once, a few chunks are left ---------- */
const CLAMP=.85,GULP=2.5;
/* threads of tissue that stretch between the jaws and what is torn away, until they snap */
const strands=[];
const gillAt=(p,d)=>({x:p.x+d*p.len*(p.k==='blade'?.20:.12),z:p.z-p.len*.05});
function strand(p,r,d,n){for(let i=0;i<n;i++)strands.push({p,r,d,t:0,cut:0,max:rr(.10,.26)+p.len*.06,dz:rr(-.03,.03),seed:rr(0,6.28),w:rr(.010,.018)})}
function ends(s){const J=jawPoint(s.p,s.d),{ext}=span(s.r),h=ext*.46;
 return[J.x,s.p.y-.05,J.z+teeth(s.p)*.6+s.dz*.6,s.r.x-s.d*h*Math.abs(Math.cos(s.r.pitch)),s.r.y-.04,s.r.z-s.d*h*Math.sin(s.r.pitch)*(Math.cos(s.r.yaw)<0?-1:1)+s.dz]}
function stepStrands(dt){for(let i=strands.length-1;i>=0;i--){const s=strands[i];s.t+=dt;
 if(s.r.gone||s.p.gone||(s.r.inMouth&&s.t>.1)){s.cut=s.cut||.01}
 if(!s.cut){const e=ends(s);if(Math.hypot(e[3]-e[0],e[5]-e[2])>s.max||s.t>1.8){s.cut=.01;s.last=e;blood((e[0]+e[3])/2,e[1]-.05,(e[2]+e[5])/2,s.r,1)}}
 else s.cut+=dt*2.2;
 if(s.cut>=1)strands.splice(i,1)}}
/* shreds of pale flesh that drift down from a bite */
function shreds(x,y,z,n){for(let i=0;i<n;i++)scrap(x+rr(-.03,.03),y,z+rr(-.03,.03),rnd()<.5?[.95,.74,.66]:[.74,.42,.38])}
/* the lump of a swallowed morsel travels down the throat; a full belly shows for a while */
function lump(p,e,size){p.gx=lerp(.80,.46,e);p.ga=size*Math.min(1,e*5)}
function digest(dt){for(const f of fish){
 if(f.ga&&f.state!=='scene'){f.gx+=(.48-f.gx)*Math.min(1,dt*1.2);f.ga+=(Math.min(f.ga,.05)-f.ga)*Math.min(1,dt*.9);f.ga-=dt*.0016;if(f.ga<0)f.ga=0}}
 for(const r of remains)if(r.wag>0)r.wag=Math.max(0,r.wag-dt*(r.claimed===scene&&scene?.022:.045))}
/* how tall the throat and the prey are, relative to body length */
const THROAT={blade:.19,maw:.40,horror:.36},HEIGHT={prism:.24,shrimp:.16,puffer:.40,squid:.24,blade:.21,maw:.45,horror:.42};
function startScene(p,q){
 if(scene){endHunt(p,2);return}
 if(q.pair)endPair(q.pair);if(p.pair)endPair(p.pair);
 q.guard=null;q.target=null;q.hidden=false;q.threat=p;p.hidden=false;
 const d=Math.abs(q.x-p.x)>.15?(q.x>p.x?1:-1):(Math.cos(p.yaw)>=0?1:-1),dq=Math.cos(q.yaw)>=0?1:-1;
 /* the jaws close about two thirds of the way along the prey, seen from the hunter */
 const part=p.k==='blade'?rr(.50,.58):rr(.62,.72),at=dq===d?part:1-part;
 for(const f of [p,q]){f.state='scene';f.st=0;f.dodgeT=0;f.love=0;f.scale=1}
 scene={p,q,d,dq,at,t:0,phase:'lunge',from:{x:p.x,y:p.y,z:p.z},v:Math.min(q.v,.5),main:null,gulps:0};
 {const g=mouthAt(p,d,q.x+dq*(at-.55)*q.len,q.z);scene.dur=clamp(Math.hypot(g.x-p.x,g.z-p.z)*.48,.36,1)}
 stats.scenes=(stats.scenes||0)+1;q.meal=scene.meal=stats.scenes;
 /* small fry nearby bolts */
 for(const f of fish)if(f!==q&&f.S.lvl===1&&alive(f)&&f.state!=='hide'&&dist(f,q)<.9){f.dodgeT=.35;f.dodgeDir=[f.x-q.x+rr(-.2,.2),rr(-.4,.4),f.z-q.z+rr(-.3,.3)];f.flash=.5}
}
function mouthOff(p){return{r:p.len*(p.k==='maw'?.38:p.k==='horror'?.40:.42),down:p.len*(p.k==='maw'?.10:p.k==='horror'?.09:.05)}}
/* where the hunter has to be so that its mouth is at (x,z) */
function mouthAt(p,d,x,z){const o=mouthOff(p);return{x:x-d*o.r,z:z+o.down}}
const jawPoint=(p,d)=>{const o=mouthOff(p);return{x:p.x+d*o.r,z:p.z-o.down}};
/* a slim snout grips its prey from the near side; wide jaws close right around it */
const grip=(p,q)=>p.k==='blade'?q.len*(q.k==='squid'?.17:q.k==='shrimp'?.20:q.k==='prism'||q.k==='blade'?.12:.24)+.03:0;
/* the bite: one large part stays between the jaws, the far end breaks into a few chunks */
function sever(sc){
 const{p,q,d,dq,at}=sc,s=rr(0,6.28),k=rr(-.2,.2),near=dq===d;
 const place=(r,lift=r.side*HEIGHT[q.k]*q.len*.16)=>{r.x=q.x+dq*(r.pivot-.55)*q.len;r.y=q.y;r.z=q.z+lift;r.yaw=dq>0?0:Math.PI;return r};
 const main=place(near?remain(q,-1,at,0,{s1:s,k1:k}):remain(q,at,2,0,{s0:s,k0:k}));
 main.claimed=sc;main.inMouth=true;main.wp=main.wr=0;sc.main=main;sc.off={x:main.x-jawPoint(p,d).x,z:main.z-jawPoint(p,d).z};
 const ratio=q.len/p.len,rest=[];
 if(ratio>.30||rnd()<.7){
  const end=near?1:0,m=at+(end-at)*rr(.42,.55),s2=rr(0,6.28),k2=rr(-.2,.2);
  if(ratio<=.36)rest.push(place(near?remain(q,at,2,0,{s0:s,k0:k}):remain(q,-1,at,0,{s1:s,k1:k})));
  else{
   const o=near?{s0:s,k0:k,s1:s2,k1:k2}:{s0:s2,k0:k2,s1:s,k1:k},a=near?at:m,b=near?m:at;
   if(SPLIT[q.k]!==undefined&&q.len>.6&&rnd()<.75){const zs=SPLIT[q.k]+rr(-.012,.012),sz=rr(0,6.28);
    for(const side of [1,-1])rest.push(place(remain(q,a,b,0,{...o,side,zs,sz})))}
   else rest.push(place(remain(q,a,b,0,o)));
   rest.push(place(near?remain(q,m,2,0,{s0:s2,k0:k2}):remain(q,-1,m,0,{s1:s2,k1:k2})));
  }}
 rest.forEach((r,i)=>{r.vx=d*rr(.20,.32)*(1+i*.4);r.vz=(r.side||rr(-1,1))*rr(.05,.12);r.wp=rr(-.9,.9);r.wr=rr(-1.1,1.1);r.dy=rr(-.12,.16);r.bleed=5});
 sc.rest=rest;main.bleed=2.2;main.wag=.075;main.wx=at;main.wa=1;p.yaw=d>0?0:Math.PI;
 rest.forEach((r,i)=>{r.wag=.05;if(i<2)strand(p,r,d,i?1:3)});shreds(jawPoint(p,d).x,p.y-.05,jawPoint(p,d).z,2);
 const M=jawPoint(p,d);
 burst('scale',M.x,p.y-.05,M.z,5,q.S.col,.5);burst('bubble',M.x,p.y,M.z,8,[.7,.9,1],.7);scrap(M.x,p.y,M.z-.04,q.S.col);
 blood(M.x+d*p.len*.03,p.y-.12,M.z,q,3);
 inc(stats.catches,p.k);q.gone=true;
}
/* a little blood seeps from fresh tears and thins out in the water */
function bleed(dt){
 for(const r of remains){if(!(r.bleed>0)||r.gone)continue;r.bleed-=dt;
  if(rnd()>dt*.9*Math.min(1,r.bleed/2.5))continue;
  const side=r.x0<=0?1:r.x1>=1?-1:rnd()<.5?1:-1,h=(Math.min(r.x1,1)-Math.max(r.x0,0))/2*r.len*side*(Math.cos(r.yaw)>=0?1:-1);
  blood(r.x+h*Math.cos(r.pitch),r.y-.06,r.z,r,1)}
}
function blood(x,y,z,q,n){
 const m=fx.length;burst('blood',x,y,z,n,q.k==='shrimp'?[.24,.09,.06]:q.k==='squid'?[.10,.03,.16]:[.42,.012,.022],.35);
 for(let i=m;i<fx.length;i++)fx[i].size=rr(.04,.07)+.05*q.len;
}
function endScene(sc){
 const p=sc.p,q=sc.q;
 inc(stats.eaten,q.k);lastPrey=q.k;
 const v=clamp(q.len/p.len*.9*q.S.meal,.15,.6);p.hunger=Math.max(0,p.hunger-v);
 for(const j of fish)if(j.parent===p&&j.careT>0&&alive(j)){j.feast=3.5;j.hunger=Math.max(0,j.hunger-.4)}
 p.state='rest';p.st=0;p.target=null;p.cool=rr(3,6);p.v=.08;p.pitch=0;
 huntCalm=lerp(45,14,A)*rr(.85,1.2);
 scene=null;
 /* the hunter takes one of the chunks if nobody else is quicker */
 const left=(sc.rest||[]).filter(r=>!r.gone&&!r.claimed);
 const own=left.find(r=>clear(r));if(own&&rnd()<.6)goFor(p,own);
}
function stepScene(dt){
 const sc=scene;if(!sc)return;
 const{p,q,d,dq}=sc,yaw=d>0?0:Math.PI;
 sc.t+=dt;
 p.yaw=wrap(p.yaw+wrap(yaw-p.yaw)*Math.min(1,dt*9));p.bend*=Math.exp(-dt*5);p.flash=0;
 if(sc.phase==='lunge'||sc.phase==='clamp'){
  /* the prey is still trying to get away until the teeth close */
  const free=sc.phase==='lunge'?1:Math.max(0,1-sc.t/.15),yq=dq>0?0:Math.PI;
  q.yaw=wrap(q.yaw+wrap(yq-q.yaw)*Math.min(1,dt*8));q.x=clamp(q.x+Math.cos(q.yaw)*sc.v*free*dt,-W.xm+.1,W.xm-.1);q.z+=Math.sin(q.pitch)*sc.v*free*dt;
  q.y+=(clamp(q.y,-.1,.7)-q.y)*Math.min(1,dt*4);q.phase+=dt*26;q.amp=.075;
  q.pitch*=Math.exp(-dt*7);
 }
 const cx=q.x+dq*(sc.at-.55)*q.len;
 if(sc.phase==='lunge'){
  const u=clamp(sc.t/sc.dur,0,1),e=u*u*(1.6-.6*u),g=mouthAt(p,d,cx,q.z);
  p.x=lerp(sc.from.x,g.x,e);p.z=lerp(sc.from.z,g.z,e);p.y=lerp(sc.from.y,q.y-grip(p,q),e);
  p.jaw=Math.max(p.jaw,smooth(u/.6));p.pitch*=Math.exp(-dt*8);p.phase+=dt*16;p.amp=.06;
  if(u>=1){sc.phase='clamp';sc.t=0;const M=jawPoint(p,d);burst('bubble',M.x,p.y,M.z,6,[.7,.9,1],.7)}
 }else if(sc.phase==='clamp'){ /* the jaws shut on it, a shake of the head */
  const u=clamp(sc.t/CLAMP,0,1),g=mouthAt(p,d,cx,q.z);
  const shake=Math.sin(sc.t*21)*smooth(u/.25)*(1-u*.3);
  p.x=g.x+shake*.012;p.z=g.z;p.y=q.y-grip(p,q);
  /* bite, loosen, bite deeper */
  p.jaw=1-.72*smooth(u/.26)+.26*smooth((u-.40)/.12)*(1-smooth((u-.55)/.14))-.10*smooth((u-.55)/.14);
  p.yaw=yaw+shake*.20*d;q.yaw=(dq>0?0:Math.PI)+shake*.30*d;q.bend=shake*.55+.25*smooth(u/.3);
  q.wx=sc.at;q.wa=.35*smooth(u/.2)+.65*smooth((u-.5)/.2);q.flash=.5*(1-u);
  if(u>.18&&!sc.b1){sc.b1=1;const M=jawPoint(p,d);blood(M.x+d*p.len*.02,p.y-.12,M.z,q,1);burst('scale',M.x,p.y-.08,M.z,4,q.S.col,.35)}
  if(u>.62&&!sc.b2){sc.b2=1;const M=jawPoint(p,d);blood(M.x+d*p.len*.02,p.y-.12,M.z,q,2);burst('scale',M.x,p.y-.08,M.z,4,q.S.col,.45);shreds(M.x,p.y-.05,M.z,1)}
  q.pitch=Math.sin(sc.t*31)*.09*(1-u*.5);q.amp=.10*(1-u*.5);p.phase+=dt*14;p.amp=.05;p.roll=shake*.07;
  if(u>=1){sever(sc);sc.phase='gulp';sc.t=0}
 }else{ /* swallowing in a few strong gulps */
  const u=clamp(sc.t/GULP,0,1),r=sc.main,n=3,w=u/.82*n,i=Math.min(n-1,Math.floor(w)),e=u>=.82?1:(i+smooth((w-i)/.62))/n;
  p.roll*=Math.exp(-dt*4);p.phase+=dt*5;p.amp=.035;p.x=clamp(p.x-d*dt*.05*(1-u),-W.xm,W.xm);p.z+=Math.sin(sc.t*2)*.01*dt;
  p.jaw=u>=.82?.30*(1-smooth((u-.82)/.15)):.16+.34*Math.pow(Math.sin(Math.min(1,(w-i)/.75)*Math.PI),2);
  const J=jawPoint(p,d),fit=clamp(Math.min(THROAT[p.k]/HEIGHT[r.k]*p.len/r.len,p.len*.60/((Math.min(r.x1,1)-Math.max(r.x0,0))*r.len)),.45,1);
  r.scale=lerp(1,fit,smooth(e*1.6));r.x=J.x+sc.off.x*r.scale-d*p.len*.20*e;r.z=J.z+sc.off.z+p.len*.03*e;r.y=p.y+grip(p,q);
  lump(p,e,clamp(.10+r.len/p.len*.16,.12,.24));p.pitch=.10*Math.sin(Math.min(1,(w-i)/.75)*Math.PI)*(u<.82?1:0);
  r.phase+=dt*24;
  if(i>sc.gulps&&u<.82){sc.gulps=i;{const g=gillAt(p,d);blood(g.x,p.y-p.len*.12,g.z,r,1);burst('bubble',g.x,p.y-p.len*.12,g.z,3,[.7,.9,1],.35);burst('scale',J.x,p.y-.08,J.z,2,SP[r.k].col,.3)}shreds(J.x,p.y-.05,J.z-.02,1);burst('bubble',J.x,p.y,J.z,3,[.7,.9,1],.5);blood(J.x+d*p.len*.03,p.y-.12,J.z,r,1)}
  if(!sc.called&&u>.30){sc.called=true;callNeighbours(sc)}
  if(u>=1){r.gone=true;endScene(sc)}
 }
}
/* ---------- leftovers: hunters nearby, or the one that made the catch, snap them up ---------- */
const canSnap=(p,r)=>p.S.eats&&alive(p)&&(p.state==='roam'||p.state==='rest')&&!p.pair&&!(p.careT>0)&&p.len>.6&&!p.visitor;
/* only one hunter at a time goes to the same spot */
const clear=r=>!scavs.some(s=>Math.hypot(s.r.x-r.x,s.r.z-r.z)<1.3);
function goFor(p,r,n=1){p.state='scene';p.st=0;p.target=null;p.scale=1;p.guard=null;r.claimed=p;scavs.push({p,r,n,t:0,phase:'go',d:r.x>=p.x?1:-1})}
function callNeighbours(sc){
 const open=(sc.rest||[]).filter(r=>!r.claimed&&!r.gone).sort((a,b)=>b.size-a.size);
 for(const r of open){if(scavs.length>=2)break;if(!clear(r))continue;
  let b=null,bd=3.4;for(const p of fish){if(p===sc.p||!canSnap(p,r))continue;const e=Math.hypot(p.x-r.x,(p.z-r.z)*1.2);if(e<bd){bd=e;b=p}}
  if(b)goFor(b,r)}
}
function startScavenge(){
 let best=null,bd=1e9;
 for(const r of remains){if(r.claimed||r.leaving||r.age<4||!clear(r)||(scene&&Math.hypot(scene.p.x-r.x,scene.p.z-r.z)<1.6))continue;
  for(const p of fish){if(!canSnap(p,r))continue;
   const e=Math.hypot(p.x-r.x,p.z-r.z)-Math.min(4,r.age*.05);if(e<bd){bd=e;best=[p,r]}}}
 if(best)goFor(...best);
}
function endScavenge(s,ok){
 const{p,r,n}=s;scavs.splice(scavs.indexOf(s),1);
 if(ok){r.gone=true;p.hunger=Math.max(0,p.hunger-.12);stats.scavenged=(stats.scavenged||0)+1}else{r.claimed=null;r.inMouth=false;r.scale=1}
 p.state='rest';p.st=0;p.cool=rr(2,4);p.pitch=0;p.roll=0;p.v=.1;scavCool=lerp(9,3,A)*rr(.8,1.25);
 if(ok&&n<4){let b=null,bd=1.8;for(const o of remains){if(o===r||o.gone||o.claimed||o.leaving)continue;const e=Math.hypot(o.x-p.x,o.z-p.z)-(o===s.rest?1:0);if(e<bd&&clear(o)){bd=e;b=o}}
  if(b)goFor(p,b,n+1)}
}
/* a piece as it lies in the water: its length along the body and which way that points */
const span=r=>{const a=Math.max(r.x0,0),b=Math.min(r.x1,1);return{a,b,ext:(b-a)*r.len,s:(Math.cos(r.yaw)<0?-1:1)*(Math.cos(r.pitch)<0?-1:1)}};
/* where the rows of teeth meet, above the lip of the lower jaw */
const teeth=p=>p.len*(p.k==='maw'?.065:p.k==='horror'?.03:.01);
const tall=r=>HEIGHT[r.k]*r.len*(r.side?.55:1);
/* what does not fit is bitten off: the inner part stays between the teeth, the rest drifts away with its own torn face */
function biteOff(s){
 const{p,r,d}=s,{a,b,ext,s:dir}=span(r),near=dir===d,base={side:r.side,zs:r.zs,sz:r.sz};
 const part=(x0,x1,o)=>{const n=remain({meal:r.meal,k:r.k,len:r.len,growth:r.growth,x:r.x,y:r.y,z:r.z,yaw:r.yaw,phase:r.phase},x0,x1,r.mode,{...base,...o});
  n.x=r.x+dir*(n.pivot-r.pivot)*r.len;n.pitch=r.pitch;n.roll=r.roll;n.age=r.age;return n};
 const free=(n,v)=>{n.vx=d*rr(.16,.28)*v;n.vz=(n.side||rr(-1,1))*rr(.04,.12);n.wp=rr(-1,1);n.wr=rr(-1,1);n.dy=rr(-.1,.1);if(r.age<40)n.bleed=3;s.rest=n};
 let inner=r;
 if(s.cut){
  const at=near?a+s.cut/r.len:b-s.cut/r.len,t={s:rr(0,6.28),k:rr(-.2,.2)};
  inner=near?part(r.x0,at,{s0:r.s0,k0:r.k0,s1:t.s,k1:t.k}):part(at,r.x1,{s0:t.s,k0:t.k,s1:r.s1,k1:r.k1});
  free(near?part(at,r.x1,{s0:t.s,k0:t.k,s1:r.s1,k1:r.k1}):part(r.x0,at,{s0:r.s0,k0:r.k0,s1:t.s,k1:t.k}),1);
  r.gone=true;
 }
 /* a thick slab also splits along the spine */
 if(!inner.side&&inner.mode!==1&&SPLIT[r.k]!==undefined&&tall(inner)>THROAT[p.k]*p.len*1.25){
  const o={s0:inner.s0,k0:inner.k0,s1:inner.s1,k1:inner.k1,zs:SPLIT[r.k]+rr(-.012,.012),sz:rr(0,6.28)},whole=inner,up=Math.cos(inner.roll)*Math.cos(inner.pitch)<0?-1:1,keep=rnd()<.5?1:-1;
  const half=side=>{const n=part(whole.x0,whole.x1,{...o,side});n.x=whole.x;n.z=whole.z+up*side*HEIGHT[r.k]*r.len*.16;return n};
  inner=half(keep);free(half(-keep),.5);whole.gone=true;
 }
 inner.claimed=p;inner.inMouth=true;inner.bleed=r.age<40?1.6:0;s.r=inner;
}
function stepScavenge(s,dt){
 const p=s.p;let r=s.r;
 if(p.gone||p.state!=='scene'||r.gone){r.claimed=null;r.inMouth=false;r.scale=1;scavs.splice(scavs.indexOf(s),1);return}
 s.t+=dt;p.flash=0;p.pitch*=Math.exp(-dt*4);p.bend*=Math.exp(-dt*3);
 const mouthful=p.len*(p.k==='blade'?.13:.15);
 if(s.phase==='go'){ /* swim up to it and take aim, a short way off */
  const d=Math.abs(r.x-jawPoint(p,s.d).x)<.35?s.d:(r.x>=p.x?1:-1);s.d=d;
  const yaw=d>0?0:Math.PI,{ext}=span(r);p.yaw=wrap(p.yaw+clamp(wrap(yaw-p.yaw),-dt*2.6,dt*2.6));
  const g=mouthAt(p,d,r.x-d*(ext/2+.10+p.len*.14),r.z),dx=g.x-p.x,dz=g.z-p.z,e=Math.hypot(dx,dz);
  const goal=Math.min(.85,.16+e*.9)*(Math.abs(wrap(yaw-p.yaw))<.8?1:.3);s.v=(s.v||.1)+(goal-(s.v||.1))*Math.min(1,dt*2.2);
  const v=s.v*dt,k=e>v?v/e:1;
  p.x+=dx*k;p.z+=dz*k;p.y+=(r.y-grip(p,r)-p.y)*Math.min(1,dt*1.8);
  p.phase+=dt*(3+s.v*9);p.amp=.025+.03*s.v;
  p.jaw+=(.35*(1-smooth((e-.05)/.6))+.05-p.jaw)*Math.min(1,dt*6);
  if(e<.10&&Math.abs(wrap(yaw-p.yaw))<.3){
   s.phase='snap';s.t=0;s.from={x:p.x,y:p.y,z:p.z};s.cut=ext>mouthful*1.4?Math.min(mouthful*rr(.9,1.2),ext-.06):0}
  else if(s.t>14)endScavenge(s,false);
  return;
 }
 const d=s.d,yaw=d>0?0:Math.PI;p.yaw=wrap(p.yaw+wrap(yaw-p.yaw)*Math.min(1,dt*9));
 if(s.phase==='snap'){ /* a short lunge: the open jaws go around the piece, not the piece into the jaws */
  const u=clamp(s.t/.30,0,1),e=u*u*(1.6-.6*u),{ext}=span(r),g=mouthAt(p,d,r.x+d*(s.cut?s.cut-ext/2:ext*.04),r.z),gape=p.len*(p.k==='blade'?.035:.085);
  p.x=lerp(s.from.x,g.x,e);p.z=lerp(s.from.z,g.z+gape-teeth(p),e);p.y=lerp(s.from.y,r.y-grip(p,r),e);
  p.jaw=Math.max(p.jaw,smooth(u/.55));p.phase+=dt*16;p.amp=.055;
  if(u>=1){s.phase='hold';s.t=0;r.inMouth=true;const J=jawPoint(p,d);s.off={x:r.x-J.x,z:r.z-J.z};s.turn=[r.pitch,r.roll];s.ry=r.yaw;s.gape=gape;
   burst('bubble',J.x,p.y-.05,J.z,5,[.7,.9,1],.6)}
 }else if(s.phase==='hold'){ /* the teeth close, the head shakes and tugs */
  const H=s.cut?.90:.65,u=clamp(s.t/H,0,1),q=smooth(u/.5),sh=Math.sin(s.t*24)*(1-u*.5);
  p.jaw=1-.80*smooth(s.t/.16);p.phase+=dt*12;p.amp=.05;
  p.roll=sh*.07;p.pitch=sh*(s.cut?.07:.03);p.x-=d*dt*(s.cut?.10:.04);
  /* the upper jaw comes down on the piece while the lower one closes from below */
  const drop=s.gape*Math.min(1,dt/.16*1.0);if(s.t<.20&&s.gape>0){const k=Math.min(drop,s.gape-(s.low||0));if(k>0){s.low=(s.low||0)+k;p.z-=k;s.off.z+=k}}
  const J=jawPoint(p,d),flat=v=>Math.round(v/Math.PI)*Math.PI;
  r.pitch=lerp(s.turn[0],flat(s.turn[0]),q)+sh*.10;r.roll=lerp(s.turn[1],flat(s.turn[1]),q)+sh*.08;
  p.yaw=yaw+sh*(s.cut?.20:.10)*d;r.yaw=s.ry+sh*(s.cut?.34:.16)*d;
  r.x=J.x+s.off.x+Math.abs(sh)*.01*d;r.z=J.z+lerp(s.off.z,teeth(p),q*.7)+sh*.012;r.y=p.y+grip(p,r);
  if(!s.bit&&s.t>.16){s.bit=1;burst('scale',J.x,p.y-.06,J.z,3,SP[r.k].col,.35);if(r.age<40)blood(J.x+d*p.len*.02,p.y-.12,J.z,r,1)}
  if(u>=1){
   r.yaw=s.ry;p.yaw=yaw;biteOff(s);r=s.r;s.phase='gulp';if(s.rest&&!s.rest.gone&&s.cut)strand(p,s.rest,d,3);s.t=0;s.g=0;s.off={x:r.x-J.x,z:r.z-J.z};
   if(s.cut){burst('scale',J.x,p.y-.05,J.z,3,SP[r.k].col,.4);if(r.age<40)blood(J.x+d*p.len*.03,p.y-.12,J.z,r,2);scrap(J.x,p.y,J.z-.03,SP[r.k].col);shreds(J.x,p.y-.05,J.z-.02,2)}
  }
 }else{ /* chewed and worked down the throat in a few gulps; it vanishes behind the teeth, nowhere else */
  const G=1.9,u=clamp(s.t/G,0,1),n=3,w=u/.80*n,i=Math.min(n-1,Math.floor(w)),e=u>=.80?1:(i+smooth((w-i)/.6))/n;
  p.roll*=Math.exp(-dt*5);p.phase+=dt*5;p.amp=.032;
  p.jaw=u>=.80?.26*(1-smooth((u-.80)/.17)):.14+.30*Math.pow(Math.sin(Math.min(1,(w-i)/.75)*Math.PI),2);
  const J=jawPoint(p,d),fit=clamp(THROAT[p.k]*p.len/tall(r),.6,1);
  r.scale=lerp(1,fit,smooth(e*1.5));r.pitch+=(Math.round(r.pitch/Math.PI)*Math.PI-r.pitch)*Math.min(1,dt*6);
  r.x=J.x+s.off.x*r.scale-d*(p.len*.22+(s.cut?0:span(r).ext*.5))*e;r.z=J.z+lerp(s.off.z,teeth(p)+p.len*.01,e);r.y=p.y+grip(p,r);
  lump(p,e,Math.max(p.ga&&p.gx<.55?0:0,clamp(tall(r)/p.len*.35,.05,.13)));p.pitch=.05*Math.sin(Math.min(1,(w-i)/.75)*Math.PI)*(u<.8?1:0);
  if(i>s.g&&u<.8){s.g=i;if(r.age<40&&rnd()<.5){const g=gillAt(p,d);blood(g.x,p.y-p.len*.12,g.z,r,1)}burst('bubble',J.x,p.y,J.z,2,[.7,.9,1],.45);if(r.age<40&&rnd()<.6)blood(J.x+d*p.len*.02,p.y-.12,J.z,r,1);if(rnd()<.5)scrap(J.x,p.y,J.z-.02,SP[r.k].col)}
  if(u>=1)endScavenge(s,true);
 }
}

/* back to whatever the fish was busy with */
function resume(f){
 if(f.guard&&clutches.includes(f.guard)&&f.guard.guard===f){f.state='guard';f.st=0;return}
 f.guard=null;
 f.state=f.parent&&f.careT>0?'follow':f.careT>0&&fish.some(j=>j.parent===f&&alive(j))?'tend':'roam';f.st=0}

/* distance from x to the nearest large fish (or the place it is heading for) */
function freeRoom(x,self,z){let m=6;for(const o of fish){if(o===self||!alive(o)||o.S.lvl<2||o.growth<.5||o.parent===self)continue;
 /* in the tall tank height counts too: one fish may patrol above another */
 const up=TALL&&z!==undefined;
 m=Math.min(m,up?Math.hypot(x-o.x,(z-o.z)*1.7):Math.abs(x-o.x),o.goal?(up?Math.hypot(x-o.goal[0],(z-o.goal[2])*1.7):Math.abs(x-o.goal[0])):6)}return m}

/* ---------- one fish ---------- */
function think(f,dt){
 const S=f.S;let dx=Math.cos(f.yaw),dy=Math.sin(f.yaw)*.6,dz=0,speed=S.cruise,turn=S.turn*.55,pitchMax=.32,jaw=0;
 const add=(x,y,z,w)=>{const d=Math.hypot(x,y,z)+1e-4;dx+=x/d*w;dy+=y/d*w;dz+=z/d*w};
 f.st+=dt;f.cool-=dt;f.mate-=dt;f.flick-=dt;f.inkCool-=dt;f.blind-=dt;f.dodgeT-=dt;f.flash=Math.max(0,f.flash-dt*2.2);f.age+=dt;
 f.alpha=Math.min(1,f.alpha+dt*.7);
 if(f.growth<1){f.growth=Math.min(1,f.growth+dt/S.grow*(f.careT>0?1.15:.9));f.len=f.full*sizeOf(f.growth)}
 if(S.eats&&isAdultish(f))f.hunger=Math.min(1,f.hunger+dt/S.hunger*(1+2.2*A));

 /* the time of parental care also runs out while a parent is busy with something else */
 if(f.careT>0&&f.state!=='tend'&&f.state!=='follow')f.careT-=dt;
 /* ---- danger? ---- */
 let danger=null,dd=1e9;
 if(f.state!=='chew'&&f.state!=='gulp'&&f.state!=='strike'&&f.state!=='gag'){
  for(const p of fish){if(!p.S.eats||!threatens(p,f))continue;
   const d=dist(p,f)-p.len*.35;
   const hunting=p.target===f&&(p.state==='chase'||p.state==='strike');
   /* a predator that is merely cruising by frightens nobody */
   const alert=hunting?1.7:p.target===f&&p.state==='stalk'?.6:(p.state==='chase'||p.state==='strike')?.5:0;
   if(d<alert&&d<dd){dd=d;danger=p}}
 }
 if(danger){
  if(f.state==='court'&&f.pair&&dd<.8&&danger.target===f&&(danger.state==='chase'||danger.state==='strike')){stats.broken=(stats.broken||0)+1;endPair(f.pair)}
  if(f.state!=='flee'&&(f.state!=='guard'||S.lvl===1||dd<.5)&&f.state!=='court'){
   f.state='flee';f.st=0;f.target=null;
   if(f.k==='prism'&&danger.target===f){f.flash=1;for(const o of fish)if(o.k==='prism'&&o!==f&&dist(o,f)<.6){o.flash=.45;o.dodgeT=.2;o.dodgeDir=[o.x-danger.x,rr(-.6,.6),o.z-danger.z+rr(-.5,.5)]}}
  }
  f.threat=danger;
 }

 /* ---- natural death ---- */
 if(f.age>f.life&&(f.state==='roam'||f.state==='rest')&&count(f.k)>S.min){f.state='dead';f.st=0;inc(stats.aged,f.k);return}

 switch(f.state){
 case 'flee':{
  const p=f.threat;
  const meant=!!p&&p.target===f; /* only the one that is really hunted races; bystanders just give way */
  if(!p||!alive(p)||(dist(p,f)-p.len*.35>(meant?1.9:.75)&&f.st>.8)||f.st>(meant?9:3.5)){f.threat=null;f.hidden=false;resume(f);break}
  const ax=f.x-p.x,ay=f.y-p.y,az=f.z-p.z,d=Math.hypot(ax,ay,az)+.001;
  dx=dy=dz=0;add(ax,ay*.6,az*.9,1.5);
  const zig=Math.sin(T*(f.k==='prism'?9:5.5)+f.phase*.1+f.id);
  add(-az*zig,ay*.2,ax*zig,.85);
  speed=S.sprint*(f.growth<.5?.8:1)*(d<1.2?1:.78)*(meant&&p.state==='chase'?clamp(1.05-.16*Math.max(0,p.st-.8),.42,1):1); /* the hunted one tires */turn=S.turn*1.5;pitchMax=.85;
  if(f.k==='puffer'){speed=S.sprint*(1-.6*f.puff);turn=S.turn}
  if(!meant){speed=Math.min(speed,S.cruise*1.7+.12);turn=S.turn;dx-=-az*zig*.7;dz-=ax*zig*.7}
  if(f.k==='shrimp'){
   if(f.flick<0&&d<p.len*.5+.75){f.flick=rr(.9,1.6);f.dodgeT=.38;f.dodgeDir=[ax+rr(-.5,.5),rr(-.4,.4),az+rr(.1,1.1)];f.v=S.sprint*1.25;burst('sand',f.x,f.y,f.z-.08,2,[.5,.55,.65],.6)}
  }
  if(f.k==='squid'&&f.inkCool<0&&p.target===f&&d<p.len*.5+.85){
   f.inkCool=rr(18,28);stats.ink++;burst('ink',f.x-Math.cos(f.yaw)*f.len*.2,f.y,f.z,18,[.27,.06,.44],1);burst('spark',f.x,f.y-.1,f.z,9,[.7,.4,1],.7);
   f.dodgeT=.7;f.dodgeDir=[ax+rr(-.4,.4),rr(-.5,.5),az+(rnd()<.5?-.8:.9)];f.v=S.sprint*1.3;
   if(p.target===f&&A<0){p.blind=rr(1.2,2.2);p.target=null;endHunt(p,rr(1.5,3))}
  }
  /* small prey makes for a crevice */
  if(A<0){
   let best=null,bd=1.9;for(const r of REFUGE){const q=Math.hypot(r[0]-f.x,r[2]-f.z);if(q<bd&&Math.hypot(r[0]-p.x,r[2]-p.z)>q*.9){bd=q;best=r}}
   if(best){add(best[0]-f.x,best[1]-f.y,best[2]-f.z,1.5);if(bd<.28){f.state='hide';f.st=0;f.hideAt=best}}
  }
  break}
 case 'hide':{
  const r=f.hideAt;dx=r[0]-f.x;dy=(r[1]-f.y)*1.4;dz=r[2]-f.z;const d=Math.hypot(dx,dy,dz);speed=Math.min(.7,d*1.8);turn=S.turn;
  f.hidden=f.st>.5;
  if(f.st>rr(3,3.2)&&(!danger||f.st>8)){resume(f);f.hidden=false;f.roamT=0}
  break}
 case 'stalk':{
  const t=f.target;
  if(!t||!alive(t)||t.hidden||f.blind>0){endHunt(f,rr(.6,1.8));break}
  const d=dist(mouth(f),t);
  add(t.x-f.x,t.y-f.y,t.z-f.z+f.len*(f.k==='maw'?.1:f.k==='horror'?.11:.03),2.6);dx-=Math.cos(f.yaw);dy-=Math.sin(f.yaw)*.6;
  speed=S.cruise*(f.k==='maw'?.75:1.15);turn=S.turn*.9;pitchMax=.55;jaw=.12;
  if(f.k==='maw'){f.flash=Math.max(f.flash,.5+.4*Math.sin(T*3.5))}
  if(d<f.len*.5+.75||t.state==='flee'){f.state='chase';f.st=0}
  if(f.st>9||dist(f,t)>S.sight*1.3)endHunt(f,rr(.5,1.5));
  break}
 case 'chase':{
  const t=f.target;
  if(!t||!alive(t)||t.hidden||f.blind>0){endHunt(f,rr(1,2.5));break}
  const M=mouth(f),d=dist(M,t),lead=clamp(d/S.sprint,.0,.45);
  const tx=t.x+Math.cos(t.yaw)*t.v*lead,ty=t.y+Math.sin(t.yaw)*t.v*lead*.6,tz=t.z+Math.sin(t.pitch)*t.v*lead;
  dx=tx-f.x;dy=ty-f.y;dz=tz-f.z+f.len*(f.k==='maw'?.1:f.k==='horror'?.11:.03);
  speed=S.sprint*(f.st<.25?.7:1)*(.75+.25*clamp(f.stam/2,0,1));turn=S.turn*1.35;pitchMax=.7;jaw=.30+.25*clamp(1-d/(f.len*.8),0,1);
  f.stam-=dt;
  const aim=Math.abs(wrap(Math.atan2(dy,dx)-f.yaw));
  if(d<f.len*.18+.30&&aim<1.1&&f.st>.15&&Math.abs(Math.cos(f.yaw))>.35){startScene(f,t);break}
  if(f.stam<0)endHunt(f,rr(2.5,5));
  break}
 case 'strike':{
  const t=f.target;jaw=1;
  if(!t||!alive(t)){endHunt(f,1);break}
  startScene(f,t);break
  dx=Math.cos(f.yaw)*2+(t.x-f.x)*.9;dy=Math.sin(f.yaw)*1.2+(t.y-f.y)*.8;dz=(t.z-mouth(f).z)*2.2;
  speed=S.sprint*1.45;turn=S.turn*1.2;pitchMax=.8;
  const M=mouth(f),catchR=f.len*S.reach+t.len*.19;
  if(f.st>.06&&dist(M,t)<catchR&&!t.hidden){caught(f,t);jaw=f.jawGoal;break}
  if(f.st>.42){f.state='recover';f.st=0;burst('bubble',M.x,M.y,M.z,6,[.7,.9,1],.8)}
  break}
 case 'recover':{
  speed=S.cruise*.6;jaw=f.st<.12?0:.15;
  if(f.st>.7){if(f.target&&alive(f.target)&&!f.target.hidden&&f.stam>.8&&dist(f,f.target)<S.sight){f.state='chase';f.st=0}else endHunt(f,rr(1.5,3.5))}
  break}
 case 'gulp':{
  const q=f.target;speed=S.cruise*.5;turn=S.turn*.4;
  if(!q||q.gone){f.state='rest';break}
  const u=f.st/f.chewDur;jaw=u<.45?.85-u*.5:Math.max(0,.62-(u-.45)*1.6)+(u>.75?Math.max(0,Math.sin((u-.75)*38))*.25:0);
  if(u>=1)swallow(f,q);
  break}
 case 'chew':{
  const q=f.target;speed=S.cruise*.75;turn=S.turn*.8;pitchMax=.4;
  if(!q||q.gone){f.state='rest';break}
  if(f.y>.65)f.y-=dt*.45;if(f.z<floorH(f.x,f.y)+1.15)f.z+=dt*.4;
  const u=f.st/f.chewDur;
  const phase=(f.st*2.1)%1;jaw=u<.72?(phase<.62?.28+.62*phase/.62:.9-(phase-.62)/.1*.68):.85*(1-(u-.72)/.28);
  jaw=clamp(jaw,.08,1);
  const bite=Math.floor(f.st*2.1+.28);
  if(bite>f.bite&&u<.75){f.bite=bite;const M=mouth(f);burst('scale',M.x,M.y,M.z,7,q.S.col,.7);burst('cloud',M.x,M.y,M.z,3,[.52,.05,.11],.55);burst('bubble',M.x,M.y,M.z,2,[.7,.9,1],.6);scrap(M.x,M.y,M.z-.05,q.S.col)}
  const shake=u<.75?Math.sin(f.st*13)*.28*(1-u):0;f.yaw=wrap(f.yaw+shake*dt*5);
  if(u>=1)swallow(f,q);
  break}
 case 'gag':{ /* a puffer in the mouth: it goes straight back out */
  const q=f.target;speed=S.cruise*.4;jaw=.95;f.yaw=wrap(f.yaw+Math.sin(f.st*21)*dt*2.4);
  if(f.st>.75){
   if(q&&!q.gone){const M=mouth(f);q.state='flee';q.st=0;q.threat=f;q.held=null;q.x=M.x+Math.cos(f.yaw)*.18;q.z=M.z;q.dodgeT=.8;q.dodgeDir=[Math.cos(f.yaw),0,.35];q.v=2.1;
    burst('bubble',M.x,M.y,M.z,18,[.7,.9,1],1.2);stats.spat++}
   endHunt(f,rr(4,7));f.hunger=Math.max(0,f.hunger-.1);f.v=-.2}
  break}
 case 'leave':{ /* back out into the open sea */
  const side=f.x>=0?1:-1;dx=side*2;dy=0;dz=(W.mid-f.z)*.5;speed=S.cruise*2.1;turn=S.turn;
  if(Math.abs(f.x)>W.fade){f.alpha-=dt*1.4;if(f.alpha<=.02)f.gone=true}
  break}
 case 'court':{
  const p=f.pair;if(!p){f.state='roam';break}
  const cx=p.site[0],cy=p.a.len>1?Math.min(p.site[1],.4):p.site[1],cz=p.site[2]+.28+p.a.len*(p.a.len>1?.32:.22),me=f===p.a?0:Math.PI,o=f===p.a?p.b:p.a;
  if(p.phase==='meet'){
   const gx=cx+(me?-1:1)*f.len*.45;add(gx-f.x,cy-f.y,cz-f.z,3.2);speed=Math.min(Math.max(.75,S.cruise*2.2),.2+Math.hypot(gx-f.x,cz-f.z)*.8);turn=S.turn;pitchMax=.5;
  }else{
   const R=f.len*.42+.08,a=p.ang+me,tight=1-.35*Math.min(1,p.t/p.dur);
   const gx=cx+Math.cos(a)*R*1.25*tight,gy=cy+Math.sin(a)*R*.55,gz=cz+Math.sin(a*1.0)*R*.55*tight+.05*Math.sin(T*3+me);
   f.x+=(gx-f.x)*Math.min(1,dt*2.4);f.y+=(gy-f.y)*Math.min(1,dt*2.4);f.z+=(gz-f.z)*Math.min(1,dt*2.4);
   const want=Math.atan2(Math.cos(a)*.5,-Math.sin(a));dx=Math.cos(want);dy=Math.sin(want);dz=Math.cos(a)*.35;speed=0;turn=4;f.flash=.45+.45*Math.sin(T*8+me);
   jaw=f.S.eats?.08:0;
  }
  break}
 case 'guard':{
  const c=f.guard;if(!c){f.state='roam';break}
  /* drive off anything that eyes the clutch */
  let foe=null,fd=1.5;for(const o of fish){if(o===f||o.k===f.k||!alive(o)||o.len>f.len*1.1||!(o.S.eats||o.k==='shrimp'))continue;const d=Math.hypot(o.x-c.x,o.z-c.z);if(d<fd){fd=d;foe=o}}
  if(foe){add(foe.x-f.x,foe.y-f.y,foe.z-f.z,3);speed=S.sprint*.62;turn=S.turn;pitchMax=.6;jaw=.55;f.flash=.7;
   if(dist(f,foe)<f.len*.55+foe.len*.3){foe.dodgeT=.6;foe.dodgeDir=[foe.x-c.x,0,foe.z-c.z+.3];foe.v=Math.max(foe.v,1.4);if(foe.target)endHunt(foe,3)}}
  else{const a=T*.7+f.id,R=f.len*.38+.14,big=f.len>1,gx=c.x+Math.cos(a)*R*1.5,gz=c.z+.2+f.len*(big?.34:.2)+Math.sin(a*2)*.07,gy=(big?Math.min(c.y,.45)-.05:c.y+.15)+Math.sin(a)*.25;
   add(gx-f.x,gy-f.y,gz-f.z,3);speed=Math.min(S.cruise*1.3,.12+Math.hypot(gx-f.x,gz-f.z)*.9);turn=S.turn*.8;pitchMax=.35}
  break}
 case 'tend':
 case 'roam':
 case 'rest':
 case 'follow':{
  if(f.state==='rest'&&f.cool<0){if(f.guard||f.careT>0){resume(f);break}f.state='roam'}
  if(f.state==='follow'){
   const p=f.parent;
   if(!p||!alive(p)||f.careT<=0){f.state='roam';f.parent=null;f.careT=0;break}
   f.careT-=dt;
   const back=p.len*.55+.18+Math.abs(f.off[0])*.35;
   const gx=p.x-Math.cos(p.yaw)*back+f.off[0]*.2+.09*Math.sin(T*2.1+f.id),gy=p.y+f.off[1]*.25,gz=p.z+f.off[2]*.3+.07*Math.sin(T*2.7+f.id*2);
   const d=Math.hypot(gx-f.x,gy-f.y,gz-f.z);add(gx-f.x,gy-f.y,gz-f.z,Math.min(3,d*6));speed=clamp(p.v*.9+d*1.3,.08,S.sprint*.7);turn=S.turn*1.2;pitchMax=.6;
   break}
  const young=f.state==='tend';
  if(young){f.careT-=dt;if(f.careT<=0||!fish.some(j=>j.parent===f&&alive(j))){f.state='roam';f.mate=rr(20,45)}}
  /* where to? */
  f.roamT-=dt;
  if(f.k==='prism'){
   const s=schools[f.school];
   const gx=s.x+f.off[0]*1.25+.3*Math.sin(T*.41+f.id),gy=s.y+f.off[1]*.55,gz=s.z+f.off[2]*.45+.1*Math.sin(T*.67+f.id*1.7);
   const d=Math.hypot(gx-f.x,gy-f.y,gz-f.z)+.001;add(gx-f.x,gy-f.y,gz-f.z,Math.min(1.7,d*.8));speed=S.cruise*(.75+Math.min(.9,d*.35));
   let ax=0,az=0,ay=0,n=0;
   for(const o of fish){if(o===f||o.k!=='prism')continue;const px=f.x-o.x,py=f.y-o.y,pz=f.z-o.z,q=px*px+py*py+pz*pz;
    if(q<.12){const r=Math.sqrt(q)+.001,w=(.35-r)*6;dx+=px/r*w;dy+=py/r*w;dz+=pz/r*w}
    if(q<1.1){ax+=Math.cos(o.yaw);ay+=Math.sin(o.yaw);az+=Math.sin(o.pitch);n++}}
   if(n){dx+=ax/n*1.2;dy+=ay/n*.7;dz+=az/n}
   turn=S.turn*.65;
   /* the angler's lure is hard to resist */
   for(const m of fish)if(m.k==='maw'&&alive(m)&&(m.state==='roam'||m.state==='stalk')&&isAdult(m)){const lx=m.x+Math.cos(m.yaw)*m.len*.5,lz=m.z+m.len*.27,d2=Math.hypot(lx-f.x,lz-f.z);if(d2<1.5&&d2>.18&&(f.id+Math.floor(T/11))%3===0)add(lx-f.x,m.y-f.y,lz-f.z,1.1)}
  }else{
   if(f.roamT<0||!f.goal||Math.hypot(f.goal[0]-f.x,f.goal[2]-f.z)<.4){
    f.roamT=rr(9,20);
    if(f.k==='shrimp'){const x=clamp(f.x+rr(-W.shrimpStep,W.shrimpStep),-W.shrimpX,W.shrimpX),y=rr(-.2,1.5);f.goal=[x,y,floorH(x,y)+rr(.1,.75)]}
    else if(f.S.lvl>1){ /* every large fish looks for a stretch of the tank that no other one claims */
     let best=0,bz,bs=-1e9;
     for(let i=0;i<9;i++){const x=W.bigX[0]+W.bigX[1]*(i+rnd())/9,z=TALL?rr(...W.bigZ):undefined,sc=freeRoom(x,f,z)-Math.max(0,Math.abs(x-f.x)-W.farGoal)*.35+rnd()*.5;if(sc>bs){bs=sc;best=x;bz=z}}
     /* at the sides rocks and crystals stand in the middle distance: stay in front of them there */
     const front=Math.abs(best)>W.sideX&&(!TALL||bz<2.5);
     f.goal=front?[best,rr(.15,.75),bz??rr(...W.sideZ)]:[best,rr(S.hr[0]+.4,S.hr[1]-.5),bz??rr(...W.bigZ)]}
    else f.goal=[clamp(f.x+rr(-W.roamStep,W.roamStep),-W.roamX,W.roamX),rr(S.hr[0]+.3,S.hr[1]-.5),rr(...W.roamZ)];
   }
   const g=f.goal;add(g[0]-f.x,g[1]-f.y,g[2]-f.z,1.5);
   speed=S.cruise*(young?.55:1)*(.8+.35*Math.sin(T*.5+f.id*2.1));
   if(f.state==='rest')speed*=.6;
   if(f.k==='squid')speed=S.cruise*(.55+1.3*Math.pow(Math.max(0,Math.sin(T*1.7+f.id)),6));
  }
  /* scraps and food */
  if(f.k==='shrimp'||f.feast>0||(f.k==='prism'&&(food.length||scraps.length))||(f.k==='puffer'&&food.length)){
   let best=null,bd=f.k==='shrimp'?2.6:f.k==='prism'&&!food.length?.7:2.2;
   for(const s of scraps){if(S.lvl!==1&&!(f.feast>0))break;const d=Math.hypot(s.x-f.x,s.y-f.y,s.z-f.z);if(d<bd){bd=d;best=s}}
   for(const s of food){const d=Math.hypot(s.x-f.x,s.y-f.y,s.z-f.z);if(d<bd){bd=d;best=s}}
   if(best){const M=mouth(f);add(best.x-f.x,best.y-f.y,best.z-f.z,4);speed=Math.max(speed,S.cruise*1.8);pitchMax=.7;jaw=.4+.4*Math.sin(T*14+f.id);
    if(Math.hypot(best.x-M.x,best.y-M.y,best.z-M.z)<f.len*.2+.08){best.life=0;best.size=0;burst('scale',M.x,M.y,M.z,3,best.col||[1,.7,.3],.35)}}
  }
  if(f.feast>0)f.feast-=dt;
  /* eggs without a guard are a snack */
  if(S.eats||f.k==='shrimp'){for(const c of clutches){if(c.k===f.k||c.guard||c.age<3||(f.k==='shrimp'&&SP[c.k].lvl>2))continue;const M=mouth(f),d=Math.hypot(c.x-f.x,c.z-f.z);
     if(d<(f.k==='shrimp'?1.2:1.7)&&f.hunger>.3){add(c.x-f.x,c.y-f.y,c.z-f.z,2.2);jaw=.5;
      if(Math.hypot(c.x-M.x,c.z-M.z)<f.len*.2+.12&&f.cool<0){c.n--;c.eggs.splice(0,3);stats.eggsEaten++;f.cool=rr(2,4);f.hunger=Math.max(0,f.hunger-.12);burst('spark',c.x,c.y,c.z,10,SP[c.k].col,.5)}}}}
  /* time to hunt? */
  /* grown young of the large species move out: the tank has room for one nightmare fish and a pair of each other hunter */
  if(f.S.keep&&!f.resident&&!f.parent&&f.careT<=0&&f.growth>.6&&(f.state==='roam'||f.state==='rest')&&count(f.k)>f.S.keep){f.state='leave';f.st=0}
  if(S.eats){jaw=Math.max(jaw,.05+.05*Math.sin(T*2.3+f.id));if(f.state==='roam'&&f.id%2===Math.floor(T/6)%2&&Math.sin(T*.9+f.id*5)>.985)jaw=.85}
  break}
 }

 /* puffer swells when anything toothy comes close */
 if(f.k==='puffer'){let near=f.state==='held'||f.state==='flee';
  for(const p of fish)if(p.S.eats&&alive(p)&&isAdultish(p)&&dist(p,f)<p.len*.4+.55){near=true;break}
  f.puff+=((near?1:0)-f.puff)*Math.min(1,dt*(near?4.5:.8))}
 if(f.dodgeT>0&&f.dodgeDir){const v=f.dodgeDir;dx=v[0];dy=v[1]*.6;dz=v[2];speed=S.sprint*1.45;turn=S.turn*4;pitchMax=1.05}

 /* keep to the water: walls, floor, surface */
 const hl=f.len*.42,xm=W.xm-hl*.55,zlo=floorH(f.x,f.y)+(f.k==='shrimp'?.08:f.len*.17+.06),zhi=W.top-f.len*.2,ylo=S.hr[0],yhi=S.hr[1];
 if(f.state!=='hide'&&f.state!=='leave'&&!(f.state==='court'&&f.pair&&f.pair.phase==='dance')){
  const wall=(p,a,b,m)=>p<a+m?(a+m-p)/m:p>b-m?(b-m-p)/m:0;
  const urgent=f.state==='flee'||f.state==='chase'||f.state==='strike';
  const norm=Math.hypot(dx,dy,dz)+1e-4;dx/=norm;dy/=norm;dz/=norm;
  const wx=wall(f.x,-xm,xm,urgent?1.1:1.5),wz=wall(f.z,zlo,zhi,.45),wy=wall(f.y,ylo,yhi,.45);
  dx+=wx*2.6;dz+=wz*2.2;dy+=wy*1.7;
  /* cornered prey breaks away up or down instead of pressing against the glass */
  if(f.state==='flee'&&Math.abs(wx)>.25)dz+=((f.z-(f.threat?f.threat.z:W.mid-.1))>=0&&f.z<zhi-.5?1.4:-1.4)*Math.abs(wx);
 }
 /* do not swim through one another */
 if(f.state!=='court'&&f.state!=='strike'&&f.state!=='chew'){
  for(const o of fish){if(o===f||!alive(o)||o===f.target||o===f.parent||o.parent===f)continue;
   const need=(f.len+o.len)*(f.k==='horror'&&o.k==='horror'?.52:f.len>1.0&&o.len>1.0?.47:.33);if(o.len<f.len*.55)continue;const px=f.x-o.x,py=f.y-o.y,pz=f.z-o.z;if(Math.abs(px)>need||Math.abs(pz)>need)continue;
   const big=f.len>1.3&&o.len>1.3,d=Math.hypot(px,py*(big?.4:1),pz)+.001;if(d<need){const w=(need-d)/need*(o.len>f.len*1.4?2.4:1.2);dx+=px/d*w;dy+=py/d*w*1.6;dz+=pz/d*w}}
 }

 /* steer: limited turn rate; side views look best close to the glass plane */
 const want=Math.atan2(dy,dx),diff=wrap(want-f.yaw),tr=clamp(diff*4,-turn,turn);
 f.yaw=wrap(f.yaw+tr*dt);
 const wp=clamp(Math.atan2(dz,Math.hypot(dx,dy)+.15),-pitchMax,pitchMax);
 f.pitch+=(wp-f.pitch)*Math.min(1,dt*(f.dodgeT>0?12:3.4));
 const slow=1-.4*Math.min(1,Math.abs(diff)/2.6);
 const acc=speed>f.v?(f.state==='strike'||f.dodgeT>0?14:f.state==='chase'||f.state==='flee'?4.5:1.6):1.8;
 f.v+=(speed*slow-f.v)*Math.min(1,dt*acc);
 const cp=Math.cos(f.pitch);
 f.x+=Math.cos(f.yaw)*cp*f.v*dt;f.y+=Math.sin(f.yaw)*cp*f.v*dt*.75;f.z+=Math.sin(f.pitch)*f.v*dt;
 if(f.state!=='hide'){const xl=f.state==='leave'||f.alpha<.95?W.out:xm+.25;f.x=clamp(f.x,-xl,xl);f.y=clamp(f.y,ylo-.1,yhi+.15);f.z=clamp(f.z,zlo-.12,zhi+.12)}
 const rel=Math.max(0,f.v)/Math.max(.3,f.len);
 f.phase+=dt*(f.state==='held'?22:2.4+rel*7.5+(f.S.lvl===1?1.2:0));
 const amp=.018+.055*clamp(f.v/S.sprint,0,1)+(f.state==='court'?.02:0);
 f.amp+=(amp-f.amp)*Math.min(1,dt*6);
 f.bend+=(clamp(tr*.16,-.5,.5)-f.bend)*Math.min(1,dt*5);
 f.jawGoal=jaw;
 f.jaw+=(jaw-f.jaw)*Math.min(1,dt*(f.state==='strike'?22:f.state==='chew'||f.state==='gulp'?26:7));
}

function stepHeld(f,dt){
 const p=f.held;f.st+=dt;f.phase+=dt*20;f.flash=Math.max(0,f.flash-dt*2);
 if(!p||p.gone||p.state==='dead'||!(p.state==='chew'||p.state==='gulp'||p.state==='gag')){f.state='flee';f.threat=p;f.st=0;f.held=null;f.scale=1;return}
 const M=mouth(p),u=p.state==='gag'?0:clamp(p.st/p.chewDur,0,1);
 const inside=p.state==='chew'?clamp((u-.55)/.45,0,1):clamp(u*1.15,0,1);
 const back=f.len*.22*(1-inside)-p.len*.17*inside;
 const cp=Math.cos(p.pitch);
 const gx=M.x+Math.cos(p.yaw)*cp*back,gy=M.y+Math.sin(p.yaw)*back-.02,gz=M.z+Math.sin(p.pitch)*back;
 const k=Math.min(1,dt*18);f.x+=(gx-f.x)*k;f.y+=(gy-f.y)*k;f.z+=(gz-f.z)*k;
 f.scale=1-inside*inside*.82;f.amp=.075*(1-u);
 f.pitch+=(Math.sin(f.st*15)*.35*(1-u)+(p.state==='chew'?.25:0)-f.pitch)*Math.min(1,dt*9);
 if(p.state==='chew'){const side=Math.cos(p.yaw)>=0?1:-1;f.yaw=wrap((side>0?Math.PI:0)+Math.sin(f.st*12)*.3*(1-u))}
 else if(p.state==='gulp'){f.yaw=p.yaw}
 if(f.k==='puffer')f.puff=1;
}
function stepDead(f,dt){
 f.st+=dt;f.alpha=1;f.pitch+=(-.15-f.pitch)*Math.min(1,dt*.5);f.roll=Math.min(3.1416,(f.roll||0)+dt*.9);
 const fl=floorH(f.x,f.y)+f.len*.2;if(f.z>fl)f.z-=dt*.2;f.x+=Math.sin(T*.7+f.id)*.05*dt;f.amp=.004;f.jaw=.25;f.flash=0;
 if(f.st>5){const r=remain(f,-1,2,0);r.roll=f.roll;r.yaw=f.yaw;r.pitch=f.pitch;r.wp=0;r.wr=0;f.gone=true}
}

/* ---------- direction: there must always be something going on ---------- */
const HUNTING=['stalk','chase','strike','recover','gulp','chew','gag'];
/* fresh schools swim in, so that there is always something to eat */
function restock(dt){
 if(schoolT===null)schoolT=rr(15,30);
 schoolT-=dt;
 if(schoolT<0){schoolT=rr(40,75)*(1.4-A);
  if(count('prism')+eggsOf('prism')<SP.prism.max-4){
   const side=rnd()<.5?-1:1,y=rr(.5,1.8),z0=rr(...W.enterZ);
   for(let i=0;i<6;i++){const f=make('prism',{x:side*(W.enter+i*.2),y:y+rr(-.3,.3),z:z0+rr(-.25,.25),yaw:side<0?0:Math.PI,alpha:0,age:rr(0,200)});
    f.hunger=.35;f.mate=rr(8,20);f.goal=[side*rr(0,W.welcome),y,rr(...W.welcomeZ)];f.roamT=9;inc(stats.immigr,'prism')}}}
}
/* ---------- the boss: once an hour a gigantic shark comes through and eats its way across the tank ---------- */
let boss=null,bossWish=0;
const BOSS={size:TALL?1.28:1.10,gape:1,
 /* time, distance along its way, depth, height, heading towards the viewer */
 path:TALL?[[0,-7.6,.3,2.9,.30],[3.6,-1.2,.0,3.0,.42],[5.0,-.2,-1.3,3.05,1.28],[6.5,.2,-1.7,3.05,1.34],[8.2,2.0,-.4,2.9,.42],[10.0,6.6,.1,2.8,.12],[14.2,18.2,.2,2.8,.05]]
  :[[0,-9.8,.3,2.10,.30],[3.6,-2.4,.0,2.16,.42],[5.0,-.6,-1.3,2.22,1.28],[6.5,.0,-1.7,2.22,1.34],[8.2,2.6,-.4,2.12,.42],[10.0,8.2,.1,2.05,.12],[14.2,18.6,.2,2.05,.05]],
 bites:[1.55,2.35,3.15,3.95,6.05,7.25,7.95,8.60,9.25,9.90]};
function bossPose(t){const P=BOSS.path;let i=0;while(i<P.length-2&&P[i+1][0]<t)i++;
 const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],e=P[Math.min(P.length-1,i+2)],h=c[0]-b[0],u=clamp((t-b[0])/h,0,1),o=[];
 for(let k=1;k<5;k++){const m0=(c[k]-a[k])/Math.max(.1,c[0]-a[0])*h,m1=(e[k]-b[k])/Math.max(.1,e[0]-b[0])*h,u2=u*u,u3=u2*u;
  o.push((2*u3-3*u2+1)*b[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*c[k]+(u3-u2)*m1)}
 return o}
function callBoss(){if(!boss&&!bossWish)bossWish=1}
function startBoss(){
 bossWish=0;const d=rnd()<.5?1:-1;for(const p of [...pairs])endPair(p);
 const n=fish.filter(alive).length;
 boss={d,t:0,x:-20*d,y:.3,z:2.1,yaw:d>0?0:Math.PI,roll:0,size:BOSS.size,jaw:.4,phase:0,bite:0,quota:Math.round(n*.72),eaten:0,prey:[],gore:0};stats.bosses=(stats.bosses||0)+1;
}
function stepBoss(dt){
 if(bossWish&&!scene&&!scavs.length&&!fish.some(f=>f.state==='gag'||f.state==='held'))startBoss();
 const B=boss;if(!B)return;const s=dt/.72,d=B.d;B.t+=s;
 /* in the middle it comes right up to the glass */
 const S=B.size=BOSS.size*(1+(TALL?.42:.34)*smooth((B.t-3.9)/1.5)*(1-smooth((B.t-6.5)/1.6)));
 const[px,py,pz,h]=bossPose(B.t),ox=B.x;B.x=px*d;B.y=py;B.z=pz+.05*Math.sin(B.t*1.7);B.head=h;
 /* its nose points along the tank and swings round to the glass in the middle */
 B.yaw=d>0?-h:Math.PI+h;B.phase+=s*(B.t>4.4&&B.t<7?1.5:2.7);
 let shut=0;for(const c of BOSS.bites){const u=B.t-c;shut=Math.max(shut,smooth(clamp((u+.15)/.15,0,1))*(1-smooth(clamp((u-.13)/.42,0,1))))}
 const wide=.74+.24*smooth((B.t-4.2)/.9)*(1-smooth((B.t-6.6)/.8));B.jaw=wide*(1-shut);
 B.roll=.05*Math.sin(B.t*1.3)*d+(shut>.6?Math.sin(B.t*38)*.022:0);
 const F=[Math.cos(B.yaw),Math.sin(B.yaw)];
 const local=f=>{const dx=f.x-B.x,dy=f.y-B.y;return[(dx*F[0]+dy*F[1])/S,(-dx*F[1]+dy*F[0])/S,(f.z-B.z)/S]};
 /* everybody makes a run for it */
 if(B.t<9.5)for(const f of fish){if(!alive(f)||f.state==='boss')continue;
  const dx=(f.x-B.x)*d;if(dx>-1.5&&dx<3.6){f.hidden=false;if(f.state==='hide'||f.state==='rest'||f.state==='tend')f.state='roam';
   f.dodgeT=.3;f.dodgeDir=[d*(dx<.4?-.6:1),rr(-.2,.2)+(B.y-f.y)*.5,(f.id%2?1:-1)*rr(.1,.6)];if(f.id%3===0&&B.t>3.6&&B.t<6.2)f.dodgeDir=[B.x+F[0]*.8*S-f.x,B.y+F[1]*.8*S-f.y,B.z-.5*S-f.z]; /* some lose their heads and bolt the wrong way */
   f.v=Math.max(f.v,f.S.sprint*.42);f.flash=Math.max(f.flash,.3);
   /* the bow wave draws them towards its path */
   f.y+=(clamp(B.y,-.4,.6)-f.y)*Math.min(1,dt*1.6)}}
 /* the jaws close: whoever is between them is gone */
 if(B.bite<BOSS.bites.length&&B.t>=BOSS.bites[B.bite]){B.bite++;let got=0;
  for(const f of [...fish]){if(!alive(f)||f.state==='boss'||f.alpha<.5||B.eaten>=B.quota)continue;
   const[u,v,w]=local(f);if(u<-.9||u>1.35||Math.abs(v)>(h>1?1.05:1.6)||w>.45||w<-1.75)continue;
   if(f.S.lvl===1&&count(f.k)<=2)continue;
   if(f.guard)f.guard=null;f.target=null;f.pair=null;B.eaten++;got++;
   inc(stats.catches,'boss');inc(stats.eaten,f.k);f.v=0;f.flash=0;
   const dq=Math.cos(f.yaw)>=0?1:-1;
   if(f.len>.55&&(u>.45||rnd()<.55)){ /* the big ones do not fit: part of them drops out between the teeth */
    const at=rr(.42,.62),out=dq===d?1:0,seedS=rr(0,6.28),k=rr(-.2,.2);
    const place=r=>{r.x=f.x+dq*(r.pivot-.55)*f.len;r.y=f.y;r.z=f.z+r.side*HEIGHT[f.k]*f.len*.16;r.yaw=dq>0?0:Math.PI;return r};
    const inn=place(out?remain(f,-1,at,0,{s1:seedS,k1:k}):remain(f,at,2,0,{s0:seedS,k0:k})),end=at+((out?1:0)-at)*.5,s2=rr(0,6.28),k2=rr(-.2,.2);
    const o1=place(out?remain(f,at,end,0,{s0:seedS,k0:k,s1:s2,k1:k2}):remain(f,end,at,0,{s0:s2,k0:k2,s1:seedS,k1:k})),o2=place(out?remain(f,end,2,0,{s0:s2,k0:k2}):remain(f,-1,end,0,{s1:s2,k1:k2}));
    for(const r of [o1,o2]){r.vx=d*rr(.1,.6);r.vz=rr(-.35,.1);r.wp=rr(-1.6,1.6);r.wr=rr(-1.6,1.6);r.bleed=6;r.wag=.05;r.meal=0}
    inn.claimed=B;inn.inMouth=true;f.gone=true;B.prey.push({o:inn,l:local(inn),t:0,r:true});
   }else{f.state='boss';f.st=0;B.prey.push({o:f,l:[u,v,w],t:0,yaw:f.yaw-B.yaw})}
   for(let i=0;i<3;i++)blood(f.x+rr(-.12,.12),f.y-.3,f.z+rr(-.1,.1),f,1);shreds(f.x,f.y-.2,f.z,2);burst('scale',f.x,f.y-.2,f.z,5,f.S.col,.8)}
  const mx=B.x+F[0]*.9*S,my=B.y+F[1]*.9*S-.2;
  burst('bubble',mx,my,B.z-.5*S,got?26:14,[.7,.9,1],1.6);
  if(got){const m=fx.length;burst('blood',mx,my,B.z-.6*S,4+got*2,[.42,.012,.022],.9);for(let i=m;i<fx.length;i++){fx[i].size=rr(.10,.22);fx[i].x+=rr(-.5,.5);fx[i].z+=rr(-.4,.4)}}
 }
 /* what it has got rides along and slides down the gullet */
 for(const p of B.prey){if(p.done)continue;p.t+=s;const o=p.o,k=smooth(p.t/1.1),u=lerp(p.l[0],-1.7,k),v=p.l[1]*(1-.75*k),w=lerp(p.l[2],-.42,k*.8);
  o.x=B.x+(u*F[0]-v*F[1])*S;o.y=B.y+(u*F[1]+v*F[0])*S;o.z=B.z+w*S;o.phase=(o.phase||0)+s*20;if(!p.r){o.amp=.08*(1-k);o.jaw=.5;o.pitch+=s*1.2}
  if(p.t>1.15){p.done=true;o.gone=true}}
 if(B.jaw>.2&&rnd()<s*14)burst('bubble',B.x+F[0]*rr(-2,1)*S,B.y-.8,B.z-rr(.1,1.1)*S,1,[.7,.9,1],.6);
 if(B.t>14.2){for(const p of B.prey)p.o.gone=true;boss=null;huntCalm=rr(25,40);nextLove=rr(8,16)}
}
function director(dt){
 stepBoss(dt);if(boss||bossWish){ /* the tank holds its breath */
  if(boss){for(const f of fish)if(HUNTING.includes(f.state)&&f.S.eats)endHunt(f,rr(6,12))}
  huntCalm=Math.max(huntCalm,3);restock(dt);return}
 /* one hunt at a time, then a stretch of calm */
 const hunting=scene!==null||fish.some(f=>f.S.eats&&HUNTING.includes(f.state));
 restock(dt);
 scavCool-=dt;
 if(scavs.length<2&&scavCool<0){startScavenge();scavCool=2}
 if(hunting)wasHunting=true;else{
  if(wasHunting){wasHunting=false;if(!(huntCalm>0))huntCalm=lerp(16,2,A)*rr(.8,1.25)}
  huntCalm-=dt;
  if(huntCalm<0){
   const ready=fish.filter(f=>f.S.eats&&isAdultish(f)&&!f.visitor&&(f.state==='roam'||f.state==='rest'||f.state==='tend')&&f.cool<0&&f.blind<0)
    .map(f=>[f,f.hunger+rnd()*.7-(f.k===lastHunter?.35:0)-(f.k==='horror'?.12:0)]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]);
   huntCalm=2;
   for(const f of ready){const t=pickTarget(f);if(t){f.hunger=Math.max(f.hunger,.5);lastHunter=f.k;startHunt(f,t);break}}
  }
 }
 /* one courtship at a time */
 if(!pairs.length){nextLove-=dt;
  if(nextLove<0){if(clutches.length<3&&(startCourtship(false)||startCourtship(true)))nextLove=rr(9,18);else{nextLove=3;for(const f of fish)f.mate-=3}}}
 /* the lone giant: now and then a mate comes in from the open sea, they court, and the visitor leaves again */
 const giants=fish.filter(f=>f.k==='horror'&&alive(f)&&f.state!=='leave'&&!f.visitor);
 let res=giants.find(f=>f.resident);
 if(!res&&giants.length){res=giants.sort((a,b)=>b.growth-a.growth)[0];res.resident=true}
 visitT-=dt;
 if(visitT<0){
  if(res&&giants.length===1&&!pairs.length&&isAdult(res)&&res.careT<=0&&(res.state==='roam'||res.state==='rest')&&!eggsOf('horror')){
   const side=res.x>0?-1:1,y=rr(.6,1.5),v=make('horror',{x:side*W.visit,y,z:rr(...W.visitZ),yaw:side<0?0:Math.PI,alpha:0,age:100});
   v.visitor=true;v.hunger=0;
   const site=[...NEST.horror].sort((u,w)=>Math.abs(u[0]-res.x)-Math.abs(w[0]-res.x))[0];
   const p={k:'horror',a:res,b:v,site,t:0,phase:'meet',dur:9,ang:rr(0,6.3),sparkT:0};
   pairs.push(p);for(const f of [res,v]){f.state='court';f.st=0;f.pair=p;f.target=null}
   stats.courtships++;stats.visits=(stats.visits||0)+1;visitT=rr(320,470);
  }else visitT=6;
 }
 /* the open sea sends newcomers when a line is about to die out */
 for(const k in SP){const S=SP[k];
  const have=count(k)+eggsOf(k);
  if(have<S.min){S._wait=(S._wait??rr(6,14))-dt;
   if(S._wait<0){S._wait=rr(14,28);const side=rnd()<.5?-1:1,y=rr(.4,2),f=make(k,{x:side*W.enter,y,z:rr(...W.enterZ),yaw:side<0?0:Math.PI,alpha:0});f.hunger=.35;f.mate=rr(8,20);f.goal=[side*rr(0,W.welcome),y,rr(...W.welcomeZ)];f.roamT=9;if(k==='horror')f.resident=true;inc(stats.immigr,k)}}
  else S._wait=undefined;
 }
}
function stepSmall(dt){
 for(let i=fx.length-1;i>=0;i--){const e=fx[i];if(e.type==='blood'){const b=dt/.72;e.t+=b;if(e.t>e.life){fx.splice(i,1);continue}e.x+=e.vx*b;e.z+=e.vz*b;continue}
  e.t+=dt;if(e.t>e.life){fx.splice(i,1);continue}
  const drag=Math.exp(-dt*(e.type==='ink'?1.3:e.type==='cloud'?1.1:2.2));e.vx*=drag;e.vy*=drag;e.vz*=drag;
  if(e.type==='scale')e.vz-=dt*.17;if(e.type==='bubble')e.vz+=dt*.9;if(e.type==='ink')e.vz+=dt*.02;
  e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt}
 for(let i=scraps.length-1;i>=0;i--){const s=scraps[i];s.life-=dt;const fl=floorH(s.x,s.y)+.06;if(s.z>fl){s.z-=dt*.14;s.x+=(s.vx+.05*Math.sin(T*2+s.p))*dt;s.rot+=dt*1.5}s.vx*=Math.exp(-dt);if(s.life<=0){s.size-=dt*.004;if(s.size<.006)scraps.splice(i,1)}}
 for(let i=food.length-1;i>=0;i--){const p=food[i];p.life-=dt;p.z-=dt*(p.z>W.foodTop?.5:.14);p.x+=Math.sin(T*2+p.p)*.05*dt;if(p.life<=0||p.z<floorH(p.x,p.y)+.05)food.splice(i,1)}
}
function step(dt){
 T+=dt;stats.t=T;
 stepScene(dt);
 for(const s of [...scavs])stepScavenge(s,dt);
 stepRemains(dt);bleed(dt);stepStrands(dt);digest(dt);
 for(let i=0;i<schools.length;i++){const s=schools[i];s.t-=dt;if(s.t<0){s.t=rr(13,26);let bx=0,bs=-1e9;for(let n=0;n<5;n++){const x=rr(-W.schoolX,W.schoolX),sc=freeRoom(x,null)+rnd()*.8;if(sc>bs){bs=sc;bx=x}}s.x=bx;s.y=rr(.3,1.9);s.z=rr(...W.schoolZ)}}
 stepPairs(dt);stepClutches(dt);
 for(const f of fish){if(f.gone||f.state==='scene'||f.state==='boss')continue;if(f.state==='held')stepHeld(f,dt);else if(f.state==='dead')stepDead(f,dt);
  else if(f.state==='court'){ /* courting fish glide to their places instead of leaping there */
   const x=f.x,y=f.y,z=f.z;think(f,dt);const e=Math.hypot(f.x-x,f.y-y,f.z-z),m=1.6*dt;if(e>m){const k=m/e;f.x=x+(f.x-x)*k;f.y=y+(f.y-y)*k;f.z=z+(f.z-z)*k}}
  else think(f,dt)}
 for(let i=fish.length-1;i>=0;i--)if(fish[i].gone){const g=fish[i];for(const o of fish){if(o.target===g)o.target=null;if(o.threat===g)o.threat=null;if(o.parent===g){o.parent=null;o.careT=0}}fish.splice(i,1)}
 director(dt);stepSmall(dt);
}
function addFood(x,y,z){for(let i=0;i<10&&food.length<60;i++)food.push({x:x+rr(-.25,.25),y:y+rr(-.2,.2),z:z+rr(-.12,.12),life:rr(10,18),p:rr(0,6.3),col:[.9,.55,.2]})}
populate();
return{fish,clutches,pairs,scraps,food,fx,stats,SP,step,addFood,mouth,count,eggsOf,floorH,setAction,remains,scavs,strands,ends,callBoss,BOSS,get boss(){return boss},get bossDue(){return bossWish>0},get scene(){return scene},
 /* how a catch is getting on: 0 nothing left of it, 1 leftovers adrift, 2 somebody is eating */
 meal(id){if(scene&&scene.meal===id||scavs.some(v=>v.r.meal===id))return 2;return remains.some(r=>r.meal===id&&!r.gone&&!r.leaving)?1:0},get action(){return A},get T(){return T}};
}
if(typeof module!=='undefined')module.exports=createEcosystem;
