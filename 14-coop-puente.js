// =====================  MMTVSGR · 14 · PUENTE COOPERATIVO  =====================
// Conecta el módulo 13 (MMX: niveles + red) con SM GORE SUPER SIN tocar los archivos 01-12.
// Se carga DESPUÉS de 13. Todo se activa solo cuando MM.on (sala online); el modo individual no cambia.
// Reglas: el ANFITRIÓN simula enemigos, jefe, proyectiles enemigos y puertas. El INVITADO solo dibuja lo que recibe
// y calcula el daño a SU propio jugador. Cada cliente lleva su propia vida/armas/monedas.
(()=>{
const MM=MMX.MM,N=MMX.net,H=MMX.hooks;
const coop=MMX.coop={active:0,conn:null,pr:null,code:'',lvAt:0,startN:1};
const PI2=Math.PI*2;

// ================================================================ 1) CATÁLOGO DE CRIATURAS (MMX.CR / mkC / mkBoss)
// Caminantes y voladores reutilizan el dibujo de SM GORE (drawCrit / drawFly). Nuevos: sie, tor, esp (t:'x'), mim, ter, inv.
const CR=MMX.CR={
 pen:{n:'Pingüino',from:2,w:30,h:30},snow:{n:'Muñeco de nieve',from:3,w:30,h:30},imp:{n:'Diablillo',from:4,w:30,h:30},
 rat:{n:'Rata',from:5,w:30,h:30},slime:{n:'Limo',from:7,w:30,h:30},lava:{n:'Lava viva',from:9,w:30,h:30},
 cloud:{n:'Nube saltarina',from:11,w:30,h:30},crab:{n:'Cangrejo',from:13,w:30,h:30},urch:{n:'Erizo',from:15,w:30,h:30},
 bee:{n:'Avispa',from:3,fl:1,w:30,h:22},flake:{n:'Copo',from:6,fl:1,w:30,h:22},fbat:{n:'Murciélago de fuego',from:10,fl:1,w:30,h:22},
 bat:{n:'Murciélago',from:14,fl:1,w:30,h:22},bird:{n:'Pájaro',from:18,fl:1,w:30,h:22},jelly:{n:'Medusa',from:22,fl:1,w:30,h:22},
 sie:{n:'Sierra',from:4,w:34,h:34},tor:{n:'Torreta',from:6,w:30,h:30},mim:{n:'Mímico',from:8,w:30,h:30},
 ter:{n:'Embestidor',from:12,w:30,h:30},inv:{n:'Invocador',from:18,w:30,h:30},esp:{n:'Espectro',from:24,fl:1,w:30,h:30}};
const WK={pen:{vx:1.2,hp:2},snow:{vx:.9,hp:3},imp:{vx:1.5,hp:3,hop:1},rat:{vx:1.8,hp:2},slime:{vx:.9,hp:4},lava:{vx:1.1,hp:4},cloud:{vx:1.3,hp:3,hop:1},crab:{vx:1.4,hp:3,hop:1},urch:{vx:.9,hp:4}};
MMX.mkC=(ty,x,y,o)=>{const d=CR[ty];if(!d)throw new Error('MMX.mkC: criatura desconocida '+ty);
 const n=MM.n||1,sp=Math.min(.5,n*.008),rnd=Math.random,base={x,y,w:d.w,h:d.h,vy:0,dead:0,dt:0};
 if(WK[ty]){const k=WK[ty];return Object.assign(base,{t:'m',v:0,sp:ty,vx:-(k.vx+sp),hpv:k.hp,hop:k.hop||0})}
 if(d.fl&&ty!='esp')return Object.assign(base,{t:'k',sp:ty,by:y,vx:-1.1-Math.min(.9,n*.012),ph:rnd()*6,hpv:2});
 switch(ty){
  case'sie':return Object.assign(base,{t:'x',cx:'sie',vx:1.6+sp,hpv:1e9,bx0:x-3*T,bx1:x+3*T,rot:0});
  case'tor':return Object.assign(base,{t:'x',cx:'tor',vx:0,hpv:5,cool:90+(rnd()*60|0)});
  case'esp':return Object.assign(base,{t:'x',cx:'esp',vx:0,by:y,hpv:3,ph:rnd()*6});
  case'mim':return Object.assign(base,{t:'m',sp:'crab',mim:1,st:0,vx:0,mvx:-(1.9+sp),hpv:6});
  case'ter':return Object.assign(base,{t:'m',sp:'rat',vx:-(2.3+sp),hpv:6});
  case'inv':return Object.assign(base,{t:'m',sp:'slime',vx:-(.8+sp),hpv:7,spw:1,spc:200});
 }};
// Jefe del mundo k (0..5): usa el 2.º jefe de cada mundo de SM GORE (n=2k+2) con más vida (2 jugadores)
MMX.mkBoss=(k,gy)=>{const b=mkBoss(2*k+2,gy),hp=Math.round(b.mhp*1.8);b.hp=b.mhp=b.hpv=hp;return b};

// ================================================================ 2) UTILIDADES
const me=()=>({x:P.x,y:P.y,vx:P.vx,vy:P.vy,dir:P.f,face:P.t,hp,st:P.g?1:0,wp,inv:P.inv|0,dead:st=='over'?1:0,anim:P.aim||0});
const peerNew=()=>({x:80,y:300,vx:0,vy:0,dir:1,face:0,hp:3,st:1,wp:0,inv:0,dead:0,anim:0,sx:80,sy:300});
const players=()=>{const a=[P],q=MMX.peer;if(q&&MM.ok&&!q.dead)a.push({x:q.x,y:q.y,w:26,h:40,vx:q.vx,vy:q.vy});return a};
const nearest=(x,y)=>{let b=P,bd=1e9;for(const p of players()){const d=Math.abs(p.x-x)+Math.abs(p.y-y);if(d<bd){bd=d;b=p}}return b};
const prim2=o=>{const r={};for(const k in o){const v=o[k],t=typeof v;if(t=='number')r[k]=+v.toFixed(2);else if(t=='string'||t=='boolean')r[k]=v}return r};
const toast=s=>{try{ft(P.x+13,P.y-40,s,'#9fe8ff')}catch(e){}};
const stompTest=(e,lim)=>P.vy>0&&(P.y+P.h)-P.vy<=e.y+lim;
const bounceP=()=>{P.vy=(inp.j?-11.5:-8)-Math.min(2.5,combo*.35)};

// ================================================================ 3) NIVEL (inicio, fin, siguiente)
const _build=build;build=function(){if(MM.on&&MM.n)MMX.buildLevel(MM.n);else _build()};
let lastSt='',frm0=0;
coop.begin=(n,r)=>{ // r: 0 primera vez, 1 siguiente nivel, 2 reintento
 MM.n=n;lv=MMX.info(n).lv;
 if(MM.host){MM.mods={};for(let i=0;i<7;i++)MM.mods[i]=hasM(i)?1:0}
 if(r==0||r==2)hp=MH();else if(r==1)hp=Math.min(MH(),hp+1);
 if(r==0){wp=0;WI=[1,0,0,0,0,0,0,0];AM=[999,0,0,0,0,0,0,0];score=0}
 if(r==2)score=Math.max(0,score-300);
 MM.boss=null;MM.frz=0;useCP=0;CPX=0;CPN=0;
 start();
 BOSSE=MM.boss||null;N.map=null;N.full=1;
 coop.active=1;lastSt=st;frm0=frame;BL=[];BP=[];
 for(const k of CO){k.sent=0}
};
coop.hostStart=(n,r)=>{MM.n=n;lv=MMX.info(n).lv;MM.mods={};for(let i=0;i<7;i++)MM.mods[i]=hasM(i)?1:0;N.emit('lvl',{n,mods:MM.mods,r});coop.begin(n,r)};
coop.advance=()=>{if(!MM.host)return;if(st=='clear'){if(MM.n>=60){toast('¡CAMPAÑA COMPLETADA!');coop.leave('¡Campaña completada!');return}coop.hostStart(MM.n+1,1)}else if(st=='over')coop.hostStart(MM.n,2)};
const _try=tryStart;
tryStart=function(){
 if(!MM.on){_try();return}
 if(!coop.active||st=='sel'||st=='shop'||paused)return;
 if((st=='clear'||st=='over')&&MM.host&&performance.now()-stAt>500)coop.advance()};
const _wx=wxStep;wxStep=function(){if(MM.on&&!MM.host)return;_wx()};
const _upP=upP;upP=function(){const u=UNL;_upP();if(MM.on&&UNL!==u){UNL=u;try{localStorage.setItem('sbg_unl',u)}catch(e){}}};

// ================================================================ 4) ENEMIGOS: anfitrión simula / invitado replica
const stompKill=e=>{if(e.dead)return;
 if(e.t=='m'){e.dead=2;e.by0=e.y+e.h-9;e.dt=0;splat(e)}
 else if(e.t=='k'){splat(e);e.dead=1;e.vy=-6}
 else if(e.t=='s'){if(e.st==0||e.st==2){e.st=1;e.vx=0;e.y+=8;e.h=18}}
 else if(e.t=='x'||e.t=='B')_hitE(e,{d:e.t=='B'?4:2,x:e.x+e.w/2,y:e.y,vx:0,kind:'',rad:0})};
function preHost(R_){
 for(const e of R_){if(e.dead)continue;
  if(e.mim&&e.st!=1){let w=e.hp!=null&&e.hp<e.hpv;for(const p of players())if(Math.abs(p.x+13-e.x-15)<150&&Math.abs(p.y-e.y)<90)w=1;
   if(w){e.st=1;e.vx=e.mvx;e.hop=1;sfx(140,.2,'sawtooth',.08,-60)}}
  if(e.spw){if(e.spc==null)e.spc=200;const t=nearest(e.x,e.y);if(Math.abs(t.x-e.x)<520&&--e.spc<=0){e.spc=260;let c=0;for(const o of E)if(o.cria&&!o.dead)c++;
   if(c<6){const d=Math.random()<.5?-1:1;R_.push({t:'m',sp:'rat',x:e.x,y:e.y-8,w:30,h:30,vx:d*1.7,vy:-6,dead:0,dt:0,hpv:1,hp:1,cria:1,id:MM.eid++});sfx(300,.15,'square',.06,200);pt(e.x+15,e.y,8,'s','#7dff9a')}}}}}
function hostX(e){ // criaturas t:'x' (sierra, torreta, espectro) en el anfitrión
 if(e.dead){e.vy+=.5;e.y+=e.vy;e.x+=e.vx*.3;return}
 const near=players().some(p=>Math.abs(p.x-e.x)<900);if(!near)return;
 if(e.cx=='sie'){e.x+=e.vx;if(e.x<e.bx0){e.x=e.bx0;e.vx=Math.abs(e.vx)}else if(e.x>e.bx1){e.x=e.bx1;e.vx=-Math.abs(e.vx)}e.rot+=.35}
 else if(e.cx=='tor'){if(--e.cool<=0){e.cool=110+(Math.random()*50|0);const t=nearest(e.x,e.y);if(Math.abs(t.x-e.x)<460){const dx=t.x+13-e.x-15,dy=t.y+18-e.y-12,d=Math.hypot(dx,dy)||1;BP.push({x:e.x+15,y:e.y+12,vx:dx/d*2.6,vy:dy/d*2.6,k:'o',l:300,c:'#ff5a3a',dl:0,n:0});sfx(260,.1,'square',.05,-120)}}}
 else if(e.cx=='esp'){e.ph+=.05;const t=nearest(e.x,e.y),dx=t.x+13-e.x-15,dy=t.y+10-e.y-15,d=Math.hypot(dx,dy)||1;if(d<640){e.vx=dx/d*.95+Math.sin(e.ph)*.3;e.vy=dy/d*.95+Math.cos(e.ph*1.3)*.3;e.x+=e.vx;e.y+=e.vy}}
 // contacto con el jugador LOCAL (el anfitrión)
 if(!P.pipe&&ov(P,{x:e.x+3,y:e.y+3,w:e.w-6,h:e.h-6})&&frame>=(e._ig||0)){
  if(e.cx=='sie'){if(P.inv<=0)hurt()}
  else if(stompTest(e,16)){combo++;score+=150;bounceP();e._ig=frame+15;_hitE(e,{d:2,x:e.x+15,y:e.y,vx:0,kind:'',rad:0});sfx(520,.15,'square',.07,-250)}
  else if(P.inv<=0)hurt()}}
const _upE=upE;
upE=function(){
 if(!MM.on||!coop.active){_upE();return}
 if(!MM.host){guestStep();return}
 const X=[],Rr=[];for(const e of E)(e.t=='x'?X:Rr).push(e);
 preHost(Rr);E.length=0;for(const e of Rr)E.push(e);
 _upE();
 for(const e of X)hostX(e);
 for(const e of X)if(!(e.dead&&(e.y>700||e.dt>25||e.dead==3)))E.push(e)};
function guestStep(){
 const q=MMX.peer;
 for(const e of E){
  if(e.dead){if(!e._fx){e._fx=1;const x=e.x+e.w/2,y=e.y+e.h/2;if(e.dead==3&&e.t!='B'){pool(x,y+e.h/2,9);bleed(x,y,48,0);gibs(x,y,e.t=='x'?'m':e.t,11);sfx(90,.15,'sine',.1,-40)}else if(e.t!='B')splat(e)}
   e.vy=(e.vy||0)+.5;e.y+=e.vy;e.x+=(e.vx||0)*.3;if(e.dead==2){e.dt++;if(e.by0!=null)e.y=e.by0}continue}
  if(e.t=='p'){if(Math.abs(e.x-cx-400)<700&&e.up>.25&&ov(P,{x:e.x+4,y:e.y,w:e.w-8,h:e.h-8}))hurt();continue}
  if(e.hf>0)e.hf--;
  if(e.t=='m'||e.t=='s'||e.cx=='sie'){if(!(e.fz>0)&&!(e.mim&&e.st!=1))e.x+=(e.vx||0)*.6}
  if(Math.abs(e.x-cx-400)>650||P.pipe||frame<(e._ig||0))continue;
  if(e.t=='B'){if(e.act&&ov(P,{x:e.x+8,y:e.y+8,w:e.w-16,h:e.h-16})){if(stompTest(e,26)){P.vy=-11;N.emit('hit',{id:e.id,d:4});e._ig=frame+20}else if(P.inv<=0)hurt()}continue}
  const hb=e.t=='k'?{x:e.x+3,y:e.y,w:24,h:20}:e;
  if(!ov(P,hb))continue;
  if(e.t=='m'){if(e.mim&&e.st!=1)continue;
   if(stompTest(e,16)){combo++;score+=100*combo;bounceP();sfx(520+combo*80,.18,'square',.07,-250);pt(e.x+15,e.y+4,8,'s','#ffd400');splat(e);e.dead=2;e.by0=e.y+e.h-9;e.dt=0;e._fx=1;N.emit('stomp',{id:e.id})}
   else if(P.inv<=0)hurt()}
  else if(e.t=='k'){if(P.vy>0&&(P.y+P.h)-P.vy<=e.y+14){combo++;score+=150;bounceP();splat(e);e.dead=1;e.vy=-6;e._fx=1;N.emit('stomp',{id:e.id})}else if(P.inv<=0)hurt()}
  else if(e.t=='s'){if(e.st==1){e._ig=frame+14;N.emit('kick',{id:e.id,dir:P.x+13<e.x+15?1:-1})}
   else if(stompTest(e,16)){combo++;score+=100*combo;bounceP();e._ig=frame+15;N.emit('stomp',{id:e.id})}else if(!(e.st==2&&e.cool>0)&&P.inv<=0)hurt()}
  else if(e.t=='x'){if(e.cx=='sie'){if(P.inv<=0)hurt()}else if(stompTest(e,16)){combo++;score+=150;bounceP();e._ig=frame+15;N.emit('hit',{id:e.id,d:2})}else if(P.inv<=0)hurt()}}
 // proyectiles enemigos (réplica del anfitrión): solo golpean al jugador local
 for(const b of BP){if(b.dl>0){b.dl--;continue}b.x+=b.vx;b.y+=b.vy;b.vy+=b.k=='w'||b.k=='o'?0:b.k=='r'?.45:.12;b.l--;
  if(b.k!='w'&&solid(Math.floor(b.x/T),Math.floor(b.y/T))){b.l=0;if(b.k=='r'){pt(b.x,b.y,8,'d','#aaa');sh=Math.max(sh,6)}}
  const rd=b.k=='r'?26:b.k=='w'?16:12;if(Math.abs(b.x-P.x-13)<rd+10&&Math.abs(b.y-P.y-20)<(b.k=='w'?20:rd+16)&&P.inv<=0){if(b.k!='r')b.l=0;HX=b.x;hurt()}}
 cmp(BP,b=>b.l>0);
 cmp(E,e=>!(e.dead&&(e.y>700||e.dt>25||e.dead==3)))}

// ================================================================ 5) DISPARO E IMPACTOS ENTRE JUGADORES
const _hitE=hitE;
hitE=function(e,b){
 if(b&&b.vis)return;                                           // bala del compañero: solo efecto visual
 if(MM.on&&coop.active&&!MM.host&&e.id!==undefined){            // invitado: el anfitrión aplica el daño
  if(e.t=='B'&&(e.shield||!e.act)){pt(b.x,b.y,3,'s','#9ad8ff');sfx(900,.04,'square',.03);return}
  e.hf=4;bleed(b.x,b.y,7,(b.vx||0)*.25);sfx(180,.06,'square',.04);score+=10;N.emit('hit',{id:e.id,d:b.d});return}
 _hitE(e,b)};
const _shoot=shoot;
shoot=function(){const n=BL.length;_shoot();if(!(MM.on&&coop.active))return;
 const a=BL.slice(n).map(b=>({x:+b.x.toFixed(1),y:+b.y.toFixed(1),vx:+b.vx.toFixed(2),vy:+b.vy.toFixed(2),l:b.l,pr:b.pr|0,kind:b.kind,rad:b.rad,col:b.col}));
 if(a.length)N.emit('sh',{b:a})};

// ================================================================ 6) PUERTAS, PLACAS Y FUEGO (MM.gt / MM.pt / MM.zn)
function gateApply(){for(const g_ of MM.gt){const want=g_.open?1:0;if(g_.cur===want)continue;g_.cur=want;
 for(let x=g_.c0;x<g_.c1;x++)for(let r=0;r<g_.r1;r++)G[r][x]=want?0:1;
 for(let d=-1;d<=1;d++)delete STR[(((g_.c0/SB)|0)+d)+'_'+lv]}}
const onPlate=(p,pl)=>p.x+26>pl.x&&p.x<pl.x+pl.w&&Math.abs(p.y+40-pl.y)<12;
function gatesHost(){const pls=players();
 MM.gt.forEach((g_,i)=>{let hold=0;for(const pl of MM.pt)if(pl.id==i)for(const p of pls)if(onPlate(p,pl))hold=1;
  if(hold)g_.hold=300;else if(g_.hold>0)g_.hold--;
  if(g_.hold<=0&&g_.open){for(const p of pls)if(p.x+26>g_.c0*T&&p.x<g_.c1*T)g_.hold=1}   // no cerrar encima de alguien
  g_.open=g_.hold>0?1:0})}
const zoneGY=z=>{if(z.gy==null){const c=((z.x0/T)|0)+2;let r=0;while(r<ROWS&&!G[r][c])r++;z.gy=r*T}return z.gy};
const fireOn=z=>(z.t%240)<150;
function zonesStep(){for(const z of MM.zn){z.t++;if(!fireOn(z))continue;const gy=zoneGY(z);
 if(P.inv<=0&&!P.pipe&&P.x+P.w>z.x0&&P.x<z.x1&&P.y+P.h>gy-46&&P.y+P.h<=gy+8)hurt()}}
function drawCoop(){
 for(const g_ of MM.gt){if(g_.open)continue;const x=g_.c0*T,w=(g_.c1-g_.c0)*T,y0=0,y1=g_.r1*T;
  g.fillStyle='rgba(120,20,30,.55)';g.fillRect(x,y0,w,y1);g.fillStyle='#ff5a5a';for(let i=0;i<(w/10|0);i++)g.fillRect(x+i*10+3,y0,4,y1);
  g.fillStyle='#ffd04a';for(let y=40;y<y1;y+=80)g.fillRect(x,y,w,5)}
 for(const pl of MM.pt){const gt=MM.gt[pl.id],open=gt&&gt.open;const dn=open?3:0;
  g.fillStyle='#222a44';g.fillRect(pl.x-4,pl.y-2,pl.w+8,6);g.fillStyle=open?'#7dff9a':'#ff5a5a';g.fillRect(pl.x,pl.y-8+dn,pl.w,8-dn);
  g.fillStyle='rgba(255,255,255,.35)';g.fillRect(pl.x+3,pl.y-7+dn,pl.w-6,2)}
 for(const z of MM.zn){if(z.x1<cx-60||z.x0>cx+W+60)continue;const gy=zoneGY(z),on=fireOn(z),warn=!on&&(z.t%240)>=200;
  if(!on&&!warn){g.fillStyle='rgba(255,120,40,.25)';g.fillRect(z.x0,gy-4,z.x1-z.x0,4);continue}
  const a=warn?(Math.floor(frame/4)%2?.35:.1):1;g.globalAlpha=a;
  for(let x=z.x0;x<z.x1;x+=16){const h=22+Math.sin(frame*.25+x*.3)*10+(x*7%13);g.fillStyle='#ff4a1a';g.beginPath();g.moveTo(x,gy);g.lineTo(x+8,gy-h);g.lineTo(x+16,gy);g.fill();g.fillStyle='#ffd04a';g.beginPath();g.moveTo(x+4,gy);g.lineTo(x+8,gy-h*.55);g.lineTo(x+12,gy);g.fill()}
  g.globalAlpha=1}}
const _drawCP=drawCP;drawCP=function(){_drawCP();if(MM.on&&coop.active)drawCoop()};

// ================================================================ 7) DIBUJO: criaturas nuevas y compañero
function drawChest(e){const x=e.x,y=e.y;rr(x+1,y+8,28,22,4,'#8a5a2a');rr(x+1,y+8,28,7,3,'#b07a3a');g.fillStyle='#ffd04a';g.fillRect(x+13,y+14,4,7);g.fillRect(x+1,y+17,28,2);
 g.strokeStyle='#2a1408';g.lineWidth=1.5;g.strokeRect(x+1,y+8,28,22)}
function drawCX(e){const cxp=e.x+e.w/2,cyp=e.y+e.h/2;g.save();
 if(e.dead==1)g.globalAlpha=.6;
 if(e.cx=='sie'){g.translate(cxp,cyp);g.rotate(e.rot||0);g.fillStyle='#c9ced8';g.strokeStyle='#2a2f3a';g.lineWidth=2;g.beginPath();for(let i=0;i<16;i++){const a=i/16*PI2,r=i%2?12:18;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.stroke();ellipse(0,0,5,5,'#ff5a4a')}
 else if(e.cx=='tor'){const t=nearest(e.x,e.y),a=Math.atan2(t.y+18-cyp,t.x+13-cxp);rr(e.x,e.y+10,30,20,5,'#3a4258');g.strokeStyle='#1b2030';g.lineWidth=2;g.strokeRect(e.x,e.y+10,30,20);
  g.save();g.translate(cxp,e.y+14);g.rotate(a);g.fillStyle='#69738f';g.fillRect(0,-4,20,8);g.strokeRect(0,-4,20,8);g.restore();ellipse(cxp,e.y+16,8,8,'#222a40');ellipse(cxp,e.y+16,4,4,(e.cool||0)<22?'#ff3a3a':'#ff9a3a')}
 else if(e.cx=='esp'){const f=Math.sin((e.ph||0)*2)*3;g.globalAlpha=(e.dead?.4:.78)+Math.sin(frame*.2)*.1;g.fillStyle='#d8e4ff';g.beginPath();g.moveTo(e.x,cyp+14);g.quadraticCurveTo(e.x-2,e.y-4,cxp,e.y-2);g.quadraticCurveTo(e.x+32,e.y-4,e.x+30,cyp+14);
  for(let i=0;i<4;i++)g.lineTo(e.x+30-i*7.5-3.7,cyp+14+(i%2?-5:5)+f*.3);g.closePath();g.fill();ellipse(cxp-6,cyp-3,3,4.5,'#1a1a3a');ellipse(cxp+6,cyp-3,3,4.5,'#1a1a3a');ellipse(cxp,cyp+6,3,3.4,'#2a2a5a')}
 g.restore()}
const _dm=drawMush;drawMush=function(e){if(e.cx){drawCX(e);return}_dm(e)};
const _dc=drawCrit;drawCrit=function(e){if(e.mim&&e.st!=1){drawChest(e);return}_dc(e)};
const sm={x:80,y:300};
function drawPeer(){const q=MMX.peer;if(!q||!MM.ok||q.dead)return;
 if(!(q.inv>0&&Math.floor(q.inv/4)%2)){const f=q.dir||1;drawBino(sm.x+13,sm.y+40,f,q.face||0,!q.st,0,0,MM.peerCh==null?1:MM.peerCh)}
 txt('J2',sm.x+13,sm.y-14,13,'#9fe8ff','center','#1b2a5a',3)}
const _drawBL=drawBL;drawBL=function(){_drawBL();if(MM.on&&coop.active)drawPeer()};
const _hud=hud;hud=function(){_hud();if(!(MM.on&&coop.active))return;const q=MMX.peer,inf=MMX.info(MM.n);
 txt('ONLINE '+MM.n+'/60',W-80,48,14,'#9fe8ff','center','#1b2a5a',3);
 if(q)txt('J2 ♥'+(q.hp|0)+(MM.ok?'':' (sin señal)'),W-80,68,14,q.dead?'#ff8a8a':'#fff','center','#1b2a5a',3);
 if(frame-frm0<200&&st=='play'){txt(inf.name,W/2,84,18,'#ffe680','center','#1b2a5a',4);if(inf.bn)txt('JEFE: '+inf.bn,W/2,106,16,'#ff8a8a','center','#1b2a5a',4)}
 if(!MM.host&&(st=='clear'||st=='over'))txt('Esperando al anfitrión…',W/2,330,18,'#fff','center','#1b2a5a',4)};

// ================================================================ 8) BUCLE POR FOTOGRAMA
let tBp=0;
function coopFrame(){
 const q=MMX.peer;
 if(q){sm.x+=(q.x-sm.x)*.4;sm.y+=(q.y-sm.y)*.4;if(Math.abs(q.x-sm.x)>300){sm.x=q.x;sm.y=q.y}}
 if(st=='play'){
  if(q&&MM.ok&&!q.dead&&isFinite(q.x))cx=CL(Math.max(cx,q.x-300),0,Math.max(0,LEN-W));
  if(MM.host)gatesHost();gateApply();zonesStep();
  for(let i=0;i<CO.length;i++){const k=CO[i];if(k.got&&!k.sent){k.sent=1;N.emit('coin',{i})}}
  if(MM.host){const now=performance.now();if(now-tBp>100){tBp=now;N.emit('bp',{b:BP.map(prim2),z:MM.zn.map(z=>z.t|0)})}}}
 if(st!=lastSt){const prev=lastSt;lastSt=st;
  if(prev=='play'&&st=='clear')N.emit('clear',{});
  else if(prev=='play'&&st=='over')N.emit('over',{});
  else if(st=='sel'||st=='title'||st=='shop')coop.leave('Saliste de la partida cooperativa')}
 N.update()}
const _upAll=upAll;upAll=function(){_upAll();if(MM.on)coopFrame()};

// ================================================================ 9) EVENTOS DE RED
H.me=me;H.peer=()=>MMX.peer;
H.hurtEnemy=(e,d)=>{_hitE(e,{d:d||1,x:e.x+e.w/2,y:e.y+e.h/2,vx:0,kind:'',rad:0})};
H.onSync=()=>{};H.onLost=()=>coop.leave('Se perdió la conexión con tu compañero');
const byId=id=>N.idx().get(id);
H.onEvent=m=>{switch(m.k){
 case'look':MM.peerCh=m.ch|0;break;
 case'lvl':if(!MM.host){MM.mods=m.mods;coop.begin(m.n,m.r|0)}break;
 case'clear':if(st=='play'){setSt('clear');lastSt='clear';clearAt=frame;try{calcStars()}catch(e){}sfx(784,.5,'triangle',.08,500)}break;
 case'over':if(st=='play'){gibP();setSt('over');lastSt='over'}break;
 case'sh':for(const s of m.b)BL.push(Object.assign({d:0,vis:1,h:[]},s));break;
 case'bp':if(!MM.host){BP=m.b;(m.z||[]).forEach((t,i)=>{if(MM.zn[i])MM.zn[i].t=t})}break;
 case'stomp':if(MM.host){const e=byId(m.id);if(e)stompKill(e)}break;
 case'kick':if(MM.host){const e=byId(m.id);if(e&&e.t=='s'&&e.st==1){e.st=2;e.dir=m.dir;e.cool=14;sfx(260,.12,'square',.07,300)}}break;
}};

// ================================================================ 10) SALA ONLINE (PeerJS) + PANEL
const $c=id=>document.getElementById(id);
function say(s){const m=$c('cpMsg');if(m)m.textContent=s}
coop.leave=why=>{const was=MM.on;try{coop.conn&&coop.conn.close()}catch(e){}try{coop.pr&&coop.pr.destroy()}catch(e){}coop.conn=coop.pr=null;
 N.close();MM.on=0;MM.host=0;MM.mods=null;MM.boss=null;MM.ok=0;MMX.peer=null;coop.active=0;BOSSE=null;BP=[];
 if(was){lv=1;setSt('title');lastSt='title';if(why){say(why);showPanel(1)}}};
function wire(conn,isHost){coop.conn=conn;
 conn.on('open',()=>{N.init({host:isHost,send:s=>{try{conn.open&&conn.send(s)}catch(e){}}});MMX.peer=peerNew();MM.peerCh=null;
  N.emit('look',{ch:SH.ch|0});showPanel(0);
  if(isHost)setTimeout(()=>coop.hostStart(coop.startN,0),400);else toast('Conectado. Espera al anfitrión…')});
 conn.on('data',d=>N.recv(d));
 conn.on('close',()=>{if(MM.on)coop.leave('Tu compañero se desconectó')});
 conn.on('error',()=>{if(MM.on)coop.leave('Error de conexión')})}
function mkRoom(){if(typeof Peer==='undefined'){say('No se pudo cargar PeerJS (¿sin internet?)');return}
 coop.leave();const A='ABCDEFGHJKLMNPQRSTUVWXYZ',code=Array.from({length:5},()=>A[Math.random()*A.length|0]).join('');
 coop.startN=CL(+$c('cpLv').value||1,1,60);say('Creando sala…');
 const pr=coop.pr=new Peer('smgs-'+code);
 pr.on('open',()=>{coop.code=code;say('Sala '+code+' · dile a tu compañero que entre con este código. Esperando…');$c('cpCode').value=code});
 pr.on('connection',c=>{if(coop.conn){c.close();return}wire(c,true)});
 pr.on('error',e=>say(e.type=='unavailable-id'?'Código ocupado, intenta de nuevo':'Error: '+e.type))}
function joinRoom(){if(typeof Peer==='undefined'){say('No se pudo cargar PeerJS (¿sin internet?)');return}
 const code=($c('cpCode').value||'').trim().toUpperCase();if(code.length<4){say('Escribe el código de 5 letras');return}
 coop.leave();say('Conectando…');const pr=coop.pr=new Peer();
 pr.on('open',()=>{const c=pr.connect('smgs-'+code,{reliable:true});wire(c,false);setTimeout(()=>{if(!MM.on)say('No se encontró la sala '+code)},9000)});
 pr.on('error',e=>say(e.type=='peer-unavailable'?'Sala no encontrada: '+code:'Error: '+e.type))}
let panel,btn;
function showPanel(v){if(panel)panel.style.display=v?'flex':'none'}
function buildUI(){
 const stop=e=>e.stopPropagation();
 panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,10,30,.8);z-index:60;font-family:system-ui,sans-serif;color:#fff';
 const bs='margin:5px;padding:10px 16px;border:0;border-radius:10px;font-weight:800;font-size:15px;background:#ffd04a;color:#1b2a5a';
 panel.innerHTML='<div style="background:#17224f;border:2px solid #ffd04a;border-radius:14px;padding:16px;width:min(92vw,360px);text-align:center"><div style="font-size:20px;font-weight:800">COOPERATIVO ONLINE · 60 NIVELES</div><div id="cpMsg" style="min-height:40px;margin:8px 0;font-size:14px;color:#9fe8ff">Crea una sala o entra con un código.</div>'
  +'<div><label style="font-size:13px">Nivel inicial (anfitrión) <input id="cpLv" type="number" min="1" max="60" value="1" style="width:60px;padding:4px;border-radius:6px;border:0;font-size:15px"></label></div>'
  +'<button id="cpMk" style="'+bs+'">Crear sala</button><div style="margin-top:6px"><input id="cpCode" maxlength="5" placeholder="CÓDIGO" style="width:110px;padding:9px;border-radius:8px;border:0;font-size:17px;text-transform:uppercase;text-align:center"><button id="cpJn" style="'+bs+'">Unirse</button></div>'
  +'<button id="cpX" style="'+bs.replace('#ffd04a','#46507a').replace('#1b2a5a','#fff')+'">Cerrar</button></div>';
 document.body.appendChild(panel);
 for(const ev of['pointerdown','pointerup','click','touchstart','keydown','keyup','keypress'])panel.addEventListener(ev,stop);
 btn=document.createElement('button');btn.textContent='🌐 Online';btn.style.cssText='position:fixed;left:10px;top:10px;z-index:55;display:none;padding:8px 12px;border:0;border-radius:10px;font-weight:800;font-size:14px;background:#ffd04a;color:#1b2a5a';
 document.body.appendChild(btn);for(const ev of['pointerdown','pointerup','touchstart'])btn.addEventListener(ev,stop);
 const unlock=()=>{if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}};
 btn.addEventListener('click',()=>{unlock();showPanel(1)});
 $c('cpMk').onclick=()=>{unlock();mkRoom()};$c('cpJn').onclick=()=>{unlock();joinRoom()};$c('cpX').onclick=()=>showPanel(0);
 setInterval(()=>{btn.style.display=(st=='title'&&!MM.on&&!ovOpen)?'block':'none'},300);
 setTimeout(()=>{try{MMX.plans()}catch(e){}},800)}   // precalcula los 60 planes de nivel
if(typeof document!=='undefined'&&document.body)buildUI();else addEventListener('DOMContentLoaded',buildUI);
})();
