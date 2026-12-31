import * as THREE from 'three';
import {createCharacter} from './character/character.js';
import {bodyMaterial,partShape,inkedMesh} from './character/parts.js';
import {footballPieces} from './character/recipes-football.js';
import {CATALOG} from './character/catalog.js';
import {createFans,DOING,OUTFIT_COUNT,BLOCKS} from './coliseum-fans.js';
import {S,N,STEPS,CROSS_AISLE,point,fieldPoint,backRadius} from './landmarks/coliseum-geometry.js';
import {rowR,rowY,isAisle,zoneOf,stepOverTunnel} from './landmarks/coliseum-access.js';

// Game day at the Coliseum: fans in the stands (coliseum-fans.js draws them; who sits where, in what,
// and what they are doing is decided here), and two squads in uniform warming up on the field.
export function createColiseumCrowdModel(scene,lighting) {
 const group=new THREE.Group();group.name='Coliseum spectators and warmups';scene.add(group);
 let seed=87231;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const seats=[];
 for(let k=0;k<N;k++){
  if(isAisle(k))continue;
  for(let row=1;row<STEPS;row++){
   if(row+1===CROSS_AISLE||stepOverTunnel(k,row,-1)==='trench')continue;
   const mid=k+.5,y=rowY(mid,row+1);if(zoneOf(k)==='tower'&&y>9.5)continue;
   const lo=rowR(mid,row),hi=rowR(mid,row+1),depth=hi-lo;if(depth<.42)continue;
   const radial=Math.min(4,Math.max(1,Math.floor(depth/.8)));
   for(let d=0;d<radial;d++){
    const share=(d+.5)/radial,r=lo+depth*share,arc=2*Math.PI*r/N,across=Math.max(1,Math.floor(arc/.61));
    for(let a=0;a<across;a++){
     const empty=rand()<.035;
     const slice=k+.07+.86*(a+.5)/across,rr=rowR(slice,row)+(rowR(slice,row+1)-rowR(slice,row))*share;
     // Beside the peristyle the outer wall stands just inside the top rows: nobody sits past it
     if(zoneOf(k)==='wall'&&rr>backRadius(slice)-.45)continue;
     const [x,z]=point(slice,rr),height=rowY(slice,row+1);
     seats.push({x,z,y:height,angle:Math.atan2(S.center[0]-x,S.center[1]-z),scale:.93+rand()*.14,own:rand(),empty,block:Math.floor(k/N*BLOCKS)});
    }
   }
  }
 }
 // What everyone wears: mostly cardinal and gold, each color with the one its lettering and cap come in
 const CARDINAL='#990000',GOLD='#FFCC00',WHITE='#F2F0EA';
 const shirts=[[.40,CARDINAL,GOLD],[.56,'#A81226',WHITE],[.63,'#7E0A18',GOLD],[.77,GOLD,CARDINAL],[.89,WHITE,CARDINAL],[.93,'#A7AAB0',CARDINAL],[1,'#232326',GOLD]];
 const pants=['#2F4A7C','#2F4A7C','#5F82AD','#23262E','#C2A878','#8B8E95'];
 const pick=(list)=>{let at=rand()*list.reduce((n,e)=>n+e.weight,0);return (list.find((e)=>(at-=e.weight)<0)??list[0]).color;};
 const roots=new Map(),root=(hex)=>{if(!roots.has(hex)){const c=new THREE.Color(hex);roots.set(hex,[c.r,c.g,c.b].map((v)=>Math.round(Math.sqrt(v)*255)));}return roots.get(hex);};
 for(const s of seats){
  const r=rand(),[,top,second]=shirts.find(([upTo])=>r<=upTo),d=rand();
  s.tint=new Uint8Array([pick(CATALOG.skin),pick(CATALOG.hairColor),top,pants[Math.floor(rand()*pants.length)],second].flatMap(root));
  s.outfit=Math.floor(rand()*OUTFIT_COUNT);
  s.doing=s.empty?DOING.empty:d<.56?DOING.sitting:d<.76?DOING.clapping:d<.95?DOING.cheering:DOING.standing;
 }
 const fans=createFans({group,people:seats,prepare:(mesh)=>lighting.addShadows(mesh,{cast:false})});

 // Two squads in uniform: cardinal jerseys at one end, white at the other
 const numbers=['7','55','20','3','43','9','81','12','25','31','5'],athletes=[];
 for(let i=0;i<22;i++){
  const white=i>=11,j=i%11,big=j===1||j===4||j===6;
  const player=createCharacter({topShape:'football-jersey',top:white?WHITE:CARDINAL,topSecond:white?CARDINAL:GOLD,number:numbers[white?10-j:j],lettering:null,bottomShape:'football-pants',pants:'#E3B23A',shoeShape:'cleats',shoes:'#F1EEE8',soles:'#2a2422',shoeAccent:CARDINAL,backpack:null,hairstyle:'buzz',hair:CATALOG.hairColor[i%4].color,headwear:'football-helmet',headwearColor:CARDINAL,skin:CATALOG.skin[(i*3+1)%CATALOG.skin.length].color,scale:big?1.1:1.04+.01*(i%4),build:big?1.2:1.08,shoulders:1.08},{merged:true});
  player.group.name=`Football warmup player ${i+1}`;player.setWalkSpeed(2.5);
  group.add(player.group);lighting.addShadows(player.group,{cast:true});player.merged.setShadow('simple');
  athletes.push({player,team:white?1:0,j,phase:j*.6});
 }
 for(const u of [-7,0,7]){const [x,z]=fieldPoint(u,1),ball=inkedMesh(new THREE.Mesh(partShape('football',footballPieces),bodyMaterial()));ball.name='football';ball.position.set(x,S.field+.11,z);ball.rotation.y=u;group.add(ball);lighting.addShadows(ball);}

 let prior=0;
 // t: seconds of play; viewpoint: where the camera is
 function update(t,visible,viewpoint){group.visible=visible;if(!visible)return;
  const dt=Math.abs(t-prior)>.2?1/30:Math.max(0,t-prior);prior=t;
  fans.update(t,viewpoint);
  for(const a of athletes){const local=t,run=a.j<7,phase=local*.33+a.phase,baseU=(a.team?-1:1)*(run?25:11+(a.j-7)*3),u=baseU+(run?Math.sin(phase)*7:0),v=run?-18+a.j*6:(a.team?-24:24),[x,z]=fieldPoint(u,v),[x2,z2]=fieldPoint(u+(Math.cos(phase)>=0?1:-1),v);
   a.player.group.position.set(x,S.field+.025,z);if(run)a.player.group.rotation.y=Math.atan2(x2-x,z2-z);else a.player.group.rotation.y=Math.atan2(S.center[0]-x,S.center[1]-z);
   const speed=run?Math.abs(Math.cos(phase))*.33*7:0;a.player.update(dt,{moved:speed*dt,grounded:true,vy:0});
   // Outline and a full shadow only near enough to see them
   const away=Math.hypot(x-viewpoint.x,z-viewpoint.z);a.player.merged.showInk(away<60);a.player.merged.setShadow(away<18?'full':away<120?'simple':'none');
  }
 }
 group.userData.update=update; // for checks: lets a still picture run the crowd
 return {update,spectators:seats.filter((s)=>!s.empty).length,footballPlayers:athletes.length,fans,group};
}
