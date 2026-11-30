import * as THREE from 'three/webgpu';
import {craft, contactShadow, roundedShape} from './house-craft.js';
import {FOYER_CONSOLE} from './house-layout.js?revision=foyer-cane-4';
import {caneMaterial} from './foyer-textiles.js?revision=foyer-sewn-2';
import {makeRunner} from './foyer-runner.js?revision=foyer-sewn-2';
import {rabbitDishGeometry, stonewareGlaze} from './foyer-ceramics.js?revision=foyer-sewn-2';
import {fitConsoleInterior,makeCarrotFob} from './foyer-console-interior.js';
import {hingeX,hingeZ,leafWidth,leafHeight,leafBottom,maxAngle} from './foyer-console-layout.js';

function makeKeyDish(cabinet, m, topY) {
  const {group, mesh, tube, panel} = craft(cabinet,'Foyer');
  const dish = group('Mifen ceramic key dish',[.34,topY,.035],-.13,cabinet);
  mesh(dish,'one-piece rabbit dish with foot and rolled lip',rabbitDishGeometry(),stonewareGlaze());
  contactShadow(dish,0,0,.42,.35,.60,.001);
  const brass=m.material('Foyer | warm satin brass house key','#ba9359',.38);
  brass.metalness=.50;
  const key=group('house key',[-.092,.032,-.068],-.43,dish);
  contactShadow(key,0,.085,.052,.164,.66,.009);
  const ringShape=new THREE.Shape();
  ringShape.absellipse(0,0,.062,.060,0,2*Math.PI,false,0);
  const hole=new THREE.Path();
  hole.absellipse(.013,.030,.017,.012,0,2*Math.PI,true,0);
  ringShape.holes.push(hole);
  const bow=panel(key,'pierced bow',ringShape,[0,.010,0],.007,brass,.0025);
  bow.rotation.x=-Math.PI/2;
  const bit=new THREE.Shape();
  const outline=[[-.020,.045],[.024,.045],[.024,.065],[.016,.073],[.016,.146],
    [.035,.149],[.036,.159],[.022,.170],[.032,.178],[.036,.186],[.016,.199],
    [.025,.209],[.013,.224],[-.002,.239],[-.020,.228]];
  outline.forEach(([x,z],i)=>i?bit.lineTo(x,-z):bit.moveTo(x,-z));
  bit.closePath();
  const blade=panel(key,'notched key blade',bit,[0,.010,0],.007,brass,.0016);
  blade.rotation.x=-Math.PI/2;
  tube(key,'fine ridge along milled key blade',[[-.009,.019,.067],[-.009,.019,.139],[-.009,.019,.216]],.0025,brass);
  const ringCenter=[-.003,.106,-.092], radius=.085;
  const coil=[];
  for(let i=0;i<=88;i++){
    const t=i/88,a=t*Math.PI*2*1.77+.58;
    coil.push([ringCenter[0]+.83*radius*Math.cos(a),
      ringCenter[1]+.65*radius*Math.cos(a)+.24*radius*Math.sin(a)+.006*(t-.5),
      ringCenter[2]+.84*radius*Math.sin(a)]);
  }
  tube(dish,'split brass keyring',coil,.0055,brass);
  const charm=makeCarrotFob(0);
  charm.name='Foyer | original wardrobe carrot key fob';
  const charmHolder=group('velour key fob pose',[.053,.087,.173],-.41,dish);
  contactShadow(dish,.097,.065,.096,.119,.72,.044);
  charm.rotation.x=-Math.PI/2; charm.scale.set(.103,.139,.081); charmHolder.add(charm);
  for(const part of charm.children) {
    if(!part.isMesh)continue;
    if(part.name.endsWith('continuous padded carrot body') || part.userData.fiberCount>1000){
      part.material=part.material.clone();part.material.color.set('#d38d94');
    }
  }
  // Fob seam by its felt leaves to the actual metal ring.
  tube(dish,'blush fabric loop',[[.135,.089,-.021],[.100,.132,-.047],
    [.061,.167,-.059],[.052,.159,-.062],[.077,.132,-.052],[.132,.087,-.029]],.0048,m.rose);
}

