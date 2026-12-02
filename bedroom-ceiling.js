import * as THREE from 'three/webgpu';
import {craft} from './house-craft.js';
import {woodTexture} from './storybook-desk.js?revision=family-print-1';

const tau=2*Math.PI;

// A continuous mitred profile follows the four *inside* wall faces.
function corniceGeometry(x0,x1,z0,z1){
  const profile=[[0,.149],[.025,.149],[.041,.144],[.049,.131],[.050,.120],
    [.055,.111],[.074,.103],[.095,.099],[.111,.090],[.120,.074],
    [.124,.058],[.130,.051],[.148,.050],[.155,.045],[.160,.037],[.160,0]];
  const corners=(d)=>[[x0+d,z0+d],[x1-d,z0+d],[x1-d,z1-d],[x0+d,z1-d]];
  const points=[],uv=[],indices=[];
  for(let side=0;side<4;side++){
    const start=points.length/3;
    for(let j=0;j<profile.length;j++){
      const [inset,drop]=profile[j],corner=corners(inset);
      const [ax,az]=corner[side],[bx,bz]=corner[(side+1)%4];
      points.push(ax,-drop,az,bx,-drop,bz);
      uv.push(0,j/45,Math.hypot(bx-ax,bz-az)/3,j/45);
      if(j+1<profile.length){const k=start+j*2;indices.push(k,k+1,k+2,k+2,k+1,k+3);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  geometry.computeVertexNormals();return geometry;
}

function plasterMaterial(width,depth){
  const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(size,size);
  let seed=3181;const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x*tau/size,v=y*tau/size;
    const n=235+2.1*Math.sin(u*2+Math.cos(v*2))+.95*Math.cos(v*3+Math.sin(u*3))+(random()-.5)*7;
    data.data.set([n,n,n,255],4*(y*size+x));
  }
  ctx.putImageData(data,0,0);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(width/2.4,depth/2.4);map.anisotropy=8;
  return new THREE.MeshStandardMaterial({name:'Ceiling | matte oatmeal limewash',color:'#f6eedf',map,
    emissive:'#eee5d4',emissiveIntensity:.22,bumpMap:map,bumpScale:.005,roughness:1});
}

// Draw the silhouette in plan so the same outline defines the timber and shade.
function cloudOutline(){
  const path=new THREE.Shape();
  path.moveTo(-.87,-.55);
  path.bezierCurveTo(-1.21,-.56,-1.43,-.32,-1.40,-.03);
  path.bezierCurveTo(-1.38,.22,-1.17,.38,-.92,.36);
  path.bezierCurveTo(-.87,.59,-.67,.71,-.47,.66);
  path.bezierCurveTo(-.36,.63,-.32,.59,-.27,.56);
  path.bezierCurveTo(-.17,.90,.16,1.02,.43,.89);
  path.bezierCurveTo(.61,.81,.72,.64,.74,.46);
  path.bezierCurveTo(1.00,.56,1.24,.41,1.28,.17);
  path.bezierCurveTo(1.49,.09,1.51,-.20,1.37,-.37);
  path.bezierCurveTo(1.26,-.52,1.07,-.57,.85,-.53);
  path.bezierCurveTo(.64,-.69,.26,-.70,.04,-.63);
  path.bezierCurveTo(-.25,-.73,-.64,-.70,-.87,-.55);
  return path.getSpacedPoints(224);
}

// A continuous U coordinate follows the bent strip. The shade instead uses
// planar UVs so its paper fibres continue across the domed face.
function cloudSurface(outline,profile,timber=false){
  const positions=[],uv=[],lightUv=[],indices=[],colors=[],stride=outline.length;
  for(const [row,[scale,drop]] of profile.entries()){
    for(const [i,p] of outline.entries()){
      const x=p.x*scale,z=p.y*scale;
      const arch=timber?0:.095*(1-scale*scale)*Math.exp(-((x-.25)**2/.47+(z-.22)**2/.42));
      positions.push(x,-drop-arch,z);
      if(timber)uv.push(i/(stride-1)*2.4,drop*1.10);
      else{
        uv.push(x/2.95+.5,z/2.55+.48);
        lightUv.push(scale,.5);
        const tone=1-.35*scale**6-.035*Math.max(0,-z);
        colors.push(tone,tone*(1-.06*scale**3),tone*(1-.13*scale**3));
      }
      if(row<profile.length-1&&i<stride-1){
        const k=row*stride+i;
        indices.push(k,k+stride,k+1,k+1,k+stride,k+stride+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(!timber){
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setAttribute('uv1',new THREE.Float32BufferAttribute(lightUv,2));
  }
  g.setIndex(indices);g.computeVertexNormals();
  const normals=g.attributes.normal,n=new THREE.Vector3(),end=new THREE.Vector3();
  for(let row=0;row<profile.length;row++){
    const first=row*stride,last=first+stride-1;
    n.fromBufferAttribute(normals,first).add(end.fromBufferAttribute(normals,last)).normalize();
    normals.setXYZ(first,n.x,n.y,n.z);normals.setXYZ(last,n.x,n.y,n.z);
  }
  return g;
}

function diffuserPaper(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d');ctx.fillStyle='#f9f4e9';ctx.fillRect(0,0,512,512);
  let seed=18264;
  const unit=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  ctx.lineCap='round';
  for(let i=0;i<16000;i++){
    const x=unit()*512,y=unit()*512,a=unit()*tau,len=1+unit()**2*6;
    const dx=Math.cos(a)*len,dy=Math.sin(a)*len;
    ctx.lineWidth=.26+unit()*.48;ctx.strokeStyle=i%3?'rgba(141,111,75,.09)':'rgba(255,255,253,.59)';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.44+dy*.16,y+dy*.44-dx*.16,x+dx,y+dy);ctx.stroke();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
}

function addCloudLamp(lamp,wood){
  const {mesh,lathe,tube,group,panel}=craft(lamp,'Cloud light');
  const outline=cloudOutline();
  lathe(lamp,'recessed mount',[[.01,-.122],[.62,-.122],[.66,-.105],[.65,-.012],[.01,-.012]],[0,0,0],wood);
  const binding=wood.clone();binding.name='Lamp | honey hinoki binding';
  binding.color.set('#f1d6af');binding.roughness=.61;
  mesh(lamp,'bentwood rim',cloudSurface(outline,[[.001,.079],[.93,.079],[.977,.082],
    [.994,.094],[1,.110],[1,.220],[.994,.233],[.978,.244],[.954,.246]],true),binding);
  const paper=diffuserPaper();
  // Transmission falls off at the bentwood rebate. The second UV set follows
  // the cloud contour so the falloff also wraps around each individual lobe.
  const c=document.createElement('canvas');c.width=256;c.height=2;
  const ctx=c.getContext('2d'),gradient=ctx.createLinearGradient(0,0,256,0);
  for(const [offset,color] of [[0,'#fffbec'],[.60,'#fff4dd'],[.82,'#f4deb9'],[.93,'#d0a77c'],[1,'#98785d']]){
    gradient.addColorStop(offset,color);
  }
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,2);
  const diffusion=new THREE.CanvasTexture(c);diffusion.channel=1;diffusion.colorSpace=THREE.SRGBColorSpace;
  const shade=new THREE.MeshPhysicalMaterial({name:'Lamp | cream fibre diffuser',color:'#fff6e7',map:paper,
    emissiveMap:diffusion,emissive:'#ffebce',vertexColors:true,bumpMap:paper,bumpScale:.003,
    roughness:.82,specularIntensity:.22,sheen:.15,sheenRoughness:.87,sheenColor:'#fff6de'});
  mesh(lamp,'rounded paper diffuser',cloudSurface(outline,[[.964,.235],[.966,.251],[.955,.278],
    [.927,.324],[.865,.374],[.76,.409],[.60,.436],[.42,.449],[.22,.457],[0,.459]]),shade);

  // Seat the cord outlet in the underside of the timber rebate on the right lobe.
  const hanger=group('star hanger',[1.37*.982,-.243,-.37*.982],.20,lamp);
  const socket=new THREE.MeshStandardMaterial({name:'Lamp | satin cord outlet',color:'#d9c5a2',metalness:.26,roughness:.56});
  lathe(hanger,'recessed cord outlet',[[.013,.009],[.013,-.009],[.016,-.013],[.021,-.013],
    [.025,-.009],[.026,-.004],[.023,.007]],[0,0,0],socket);
  const charm=new THREE.MeshPhysicalMaterial({name:'Lamp | pale honey milk paint',color:'#ffebb0',
    roughness:.67,roughnessMap:wood.map,bumpMap:wood.map,bumpScale:.0012,specularIntensity:.22});
  const star=new THREE.Shape(),points=[];
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.095:.164;
    points.push(new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r));
  }
  points.forEach((p,i)=>{
    const start=p.clone().lerp(points[(i+9)%10],.23),end=p.clone().lerp(points[(i+1)%10],.23);
    if(i===0)star.moveTo(start.x,start.y);else star.lineTo(start.x,start.y);
    star.quadraticCurveTo(p.x,p.y,end.x,end.y);
  });
  star.closePath();
  const starY=-.57,holeY=.087,holeRadius=.024,depth=.039;
  const bore=new THREE.Path();
  bore.absarc(0,holeY,holeRadius,0,tau,true);star.holes.push(bore);
  panel(hanger,'little hinoki star',star,[0,starY,-depth/2],depth,charm,.006);

  // Both ends enter the same outlet. The bight wraps over the upper inside
  // edge of the drilled hole, clearing the bevel on either face of the star.
  const cord=new THREE.MeshStandardMaterial({name:'Lamp | unbleached cotton cord',color:'#d6c7a6',roughness:.97});
  const bearing=starY+holeY+holeRadius-.010;
  const front=[[0,.001,.006],[0,-.22,.014],[0,-.397,.028],[0,bearing+.024,.034],
    [0,bearing+.007,.032],[0,bearing,.022],[0,bearing,.010]];
  const back=front.map(([x,y,z])=>[x,y,-z]).reverse();
  tube(hanger,'cotton loop through star',front.concat(back),.0057,cord);
  return shade;
}

function makeGlow(){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
  const gradient=ctx.createRadialGradient(64,64,4,64,64,64);
  gradient.addColorStop(0,'rgba(255,220,166,.74)');gradient.addColorStop(.36,'rgba(255,227,190,.43)');
  gradient.addColorStop(1,'rgba(255,237,211,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map,transparent:true,opacity:.50,depthWrite:false,blending:THREE.AdditiveBlending});
}

export function addBedroomCeiling(scene,walls){
  const wall=i=>new THREE.Box3().setFromObject(walls.find(w=>w.name.startsWith('Wall 0'+i)).mesh);
  const left=wall(2),right=wall(4),back=wall(1),front=wall(3);
  const x0=left.max.x,x1=right.min.x,z0=back.max.z,z1=front.min.z;
  const y=Math.min(left.max.y,right.max.y,back.max.y,front.max.y)-.020;
  const width=x1-x0,depth=z1-z0;
  const canopy=new THREE.Group();canopy.name='Bedroom | oatmeal ceiling and cloud lamp';canopy.position.y=y;scene.add(canopy);
  const {mesh,lathe,oval,box,tube,group}=craft(canopy,'Bedroom ceiling');
  const map=woodTexture(),ctx=map.image.getContext('2d');
  ctx.fillStyle='rgba(245,229,201,.55)';ctx.fillRect(0,0,map.image.width,map.image.height);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.needsUpdate=true;
  const wood=new THREE.MeshPhysicalMaterial({name:'Ceiling | pale oiled hinoki',map,roughness:.71,specularIntensity:.25,clearcoat:.08});
  const plaster=mesh(canopy,'cream plaster field',new THREE.PlaneGeometry(width+.09,depth+.09),plasterMaterial(width,depth));
  plaster.position.set((x0+x1)/2,0,(z0+z1)/2);plaster.rotation.x=Math.PI/2;
  mesh(canopy,'mitred timber cove',corniceGeometry(x0,x1,z0,z1),wood);

  const lamp=group('cloud ceiling lamp',[-5.08,0,3.72],-.82);
  const wash=mesh(lamp,'warm reflected pool',new THREE.PlaneGeometry(4.65,4.65),makeGlow());
  wash.rotation.x=Math.PI/2;wash.position.y=-.003;
  const shade=addCloudLamp(lamp,wood);
  canopy.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
  // The ceiling is open to the daylight rig for the existing dollhouse cutaway.
  // Interior light remains independent of the overview's hidden ceiling mesh.
  const light=new THREE.SpotLight('#ffe9ca',48,11.5,.91,.72,2);
  light.name='Bedroom | cloud downlight';light.position.set(lamp.position.x,y-.59,lamp.position.z);
  light.target.position.set(lamp.position.x,.1,lamp.position.z);scene.add(light,light.target);

  const plate=new THREE.Group();plate.name='Bedroom | carrot light switch';plate.rotation.y=Math.PI;
  plate.position.set(-2.08,1.67,z1-.005);scene.add(plate);
  const ceramic=(name,color)=>new THREE.MeshPhysicalMaterial({name,color,roughness:.36,clearcoat:.22,clearcoatRoughness:.42});
  const glaze=ceramic('Switch | warm ivory porcelain','#ece2cd'),pink=ceramic('Switch | petal pink glaze','#df9d9e');
  const sage=ceramic('Switch | sage glaze','#8e9c77'),score=ceramic('Switch | rose incisions','#c28285');
  box(plate,'hinoki switch surround',[.327,.454,.054],[0,0,.027],wood,.035);
  box(plate,'cream porcelain plate',[.294,.421,.032],[0,0,.065],glaze,.036);
  const button=group('pink ceramic carrot',[0,-.012,.082],0,plate);
  button.rotation.z=-.16;
  const body=lathe(button,'plump tapered root',[[.001,-.135],[.014,-.128],[.038,-.096],[.060,-.050],
    [.077,.001],[.078,.033],[.071,.055],[.055,.071],[.031,.079],[.001,.078]],[0,0,0],pink);
  body.scale.z=.53;
  for(const [i,angle] of [-.71,-.08,.63].entries()){
    const leaf=oval(button,'sage leaf',[-Math.sin(angle)*.026,.097+(i===1?.008:0),.016],[.018,i===1?.047:.038,.012],sage);
    leaf.rotation.z=angle;
  }
  for(const [x,dy,dz,w] of [[-.024,.027,.039,.020],[.021,-.023,.036,.016],[-.013,-.070,.026,.014]]){
    tube(button,'incised carrot groove',[[x-w*.5,dy,dz],[x,dy-.002,dz+.001],[x+w*.5,dy+.001,dz]],.0014,score);
  }
  const pickTargets=[];
  plate.traverse(o=>{if(o.isMesh){o.userData.houseAction='bedroomLight';pickTargets.push(o);}});
  let on=true;
  function apply(){
    light.intensity=on?48:0;shade.emissiveIntensity=on?.62:0;
    wash.visible=on;button.rotation.x=on?-.065:.065;
  }
  apply();
  return {canopy,plate,light,pickTargets,get on(){return on;},toggle(){on=!on;apply();},
    updateView(plan,eyeY){canopy.visible=!plan&&eyeY<y-.01;}};
}
