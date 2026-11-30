import * as THREE from 'three/webgpu';
import {addGardenHandbooks} from './foyer-garden-handbooks.js';
import {craft, contactShadow} from './house-craft.js';
import {cloneMiniPinkCarrot} from './wardrobe-carrot-storage.js?revision=mini-carrot-template-1';

// Lift and widen the little sewn grooves just enough to clear the miniature's pile.
export function makeCarrotFob(index) {
  const fob=cloneMiniPinkCarrot(index);
  for(const stitch of fob.children.filter(o=>o.name.endsWith('short curved carrot embroidery'))){
    stitch.geometry=stitch.geometry.clone();
    const pos=stitch.geometry.attributes.position;
    stitch.geometry.computeBoundingBox();
    const center=stitch.geometry.boundingBox.getCenter(new THREE.Vector3());
    for(let i=0;i<pos.count;i++){
      pos.setXY(i,center.x+1.8*(pos.getX(i)-center.x),center.y+1.65*(pos.getY(i)-center.y));
    }
    pos.needsUpdate=true;stitch.geometry.computeVertexNormals();stitch.geometry.computeBoundingSphere();
    stitch.position.z+=.062;
    stitch.material=stitch.material.clone();stitch.material.color.set('#ae7378');
  }
  return fob;
}

export function fitConsoleInterior(cabinet,m,slippers) {
  const {group,box,mesh,rod,tube,oval}=craft(cabinet,'Foyer storage');
  const interior=group('entryway supplies');
  box(interior,'shelf with a bullnose edge',[2.26,.074,.664],[0,.784,.008],m.horizontal,.023);
  box(interior,'peg rail',[1.00,.134,.072],[-.58,1.318,-.26],m.horizontal,.025);
  for(const side of [-1,1]){
    oval(interior,'rail fastener',[-.58+side*.447,1.318,-.222],[.014,.014,.006],m.brass);
  }
  for(const [i,x] of [-.82,-.36].entries()){
    const y=1.336,z=-.057;
    tube(interior,'upturned brass hook',[[x,y-.035,-.239],[x,y-.035,-.115],[x,y-.029,z],[x,y+.013,z+.016]],.014,m.brass);
    const ring=mesh(interior,'hanging split key ring',new THREE.TorusGeometry(.055,.006,8,48,Math.PI*1.97),m.brass);
    ring.position.set(x,y-.083,z+.002);ring.rotation.y=i?.20:-.20;
    const charm=makeCarrotFob(i);
    charm.name='Foyer storage | pink velour carrot key fob';
    charm.scale.setScalar(.207);charm.position.set(x-.025,.829,z+.037);charm.rotation.z=i?.12:-.10;
    interior.add(charm);
    const tie=charm.localToWorld(new THREE.Vector3(0,1.53,.035));interior.worldToLocal(tie);
    tube(interior,'woven tab joining fob to ring',[[tie.x-.008,tie.y,tie.z],[x-.023,y-.116,z+.018],[x-.015,y-.131,z-.004],[tie.x+.009,tie.y,tie.z]],.0065,m.rose);
    const key=group('spare latch key',[x+.029,y-.137,z+.059],.08,interior);key.rotation.z=.40;
    mesh(key,'pierced brass key head',new THREE.TorusGeometry(.028,.008,8,28),m.brass);
    rod(key,'key shaft',[0,-.024,0],[0,-.155,0],.011,m.brass);
    for(const [h,w] of [[-.122,.023],[-.15,.034]])box(key,'cut key tooth',[w,.015,.015],[w/2,h,0],m.brass,.003);
  }

  addGardenHandbooks(interior,m);
  for(const [i,source] of (slippers?.children??[]).entries()){
    const x=(i-.5)*1.062;
    const tray=group('cedar guest slipper rack',[x,.335,.001],0,interior);
    tray.rotation.x=.135;
    for(const z of [-.256,-.122,.012,.146,.269]){
      box(tray,'bevelled shoe rack slat',[.938,.035,.098],[0,.056,z],m.pale,.010);
    }
    for(const s of [-1,1]){
      box(tray,'shoe rack runner',[.055,.067,.59],[s*.398,.023,.004],m.edge,.011);
    }
    contactShadow(tray,0,0,.475,.308,.43,.074);
    const pair=source.clone(true);pair.name='Foyer storage | '+source.userData.color+' guest slippers';
    pair.rotation.set(0,0,0);pair.position.set(0,.077,0);tray.add(pair);
    // Stagger each pair across the shelf so its heel, instep and turned toe
    // are legible from the hall, even with the low shelf overhead.
    const facing=i?-1:1;
    pair.children.forEach((shoe,j)=>{
      shoe.scale.set(.44,.57,.54);shoe.rotation.y=facing*(1.31+j*.06);
      shoe.position.set(facing*(j?.05:-.05),0,j?.144:-.146);
    });
  }
  return interior;
}
