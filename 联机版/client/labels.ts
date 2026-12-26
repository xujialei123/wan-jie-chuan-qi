import {rifts} from '../shared/rifts.ts'
import {provinces} from '../shared/world.ts'
import type {BattleFrame} from '../shared/protocol.ts'
import {areas,difficulty} from '../shared/model.ts'
export const areaLabel=(f:BattleFrame)=>f.mode==='rift'?rifts[f.zone].name+' · 夺宝':f.mode==='trial'?areas[f.zone].name+' · '+difficulty[f.hard]:f.mode==='duel'?'切磋':f.mode==='war'?'宗门战':provinces[f.zone].name+(f.mode==='hunt'?' · 争夺':'')
export const shortTime=(n:number)=>Math.round(n*10)/10
