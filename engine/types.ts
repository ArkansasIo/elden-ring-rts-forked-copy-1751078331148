export type Attribute = 'vigor'|'mind'|'endurance'|'strength'|'dexterity'|'intelligence'|'faith'|'arcane';
export type DamageType = 'physical'|'magic'|'fire'|'lightning'|'holy'|'bleed'|'frost'|'poison'|'rot';
export type Rarity = 'common'|'uncommon'|'rare'|'epic'|'legendary'|'mythic';
export interface Combatant { id:string; name:string; team:string; level:number; hp:number; maxHp:number; stamina:number; maxStamina:number; attack:number; defense:number; speed:number; accuracy:number; evasion:number; resistances?:Partial<Record<DamageType,number>>; statuses?:StatusEffect[]; alive?:boolean; }
export interface StatusEffect { id:string; type:'bleed'|'poison'|'burn'|'frost'|'stun'|'guard'|'regeneration'; potency:number; turns:number; }
export interface CombatAction { id:string; name:string; kind:'attack'|'skill'|'spell'|'guard'|'item'|'wait'; power:number; cost:number; damageType?:DamageType; accuracy?:number; target:'single'|'all'|'self'; cooldown?:number; }
export interface CombatState { id:string; round:number; activeUnitId:string; units:Combatant[]; log:string[]; status:'active'|'victory'|'defeat'; cooldowns:Record<string,number>; }
export interface ItemStack { itemId:string; quantity:number; }
export interface ItemDefinition { id:string; name:string; rarity:Rarity; type:'weapon'|'armor'|'consumable'|'material'|'key'; slot?:string; attack?:number; defense?:number; weight?:number; value:number; maxStack:number; effects?:{resource?:'hp'|'stamina'|'runes'; amount:number}[]; }
export interface Recipe { id:string; name:string; ingredients:ItemStack[]; output:ItemStack; goldCost?:number; requiredLevel?:number; }
export interface QuestObjective { id:string; kind:'kill'|'collect'|'visit'|'interact'|'craft'; target:string; current:number; required:number; }
export interface QuestDefinition { id:string; title:string; description:string; level:number; prerequisites?:string[]; objectives:QuestObjective[]; rewards:{xp:number;runes:number;items?:ItemStack[]}; }
export interface QuestProgress { questId:string; status:'available'|'active'|'complete'|'failed'; objectives:QuestObjective[]; }
export interface PlayerProfile { id:string; name:string; level:number; xp:number; xpToNext:number; unspentAttributePoints:number; attributes:Record<Attribute,number>; hp:number; maxHp:number; stamina:number; maxStamina:number; runes:number; inventory:ItemStack[]; equipment:Record<string,string|null>; completedQuests:string[]; quests:QuestProgress[]; discovered:string[]; }
