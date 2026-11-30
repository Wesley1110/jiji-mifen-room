import * as THREE from 'three/webgpu';
import {craft} from './house-craft.js';

const volumes=[
  {number:'一',topic:'整地播種',accent:'#895f55'},
  {number:'二',topic:'疏苗除草',accent:'#5f7158'},
  {number:'三',topic:'澆水養護',accent:'#617673'},
  {number:'四',topic:'採收保存',accent:'#896c59'}
];
const paperColor='#f4e7cd';
const titleFont='"KaiTi", "DFKai-SB", "Kaiti TC", "Noto Serif TC", "PMingLiU", serif';

function printCover(volume){
  const canvas=document.createElement('canvas');
  canvas.width=576;canvas.height=768;
  const c=canvas.getContext('2d');c.scale(1.5,1.5);
  c.fillStyle=paperColor;c.fillRect(0,0,384,512);
  let seed=321;
  for(let i=0;i<12000;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    c.fillStyle=i%2?'#684b3011':'#fffae855';
    c.fillRect(seed%384,(seed>>>10)%512,1+(seed%3),1);
  }
  c.lineWidth=1.7;c.strokeStyle=volume.accent;c.strokeRect(14,15,356,482);
  c.lineWidth=.8;c.strokeRect(19,20,346,472);
  c.textAlign='center';c.fillStyle=volume.accent;c.font='27px '+titleFont;
  c.fillText('第'+volume.number+'冊・'+volume.topic,192,63);
  c.lineWidth=.9;c.beginPath();c.moveTo(67,83);c.lineTo(317,83);c.stroke();

  // The original seed packet's central pink root and three sage leaves.
  c.save();c.translate(193,236);c.rotate(.19);
  for(const [x,angle,length,width] of [[-6,-.67,79,15],[0,-.05,106,17],[6,.66,84,16]]){
    c.save();c.translate(x,-22);c.rotate(angle);c.fillStyle='#81906a';
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-width,-length*.37,-width,-length*.77,0,-length);
    c.bezierCurveTo(width,-length*.74,width,-length*.28,0,0);c.fill();
    c.strokeStyle='#62714f';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.lineTo(0,-length*.84);c.stroke();c.restore();
  }
  c.fillStyle='#d7979c';c.strokeStyle='#ac7379';c.lineWidth=2.3;c.lineCap='round';
  c.beginPath();c.moveTo(0,-31);c.bezierCurveTo(58,-38,61,-3,44,40);
  c.bezierCurveTo(34,75,11,110,0,113);c.bezierCurveTo(-16,112,-44,62,-51,28);
  c.bezierCurveTo(-62,-15,-49,-36,0,-31);c.fill();c.stroke();
  for(const [x,y,w] of [[-42,-2,22],[19,18,24],[-35,43,17],[5,72,16]]){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+w*.5,y+5,x+w,y+2);c.stroke();
  }
  c.restore();
  c.fillStyle=volume.accent;c.font='35px '+titleFont;c.fillText('粉紅蘿蔔栽種手冊',192,409);
  c.font='italic 21px Georgia, serif';c.fillText('Garden notes',192,446);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({name:'奶油紙封面・'+volume.topic,map,roughness:.97,side:THREE.DoubleSide});
}

function foldedCover(w,h,thickness){
  const r=thickness/2,foldX=-w/2+r;
  const points=[],uv=[],indices=[];
  function strip(x,z,u){
    points.push(x,-h/2,z,x,h/2,z);uv.push(u,0,u,1);
    const k=points.length/3-4;
    if(k>=0)indices.push(k,k+2,k+1,k+2,k+3,k+1);
  }
  strip(w/2,-r,1);
  for(let i=0;i<=12;i++){
    const a=Math.PI*i/12;strip(foldX-r*Math.sin(a),-r*Math.cos(a),0);
  }
  const frontStart=indices.length;
  strip(w/2,r,1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  g.addGroup(0,frontStart,0);g.addGroup(frontStart,indices.length-frontStart,1);
  return g;
}

export function addGardenHandbooks(interior,m){
  const {group,box,mesh}=craft(interior,'Foyer library');
  const rack=group('粉紅蘿蔔栽種手冊',[.573,.821,.008],-.035);
  const base=.032,step=.120;
  box(rack,'木格底板',[.97,base,.47],[0,base/2,0],m.horizontal,.011);
  box(rack,'後排墊高木座',[.919,step,.208],[0,base+step/2,-.126],m.pale,.009);
  for(const side of [-1,1]){
    box(rack,'圓角側條',[.028,.15,.47],[side*.471,.085,0],m.horizontal,.011);
  }
  box(rack,'前緣木條',[.933,.069,.027],[0,.056,.218],m.horizontal,.009);
  box(rack,'後擋板',[.932,.267,.027],[0,.156,-.221],m.wood,.01);
  box(rack,'小冊分隔條',[.018,.10,.413],[0,.078,0],m.pale,.007);

  const w=.373,h=.445,d=.032;
  const wrap=foldedCover(w,h,d);
  const stock=m.material('折疊封皮原紙',paperColor,.97);stock.side=THREE.DoubleSide;
  volumes.forEach((volume,i)=>{
    const back=i>=2,side=i%2?1:-1;
    const book=group('第'+volume.number+'冊・'+volume.topic,
      [side*(back?.226:.217),base+(back?step:0),back?-.119:.111],0,rack);
    const tilt=group('小冊裝訂',[0,0,0],0,book);
    tilt.rotation.order='YXZ';tilt.rotation.set(back?-.12:-.10,side*(back?.038:.060),side*(back?.046:-.028));
    // The low corner of the tilted cover rests on its own shelf tier.
    tilt.updateMatrix();const row=tilt.matrix.elements;
    tilt.position.y=(Math.abs(row[1])*w+Math.abs(row[5])*h+Math.abs(row[9])*d)/2;
    box(tilt,'薄紙內頁',[w-.014,h-.009,d-.0035],[.002,0,0],m.paper,.0012);
    mesh(tilt,'蘿蔔插畫紙封面與折脊',wrap,[stock,printCover(volume)]);
  });
}
