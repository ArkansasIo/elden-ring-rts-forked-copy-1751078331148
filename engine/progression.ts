import { Attribute, PlayerProfile } from './types';
export const xpForNextLevel=(level:number)=>Math.floor(100+level*level*35+level*75);
export function awardExperience(player:PlayerProfile,amount:number):PlayerProfile {
 let xp=player.xp+Math.max(0,Math.floor(amount)),level=player.level,xpToNext=player.xpToNext;
 let gained=0;while(xp>=xpToNext&&level<200){xp-=xpToNext;level++;gained++;xpToNext=xpForNextLevel(level);}
 return {...player,xp,level,xpToNext,unspentAttributePoints:(player.unspentAttributePoints||0)+gained,maxHp:player.maxHp+gained*12,hp:Math.min(player.maxHp+gained*12,player.hp+gained*12),maxStamina:player.maxStamina+gained*2,stamina:Math.min(player.maxStamina+gained*2,player.stamina+gained*2)};
}
export function spendAttributePoint(player:PlayerProfile,attribute:Attribute,points=1):PlayerProfile {
 const cost=Math.max(1,Math.floor(points));if(cost>(player.unspentAttributePoints||0))return player;
 const attributes={...player.attributes,[attribute]:player.attributes[attribute]+cost};
 const maxHp=attribute==='vigor'?player.maxHp+cost*15:player.maxHp;
 const maxStamina=attribute==='endurance'?player.maxStamina+cost*3:player.maxStamina;
 return {...player,unspentAttributePoints:player.unspentAttributePoints-cost,attributes,maxHp,hp:Math.min(maxHp,player.hp+(maxHp-player.maxHp)),maxStamina,stamina:Math.min(maxStamina,player.stamina+(maxStamina-player.maxStamina))};
}
export function createPlayer(id:string,name:string):PlayerProfile {
 return {id,name,level:1,xp:0,xpToNext:xpForNextLevel(1),unspentAttributePoints:0,attributes:{vigor:10,mind:10,endurance:10,strength:10,dexterity:10,intelligence:10,faith:10,arcane:10},hp:300,maxHp:300,stamina:100,maxStamina:100,runes:0,inventory:[],equipment:{weapon:null,head:null,chest:null,arms:null,legs:null},completedQuests:[],quests:[],discovered:['Limgrave']};
}
