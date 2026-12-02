import * as THREE from 'three/webgpu';
import {craft} from './house-craft.js';
import {makeWovenMaterial} from './wardrobe-materials.js';

const tau=2*Math.PI;
const mix=THREE.MathUtils.lerp;
const ease=t=>t*t*(3-2*t);
const gather=.455;
const drop=5.48;

// A seamless linen tile with occasional thicker warp and weft yarns.
function linenMap(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d'),data=c.createImageData(256,256);
  let seed=67;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const warp=Array.from({length:256},()=>noise()-.5),weft=Array.from({length:256},()=>noise()-.5);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const slub=.64+.36*Math.sin(tau*(y/256+warp[x]));
    const n=246+7*warp[x]*slub+4*weft[y]+(noise()-.5)*2.5;
    data.data.set([n,n-1,n-1,255],4*(y*256+x));
  }
  c.putImageData(data,0,0);const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=8;return tex;
}

function fabricSurface(parent,name,cols,rows,point,material){
  const positions=[],uv=[],indices=[],shading=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,t=j/rows,p=point(u,t);
    positions.push(p[0],p[1],p[2]);uv.push(2*u,7*(1-t));
    const shade=p[3]??1;shading.push(shade,shade,shade);
    if(i<cols&&j<rows){const k=j*(cols+1)+i;indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(shading,3));
  g.setIndex(indices);g.computeVertexNormals();
  const o=new THREE.Mesh(g,material);o.name='Bedroom curtains | '+name;
  // A thin, two-sided fold self-shadows on its own back face in this room's
  // shadow map. Keep its cast silhouette and use the fold normals for shading.
  o.castShadow=!material.transparent;o.receiveShadow=false;parent.add(o);return o;
}

function panelWidth(t){
  const above=t<=gather,progress=above?t/gather:(t-gather)/(1-gather);
  const pull=above?ease(progress):1-ease(progress);
  return [mix(above?1.03:1.24,1.91,pull),mix(above?2.40:2.43,2.32,pull)+.036*Math.sin(Math.PI*progress)];
}

function linenPoint(side,u,t){
  const [inner,outer]=panelWidth(t),pinch=Math.exp(-((t-gather)**2)/.007);
  const fall=ease(Math.max(0,(t-gather)/(1-gather)));
  // Folds converge toward the wall hook, then fall into broad, weighted flutes.
  const fan=.30*Math.sin(Math.PI*t/gather)*Math.max(0,1-t/gather);
  const fold=tau*(3.35*u+.15*Math.sin(u*5.7+side*.3)+fan*(1-u)+
    .12*fall*Math.sin(5*u+side*.45)+.033*side*t);
  const ridge=Math.cos(fold);
  const fullness=mix(.136,.032,pinch)*(.33+.67*ease(Math.min(1,t/.10)));
  const hem=fall**3*(.050*Math.cos(fold)+.075*(1-u)**2);
  const lift=.23*Math.sin(Math.PI*Math.min(1,t/gather))*(1-u)**2;
  const x=side*(mix(inner,outer,u)+.027*side*Math.sin(Math.PI*t));
  const y=.074-drop*t+hem+lift+.012*ridge*(1-t);
  const overSill=ease(THREE.MathUtils.clamp((t-.52)/.18,0,1));
  const depth=.108+.164*ease(Math.min(1,t/.10))+.165*overSill;
  const z=depth+fullness*(ridge-.16*Math.cos(2*fold));
  return [x,y,z,.94+.06*ridge];
}

function voilePoint(side,u,t){
  const wave=tau*(4.9*u+.11*Math.sin(5*u)+.13*Math.sin(Math.PI*t)*(1-u));
  const inner=.69+.19*Math.sin(Math.PI*.85*t)+.055*t,outer=1.98+.08*t;
  return [side*mix(inner,outer,u),-.045-3.69*t+.036*Math.cos(wave)*t*t+.046*(1-u)*t,
    -.115+.140*ease(Math.min(1,t/.13))+(.024+.021*t)*Math.cos(wave),.96+.04*Math.cos(wave)];
}

