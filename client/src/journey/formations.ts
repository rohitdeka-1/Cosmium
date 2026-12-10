import type { Formation, Vector } from "./scenes";

export const stars: Vector[] = [[-1.55,-.25,.1],[-1.04,.83,-.15],[-.4,.28,.32],[.08,-.7,0],[.74,.33,-.3],[1.42,.77,.2]];
export const edges = [[0,1],[1,2],[2,3],[3,4],[4,5],[2,4]];
// Stable particle identities make a scroll reversal retrace the same transition.
export function buildFormations(count: number) {
  let seed = 271828;
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const array = () => new Float32Array(count * 3);
  const shapes: Record<Formation, Float32Array> = {
    dot: array(), line: array(), sphere: array(), orbit: array(), constellation: array(), ring: array()
  };
  const tau = Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996323, y = 1 - 2 * (i + .5) / count;
    const radius = Math.sqrt(1-y*y), x = radius*Math.cos(angle), z = radius*Math.sin(angle);
    const fuzz = .94 + .04*Math.sin(8*x + 3*z)*Math.cos(7*y);
    const offset = i*3;
    const dotRadius = .18 * random()**.6;
    shapes.dot.set([x*dotRadius,y*dotRadius,z*dotRadius],offset);
    shapes.line.set([(random()-.5)*3,y*.036,z*.036],offset);
    shapes.sphere.set([x*fuzz,y*fuzz,z*fuzz],offset);
    if (i%4 === 0) {
      const phase = random()*tau, orbitRadius = 1.42 + .08*random();
      shapes.orbit.set([orbitRadius*Math.cos(phase),.025*y,orbitRadius*Math.sin(phase)],offset);
    } else shapes.orbit.set([x*fuzz*.78,y*fuzz*.78,z*fuzz*.78],offset);
    const node = stars[i%stars.length], cloud = .28*random()**2;
    shapes.constellation.set([node[0]+x*cloud,node[1]+y*cloud,node[2]+z*cloud],offset);
    const r = .84 + .72*random()**1.4, theta = r*5 + tau*(i%4)/4 + .75*random();
    shapes.ring.set([r*Math.cos(theta),.09*y,r*Math.sin(theta)],offset);
  }
  return shapes;
}
