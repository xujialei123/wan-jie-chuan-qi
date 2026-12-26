import {Store as RealStore} from '../server/store.ts'
import {localTarget} from '../server/postgres.ts'
import {randomBytes} from 'node:crypto'
import {strict as assert} from 'node:assert'
const keys=new Map<string,string>()
// Never use a deploy database as the fixture. The QA account and DB are separate.
export function testConfig(file=':memory:'){
 if(process.env.WJ_QA_PG!=='1')return file
 assert.equal(process.env.PGHOST,'127.0.0.1')
 assert.equal(process.env.PGDATABASE,'wanjie_qa')
 assert.equal(process.env.PGUSER,'wjtester')
 const key=file===':memory:'?undefined:keys.get(file)
 const schema=key||'wjqa_'+randomBytes(10).toString('hex')
 keys.set(file,schema)
 return localTarget(schema)
}
export class Store extends RealStore{
 constructor(file:string){super(testConfig(file))}
}
