// =====================  MMTVSGR · 13 · NIVELES (60 mapas cooperativos)  =====================
// Modo cooperativo online para 2 jugadores. Datos de campaña + generador de niveles + capa de red (MMX.net).
// Los dos jugadores generan EXACTAMENTE el mismo mapa a partir de una semilla fija (no se envía el mapa por red).
// Dependencias del juego base (se validan con MMX.deps()): G,E,SPR,CO,DE,BU,PA,coins,STR,PI,BL,IT,DC,FT,BX,NEAR,ENC,BP,BOSSE,
//   FX,FY,LEN,ROWS,T,sk2,FLY  y  MMX.CR, MMX.mkC, MMX.mkBoss.   (mkRng, CL, hasM, wd, MKT ya NO son obligatorias)
// No cambies el orden de carga.
const MMX=window.MMX=window.MMX||{};
const MM={on:0,host:0,ok:0,n:1,frz:0,res:0,dn:0,r:null,pm:0,lv0:1,wind:0,boss:null,gt:[],pt:[],zn:[],met:0,mods:null,eid:100000};
MMX.MM=MM;
(()=>{
// ---------- utilidades propias (independientes del juego base => mapas idénticos en ambos clientes) ----------
const RNG=MMX.rng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const CLP=(v,a,b)=>v<a?a:v>b?b:v;
// modificadores del jugador: en cooperativo vienen del ANFITRIÓN (MM.mods) para que ambos mapas sean iguales
const HM=i=>MM.mods?(MM.mods[i]?1:0):(MM.on?0:(typeof hasM==='function'?hasM(i)|0:0));
const MK=i=>{try{return typeof MKT!=='undefined'&&MKT?MKT[i]|0:0}catch(e){return 0}};
MMX.deps=()=>{const need=['G','E','SPR','CO','DE','BU','PA','coins','STR','PI','BL','IT','DC','FT','BX','NEAR','ENC','BP','BOSSE','FX','FY','LEN','ROWS','T','sk2','FLY'],miss=[];
 for(const k of need){try{(0,eval)(k)}catch(e){miss.push(k)}}
 if(!MMX.CR)miss.push('MMX.CR');if(typeof MMX.mkC!=='function')miss.push('MMX.mkC');if(typeof MMX.mkBoss!=='function')miss.push('MMX.mkBoss');return miss};

const NM=[
['Umbral del Bosque','Raíces Torcidas','Claro Traicionero','Senda de Hongos','Pantano Zumbante','Colinas Mordedoras','Tronco Hueco','Barranco Verde','Muro de Espinas','Guarida del Golem'],
['Ventisca Inicial','Lago Quebrado','Cresta Helada','Cueva de Cristal','Puente de Escarcha','Aldea Congelada','Alud Mortal','Pasaje Polar','Fortaleza de Nieve','Trono del Coloso'],
['Puertas del Infierno','Río de Lava','Colmillos de Ceniza','Forja Maldita','Valle de Meteoros','Cráter Hirviente','Escalera de Brasas','Pozo de Azufre','Nido de la Reina','Corazón Infernal'],
['Desagüe Principal','Túnel Podrido','Sifón Tóxico','Colector Oscuro','Criadero de Ratas','Tubería Rota','Cloaca Profunda','Pasarela Ácida','Cámara de Espectros','Trono del Segador'],
['Islas Flotantes','Camino de Nubes','Torre del Viento','Escalinata Celeste','Tormenta Eléctrica','Arco de Cristal','Ciudad Suspendida','Mar de Nubes','Puerto Aéreo','Nido del Dragón'],
['Arrecife Roto','Fosa Abisal','Bosque de Algas','Naufragio Maldito','Cueva de Perlas','Corriente Brutal','Ciudad Hundida','Volcán Submarino','Abismo Final','El Devorador de Mundos']];
const BSN=['GOLEM CHATARRERO','COLOSO GLACIAL','REINA AVISPA INFERNAL','SEGADOR ESPECTRAL','DRAGÓN MECÁNICO','EL DEVORADOR DE MUNDOS'];
const WNM=['BOSQUE','INVIERNO','INFIERNO','ALCANTARILLA','CIELO','MAR'];
const DIF=n=>n==60?'DESAFÍO FINAL':n>=51?'MÁXIMA':n>=41?'BRUTAL':n>=31?'AVANZADA':n>=21?'EXTREMA':n>=11?'MUY ALTA':'ALTA';
// nivel base del juego (lv) que usa cada nivel MMTVSGR: define mundo (tema) y modificadores (gravedad lunar, hielo, oscuridad, etc.)
const LI=[1,3,5,7,9,11,13,15,17,19];
const baseLv=n=>{const w=((n-1)/10)|0,j=(n-1)%10;let li=LI[j];if(j==9){for(const q of[19,17,15,13,11,9]){const m=MK(w*20+q);if(!(m&4)&&!(m&1)&&!(m&32)){li=q;break}}}return w*20+li};
MMX.info=n=>{const w=((n-1)/10)|0,j=(n-1)%10;return{n,w,j,name:NM[w][j],boss:j==9?w+1:0,bn:j==9?BSN[w]:'',dif:DIF(n),wn:WNM[w],lv:baseLv(n)}};
MMX.BSN=BSN;MMX.WNM=WNM;MMX.DIF=DIF;
const SGN=[1,1,1,3,2,1,2,4,2,3,5,3,6,4,7,5,8,2,6,9,1,8,4,5,10];  // nivel mínimo de cada tipo de tramo
const SGR=new Set([8,9,11,23]),SGT=new Set([12,13,14,21]);        // rutas alternativas / trampas (cada nivel mete al menos uno)
const SGW=[1.1,1,1.2,1,1,1,1,1,1,1,.9,1,.9,1,.9,1,1,1,.9,.9,1.1,.9,1,1,.8];
const SGN_NAMES=['LLANO','ESCALINATA','FOSO','ARCHIPIÉLAGO','TÚNEL','PIPAS','PILARES','ZIGZAG','PUENTE','SÓTANO','MONTAÑA RUSA','DOBLE PISO','BATERÍA','PLACA Y PUERTA','SIERRAS','TRAMPOLINES','NUBES','ARENA','TERRAZAS','FANTASMAS','VALLAS','FUEGO','ENJAMBRE','TORRE','COFRE'];
MMX.SGN_NAMES=SGN_NAMES;
const tgtLen=n=>Math.min(400,130+(n*4.5|0));
function plan(n,s){const rg=RNG(n*7919+s*104729+31337),av=[];for(let k=0;k<25;k++)if(SGN[k]<=n)av.push(k);
 const seq=[],cnt=Math.ceil(tgtLen(n)/8)+4;let l1=-1,l2=-1;
 for(let i=0;i<cnt;i++){let k,t=0;do{let tot=0;for(const j of av)tot+=SGW[j]*(1+((n*(j+3)+s*7)%5)*.25);let r=rg()*tot,x=0;for(const j of av){r-=SGW[j]*(1+((n*(j+3)+s*7)%5)*.25);if(r<=0){x=j;break}x=j}k=x;t++}while((k==l1||k==l2&&t<20)&&t<40);seq.push([k,rg()*10|0,rg()*10|0]);l2=l1;l1=k}
 // tramo firma (exclusivo de cada nivel) PRIMERO; luego los obligatorios en posiciones libres (antes la firma pisaba a veces la ruta/trampa)
 const sp=4+(n%3),sg=av[(n*7+s*3)%av.length],taken=new Set([sp]);seq[sp]=[sg,(n*3)%10,(n*7)%10];
 const put=(set,from,pos)=>{if(n<from||seq.slice(0,12).some(q=>set.has(q[0])))return;const c=[...set].filter(k=>SGN[k]<=n);if(!c.length)return;while(taken.has(pos))pos++;taken.add(pos);seq[pos]=[c[(n*5+s)%c.length],rg()*10|0,rg()*10|0]};
 put(SGR,3,3+(n%4));put(SGT,6,6+(n%5));
 return{seq,sig:seq.map(q=>q.join('.')).join('-')}}
// similitud sobre TODA la secuencia (antes solo los 10 primeros tramos)
const sim=(p,q)=>{const m=Math.min(p.seq.length,q.seq.length);let o=0;for(let i=0;i<m;i++)if(p.seq[i][0]==q.seq[i][0])o++;return o/m};
let PL=null;
function plans(){if(PL)return PL;PL=[null];const used=new Set();for(let n=1;n<=60;n++){if(n%10==0){PL.push({boss:1,sig:'JEFE'+n});continue}
 const lim=n<7?.5:.3;let b=null,bs=9;  // los primeros niveles tienen pocos tipos de tramo: umbral más laxo
 for(let s=0;s<160;s++){const p=plan(n,s);let m=used.has(p.sig)?9:0;if(m<9)for(let j=1;j<n;j++){const q=PL[j];if(q&&q.seq){const v=sim(p,q);if(v>m)m=v}}if(m<bs){bs=m;b=p;b.s=s}if(m<=lim)break}
 b.sim=bs;used.add(b.sig);PL.push(b)}return PL}
MMX.plans=plans;MMX.sigOf=n=>plans()[n].sig;
// auditoría: peor similitud entre cualquier par de niveles normales. MMX.audit().worst debería ser <= .5
MMX.audit=()=>{const P=plans();let worst=0,pair=null;const bad=[];for(let i=1;i<=60;i++)for(let j=i+1;j<=60;j++){if(!P[i].seq||!P[j].seq)continue;const v=sim(P[i],P[j]);if(v>worst){worst=v;pair=[i,j]}if(v>.5)bad.push([i,j,+v.toFixed(2)])}return{worst:+worst.toFixed(2),pair,bad}};
// paleta de criaturas del nivel: 3-6 tipos distintos; las criaturas nuevas aparecen en su nivel de estreno
const wdOf=n=>Math.min(5,((baseLv(n)-1)/20)|0),WLK_=[0,1,1,1,1,1];
function pal(n,rg){const CR=MMX.CR,ks=Object.keys(CR).filter(k=>CR[k].from<=n),nw=ks.filter(k=>CR[k].from>=n-1&&CR[k].from<=n),want=Math.min(ks.length,3+Math.min(3,(n/14)|0)),pick=[];
 for(const k of nw)if(pick.length<want)pick.push(k);
 const w=ks.filter(k=>!CR[k].fl),f=ks.filter(k=>CR[k].fl);
 if(f.length&&n>=5&&!pick.some(k=>CR[k].fl))pick.push(f[rg()*f.length|0]);
 let g=0;while(pick.length<want&&g++<60){const k=ks[rg()*ks.length|0];if(!pick.includes(k))pick.push(k)}
 const W=[],F=[];const bm=Math.max(1,Math.round(4-n/16));for(let i=0;i<bm;i++)W.push('m');if(WLK_[wdOf(n)]!==0&&n%3==0)W.push('s');
 for(const k of pick)(CR[k].fl?F:W).push(k,k);
 if(!F.length)F.push('k');if(n>=3&&n%2==1)F.push('k');
 return{W,F,pick}}
MMX.palette=n=>pal(n,RNG(n*131+7));
function boxItem(n){return 1+(Math.random()*(n>=35?7:n>=20?6:n>=8?5:3)|0)}
// ----------------------------------------------------------------  construcción  ----------------------------------------------------------------
function build(n){
G=Array.from({length:ROWS},()=>new Uint8Array(480));E=[];SPR=[];CO=[];DE=[];BU=[];PA=[];coins=0;STR={};PI=[];BL=[];IT=[];DC=[];FT=[];BX={};NEAR=null;ENC=0;BP=[];BOSSE=null;
MM.gt=[];MM.pt=[];MM.zn=[];MM.boss=null;MM.wind=0;MM.met=0;
const rnd=Math.random,D=(n-1)/59,top=h=>(ROWS-h)*T,MG=n<12?3:n<30?4:5,CR=MMX.CR,pl_=pal(n,rnd),F1=HM(1)?1.35:1,vmax=Math.min(4,1+((n/14)|0)),K=x=>x+(D>.3)+(D>.55)+(D>.8);
let c=0,B=2;
const gr=(a,b,h)=>{for(let x=a;x<b&&x<470;x++)for(let r=ROWS-h;r<ROWS;r++)G[r][x]=1},pl=(a,b,r)=>{for(let x=a;x<b&&x<470;x++)G[r][x]=1};
const coin=(x,y)=>CO.push({x,y,t:rnd()*6,w:20,h:24,got:0}),row=(a,k,y)=>{for(let i=0;i<k;i++)coin((a+i)*T+20,y)},arc=(a,k,y,hh)=>{for(let i=0;i<k;i++)coin((a+i)*T+20,y-Math.sin(i/Math.max(1,k-1)*Math.PI)*hh)};
const deco=(a,k,h)=>{for(let i=0;i<k;i++)if(rnd()<.35)DE.push({t:rnd()<.6?0:1,x:(a+i)*T+rnd()*30,y:top(h),s:.8+rnd()*.5})};
const q=(col,r,k,i)=>{G[r][col]=3;BX[col+','+r]={k,i}},itm=(x,y,k,i)=>IT.push({x,y,ty:y,k,i,t:rnd()*6});
const mu=(col,h,v)=>{const e={t:'m',v,x:col*T,y:top(h)-30,w:30,h:30,vx:-([1,1.7,1.2,1.5,2.1][v]+Math.min(.5,n*.008)),vy:0,dead:0,dt:0,hpv:[2,2,3,4,5][v]};E.push(e);sk2(e)};
const sn=(col,h)=>E.push({t:'s',x:col*T,y:top(h)-26,w:30,h:26,vx:-.9-Math.min(.5,n*.008),vy:0,st:0,dir:-1,cool:0});
const fl=(col,y)=>E.push({t:'k',x:col*T,y,by:y,w:30,h:22,vx:-1.1-Math.min(.9,n*.012),ph:rnd()*6,dead:0,dt:0,hpv:2,sp:FLY[wdOf(n)]||FLY[0]});
const pipe=(col,h)=>{PI.push({x:(col+1)*T,top:top(h+2),en:0});for(let k=1;k<=2;k++)for(let j=0;j<2;j++)G[ROWS-h-k][col+j]=5;E.push({t:'p',x:(col+1)*T-16,by:top(h+2),y:0,w:32,h:44,ph:rnd()*6,up:0})};
const MXC=(ty,x,y,o)=>{const e=MMX.mkC(ty,x,y,Object.assign({fast:F1},o||{}));E.push(e);return e};
const vv=()=>rnd()<.45?0:(rnd()*(vmax+1)|0);
const wk=(col,h,kind)=>{kind=kind||pl_.W[rnd()*pl_.W.length|0];if(kind=='m')mu(col,h,vv());else if(kind=='s')sn(col,h);else MXC(kind,col*T+4,top(h)-CR[kind].h)};
const fy=(col,y,kind)=>{kind=kind||pl_.F[rnd()*pl_.F.length|0];if(kind=='k')fl(col,y);else MXC(kind,col*T,y)};
const foes=(a,span,h,k)=>{for(let i=0;i<k;i++)wk(a+(rnd()*Math.max(1,span)|0),h)};
// ---- zona de salida: los dos aparecen aquí con armas para ir armados
gr(0,14,2);q(7,ROWS-2-3,'w',1+(n%3));q(10,ROWS-2-3,'w',2+(n%2));q(13,ROWS-2-3,'h',0);arc(2,5,top(2)-30,50);deco(0,14,2);c=14;
if(n%10==0)return buildBoss(n);
const PLN=plans()[n],tgt=tgtLen(n);
const SG=[
/*0 LLANO*/(a,b)=>{const w=7+a%6;gr(c,c+w,B);row(c+1,w-2,top(B)-34);foes(c+2,w-3,B,K(1));if(b>6)fy(c+(w>>1),top(B)-150);deco(c,w,B);c+=w},
/*1 ESCALINATA*/(a,b)=>{const st=2+a%2+(D>.5?1:0);let h=B;for(let i=0;i<st;i++){h++;gr(c,c+2,h);if(i&1)row(c,2,top(h)-34);c+=2}const p=3+b%4;gr(c,c+p,h);foes(c,p,h,K(1));row(c,p,top(h)-34);if(D>.4)fy(c+1,top(h)-120);c+=p;for(let i=0;i<st;i++){h--;gr(c,c+2,h);c+=2}},
/*2 FOSO*/(a,b)=>{const g_=2+a%(MG-1);arc(c-1,g_+2,top(B)-30,60+b*4);c+=g_;const p=3+b%3;gr(c,c+p,B);if(D>.45&&b>5)foes(c,p,B,1);c+=p},
/*3 ARCHIPIÉLAGO*/(a,b)=>{const k=3+a%3+(D>.5?1:0);let h=B;for(let i=0;i<k;i++){c+=2+((a+i)%(MG-1));h=CLP(h+(((b>>i)&1)?1:(i%2?-1:0)),1,B+1);const w=2+((b+i)%2);gr(c,c+w,h);row(c,w,top(h)-34);if(i%2&&D>.35)fy(c,top(h)-130);c+=w}c+=2;gr(c,c+4,B);c+=4},
/*4 TÚNEL*/(a,b)=>{const w=14+a;gr(c,c+w,B);const cr=ROWS-B-3;for(let x=c+1;x<c+w-1;x++)for(let r=0;r<=cr;r++)G[r][x]=1;foes(c+2,w-4,B,K(2));row(c+2,w-4,top(B)-34);c+=w},
/*5 PIPAS*/(a,b)=>{const np=2+a%3+(D>.6?1:0),sp=4+b%2,w=np*sp+4;gr(c,c+w,B);for(let i=0;i<np;i++)pipe(c+3+i*sp,B);foes(c+1,w-2,B,K(1));arc(c+2,w-4,top(B)-100,50);deco(c,w,B);c+=w},
/*6 PILARES*/(a,b)=>{const np=3+a%3,sp=3+b%2,w=np*sp+4;gr(c,c+w,B);for(let i=0;i<np;i++){const x=c+2+i*sp,ph=1+((a>>i)&1)+(D>.4?(b>>i)&1:0);for(let k=1;k<=ph;k++)G[ROWS-B-k][x]=1;row(x,1,top(B)-ph*T-34);if(i)wk(x-1,B)}c+=w},
/*7 ZIGZAG*/(a,b)=>{const k=4+a%3;let h=B;for(let i=0;i<k;i++){h=CLP(h+(((a>>i)&1)?1:-1)*(1+(i%2)),2,B+3);c+=i?2+(((b>>i)&1)&&MG>3?1:0):0;gr(c,c+2,h);row(c,2,top(h)-34);if(D>.45&&i%3==1)wk(c,h);c+=2}c+=2;gr(c,c+4,B);c+=4},
/*8 PUENTE*/(a,b)=>{let h=B;for(let i=0;i<2;i++){h++;gr(c,c+2,h);c+=2}const L=8+a%6;pl(c,c+L,ROWS-h);row(c,L,top(h)-34);foes(c+1,L-2,h,K(1));if(D>.3)fy(c+(L>>1),top(h)-120);c+=L;for(let i=0;i<2;i++){h--;gr(c,c+2,h);c+=2}},
/*9 SÓTANO*/(a,b)=>{let h=B;for(let i=0;i<3;i++){h++;gr(c,c+2,h);c+=2}const Hs=h,W2=12+a%5,x0=c+2,x1=c+W2;gr(c,c+W2,Hs);for(let x=x0;x<x1;x++)for(let r=ROWS-Hs+1;r<ROWS-B;r++)G[r][x]=0;const hx=x0+2+(b%3);G[ROWS-Hs][hx]=0;G[ROWS-Hs][hx+1]=0;
  row(c,W2,top(Hs)-34);row(x0,W2-2,top(B)-34);foes(x0+3,W2-6,B,K(1));itm((x1-3)*T,top(B)-40,b%2?'h':'w',b%2?0:boxItem(n));c+=W2;gr(c,c+5,B);c+=5},
/*10 MONTAÑA RUSA*/(a,b)=>{let h=B;const k=8+a%4;for(let i=0;i<k;i++){h=CLP(h+[1,0,-1,-2][(a*3+b*5+i*7)%4],2,B+3);gr(c,c+2,h);if(i%2==0)row(c,2,top(h)-34);if(i%3==1)wk(c,h);if(i==5&&D>.5)fy(c,top(h)-130);c+=2}while(h!=B){h+=h<B?1:-1;gr(c,c+2,h);c+=2}},
/*11 DOBLE PISO*/(a,b)=>{const w=16+a%6;gr(c,c+w,B);pl(c+1,c+3,ROWS-B-2);pl(c+4,c+6,ROWS-B-4);const e0=c+w-3;pl(c+7,e0,ROWS-B-4);row(c+7,e0-c-7,top(B)-4*T-34);if(b>3)itm((c+9)*T,top(B)-4*T-40,b%3?'w':'h',boxItem(n));foes(c+3,w-5,B,K(2));if(D>.3)fy(c+10,top(B)-4*T-110);c+=w},
/*12 BATERÍA*/(a,b)=>{const w=14+a%5,nl=2+(D>.5?1:0);gr(c,c+w,B);const sp=((w-6)/nl)|0;for(let i=0;i<nl;i++){const x=c+3+i*sp;pl(x,x+3,ROWS-B-3);MXC('tor',x*T+5,top(B)-3*T-CR.tor.h);row(x,3,top(B)-3*T-34)}foes(c+1,w-2,B,K(1));c+=w},
/*13 PLACA Y PUERTA (cooperativo)*/(a,b)=>{const w=22;gr(c,c+w,B);const gc=c+13,id=MM.gt.length;for(let x=gc;x<gc+2;x++)for(let r=0;r<ROWS-B;r++)G[r][x]=1;MM.gt.push({c0:gc,c1:gc+2,r1:ROWS-B,open:0,hold:0});MM.pt.push({x:(c+3)*T,y:top(B),w:60,id});SPR.push({x:(c+9)*T+5,y:(ROWS-B)*T-14,w:30,h:14,t:0});foes(c+5,6,B,K(1));foes(gc+3,7,B,K(1));row(c+15,5,top(B)-34);itm((c+19)*T,top(B)-40,'w',boxItem(n));c+=w},
/*14 SIERRAS*/(a,b)=>{const w=16+a%5;gr(c,c+w,B);const ns=2+(D>.6?1:0);for(let i=0;i<ns;i++){const x=c+3+i*((w-6)/ns|0),e=MXC('sie',x*T,top(B)-CR.sie.h);e.bx0=(x-2)*T;e.bx1=(x+4)*T}pl(c+2,c+5,ROWS-B-3);row(c+2,3,top(B)-3*T-34);foes(c+w-5,4,B,1);row(c+6,w-8,top(B)-34);c+=w},
/*15 TRAMPOLINES*/(a,b)=>{const nn=1+(a%2);for(let i=0;i<nn;i++){gr(c,c+6,B);SPR.push({x:(c+4)*T+5,y:(ROWS-B)*T-14,w:30,h:14,t:0});const gp=6,ix=c+6+2;pl(ix,ix+3,ROWS-B-6);row(ix,3,top(B)-6*T-34);if(i==0&&b>4)itm((ix+1)*T,top(B)-6*T-40,'h',0);fy(c+7,top(B)-5*T,pl_.F[b%pl_.F.length]);c+=6+gp+4}gr(c,c+4,B);c+=4},
/*16 NUBES*/(a,b)=>{const k=5+a%4;let r=ROWS-B-1;for(let i=0;i<k;i++){c+=2+((a+i)%(MG-1));r=CLP(r+(((b>>i)&1)?-2:1),3,ROWS-B-1);const w=1+((a+i)%2);pl(c,c+w,r);row(c,w,r*T-34);if(i%2==1)fy(c,(r-2)*T);c+=w}c+=2;gr(c,c+4,B);c+=4},
/*17 ARENA*/(a,b)=>{const w=20+a%4;gr(c,c+w,B);for(let k=1;k<=2;k++){G[ROWS-B-k][c]=1;G[ROWS-B-k][c+w-1]=1}q(c+(w>>1),ROWS-B-3,'h',0);foes(c+2,w-4,B,K(3)+1);row(c+3,w-6,top(B)-34);c+=w},
/*18 TERRAZAS*/(a,b)=>{let h=B;for(let i=0;i<3;i++){h++;gr(c,c+2,h);c+=2}for(let i=0;i<3;i++){const w=4+((a+i)%2);gr(c,c+w,h);row(c,w,top(h)-34);foes(c,w,h,1+(D>.5&&i==1?1:0));c+=w;if(i<2){h--;c+=((b>>i)&1)?1:0}}h--;gr(c,c+3,B);h=B;c+=3},
/*19 FANTASMAS*/(a,b)=>{const k=3+a%3;let r=ROWS-B-2;for(let i=0;i<k;i++){c+=2+(i?((a+i)%(MG-1)):0);r=CLP(r+(((b>>i)&1)?-1:1),4,ROWS-B-1);pl(c,c+3,r);row(c,3,r*T-34);fy(c+1,(r-3)*T,CR.esp&&CR.esp.from<=n?'esp':null);c+=3}c+=2;gr(c,c+4,B);c+=4},
/*20 VALLAS*/(a,b)=>{const w=12+a%4,sp=3+b%2;gr(c,c+w,B);let i=0;for(let x=c+2;x<c+w-3;x+=sp,i++){G[ROWS-B-1][x]=1;G[ROWS-B-1][x+1]=1;row(x,2,top(B)-T-34);if(i&&((a>>i)&1))wk(x+2,B)}c+=w},
/*21 FUEGO*/(a,b)=>{const w=18+a%4;gr(c,c+w,B);MM.zn.push({x0:c*T,x1:(c+w)*T,t:0,r:1});row(c+1,w-2,top(B)-34);foes(c+3,w-6,B,K(0)+1);q(c+(w>>1),ROWS-B-3,'h',0);c+=w},
/*22 ENJAMBRE*/(a,b)=>{const w=14+a%4;gr(c,c+w,B);const t1=CR.ter&&CR.ter.from<=n?'ter':'m',nn=3+K(1);for(let i=0;i<nn;i++)wk(c+2+(i*(w-4)/nn|0),B,t1);if(CR.inv&&CR.inv.from<=n)wk(c+w-3,B,'inv');else foes(c+4,w-6,B,1);arc(c+2,w-4,top(B)-100,50);c+=w},
/*23 TORRE*/(a,b)=>{const w=12;gr(c,c+w,B);pl(c+1,c+4,ROWS-B-2);pl(c+6,c+9,ROWS-B-4);pl(c+1,c+4,ROWS-B-6);pl(c+6,c+10,ROWS-B-8);row(c+1,3,top(B)-2*T-34);row(c+6,3,top(B)-4*T-34);row(c+1,3,top(B)-6*T-34);row(c+6,4,top(B)-8*T-34);itm((c+8)*T,top(B)-8*T-40,b%2?'w':'h',boxItem(n));foes(c+2,w-4,B,K(1));fy(c+5,top(B)-5*T);c+=w},
/*24 COFRE*/(a,b)=>{const w=16+a%4;gr(c,c+w,B);const mm=CR.mim&&CR.mim.from<=n?'mim':'m';wk(c+6,B,mm);wk(c+11,B,mm==='mim'&&D>.6?'mim':null);pl(c+3,c+6,ROWS-B-4);itm((c+4)*T,top(B)-4*T-40,'w',boxItem(n));row(c+7,6,top(B)-34);foes(c+w-5,3,B,1);c+=w}];
// entre tramos: relieve base (cada nivel sube/baja su suelo como los demás mundos)
const PRF=rnd()*5|0,PH=rnd()*6.28,AMP=n<3?0:1,shp=i=>{const u=i/PLN.seq.length;return PRF==0?0:PRF==1?Math.sin(i*.8+PH)*.5+.5:PRF==2?u:PRF==3?1-u:Math.abs(Math.sin(i*.5+PH))};
for(let i=0;i<PLN.seq.length&&c<tgt;i++){const[k,a,b]=PLN.seq[i],tb=2+Math.round(AMP*shp(i));if(i&&tb!=B){const nb=tb>B?B+1:B-1;gr(c,c+2,nb);B=nb;row(c,2,top(B)-34);c+=2}
 SG[k](a,b);gr(c,c+2,B);c+=2;const bc=c-2-((rnd()*10)|0);if(i%3==1&&bc>14&&G[ROWS-B-3][bc]==0&&G[ROWS-B][bc]==1&&!G[ROWS-B-1][bc]&&!G[ROWS-B-2][bc])q(bc,ROWS-B-3,rnd()<.45?'h':'w',boxItem(n))}
// voladores sueltos por el nivel (más con la dificultad), siempre sobre suelo o plataforma
{const nf=Math.min(14,((n/5)|0)+(HM(6)?3:0));for(let i=0;i<nf;i++){const x=(24+rnd()*(c-30))|0;let r=0;while(r<ROWS&&!G[r][x])r++;if(r<ROWS)fy(x,Math.max(3*T,r*T-(120+rnd()*70)))}}
gr(c,c+22,B);FX=(c+6)*T;FY=top(B);deco(c,22,B);LEN=(c+22)*T;
}
// ---------------------------------------------------------------- arenas de jefe (una distinta por mundo)
function buildBoss(n){const k=n/10-1,B=2,rnd=Math.random,top=h=>(ROWS-h)*T;let c=14;
const gr=(a,b,h)=>{for(let x=a;x<b;x++)for(let r=ROWS-h;r<ROWS;r++)G[r][x]=1},coin=(x,y)=>CO.push({x,y,t:rnd()*6,w:20,h:24,got:0}),row=(a,m,y)=>{for(let i=0;i<m;i++)coin((a+i)*T+20,y)};
// caja: si la casilla está ocupada por una plataforma se desplaza a la derecha
const q=(col,r,kk,i)=>{while(G[r][col]&&col<c+58)col++;G[r][col]=3;BX[col+','+r]={k:kk,i}};
const pl=(a,w,h)=>{for(let x=a;x<a+w;x++)G[ROWS-B-h][x]=1;row(a,w,top(B)-h*T-34)};          // plataforma de w casillas a h casillas del suelo
const col=(x,h)=>{for(let r=1;r<=h;r++)G[ROWS-B-r][x]=1};                                    // pilar
const j=rnd()*3|0;                                                                            // pequeña variación por semilla
gr(c,c+60,B);row(18,6,top(B)-34);
const ARE=[
 /*0 BOSQUE: dos plataformas bajas*/()=>{pl(21+j,4+(rnd()*2|0),3);pl(43+j,4+(rnd()*2|0),3)},
 /*1 INVIERNO: pirámide de hielo central + pilares laterales*/()=>{pl(27+j,4,3);pl(33+j,8,5);pl(45+j,4,3);col(22,2);col(60,2)},
 /*2 INFIERNO: dos charcos de fuego con plataformas encima*/()=>{MM.zn.push({x0:(26+j)*T,x1:(34+j)*T,t:0,r:1},{x0:(44+j)*T,x1:(52+j)*T,t:0,r:1});pl(25+j,10,3);pl(43+j,10,3)},
 /*3 ALCANTARILLA: repisas laterales y plataformas altas escalonadas*/()=>{pl(15,5,2);pl(66,5,2);pl(26+j,3,2);pl(30+j,5,4);pl(41+j,5,4);pl(47+j,3,2)},
 /*4 CIELO: cadena de nubes a distintas alturas*/()=>{pl(20,3,3);pl(25,3,5);pl(30+j,4,3);pl(36+j,3,5);pl(41+j,4,3);pl(47+j,3,5);pl(52,3,3)},
 /*5 MAR: arrecife con pilares y plataformas en zigzag*/()=>{col(23,2);col(24,2);col(55,2);col(56,2);pl(27,4,3);pl(33+j,3,5);pl(39+j,4,3);pl(45+j,3,5);pl(51,3,3)}];
ARE[k]();
// cajas del jefe (misma dotación que antes; más ayuda en los últimos mundos)
q(18,ROWS-B-3,'a',0);q(40,ROWS-B-3,'w',Math.min(7,3+k));q(30,ROWS-B-3,'h',0);q(52,ROWS-B-3,'h',0);if(k>=3)q(25,ROWS-B-3,'a',0);if(k>=5)q(36,ROWS-B-3,'h',0);
gr(c+60,c+62,B+5);MM.boss=MMX.mkBoss(k,top(B));E.push(MM.boss);BOSSE=null;FX=1e9;FY=top(B);LEN=(c+62)*T;
}
let depsOk=0;
MMX.buildLevel=n=>{if(!depsOk){const m=MMX.deps();if(m.length)throw new Error('MMTVSGR: faltan dependencias del juego base: '+m.join(', '));depsOk=1}
 const r=Math.random;Math.random=RNG(n*7919+104729+555);try{build(n)}finally{Math.random=r}
 // ids deterministas: iguales en ambos clientes (la red identifica enemigos, monedas e ítems por id/índice)
 let i=0;for(const e of E)e.id=i++;MM.eid=100000;i=0;for(const e of IT){e.id=undefined;e.nid=i++}i=0;for(const o of CO)o.nid=i++};
MMX.palName=n=>{const p=MMX.palette(n),CR=MMX.CR;return p.pick.map(k=>CR[k].n)};
})();

