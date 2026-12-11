import { ItemDefinition, PlayerProfile } from './types';
export interface EquipmentBonuses { attack:number; defense:number; weight:number; resistances:Record<string,number>; }
export function calculateEquipmentBonuses(player:PlayerProfile,items:Record<string,ItemDefinition>):EquipmentBonuses{
 const result:EquipmentBonuses={attack:0,defense:0,weight:0,resistances:{}};
 for(const id of Object.values(player.equipment)){if(!id)continue;const item=items[id];if(!item)continue;result.attack+=item.attack||0;result.defense+=item.defense||0;result.weight+=item.weight||0;}
 return result;
}
export function getEquipLoadRatio(player:PlayerProfile,items:Record<string,ItemDefinition>,maxLoad:number):number{
 if(maxLoad<=0)return 1;return calculateEquipmentBonuses(player,items).weight/maxLoad;
}
export function canEquip(player:PlayerProfile,item:ItemDefinition):boolean{
 return !!item.slot&&player.level>=0&&player.inventory.some(stack=>stack.itemId===item.id&&stack.quantity>0);
}
export function equipFromInventory(player:PlayerProfile,item:ItemDefinition):PlayerProfile|null{
 if(!canEquip(player,item)||!item.slot)return null;
 return {...player,equipment:{...player.equipment,[item.slot]:item.id}};
}
