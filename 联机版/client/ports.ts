/** Interfaces shared by the browser and the WeChat Mini Game entry point. */
export type Hand={id:number,x:number,y:number,mouse?:boolean}
export type GameSocket={
 readyState:number
 send:(message:string)=>void
 onmessage?:((m:{data:string})=>void)|null
 onclose?:((reason?:string)=>void)|null
}
export type Stage={w:number,h:number,dpr:number,x:number,y:number,width:number,height:number}
export type Runtime={
 practice?:(job:number,zone:number,prefs?:import('../shared/model.ts').Prefs)=>import('../shared/combat/practice.ts').Practice
 canvas:HTMLCanvasElement
 mobile:boolean
 qa:boolean
 accountLabel:string
 size:()=>Stage
 image:(id:string)=>Promise<HTMLImageElement>
 audio:()=>AudioContext|undefined
 clip:(ctx:AudioContext,name:string)=>Promise<AudioBuffer>
 edit:(title:string,initial:string,max:number,go:(v:string)=>void,numeric:boolean)=>void
 cancel:()=>void
 typing:()=>boolean
 keyHints:()=>boolean
 now:()=>number
 hidden:()=>boolean
 nonce:()=>string
 down:(cb:(t:Hand)=>void,first?:boolean)=>void
 move:(cb:(t:Hand)=>void)=>void
 cursor:(on:boolean)=>void
 up:(cb:(t:Hand)=>void)=>void
 keys:(up:boolean,cb:(e:KeyboardEvent)=>void,first?:boolean)=>void
 blur:(cb:()=>void)=>void
 visibility:(cb:()=>void)=>void
 resize:(cb:()=>void)=>void
 frame:(cb:()=>void)=>void
 memory:(cb:()=>void)=>void
 reload:()=>void
 connect:()=>GameSocket
}
