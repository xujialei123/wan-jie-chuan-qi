// Outgoing damage by vocation, applied only when striking a rival or their summon.
// PvE, including world boss credit, does not use this table. No per-matchup overrides.
export const pvpTuning=[
 {arena:.85,open:.88},
 {arena:1.16,open:1.22},
 {arena:.98,open:1.09},
 {arena:1,open:.96},
 {arena:.73,open:.72},
 {arena:.92,open:.98},
 {arena:1.10,open:1.09}
] as const
export function pvpScale(job:number,normalized:boolean){
 const factor=pvpTuning[job]
 return normalized?.72*factor.arena:.68*factor.open
}
