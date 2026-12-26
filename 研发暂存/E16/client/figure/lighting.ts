import {boneCount} from './rig.ts'
export const vert=`
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec3 aWeight;
attribute vec3 aSurface;
uniform mat4 uBones[${boneCount}];
uniform mat4 uView;
uniform vec4 uBox;
uniform float uLine;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vSurface;
varying vec3 vModel;
void main(){
 mat4 A=uBones[int(aWeight.x)], B=uBones[int(aWeight.y)];
 mat4 model=uView*(A*(1.0-aWeight.z)+B*aWeight.z);
 vec3 pos=(model*vec4(aPosition,1.0)).xyz;
 vec3 n=normalize(mat3(model)*aNormal);
 if(uLine>0.0)pos+=n*uLine;
 gl_Position=vec4(pos.xy*uBox.xy+uBox.zw,-pos.z*.12,1.0);
 vNormal=n;vColor=aColor;vSurface=aSurface;vModel=aPosition;
}
`
export const frag=`
precision mediump float;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vSurface;
varying vec3 vModel;
uniform sampler2D uFace;
uniform float uLine;
uniform float uBlink;
uniform float uFlash;
float sat(float v){return clamp(v,0.,1.);}
void main(){
 float k=vSurface.x;
 vec2 uv=vSurface.yz;
 vec3 paint=vColor;
 if(uLine>0.0){
  if(k>3.5&&k<4.5)discard;
  gl_FragColor=vec4(paint*.16+vec3(.043,.052,.095),1.);
  return;
 }
 vec3 n=normalize(vNormal);
 if(!gl_FrontFacing && n.z<0.)n=-n;
 vec3 light=normalize(vec3(-.45,.73,.57));
 vec3 V=vec3(0.,0.,1.);
 float l=dot(n,light);
 float shade=smoothstep(-.28,.21,l);
 float edge=pow(1.-sat(n.z),3.);
 float spark=sat(dot(n,normalize(light+V)));
 vec3 lit=mix(vec3(.52,.59,.74),vec3(.97,.976,1.),shade);
 lit+=vec3(.13,.104,.064)*sat(l);
 vec3 col=paint*lit;
 float sheen=pow(spark,32.);
 if(k<.5||k>8.5){
  float silk=.025*cos(uv.x*167.)+.02*sin(uv.x*321.);
  col+=vec3(.08,.101,.128)*(pow(spark,18.)+edge*.36);
  col*=1.+silk*.32;
  if(k>8.5){
   float q=sin(uv.x*155.+1.65*sin(uv.y*52.))+cos(uv.y*59.+sin(uv.x*60.));
   col+=vec3(.082,.063,.019)*smoothstep(.06,.0,abs(q))*.65;
  }
 }else if(k<1.5||k>7.5){
  float band=sin((n.y+n.x*.21)*13.+.45);
  float ref=.55+.32*band+.29*smoothstep(-.12,.04,l);
  float gloss=pow(abs(band),12.);
  col=paint*ref+vec3(.24,.188,.115)*gloss;
  col+=vec3(1.,.95,.84)*(pow(spark,25.)*.9+.4*pow(spark,100.));
  col+=vec3(.32,.27,.165)*pow(1.-sat(n.z),2.);
  if(k>7.5)col+=vec3(.11,.18,.24)+vec3(.29,.34,.36)*smoothstep(.40,.50,abs(uv.x-.5));
 }else if(k<2.5){
  float fiber=sin(uv.x*129.+sin(uv.y*6.)*1.09);
  float shine=pow(sat(1.-abs(dot(n,normalize(vec3(.1,1.,-.46))))),7.);
  col=paint*(.66+.39*sat(l)+fiber*.052);
  col+=vec3(.114,.131,.182)*shine*(.34+.66*shade)*(.9+fiber*.1);
  col+=vec3(.066,.083,.146)*pow(spark,12.);
 }else if(k<4.5){
  col=paint*mix(vec3(.82,.683,.72),vec3(1.02,1.01,1.),smoothstep(-.31,.46,l));
  col+=vec3(.08,.065,.05)*sheen;
  if(k>3.5){
   float shadow=smoothstep(.435,.255,vModel.y-3.06);
   col*=.82+.18*shadow;
   if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
    vec2 f=vec2(uv.x,uv.y*.5+uBlink*.5);
    vec4 decal=texture2D(uFace,f);
    col=mix(col,decal.rgb*(.93+.092*shade),decal.a);
   }
  }
 }else if(k<5.5){
  col=paint*(vec3(.46,.78,.89)+vec3(.36,.37,.27)*shade);
  col+=vec3(.19,.29,.255)*edge+pow(spark,48.)*.78;
  col+=vec3(.09,.255,.24)*pow(sat(-n.y),3.);
 }else if(k<6.5)col=paint*1.08;
 else col=paint*(.8+.25*shade);
 float border=sat(.28+.59*n.y+.44*n.x);
 col+=vec3(.34,.589,.79)*edge*border;
 col*=.91+.09*smoothstep(.03,1.2,vModel.y);
 col=mix(col,vec3(1.,.93,.91),uFlash);
 gl_FragColor=vec4(col,1.);
}
`
