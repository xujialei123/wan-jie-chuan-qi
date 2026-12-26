export type Grade='regular'|'elite'|'boss'
export const grade=(i:number):Grade=>[7,11,12,13,14,15,16,17].includes(i)?'boss':[5,6,10].includes(i)?'elite':'regular'
