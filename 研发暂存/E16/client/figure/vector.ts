export type V=[number,number,number]
export type Mat=Float32Array
export const tau=Math.PI*2
export const vec=(x=0,y=0,z=0):V=>[x,y,z]
export const plus=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const minus=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const times=(v:V,t:number):V=>[v[0]*t,v[1]*t,v[2]*t]
export const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const normalized=(v:V)=>times(v,1/(Math.sqrt(dot(v,v))||1))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const clamp=(a:number,l=0,h=1)=>Math.max(l,Math.min(h,a))
export const blend=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const smooth=(t:number)=>clamp(t)**2*(3-2*clamp(t))
export const slope=(a:number,b:number,x:number)=>clamp((x-a)/(b-a))
export function rgb(hex:string):V{
 const c=parseInt(hex.slice(1),16)
 return [((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255]
}
export const matrix=(a=1,b=1,c=1)=>new Float32Array([a,0,0,0,0,b,0,0,0,0,c,0,0,0,0,1])
export function mul(a:Mat,b:Mat){
 const m=new Float32Array(16)
 for(let i=0;i<16;i+=4)for(let k=0;k<4;k++)m[i+k]=a[k]*b[i]+a[k+4]*b[i+1]+a[k+8]*b[i+2]+a[k+12]*b[i+3]
 return m
}
export function trans(x:number,y:number,z:number){
 const m=matrix();m[12]=x;m[13]=y;m[14]=z;return m
}
export function spin(x=0,y=0,z=0){
 const sx=Math.sin(x),cx=Math.cos(x),sy=Math.sin(y),cy=Math.cos(y),sz=Math.sin(z),cz=Math.cos(z)
 return new Float32Array([
  cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz,0,
  -cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz,0,
  sy*cx,-sx,cy*cx,0, 0,0,0,1])
}
export function point(m:Mat,v:V):V{
 const [x,y,z]=v
 return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]
}
export function pivot(q:V,angles:V){
 const m=spin(...angles),p=minus(q,point(m,q))
 m[12]=p[0];m[13]=p[1];m[14]=p[2]
 return m
}
export function spline(path:number[][],t:number){
 const i=clamp(t)*(path.length-1),k=Math.min(path.length-2,Math.floor(i)),j=i-k
 const a=path[Math.max(0,k-1)],b=path[k],c=path[k+1],d=path[Math.min(path.length-1,k+2)]
 return b.map((q,r)=>q+.5*j*(c[r]-a[r]+j*(2*a[r]-5*q+4*c[r]-d[r]+j*(-a[r]+3*q-3*c[r]+d[r]))))
}
