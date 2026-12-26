import {background,backdrop,c,fade,gem,hit,light,load,loaded,now,oval,rect,reset,text,words,left as padLeft,top as padTop,scale} from './art.ts'
import {gazetteer} from '../shared/realms.ts'
import {ask,close,item,open,s} from './state.ts'
import {portrait,painting} from './sprites.ts'
import {residents} from '../shared/residents.ts'
import {career,type Profile} from '../shared/model.ts'
import {book,suggested,accessLeaf,goal,type Leaf} from '../shared/chronicle.ts'

const snow='#f5f8ff',mist='#bfcee0',glow='#97efdd',sun='#ffda9c'
const mark=(i:number)=>String(i+1).padStart(2,'0')
let last:Profile|undefined,pages:Leaf[]=[],from=0
function catalog(){
 const p=s.p!
 if(p!==last){pages=book(p);last=p}
 return pages
}
export function shelf(index=suggested(s.p!)){
 open('chapter')
 s.index=index;s.off=Math.floor(index/5);from=now
 void load('witness')
}
export function readChapter(index:number){
 if(!s.p||!accessLeaf(s.p,index))return
 shelf(index);s.tab=1;s.opt=0
 void load(catalog()[index].scene)
}
function markButton(x:number,y:number,w:number,label:string,go:()=>void,hot=false,enabled=true){
 const r=12,h=58
 c.save();c.beginPath()
 c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r)
 c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()
 c.fillStyle=!enabled?'#172333':hot?'#98f0da':'#101e33da';c.fill()
 c.lineWidth=1;c.strokeStyle=hot?'#baffeb':'#83abb659';c.stroke()
 c.restore()
 if(hot){
  c.save();c.font='bold 22px "Microsoft Yahei","PingFang SC",sans-serif';c.fillStyle='#0e2e3a'
  c.textAlign='center';c.textBaseline='middle';c.fillText(label,x+w*.5,y+h*.5,w-18);c.restore()
 }else text(label,x+w*.5,y+h*.5,21,enabled?snow:'#76869c','center',false,w-22)
 if(enabled)hit(x,y,w,h,label,go)
}
function toQuests(){
 const i=Math.min(s.index,9)
 open('quest');s.index=i;s.off=Math.floor(i/5)
}
function edge(a:number,b:number,colors:string[]){
 const dx=1+padLeft/scale,dy=1+padTop/scale
 const y=a===0?-dy:a
 fade(-dx,y,1280+2*dx,b+(b===720?dy:0)-y,colors,true)
}
function scene(key:string){
 backdrop('#071323')
 const visible=loaded(key)?key:loaded('witness')?'witness':'bg'
 if(visible!==key)void load(key)
 background(visible)
 edge(0,224,['#030e20fd','#07172800'])
 if(s.p!.prefs.fx){
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<21;i++){
   const k=(i*.521+now*.035)%1,x=(i*229+35*Math.sin(now*.61+i))%1280,y=641-467*k
   c.globalAlpha=Math.sin(k*Math.PI)*.85
   light(x,y,10,'#ffae505e')
   oval(x,y,i%3+1,'#ffe1a4')
  }
  c.restore()
 }
}
function trace(p:Profile,i:number,leaf:Leaf){return leaf.options?.[(p.counts['chime'+i]||0)-1]}
function index(){
 const p=s.p!,i=s.index,list=catalog(),leaf=list[i],ok=accessLeaf(p,i),entry=trace(p,i,leaf)
 scene('witness')
 const dx=1+padLeft/scale,dy=1+padTop/scale
 fade(-dx,-dy,1280+dx*2,720+dy*2,['#081326fc','#08182ae9','#101c30a1','#0f192714','#090e183d'])
 edge(282,720,['#08101a00','#071121fa'])
 text('九 域 长 卷',62,80,43,snow,'left',true)
 text('上篇   ·   借来的黎明',336,82,22,glow,'left')
 markButton(667,44,171,'九域志',()=>{s.tab=2;s.opt=0})
 text('已开启    '+list.filter((_,j)=>accessLeaf(p,j)).length+' / '+list.length,1089,76,21,snow,'right')
 markButton(1114,44,115,'关闭',close)
 const page=s.off
 list.slice(page*5,page*5+5).forEach((a,k)=>{
  const id=k+page*5,live=accessLeaf(p,id),sel=i===id,y=143+k*83
  if(sel){fade(58,y,446,72,['#2c697689','#4382a213']);rect(56,y,4,72,glow)}
  rect(62,y+73,402,1,'#fff6de25')
  text(mark(id),91,y+37,19,sel?glow:mist)
  text(a.name,134,y+37,25,sel?snow:live?'#c9dee7':'#90a3b6','left',true,224)
  text(!live?'未开启':trace(p,id,a)?'已铭记':a.options?'待选择':'可阅读',442,y+36,18,live?glow:mist,'right')
  hit(52,y,430,78,'卷·'+a.name,()=>{s.index=id;from=now})
 })
 markButton(62,587,139,'上一卷',()=>{s.index=--s.off*5},false,page>0)
 text(''+(s.off+1)+' / 3',263,617,21,glow)
 markButton(329,587,139,'下一卷',()=>{s.index=++s.off*5},false,page<2)
 text(mark(i)+'   /   '+leaf.site,554,374,22,sun,'left')
 text(leaf.name,551,429,48,snow,'left',true)
 words(ok?entry?'「'+entry.record+'」'+entry.answer:leaf.detail:goal(p,i),555,490,588,24,ok?snow:mist,3)
 markButton(554,599,215,'返回任务',toQuests)
 markButton(793,599,328,ok?'翻开长卷':'尚未开启',()=>readChapter(i),ok,ok)
}
function actor(n:number,x:number,y:number,r:number){
 if(n===-1){portrait(career(s.p!),x,y,r);return}
 if(n<0)return
 c.save();oval(x,y,r+3,'#1e344d',glow,1.8)
 oval(x,y,r,'#19263b');c.clip()
 painting(n,x-r,y-r,2*r)
 c.restore()
}
function play(){
 const p=s.p!,i=s.index,leaf=catalog()[i]
 if(!accessLeaf(p,i)){shelf(0);return}
 const chosen=trace(p,i,leaf)
 const count=leaf.lines.length
 const finish=!!chosen&&s.opt>=count
 const [who,body]=finish?[-2,chosen!.answer] as const:leaf.lines[Math.min(count-1,s.opt)]
 const end=s.opt>=count-1,pick=end&&!chosen&&leaf.options
 scene(leaf.scene)
 edge(282,720,['#07111d00','#061426ae','#071627fb','#061126ff'])
 text(leaf.site+'    /    '+mark(i),61,63,21,glow,'left')
 text(leaf.name,58,112,39,snow,'left',true)
 markButton(932,42,149,'回目录',()=>shelf(i))
 markButton(1097,42,126,'关闭',close)
 const left=who===-2?98:253
 actor(who,144,530,71)
 text(finish?chosen!.record:who===-2?'巡晷人手记':who===-1?p.name:residents[who].name,left,461,27,sun,'left',true)
 const total=count+(chosen?1:0)
 for(let j=0;j<total;j++)gem(1179-(total-1-j)*22,461,j===s.opt?6:4,j<=s.opt?glow:'#89a3af8f')
 words(body,left,506,Math.min(875,1179-left),28,snow,3)
 if(s.opt>0)markButton(72,623,151,'上一句',()=>{s.opt--;from=now})
 if(pick){
  text('选择只影响剧情，可跳过。',250,652,21,mist,'left',false,368)
  pick.forEach((r,k)=>markButton(636+k*292,623,277,r.label,()=>{
   ask('铭记「'+r.label+'」','这份选择将写入角色的卷宗，无法改写。\n可随时回看，战力和奖励不受影响。','记入长卷',()=>{
    if(s.page==='chapter'&&s.index===i&&s.id===p.id){item('chime',{i,choice:k+1});s.opt=count}
   })
  },k===0))
 }else if(!end||chosen&&!finish){
  const next=()=>{s.opt++;from=now}
  hit(46,160,1188,437,'点击画面继续',next)
  markButton(765,623,180,'跳过剧情',()=>shelf(i))
  markButton(971,623,230,'下一句',next,true)
 }else{
  const another=i<13&&accessLeaf(p,i+1)
  markButton(721,623,219,'返回任务',toQuests)
  markButton(967,623,235,another?'下一章':'收起长卷',()=>another?readChapter(i+1):shelf(i),true)
 }
 if(!pick&&now-from>1.1&&s.p!.prefs.fx)light(1080,690,70,'#8af5d228',.16)
}
function world(){
 const i=s.opt,[name,land,spirit,subtitle,story,clue]=gazetteer[i]
 scene('witness')
 const dx=1+padLeft/scale,dy=1+padTop/scale
 fade(-dx,-dy,1280+dx*2,720+dy*2,['#071324fe','#08182ae2','#0d1e33c1','#0f19274f'])
 text('九 域 志',64,73,40,snow,'left',true)
 text('巡晷人的行路札记',276,75,22,glow,'left')
 markButton(904,43,170,'回到长卷',()=>s.tab=0)
 markButton(1097,43,126,'关闭',close)
 gazetteer.forEach(([label],j)=>{
  const y=134+j*59,sel=j===i
  if(sel){fade(58,y,290,56,['#2a748583','#33698210']);rect(55,y,4,56,glow)}
  text(mark(j),95,y+28,19,sel?glow:mist)
  text(label,136,y+28,24,sel?snow:mist,'left')
  hit(52,y,282,58,'志·'+label,()=>s.opt=j)
 })
 text(name+'   /   '+land,391,197,26,sun,'left')
 text(subtitle,387,270,54,snow,'left',true)
 text('守境者   ·   '+spirit,391,335,24,glow,'left')
 words(story,392,399,714,26,snow,5)
 rect(391,581,704,1,'#bac9e459')
 words(clue,391,621,711,23,mist,2)
}
export function chronicle(){
 reset()
 if(!s.tab)index();else if(s.tab===2)world();else play()
}
