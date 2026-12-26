import {type V,plus,minus,times,mix,blend,vec,dot,cross,normalized,rgb,clamp,tau,spline} from './vector.ts'
import {fixed} from './rig.ts'
export const K={silk:0,metal:1,hair:2,skin:3,face:4,stone:5,light:6,stitch:7,steel:8,satin:9}
export const stride=15
type Shade=string|V
type Sample={p:V,n?:V,b?:number|V,color?:Shade,uv?:number[]}
type Eval=(u:number,v:number)=>Sample
export type Block={vertices:Float32Array,indices:Uint16Array}
export const color=(x:Shade)=>typeof x==='string'?rgb(x):x
export const tint=(a:Shade,b:Shade,v:number)=>blend(color(a),color(b),clamp(v))
const basis=(b:number|V)=>typeof b==='number'?fixed(b):b
export type Skin=number|V|((t:number,p:V)=>V)
const at=(s:Skin,t:number,p:V)=>typeof s==='function'?s(t,p):basis(s)
export class Form{
 points:number[]=[]
 faces:number[]=[]
 blocks:Block[]=[]
 triangles=0
 constructor(public detail=1){}
 finish(){
  if(!this.faces.length)return this.blocks
  if(this.points.some(v=>!Number.isFinite(v)))throw Error('Non-finite mesh data')
  this.triangles+=this.faces.length/3
  this.blocks.push({vertices:new Float32Array(this.points),indices:new Uint16Array(this.faces)})
  this.points=[];this.faces=[]
  return this.blocks
 }
 grid(color0:Shade,kind:number,bone:Skin,uCount:number,vCount:number,fn:Eval,wrap=true,invert=false){
  const n=Math.max(wrap?5:1,Math.round(uCount*this.detail)),m=Math.max(1,Math.round(vCount*this.detail))
  const size=(n+1)*(m+1)
  if(this.points.length/stride+size>=65530)this.finish()
  const base=this.points.length/stride,items:Sample[]=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)items.push(fn(i/n,j/m))
  const read=(i:number,j:number)=>items[(n+1)*clamp(j,0,m)+(wrap?i<0?n-1:i>n?1:i:clamp(i,0,n))].p
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const k=j*(n+1)+i,s=items[k],q=s.p
   let normal=s.n||normalized(cross(minus(read(i+1,j),read(i-1,j)),minus(read(i,j+1),read(i,j-1))))
   if(invert&&!s.n)normal=times(normal,-1)
   const uv=s.uv||[i/n,j/m]
   this.points.push(...q,...normal,...color(s.color??color0),...at(s.b??bone,j/m,q),kind,uv[0],uv[1])
   if(i<n&&j<m){
    const l=base+k,r=l+1,t=l+n+1
    if(invert)this.faces.push(l,t,r,t,t+1,r)
    else this.faces.push(l,r,t,t,r,t+1)
   }
  }
 }
 egg(center:V,r:V,paint:Shade,bone:Skin,kind=K.silk,n=14,m=9){
  this.grid(paint,kind,bone,n,m,(u,v)=>{
   const a=tau*u,b=Math.PI*(v-.5)*.999,c=Math.cos(b)
   const axis=[c*Math.sin(a),Math.sin(b),c*Math.cos(a)]
   return {p:plus(center,axis.map((q,j)=>q*r[j]) as V),n:normalized(axis.map((q,j)=>q/r[j]) as V)}
  })
 }
 // A swept elliptic volume. Rows [x, y, z, width, thickness?], uniform at the ends.
 tube(path:number[][],paint:Shade,bone:Skin,kind=0,n=9,depth:V=[0,0,1],steps=3,shade?:(u:number,t:number,p:V)=>V){
  let previous:V|undefined
  let row=-1,side:V=vec(),up:V=vec(),pt:V=vec(),w=0,d=0
  this.grid(paint,kind,bone,n,(path.length-1)*steps,(u,t)=>{
   if(t!==row){
    row=t
    const a=spline(path,t)
    pt=a.slice(0,3) as V;w=Math.max(.0005,a[3]);d=path[0].length===5?Math.max(.0005,a[4]):w
    const tangent=normalized(minus(spline(path,t+.0005) as V,spline(path,t-.0005) as V))
    const ref=previous||depth
    side=normalized(cross(tangent,Math.abs(dot(tangent,ref))>.998?(Math.abs(tangent[0])>.74?[0,1,0]:[1,0,0]):ref))
    up=previous=normalized(cross(side,tangent))
   }
   const q=plus(pt,plus(times(side,w*Math.sin(u*tau)),times(up,d*Math.cos(u*tau))))
   return {p:q,color:shade?.(u,t,q)}
  })
 }
 wire(path:V[],size:number,paint:Shade,bone:Skin,kind=1,n=7){
  this.tube(path.map(a=>[...a,size]),paint,bone,kind,n,[0,0,1],path.length>9?1:3)
 }
 // Rows [height, xRadius, zRadius, centerX?, centerZ?] must be ordered from soles to crown.
 rings(path:number[][],paint:Shade,bone:Skin,kind=0,n=18,steps=2,design?:(u:number,v:number,point:V)=>Sample){
  this.grid(paint,kind,bone,n,steps*(path.length-1),(u,v)=>{
   const [y,rx,rz,x=0,z=0]=spline(path,v)
   const p:V=[x+rx*Math.sin(u*tau),y,z+rz*Math.cos(u*tau)]
   return design?.(u,v,p)||{p}
  })
 }
 ring(center:V,r:number,section:number,width:number,paint:Shade,bone:Skin,kind=1,n=22){
  this.grid(paint,kind,bone,n,8,(u,v)=>{
   const a=tau*u,b=tau*v
   const x=Math.sin(a),y=Math.cos(a),q=r+Math.sin(b)*section
   return {p:plus(center,[x*q,y*q,Math.cos(b)*width]),n:normalized([x*Math.sin(b),y*Math.sin(b),Math.cos(b)])}
  })
 }
}
