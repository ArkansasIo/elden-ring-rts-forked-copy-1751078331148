import { ItemDefinition, ItemStack, PlayerProfile } from './types';
import { addItem, removeItem } from './inventory';
export interface MerchantOffer { itemId:string; stock:number; buyPrice:number; sellPrice:number; }
export interface MerchantState { id:string; name:string; offers:MerchantOffer[]; }
export function buyFromMerchant(player:PlayerProfile,merchant:MerchantState,item:ItemDefinition,quantity=1):{player:PlayerProfile;merchant:MerchantState}|null{
 const count=Math.max(1,Math.floor(quantity));const offer=merchant.offers.find(o=>o.itemId===item.id);
 if(!offer||offer.stock<count||player.runes<offer.buyPrice*count)return null;
 return {player:{...player,runes:player.runes-offer.buyPrice*count,inventory:addItem(player.inventory,item.id,count,item.maxStack)},merchant:{...merchant,offers:merchant.offers.map(o=>o.itemId===item.id?{...o,stock:o.stock-count}:o)}};
}
export function sellToMerchant(player:PlayerProfile,merchant:MerchantState,item:ItemDefinition,quantity=1):{player:PlayerProfile;merchant:MerchantState}|null{
 const count=Math.max(1,Math.floor(quantity));const inventory=removeItem(player.inventory,item.id,count);if(!inventory)return null;
 const existing=merchant.offers.find(o=>o.itemId===item.id);
 const offer:MerchantOffer=existing?{...existing,stock:existing.stock+count}:{itemId:item.id,stock:count,buyPrice:Math.max(item.value*2,1),sellPrice:Math.max(Math.floor(item.value*.5),1)};
 return {player:{...player,inventory,runes:player.runes+offer.sellPrice*count},merchant:{...merchant,offers:existing?merchant.offers.map(o=>o.itemId===item.id?offer:o):[...merchant.offers,offer]}};
}
