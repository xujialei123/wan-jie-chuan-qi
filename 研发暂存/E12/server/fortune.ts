import {chance} from './drops.ts'
import {fortune} from '../shared/fortune.ts'
import type {Store} from './store.ts'
import type {Mob} from './actors.ts'
export function markSpawn(db:Store,m:Mob,scope:string,nest:number,rich=false,random=chance){
 if(m.boss)return
 const row=db.get<{lucky:number}>('SELECT lucky FROM spawn_variants WHERE scope=? AND nest=?',scope,nest)
 const value=row?.lucky??+(random()*100<fortune(m.i,rich).spawn)
 if(!row)db.run('INSERT INTO spawn_variants VALUES(?,?,?)',scope,nest,value)
 m.lucky=value===1
 m.fortuneKey={scope,nest}
}
export function clearSpawn(db:Store,m:Mob){
 const mark=m.fortuneKey
 if(mark)db.run('DELETE FROM spawn_variants WHERE scope=? AND nest=?',mark.scope,mark.nest)
}
