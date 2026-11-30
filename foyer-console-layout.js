import {FOYER_CONSOLE, HOUSE_ORIGIN} from './house-layout.js?revision=foyer-cane-4';

export const leafWidth=(FOYER_CONSOLE.width-.235)/2;
export const hingeX=leafWidth+.013;
export const hingeZ=FOYER_CONSOLE.depth/2-.002;
export const leafBottom=.335;
export const leafHeight=FOYER_CONSOLE.height-.54;
export const maxAngle=104*Math.PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function consoleLeafBlocks(p,amount,radius) {
  if(amount<=0 || p.y<leafBottom-.04-radius || p.y>leafBottom-.04+leafHeight+radius)return false;
  const localX=HOUSE_ORIGIN.x+FOYER_CONSOLE.x-p.x;
  const localZ=HOUSE_ORIGIN.z+FOYER_CONSOLE.z-p.z;
  if(Math.abs(localX)>hingeX+leafWidth+radius || Math.abs(localZ-hingeZ)>leafWidth+.17+radius)return false;
  for(const side of [-1,1]){
    const angle=side*amount*maxAngle, c=Math.cos(angle), s=Math.sin(angle);
    const dx=localX-side*hingeX, dz=localZ-hingeZ;
    const x=-side*(c*dx-s*dz), z=s*dx+c*dz;
    if(Math.hypot(x-clamp(x,0,leafWidth),z-clamp(z,-.012,.056))<radius)return true;
    const knobY=leafBottom-.04+leafHeight/2+.01;
    if(Math.abs(p.y-knobY)<radius+.07 &&
      Math.hypot(x-(leafWidth-.122),z-.11)<radius+.065)return true;
  }
  return false;
}
