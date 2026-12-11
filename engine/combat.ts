import { CombatAction, CombatState, Combatant, DamageType, StatusEffect } from './types';
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const roll=(seed:number)=>{ const x=Math.sin(seed*127.1+311.7)*43758.5453; return x-Math.floor(x); };
export function createCombat(id:string, units:Combatant[]):CombatState {
 const normalized=units.map(u=>({...u,statuses:[...(u.statuses||[])],alive:u.hp>0}));
 const first=[...normalized].filter(u=>u.alive).sort((a,b)=>b.speed-a.speed||a.id.localeCompare(b.id))[0];
 return {id,round:1,activeUnitId:first?.id||'',units:normalized,log:['Battle started.'],status:'active',cooldowns:{}};
}
function mitigation(target:Combatant,type:DamageType){return clamp((target.resistances?.[type]||0)+target.defense/100,0,0.85);}
export function resolveAction(state:CombatState,actorId:string,action:CombatAction,targetIds:string[],seed=state.round*97):CombatState {
 if(state.status!=='active') return state;
 const actor=state.units.find(u=>u.id===actorId);
 if(!actor||!actor.alive||state.activeUnitId!==actorId) return {...state,log:[...state.log,'Invalid turn: actor is not active.']};
 if(action.kind!=='guard'&&action.kind!=='wait'&&actor.stamina<action.cost) return {...state,log:[...state.log,actor.name+' lacks stamina for '+action.name+'.']};
 const units=state.units.map(u=>({...u,statuses:[...(u.statuses||[])]}));
 const source=units.find(u=>u.id===actorId)!;
 source.stamina=Math.max(0,source.stamina-(action.kind==='guard'||action.kind==='wait'?0:action.cost));
 const log=[...state.log];
 if(action.kind==='guard'){source.statuses.push({id:'guard-'+state.round,type:'guard',potency:0.45,turns:1});log.push(source.name+' takes a guarded stance.');}
 else if(action.kind==='wait'){source.stamina=clamp(source.stamina+Math.ceil(source.maxStamina*.2),0,source.maxStamina);log.push(source.name+' recovers stamina.');}
 else {
  const targets=units.filter(u=>targetIds.includes(u.id)&&u.alive&&u.team!==source.team);
  if(!targets.length) log.push('No valid target for '+action.name+'.');
  targets.forEach((target,index)=>{
   const chance=clamp((action.accuracy??source.accuracy)-target.evasion,5,99)/100;
   if(roll(seed+index+source.id.length)>chance){log.push(source.name+' misses '+target.name+'.');return;}
   const guard=target.statuses?.some(s=>s.type==='guard')?0.55:1;
   const raw=Math.max(1,(source.attack*action.power/100)-target.defense*.25);
   const damage=Math.max(1,Math.floor(raw*(1-mitigation(target,action.damageType||'physical'))*guard));
   target.hp=Math.max(0,target.hp-damage);target.alive=target.hp>0;
   log.push(source.name+' uses '+action.name+' on '+target.name+' for '+damage+' damage.');
   if(action.damageType==='bleed'&&damage>0)target.statuses?.push({id:'bleed-'+state.round,type:'bleed',potency:Math.max(1,Math.floor(target.maxHp*.04)),turns:2});
   if(action.damageType==='poison'&&damage>0)target.statuses?.push({id:'poison-'+state.round,type:'poison',potency:Math.max(1,Math.floor(target.maxHp*.02)),turns:3});
   if(!target.alive)log.push(target.name+' is defeated.');
  });
 }
 const livingTeams=[...new Set(units.filter(u=>u.alive).map(u=>u.team))];
 const playerTeam=state.units[0]?.team;\n const status=livingTeams.length<=1?(livingTeams.includes(playerTeam)?'victory':'defeat'):'active';
 const next=units.filter(u=>u.alive).sort((a,b)=>b.speed-a.speed||a.id.localeCompare(b.id));
 const currentIndex=next.findIndex(u=>u.id===actorId);
 const nextUnit=next[(currentIndex+1+next.length)%Math.max(1,next.length)];
 const round=nextUnit&&nextUnit.id.localeCompare(actorId)<=0?state.round+1:state.round;
 return {...state,units,log,status,round,activeUnitId:status==='active'?(nextUnit?.id||''):''};
}
export function tickCombatStatuses(state:CombatState):CombatState {
 const log=[...state.log];
 const units=state.units.map(u=>{let hp=u.hp;const statuses=(u.statuses||[]).flatMap(s=>{if(s.type==='bleed'||s.type==='poison'||s.type==='burn'||s.type==='rot'){hp=Math.max(0,hp-s.potency);log.push(u.name+' suffers '+s.type+' for '+s.potency+'.');}if(s.turns<=1)return [];return [{...s,turns:s.turns-1}];});return {...u,hp,alive:hp>0,statuses};});
 const playerTeam=state.units[0]?.team;\n const livingTeams=[...new Set(units.filter(u=>u.alive).map(u=>u.team))];\n const status:CombatState['status']=livingTeams.length>1?'active':livingTeams.includes(playerTeam)?'victory':'defeat';\n return {...state,units,log,status};
}
