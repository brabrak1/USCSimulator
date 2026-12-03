// Trailer-only tower refinement, using USC's photograph as the visual reference:
// https://www.usc.edu/wp-content/uploads/2023/03/4_McCarthy-Honors-College_PW-540x0-c-default.jpg
// The original scene location and measured overall height are retained.
import {Color} from 'three';
import {Builder,rectangle,circle} from './kit.js';
import {banded,wall} from './kit-walls.js';
import {PALETTE} from './palette.js';
import {VILLAGE_TOWER} from './village-tower.js';

export function buildVillageTower({layers,index}) {
 const t=VILLAGE_TOWER,b=new Builder(layers,{x:t.x,z:t.z,angle:t.facing},index);
 const h=3.3,n=2.28,ledge=26.5,shoulder=32.15,spireBase=35.05,peak=t.top;
 const sides=r=>[[[-r,r],[r,r]],[[r,r],[r,-r]],[[r,-r],[-r,-r]],[[-r,-r],[-r,r]]];
 const palette=(name,hex)=>{PALETTE[name]??=new Color(hex);};
 palette('villageClockFace','#d8caa7');palette('villageClockRim','#827d66');palette('villageClockInk','#252b29');palette('villageSpire','#7a858c');palette('villageSpireSeam','#4c5961');
 // Brick clock stage and slim stone corners, rather than a broad blank stone box.
 for(const [from,to] of sides(h))banded(b,[[0,5,'stone'],[5,20.9,'brick'],[20.9,21.25,'castStone'],[21.25,ledge,'brick']],from,to,[
  {at:h,y:0,w:2.5,h:4.2,arch:'pointed',depth:.48,fill:'door',reveal:'castStone'},
  {at:h,y:8.2,w:2.8,h:7.1,arch:'pointed',depth:.34,frame:.21,frameLayer:'castStone',reveal:'castStone',bars:{across:3,up:2},barLayer:'castStone'},
  ...[-1.03,1.03].map(dx=>({at:h+dx,y:17.1,w:1.5,h:2.5,arch:'pointed',depth:.25,frame:.14,frameLayer:'castStone',reveal:'castStone',bars:{across:1,up:1},barLayer:'castStone'})),
 ]);
 for(const x of [-h,h])for(const z of [-h,h])b.box('castStone',x-.17,x+.17,4.8,ledge+.26,z-.17,z+.17);
 b.box('castStone',-h-.15,h+.15,20.9,21.25,-h-.15,h+.15);
 b.box('castStone',-h-.21,h+.21,ledge-.17,ledge+.13,-h-.21,h+.21);
 // Four correctly oriented clock faces, with hour markers, Roman quarters and hands.
 const cy=23.72;
 for(const [nx,nz]of [[0,1],[1,0],[0,-1],[-1,0]]){
  const p=(u,v,off)=>[nx*off+nz*u,cy+v,nz*off-nx*u];
  for(const [layer,radius,off]of [['castStone',1.15,h+.035],['villageClockRim',1.075,h+.065],['villageClockFace',.99,h+.087]]){
   const ring=circle(0,0,radius,64);for(let i=0;i<ring.length;i++)b.tri(layer,p(0,0,off),p(ring[i][0],ring[i][1],off),p(...ring[(i+1)%ring.length],off),[nx,0,nz]);
  }
  function line(x0,y0,x1,y1,width,off=h+.108,layer='villageClockInk'){
   const len=Math.hypot(x1-x0,y1-y0)||1,dx=-(y1-y0)/len*width/2,dy=(x1-x0)/len*width/2;
   b.quad(layer,p(x0-dx,y0-dy,off),p(x1-dx,y1-dy,off),p(x1+dx,y1+dy,off),p(x0+dx,y0+dy,off),[nx,0,nz]);
  }
  for(let i=0;i<60;i++){const a=i*Math.PI/30,r0=i%5===0?.79:.86,r1=.92;line(Math.sin(a)*r0,Math.cos(a)*r0,Math.sin(a)*r1,Math.cos(a)*r1,i%5===0?.045:.018);}
  for(const [label,a,width]of [['XII',0,.44],['III',Math.PI/2,.37],['VI',Math.PI,.31],['IX',Math.PI*1.5,.33]]){
   const u=Math.sin(a)*.66,v=Math.cos(a)*.66,from=p(u-width/2,v-.115,h+.09),to=p(u+width/2,v-.115,h+.09);
   b.sign(label,[from[0],from[2]],[to[0],to[2]],cy+v-.115,cy+v+.115,'#252b29',true);
  }
  const minute=Math.PI/2,hour=(6.25/12)*Math.PI*2;
  line(0,0,Math.sin(hour)*.53,Math.cos(hour)*.53,.072,h+.133);
  line(-Math.sin(minute)*.15,-Math.cos(minute)*.15,Math.sin(minute)*.79,Math.cos(minute)*.79,.046,h+.146);
  const ring=circle(0,0,.085,16);for(let i=0;i<ring.length;i++)b.tri('villageClockInk',p(0,0,h+.16),p(...ring[i],h+.16),p(...ring[(i+1)%ring.length],h+.16),[nx,0,nz]);
 }
 // Pierced stone coping and restrained corner finials.
 for(const [from,to]of sides(h+.04)){
  const length=h*2+.08;
  wall(b,'castStone',from,to,ledge+.13,ledge+.72,Array.from({length:7},(_,i)=>({at:(i+.5)*length/7,y:ledge+.25,w:.57,h:.38,arch:'pointed',depth:.16,fill:null,reveal:'castStone'})));
 }
 for(const x of [-h,h])for(const z of [-h,h]){
  b.box('castStone',x-.25,x+.25,ledge+.13,ledge+.88,z-.25,z+.25);
  b.pyramid('castStone',rectangle(x-.28,x+.28,z-.28,z+.28),ledge+.88,[x,ledge+1.7,z]);
 }
 b.flat('gravel',rectangle(-h,h,-h,h),ledge+.14);
 // Long paired lancets in the middle stage, with lighter corner shafts.
 for(const [from,to]of sides(n))banded(b,[[ledge+.15,shoulder-.1,'brick'],[shoulder-.1,shoulder+.13,'castStone']],from,to,
  [-.63,.63].map(dx=>({at:n+dx,y:ledge+.62,w:1.02,h:shoulder-ledge-1.0,arch:'pointed',depth:.3,fill:'shadow',reveal:'castStone',frame:.13,frameLayer:'castStone',bars:{across:1,up:0},barLayer:'castStone'})));
 for(const x of [-n,n])for(const z of [-n,n])b.box('castStone',x-.105,x+.105,ledge+.2,shoulder+.14,z-.105,z+.105);
 b.box('castStone',-n-.13,n+.13,shoulder-.09,shoulder+.14,-n-.13,n+.13);
 // Octagonal lantern, pointed stone crowns and a slender faceted slate spire.
 const lantern=circle(0,0,2.39,8,Math.PI/8);
 for(let i=0;i<8;i++){
  const a=lantern[i],c=lantern[(i+1)%8],length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  wall(b,'brick',a,c,shoulder+.13,spireBase,[{at:length/2,y:shoulder+.38,w:length*.66,h:spireBase-shoulder-.63,arch:'pointed',depth:.26,fill:'shadow',reveal:'castStone',frame:.12,frameLayer:'castStone'}]);
  const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,normal=[mx,0,mz];
  b.tri('castStone',[a[0],spireBase-.12,a[1]],[c[0],spireBase-.12,c[1]],[mx,spireBase+.62,mz],normal);
  const rr=Math.hypot(mx,mz),ox=mx/rr*.025,oz=mz/rr*.025;
  b.tri('brick',[a[0]*.76+mx*.24+ox,spireBase-.09,a[1]*.76+mz*.24+oz],[c[0]*.76+mx*.24+ox,spireBase-.09,c[1]*.76+mz*.24+oz],[mx+ox,spireBase+.34,mz+oz],normal);
 }
 b.pyramid('villageSpire',circle(0,0,2.37,8,Math.PI/8),spireBase,[0,peak-.3,0]);
 // Raised seams and narrow slate courses give the spire surface depth at trailer distance.
 const tip=peak-.3;
 for(let i=0;i<8;i++){
  const a=Math.PI/8+i*Math.PI/4,edge=[Math.cos(a),-Math.sin(a)],tan=[-edge[1],edge[0]],w=.022;
  b.quad('villageSpireSeam',[edge[0]*2.39+tan[0]*w,spireBase,edge[1]*2.39+tan[1]*w],[edge[0]*2.39-tan[0]*w,spireBase,edge[1]*2.39-tan[1]*w],[-tan[0]*.008,tip,-tan[1]*.008],[tan[0]*.008,tip,tan[1]*.008],[edge[0],.3,edge[1]]);
 }
 for(let y=spireBase+.65;y<tip-.6;y+=.7){const r0=2.37*(tip-(y-.012))/(tip-spireBase)+.012,r1=2.37*(tip-(y+.012))/(tip-spireBase)+.012;b.loft('villageSpireSeam',circle(0,0,r0,8,Math.PI/8).map(([x,z])=>[x,y-.012,z]),circle(0,0,r1,8,Math.PI/8).map(([x,z])=>[x,y+.012,z]));}
 b.cylinder('villageSpireSeam',0,0,.045,tip-.05,peak,{sides:8,r1:.012});
 return {height:peak,collision:[rectangle(-h,h,-h,h).map(([x,z])=>b.toScene(x,z))]};
}
