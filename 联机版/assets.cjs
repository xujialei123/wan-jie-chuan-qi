const fs=require('fs'),path=require('path'),sharp=require('sharp')
const files={
 idle:['ready',576],locals:['citizens',576],
 title:['title',1380],witness:['witness',1440],
 basalt:['basalt',900],firebird:['firebird',900],moonlotus:['moonlotus',900],starstorm:['starstorm',900],
 calamities:['calamities',1254],deepfaces:['deepfaces',1400],omens:['omens',1024],
 brokenflag:['brokenflag',1672],brine:['brine',1672],ferry:['ferry',1672],
 rivals:['rivals',1152],spells:['spells',1254],
 citizens:['citizens',1254],citizenFaces:['citizenFaces',1254],
 faces:['faces',1536],deities:['deities',1536],
 ready:['ready',1254],ascendMotion:['ascendMotion',1254],
 duel:['duel',1672],war:['war',1672],
 ascended:['ascended',1672],sigils:['sigils',1024],legacyCast:['legacyCast',1170],legacyStep:['legacyStep',1170],
 atlas:['atlas',1672],spring:['spring',1672],path:['path',1672],shore:['shore',1672],snow:['snow',1672],ember:['ember',1672],guardians:['guardians',1254],wildprops:['wildprops',1254],
 bg:['选角-云山',1672],map:['归羽台-场景',1672],main:['剑修-立绘',1024],team:['法修符修灵医-立绘',1672],units:['妖兽-待机',1080],atk:['妖兽-出击',1080],
 hero:['剑修-九姿',1050],casts:['三职-奔跑施法',1050],steps:['三职-移动闪避受击',1050],
 props:['穷奇与场景物件',1392],icons:['战斗与装备图标',1024],
 menu:['menu',1024],arts:['arts',1024],treasure:['treasure',1024],deep:['deep',1440],
 city:['city',1672],fort:['fort',1672],village:['village',1672],port:['port',1672],summit:['summit',1672],tide:['tide',1672]
}
;(async()=>{
let total=0
for(const [id,[name,w]] of Object.entries(files)){
 const source=path.join(id===name||id==='idle'||id==='locals'?'原画':'../美术原稿',name+'.png')
 const dest='public/art/'+id+'.webp'
 if(process.argv.includes('--force')||!fs.existsSync(dest)||fs.statSync(dest).mtimeMs<fs.statSync(source).mtimeMs){
   const meta=await sharp(source).resize({width:w,withoutEnlargement:true}).webp({quality:w>1400?88:w<600?76:86,alphaQuality:w<600?80:94,effort:5}).toFile(dest)
   console.log(id,meta.width,meta.height,meta.size)
 }
 total+=fs.statSync(dest).size
}
console.log('total bytes',total)
})()
