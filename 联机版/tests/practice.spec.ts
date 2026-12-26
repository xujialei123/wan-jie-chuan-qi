import assert from 'node:assert/strict'
import {Practice} from '../shared/combat/practice.ts'
import {career,defaults} from '../shared/model.ts'
import {chest} from '../shared/ground.ts'
import {Mob} from '../shared/combat/actors.ts'
let cases=0
for(let job=0;job<7;job++)for(let zone=0;zone<2;zone++){
 const world=new Practice(job,zone,defaults,()=>.27),who=world.me
 assert.equal(who.job,job);assert.equal(career(world.profile),job)
 assert.equal(world.mobs.length,zone?4:5)
 assert.equal(world.profile.bag.pot,5)
 const before=world.snapshot(who)
 for(let i=0;i<60;i++)world.step()
 assert.equal(world.elapsed,0)
 world.command('input',{x:1,y:0,held:false})
 world.command('press',{k:3})
 for(let i=0;i<8;i++)world.step()
 assert.ok(who.x>before.actors.find(v=>v.id===1)!.x)
 assert.ok(who.dash>0)
 const at=world.elapsed
 world.command('pause',{on:true});world.step();assert.equal(world.elapsed,at)
 world.command('pause',{on:false})
 world.command('prefs',{prefs:{volume:8}});assert.equal(world.profile.prefs.volume,8)
 world.command('stop',{});assert.equal(who.held,false)
 Object.assign(who,chest)
 world.command('pick',{uid:'chest'});assert.equal(world.board.for().length,2)
 world.command('pick',{all:true});assert.equal(world.board.for().length,0)
 assert.equal(world.profile.gold,15)
 for(let phase=0;phase<3;phase++){
  assert.equal(world.phase,phase)
  for(const u of world.mobs){assert.ok(u instanceof Mob);u.hp=0;world.down(u,who)}
  for(let i=0;i<190&&world.phase===phase&&!world.ended;i++)world.step()
 }
 assert.equal(world.ended,true);assert.equal(world.snapshot(who).outcome,'win')
 assert.ok(world.snapshot(who).totals[0].slain>6)
 const next=new Practice(job,zone)
 assert.equal(next.profile.gold,0);assert.equal(next.profile.prefs.volume,defaults.volume)
 assert.equal(next.board.for().length,0)
 assert.notEqual(next.id,world.id)
 next.me.hp=0;next.me.companion=undefined;next.started=true;next.step()
 assert.equal(next.snapshot(next.me).outcome,'lose')
 cases++
}
assert.throws(()=>new Practice(8,0));assert.throws(()=>new Practice(0,4))
console.log('PASS',cases,'offline matchups: motion, dodge, pause, chest, pickups, isolated bag, staged waves, both results and no persistent rewards')
