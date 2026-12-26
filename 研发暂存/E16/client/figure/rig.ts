import {type V,type Mat,vec,matrix,pivot,mul,point,trans,spin,blend,times,smooth,mix,slope,clamp,tau} from './vector.ts'
export const J={
 pelvis:0,waist:1,chest:2,head:3,knot:4,hair:5,tail:6,
 rightArm:7,rightElbow:8,rightFist:9,leftArm:10,leftElbow:11,leftFist:12,
 rightLeg:13,rightKnee:14,rightAnkle:15,leftLeg:16,leftKnee:17,leftAnkle:18,
 coat:19,hem:20,panelR:21,panelL:22,sleeveR:23,sleeveL:24,blade:25,pendant:26,fringe:27
} as const
const joints:[number,V][]=[
 [-1,[0,1.64,0]],[0,[0,1.85,0]],[1,[0,2.18,0]],[2,[0,2.724,.015]],
 [3,[0,3.737,-.21]],[4,[0,3.68,-.52]],[5,[0,3.1,-.813]],
 [2,[-.337,2.49,0]],[7,[-.397,2.086,0]],[8,[-.455,1.746,.024]],
 [2,[.337,2.49,0]],[10,[.397,2.086,0]],[11,[.455,1.746,.024]],
 [0,[-.169,1.64,0]],[13,[-.176,.932,.04]],[14,[-.182,.203,0]],
 [0,[.169,1.64,0]],[16,[.176,.932,.04]],[17,[.182,.203,0]],
 [0,[0,1.83,-.18]],[19,[0,1.215,-.351]],[0,[-.194,1.81,.165]],[0,[.194,1.81,.165]],
 [8,[-.417,2.018,0]],[11,[.417,2.018,0]],[9,[-.472,1.631,.044]],[0,[0,1.793,.24]],[25,[-.472,1.631,-.194]]
]
export const boneCount=joints.length
export class Skeleton{
 matrices:Mat[]=joints.map(()=>matrix())
 angles:V[]=joints.map(()=>vec())
 translation:V=[0,0,0]
 palette=new Float32Array(joints.length*16)
 solve(){
  const m=this.matrices
  for(let i=0;i<joints.length;i++){
   const [parent,rest]=joints[i]
   const origin=parent<0?trans(...this.translation):m[parent]
   m[i]=mul(origin,pivot(rest,this.angles[i]))
   this.palette.set(m[i],i*16)
  }
  return this.palette
 }
 bindPoint(bone:number,pos:V){return point(this.matrices[bone],pos)}
 clear(){for(const r of this.angles)r[0]=r[1]=r[2]=0;this.translation=vec()}
}
export const bind=(a:number,b:number,t:number):V=>[a,b,clamp(t)]
export const fixed=(a:number):V=>[a,a,0]
export const grip:V=[-.472,1.631,.044]
export const pointOfBlade:V=[grip[0],grip[1],grip[2]+1.965]
export const spine=(y:number)=>y<2.1?bind(0,1,slope(1.73,2.05,y)):bind(1,2,slope(2.1,2.33,y))
export const arm=(side:number)=>side<0?J.rightArm:J.leftArm
export const leg=(side:number)=>side<0?J.rightLeg:J.leftLeg
