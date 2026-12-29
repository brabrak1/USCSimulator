import * as THREE from 'three';
import {createCharacter} from './character/character.js';
import {S,N,STEPS,CROSS_AISLE,point,fieldPoint,outward,backRadius} from './landmarks/coliseum-geometry.js';
import {rowR,rowY,isAisle,zoneOf,stepOverTunnel} from './landmarks/coliseum-access.js';

// Stadium crowd asset from the trailer. Anonymous seated figures in the stands;
// helmeted, animated players running warmup lanes on the field below.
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
     if(rand()<.035)continue;
     const slice=k+.07+.86*(a+.5)/across,rr=rowR(slice,row)+(rowR(slice,row+1)-rowR(slice,row))*share;
     // Beside the peristyle the outer wall stands just inside the top rows: nobody sits past it
     if(zoneOf(k)==='wall'&&rr>backRadius(slice)-.45)continue;
     const [x,z]=point(slice,rr),height=rowY(slice,row+1);
     seats.push({x,z,y:height,angle:Math.atan2(S.center[0]-x,S.center[1]-z),scale:.88+rand()*.21,shade:rand(),skin:rand(),phase:rand()*Math.PI*2});
    }
   }
  }
 }
 const total=seats.length,object=new THREE.Object3D(),color=new THREE.Color();
 const shirtColors=['#8f182a','#a51b2c','#b12333','#c6a248','#e0bf65','#e5dfd4','#383a3c'];
 const skinColors=['#c88d66','#e4b48c','#835539','#ac7654','#64442e'];
 const components=[{g:new THREE.BoxGeometry(.43,.49,.28),y:.72,material:new THREE.MeshStandardMaterial({roughness:1})},{g:new THREE.SphereGeometry(.118,6,4),y:1.09,material:new THREE.MeshStandardMaterial({roughness:1})},{g:new THREE.BoxGeometry(.34,.22,.37),y:.39,material:new THREE.MeshStandardMaterial({roughness:1})}];
 for(let c=0;c<components.length;c++){
  const def=components[c],mesh=new THREE.InstancedMesh(def.g,def.material,total);mesh.name=['Spectators — jerseys','Spectators — heads','Spectators — seated legs'][c];
  for(let i=0;i<total;i++){const s=seats[i];object.position.set(s.x,s.y+def.y*s.scale,s.z);object.rotation.set(0,s.angle,0);object.scale.setScalar(s.scale);object.updateMatrix();mesh.setMatrixAt(i,object.matrix);
   const palette=c===1?skinColors:shirtColors;const value=c===1?s.skin:s.shade;let idx=c===1?Math.floor(value*palette.length):value<.60?Math.floor(value/.60*3):3+Math.min(3,Math.floor((value-.6)/.4*4));mesh.setColorAt(i,color.set(palette[idx]));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);lighting.addShadows(mesh,{cast:false});
 }
 const wavers=seats.filter((_,i)=>i%59===0).slice(0,1400);const arms=new THREE.InstancedMesh(new THREE.CylinderGeometry(.04,.045,.43,5),new THREE.MeshStandardMaterial({color:'#b98a68',roughness:1}),wavers.length);group.add(arms);lighting.addShadows(arms,{cast:false});arms.frustumCulled=false;
 const helmetMats=[new THREE.MeshStandardMaterial({color:'#991b2e',roughness:.38}),new THREE.MeshStandardMaterial({color:'#eee8da',roughness:.45})],metal=new THREE.MeshStandardMaterial({color:'#a8a69b',roughness:.4,metalness:.45});
 function bar(a,b,r=.011){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,av.distanceTo(bv),6),metal);m.position.copy(av).add(bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());return m;}
 const athletes=[];
 for(let i=0;i<22;i++){
  const team=i<11?0:1,j=i%11,player=createCharacter({topShape:'tee',top:team?'#ece6d7':'#991b2e',lettering:team?'#991b2e':'#f1bf48',bottomShape:'joggers',pants:'#d6aa41',backpack:null,hairstyle:'buzz',scale:1.08,build:1.14,shoulders:1.15,shoes:'#e6e3db',skin:skinColors[i%skinColors.length]},{merged:true});
  player.group.name=`Football warmup player ${i+1}`;player.setWalkSpeed(2.5);
  const head=player.group.getObjectByName('head');const shell=new THREE.Mesh(new THREE.SphereGeometry(.148,12,8,0,Math.PI*2,0,Math.PI*.78),helmetMats[team]);shell.position.y=.145;shell.scale.set(1,1.06,1.06);head.add(shell);
  for(const y of [.045,.10])head.add(bar([-.12,y,.16],[.12,y,.16]));for(const x of [-.10,.10])head.add(bar([x,.035,.16],[x,.12,.145]));
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(.023,.009,.22),new THREE.MeshStandardMaterial({color:'#e5b94c',roughness:.5}));stripe.position.set(0,.294,0);head.add(stripe);
  group.add(player.group);lighting.addShadows(player.group,{cast:true});athletes.push({player,team,j,phase:j*.6,previous:null});
 }
 const ballMat=new THREE.MeshStandardMaterial({color:'#70402b',roughness:.9});for(const u of [-7,0,7]){const ball=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),ballMat);ball.scale.set(.65,.65,1.5);const [x,z]=fieldPoint(u,1);ball.position.set(x,S.field+.10,z);group.add(ball);}
 let prior=0;
 function update(t,visible){group.visible=visible;if(!visible)return;
  const dt=Math.abs(t-prior)>.2?1/30:Math.max(0,t-prior);prior=t;
  for(let i=0;i<wavers.length;i++){const s=wavers[i];object.position.set(s.x+.21*Math.cos(s.angle),s.y+1.22,s.z-.21*Math.sin(s.angle));object.rotation.set(Math.sin(t*1.4+s.phase)*.35,s.angle,Math.sin(t*1.1+s.phase)*.55);object.scale.setScalar(s.scale);object.updateMatrix();arms.setMatrixAt(i,object.matrix);}arms.instanceMatrix.needsUpdate=true;
  for(const a of athletes){const local=t,run=a.j<7,phase=local*.33+a.phase,baseU=(a.team?-1:1)*(run?25:11+(a.j-7)*3),u=baseU+(run?Math.sin(phase)*7:0),v=run?-18+a.j*6:(a.team?-24:24),[x,z]=fieldPoint(u,v),[x2,z2]=fieldPoint(u+(Math.cos(phase)>=0?1:-1),v);
   a.player.group.position.set(x,S.field+.025,z);if(run)a.player.group.rotation.y=Math.atan2(x2-x,z2-z);else a.player.group.rotation.y=Math.atan2(S.center[0]-x,S.center[1]-z);
   const speed=run?Math.abs(Math.cos(phase))*.33*7:0;a.player.update(dt,{moved:speed*dt,grounded:true,vy:0});
  }
 }
 return {update,spectators:total,footballPlayers:athletes.length,group};
}
