import type {Counts} from './model.ts'
export type Offer={gold:number,items:Counts}
export type Deal={id:string,users:[number,number],rev:number,offers:[Offer,Offer],locked:[boolean,boolean],ok:[boolean,boolean],until:number}
export type Listing={id:number,seller:number,name:string,sku:string,qty:number,total:number,expires:number}
export const fee=(n:number)=>Math.floor(n/20)
export const blank=():Offer=>({gold:0,items:{}})