export function fitBedroomCurtains(room){
  const originals=[];let pole;
  room.traverse(o=>{
    if(!o.isMesh)return;
    const name=o.userData.sourceName||o.name;
    if(name.startsWith('Curtain |'))originals.push(o);
    if(name.startsWith('Window | curtain rod'))pole=o;
  });
  if(!pole||!originals.length)return null;
  const root=new THREE.Group();root.name='Bedroom | linen and voile window curtains';
  const center=new THREE.Box3().setFromObject(pole).getCenter(new THREE.Vector3());
  root.position.copy(room.worldToLocal(center));root.rotation.y=-Math.PI/2;
  const {rod}=craft(root,'Bedroom curtains');
  const linen=makeWovenMaterial('Curtain | buttercream washed linen','#dfcfa5');
  linen.map=linenMap();linen.vertexColors=true;linen.side=THREE.DoubleSide;
  linen.sheen=.35;linen.sheenColor.set('#f1e7cb');linen.specularIntensity=.14;linen.normalScale.set(.26,.26);
  linen.shadowSide=THREE.FrontSide;
  const tie=linen.clone();tie.name='Curtain | matching narrow tie';tie.color.set('#cbb990');
  const voile=new THREE.MeshPhysicalMaterial({name:'Curtain | warm ivory voile',color:'#f7f1e7',map:linen.map,
    transparent:true,opacity:.49,depthWrite:false,side:THREE.DoubleSide,roughness:.99,specularIntensity:.10,
    sheen:.21,sheenColor:new THREE.Color('#fff6e7'),vertexColors:true});
  const selvedge=voile.clone();selvedge.name='Curtain | doubled voile hem';selvedge.opacity=.25;
  const rail=new THREE.MeshStandardMaterial({name:'Curtain | pale brushed rail',color:'#baac96',roughness:.73});
  rod(root,'inset voile rail',[-2.30,-.022,-.15],[2.30,-.022,-.15],.020,rail);
  for(const side of [-1,1]){
    rod(root,'timber pole bracket',[side*2.28,-.013,-.290],[side*2.28,-.013,-.007],.022,rail);
    const facing=u=>side===1?u:1-u;
    const sheer=(u,t)=>voilePoint(side,facing(u),t);
    const outer=(u,t)=>linenPoint(side,facing(u),t);
    fabricSurface(root,'ivory voile',72,32,sheer,voile);
    fabricSurface(root,'folded voile heading',72,8,(u,v)=>{
      const [x,y,z]=sheer(u,0);
      return [x,y+.061*Math.sin(Math.PI*v)-.017*v,mix(z,-.18,v)];
    },voile);
    const hem=fabricSurface(root,'folded voile hem',72,3,(u,v)=>{
      const [x,y,z]=sheer(u,1-.012*(1-v));return [x,y,z+.0014];
    },selvedge);hem.renderOrder=1;
    fabricSurface(root,'full length buttercream linen',80,64,outer,linen);
    // The integral heading folds over the wooden pole. Its rear edge drops
    // below the pole while its front continues directly into the main cloth.
    fabricSurface(root,'linen rod pocket',80,12,(u,v)=>{
      const [x,y,z]=outer(u,0);
      return [x,y+.014*Math.sin(Math.PI*v)-.19*ease(Math.max(0,(v-.58)/.42)),
        mix(z,-.063,v)];
    },linen);
    const [inner,outerEdge]=panelWidth(gather);
    const [cx,cy]=linenPoint(side,.5,gather);
    fabricSurface(root,'self fabric tie',48,6,(u,v)=>{
      const a=tau*u;
      const front=Math.sin(a);
      return [cx+(.5*(outerEdge-inner)+.018)*Math.cos(a),
        cy+.037*side*Math.cos(a)-.032*front+(.5-v)*(.052+.018*front),
        .272+(.062+.004*Math.sin(v*Math.PI))*front,.93+.07*Math.sin(v*Math.PI)];
    },tie);
    // A short loop returns to the wall hook behind the gathered panel.
    const hookX=side*(outerEdge+.063);
    rod(root,'tie hook',[hookX,cy+.052,-.246],[hookX,cy+.052,.125],.015,rail);
    fabricSurface(root,'return loop',20,4,(u,v)=>[
      mix(hookX,cx+side*.17,u),cy+.044+(.5-v)*.040-.024*Math.sin(Math.PI*u),mix(.125,.285,u)
    ],tie);
  }
  room.add(root);originals.forEach(o=>{o.visible=false;});
  let count=0;root.traverse(o=>{if(o.isMesh)count++;});
  return {root,meshDelta:count-originals.length};
}