// =====================  CAPA DE RED (MMX.net)  =====================
// Anfitrión autoritativo: el host simula enemigos/jefe/puertas y envía instantáneas; el invitado las aplica.
// Ambos envían su propio jugador (20 Hz). Eventos fiables: monedas, golpes del invitado, etc.
// Uso:  MMX.net.init({host:true|false, send:str=>canal.send(str)});  canal.onmessage=e=>MMX.net.recv(e.data);  y cada frame: MMX.net.update();
// En el invitado (MM.on && !MM.host) el juego base NO debe ejecutar la IA/movimiento de enemigos ni del jefe: solo dibujarlos.
// El anfitrión debe fijar MM.mods (p. ej. {1:hasM(1),6:hasM(6)}) y MM.n ANTES de MMX.buildLevel, y el invitado recibirlo en 'hi'.
(()=>{
const MM=MMX.MM;
const H=MMX.hooks=Object.assign({
 me:()=>typeof P!=='undefined'?P:null,           // jugador local  (ajusta al nombre real en tu juego)
 peer:()=>MMX.peer||null,                         // jugador remoto (objeto que dibujas como compañero)
 hurtEnemy:null,                                  // (enemigo,daño)=>… ; el host lo llama cuando el invitado golpea
 onEvent:null,onLost:null,onSync:null             // onSync('rebuild'|'sig') avisa si hay que reconstruir el nivel
},MMX.hooks||{});
const PK=['x','y','vx','vy','dir','face','hp','st','wp','inv','dead','anim'];
const EK=['x','y','vx','vy','dead','dt','hpv','st','dir','up','ph','cool'];
const N=MMX.net={tx:null,ok:0,seen:0,ts:0,tf:0,tp:0,n:0,full:0,E:null,len:0,map:null};
const pick=(o,ks)=>{const r={};for(const k of ks){const v=o[k];if(v!==undefined)r[k]=typeof v=='number'?+v.toFixed(2):v}return r};
const prim=o=>{const r={};for(const k in o){const v=o[k],t=typeof v;if(t=='number')r[k]=+v.toFixed(2);else if(t=='boolean'||t=='string')r[k]=v}return r};
const tx=m=>{if(N.tx)try{N.tx(JSON.stringify(m))}catch(e){}};
N.idx=()=>{if(N.E!==E||N.len!==E.length||!N.map){N.E=E;N.len=E.length;N.map=new Map();for(const e of E)if(e.id!==undefined)N.map.set(e.id,e)}return N.map};
const setE=(e,o)=>{for(const k in o){const v=o[k];if((k=='x'||k=='y')&&typeof e[k]=='number'&&Math.abs(v-e[k])<160)e[k]+=(v-e[k])*.6;else e[k]=v}};
N.init=o=>{N.tx=o.send;MM.host=o.host?1:0;MM.on=1;MM.ok=N.ok=0;N.seen=performance.now();N.full=1;
 tx({t:'hi',n:MM.n,sig:MMX.sigOf(MM.n),mods:MM.host?MM.mods:undefined})};
N.close=()=>{N.tx=null;MM.on=0;MM.ok=N.ok=0};
N.emit=(k,d)=>tx(Object.assign({t:'ev',k},d||{}));
function snap(){const me=H.me(),pr=H.peer(),full=(++N.n%75==1)||N.full,R=1600,e=[];N.full=0;
 for(const o of E){if(o.id===undefined||o===MM.boss)continue;
  if(o.id>=100000){e.push([o.id,prim(o)]);continue}                        // enemigos creados en juego (crías, proyectiles-enemigo)
  if(!full&&!o.dead){const a=me&&Math.abs(o.x-me.x)<R,b=pr&&Math.abs(o.x-pr.x)<R;if(!a&&!b)continue}
  e.push([o.id,pick(o,EK)])}
 const m={t:'w',e,g:MM.gt.map(g=>g.open?1:0),fz:MM.frz|0};if(MM.boss)m.b=prim(MM.boss);tx(m)}
function apply(m){const ix=N.idx();
 for(const[id,o]of m.e){let e=ix.get(id);if(!e){if(id>=100000){e=Object.assign({id},o);E.push(e);N.len=E.length;ix.set(id,e)}continue}setE(e,o)}
 if(m.b&&MM.boss)setE(MM.boss,m.b);
 if(m.g)m.g.forEach((v,i)=>{if(MM.gt[i])MM.gt[i].open=v});MM.frz=m.fz|0}
N.recv=raw=>{let m;try{m=typeof raw=='string'?JSON.parse(raw):raw}catch(e){return}if(!m)return;N.seen=performance.now();
 switch(m.t){
 case'hi':{
  if(!MM.host&&m.mods!==undefined&&JSON.stringify(m.mods)!==JSON.stringify(MM.mods)){MM.mods=m.mods;H.onSync&&H.onSync('rebuild')}
  if(m.sig!==MMX.sigOf(m.n)||m.n!==MM.n)H.onSync&&H.onSync('sig');
  const first=!N.ok;N.ok=MM.ok=1;if(first||!m.re)tx({t:'hi',re:1,n:MM.n,sig:MMX.sigOf(MM.n),mods:MM.host?MM.mods:undefined});N.full=1;break}
 case'p':{const pr=H.peer();if(pr)Object.assign(pr,m.s);break}
 case'w':if(!MM.host)apply(m);break;
 case'ev':{
  if(m.k=='coin'&&CO[m.i])CO[m.i].got=1;
  else if(m.k=='hit'&&MM.host&&H.hurtEnemy){const e=N.idx().get(m.id);if(e)H.hurtEnemy(e,m.d||1)}
  H.onEvent&&H.onEvent(m);break}
 }};
N.update=()=>{if(!MM.on||!N.tx)return;const now=performance.now();
 if(now-N.ts>50){N.ts=now;const me=H.me();if(me)tx({t:'p',s:pick(me,PK)})}
 if(MM.host&&N.ok&&now-N.tf>66){N.tf=now;snap()}
 if(now-N.tp>1000){N.tp=now;tx({t:'ping'})}
 if(N.ok&&now-N.seen>6000){N.ok=MM.ok=0;H.onLost&&H.onLost()}};
})();