function makeConsole(parent,m,{slippers,canSwing=()=>true}={}) {
  const {box,oval,panel,tube,group,rod}=craft(parent,'Foyer');
  const {x,z,width,depth,height}=FOYER_CONSOLE;
  const cabinet=group('hinoki and cane console',[x,-.04,z],Math.PI);
  const hw=width/2,hd=depth/2,topY=height;
  for(const side of [-1,1]) for(const end of [-1,1]) {
    const foot=box(cabinet,'rounded cabinet foot',[.145,.24,.145],
      [side*(hw-.18),.125,end*(hd-.135)],m.wood,.047);
    foot.rotation.z=-side*.045;
  }
  box(cabinet,'inset plinth',[width-.22,.105,depth-.13],[0,.21,0],m.edge,.035);
  for(const side of [-1,1]){
    box(cabinet,'rounded hinoki side stile',[.089,height-.31,depth-.043],
      [side*(hw-.066),(height+.16)/2,-.008],m.wood,.025);
  }
  const boardWidth=(width-.16)/5;
  for(let i=0;i<5;i++){
    const board=box(cabinet,'matched hinoki back board',[boardWidth,1.25,.055],[(i-2)*boardWidth,.924,-hd+.057],m.inner,.005);
    const uv=board.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,.65*uv.getX(j)+.29*i,.84*uv.getY(j)+.21*(i%3));
  }
  box(cabinet,'solid upper rail',[width-.09,.096,depth-.058],[0,1.486,-.008],m.horizontal,.018);
  box(cabinet,'inner cabinet floor',[width-.14,.059,depth-.055],[0,.307,-.010],m.pale,.016);
  box(cabinet,'lower cross grain apron',[width-.042,.114,depth-.035],[0,.276,.004],m.horizontal,.039);
  box(cabinet,'gently eased top',[width,.137,depth],[0,topY-.0685,0],m.horizontal,.056);
  const doorW=leafWidth, doorH=leafHeight, doorY=leafBottom+doorH/2, weave=caneMaterial();
  const pivots=[],pickTargets=[];
  const band=m.material('Foyer | waxed cane binding','#b78954',.73);
  for(const side of [-1,1]) {
    const pivot=group('cane door hinge',[side*hingeX,doorY,hingeZ],0,cabinet);
    pivots.push(pivot);
    const leaf=group('inset cane door',[-side*doorW/2,0,0],0,pivot);
    const outer=roundedShape(doorW,doorH,.076);
    const aperture=roundedShape(doorW-.14,doorH-.15,.108);
    outer.holes.push(new THREE.Path(aperture.getPoints(22)));
    panel(leaf,'solid rounded hinoki door frame',outer,[0,0,.002],.043,m.wood,.009);
    panel(leaf,'inset finely woven cane',aperture,[0,0,.003],.008,weave,.001);
    tube(leaf,'inset reed spline',aperture.getPoints(12).map(p=>[p.x,p.y,.024]),.009,band,true);
    const knob=group('brass flower knob',[-side*(doorW/2-.122),.010,.061],0,leaf);
    rod(knob,'knob stem',[0,0,-.019],[0,0,.052],.026,m.brass);
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*2/5;
      oval(knob,'rounded brass petal',[.034*Math.sin(a),.034*Math.cos(a),.050],
        [.029,.040,.018],m.brass).rotation.z=-a;
    }
    oval(knob,'flower centre',[0,0,.069],[.025,.025,.015],m.brass);
    for(const y of [-.355,.355]){
      rod(pivot,'hinge knuckle',[0,y-.055,0],[0,y+.055,0],.015,m.brass);
      box(leaf,'brass hinge plate',[.065,.083,.009],[side*(doorW/2-.034),y,-.007],m.brass,.007);
      for(const dy of [-.021,.021]){
        oval(leaf,'hinge pin head',[side*(doorW/2-.047),y+dy,-.013],[.006,.006,.003],m.brass);
      }
    }
    pivot.traverse(o=>{if(o.isMesh){o.userData.houseAction='foyerConsole';pickTargets.push(o);}});
  }
  const interior=fitConsoleInterior(cabinet,m,slippers);
  interior.visible=false;
  makeKeyDish(cabinet,m,topY);
  contactShadow(parent,x,z,hw+.22,hd+.18,.37);
  const state={open:false,amount:0};
  let from=0,start=0;
  function toggle(time=performance.now()){
    from=state.amount;start=time;state.open=!state.open;
  }
  function update(time){
    const target=Number(state.open);
    if(state.amount===target)return;
    const t=Math.max(0,Math.min(1,(time-start)/(780*Math.abs(target-from))));
    const next=from+(target-from)*t*t*(3-2*t);
    if(!canSwing(state.amount,next)){from=state.amount;start=time;return;}
    state.amount=t===1?target:next;
    pivots[0].rotation.y=-state.amount*maxAngle;
    pivots[1].rotation.y=state.amount*maxAngle;
    interior.visible=state.amount>0;
  }
  return {root:cabinet,state,pickTargets,toggle,update};
}

export function addFoyerFurniture(hall,materials,options) {
  const console=makeConsole(hall,materials,options);
  makeRunner(hall,materials);
  return console;
}
