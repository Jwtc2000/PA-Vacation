/** Puddles on the streets of Port Angeles, as GLSL for the ground shader in src/world/materials.ts. They used to mirror a bright, empty sky right up to a blurred edge, which made pale smears of them.
 *  Now the water ends in a clear line with damp ground around it, and low down it mirrors something dark, as the houses, trees and hills around a street would be. What stands there is made up; it costs a little noise and no picture. */
import { REGION } from '../../core/region';

const ON = !REGION.uw;
/** Sets pud, 0 dry to 1 standing water, and darkens the damp rim and the ground under water in c. a.r, a.g and a.b are asphalt, concrete and brick, px is the ground one pixel covers. In dry weather it is skipped. */
export const PUDDLES = ON
  ? 'float pud=0.;if(uWet>.003){float ph_=fbm(vWP.xz*.28)+(vn(vWP.xz*3.1)-.5)*.035,pw_=max(.008,px*.06),pk_=uWet*(a.r+a.g*.6+a.b*.7);pud=pk_*smoothstep(.6-pw_,.6+pw_,ph_-(1.-uWet)*.1);c*=1.-pk_*(.22*smoothstep(.5,.6,ph_)+.18*pud);gPud=pud;}'
  : 'float pud=uWet*smoothstep(.52,.68,fbm(vWP.xz*.28))*(a.r+a.g*.6+a.b*.7);';
export const PUD_VAR = ON ? 'float gPud=0.;' : '';
/** After three.js has looked up the mirrored sky (radiance): darker where the mirrored ray leaves low over the ground, up to an uneven skyline. The rings of raindrops do not count, or each would be black. */
export const SKYLINE = ON ? `if(gPud>.01){vec3 R_=inverseTransformDirection(reflect(-geometryViewDir,normalize((viewMatrix*vec4(vWN,0.)).xyz)),viewMatrix);float up_=.1+.14*vn(R_.xz/max(length(R_.xz),.01)*5.+vWP.xz*.03+40.);radiance*=mix(1.,mix(.4,1.,smoothstep(up_*.75,up_*1.15,R_.y)),gPud);}` : '';
