import { CombatAction, CombatState, Combatant } from './types';
import { resolveAction } from './combat';

export interface BossPhaseDefinition {
  name: string;
  healthThreshold: number;
  damageMultiplier: number;
  defenseBonus: number;
  action: CombatAction;
  telegraph: string;
}
export interface EncounterDefinition {
  id: string;
  name: string;
  phases: BossPhaseDefinition[];
}
export function getBossPhase(boss: Combatant, phases: BossPhaseDefinition[]): BossPhaseDefinition {
  const ratio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
  return [...phases].sort((a,b)=>a.healthThreshold-b.healthThreshold).find(p=>ratio<=p.healthThreshold) || phases[phases.length-1];
}
export function runEnemyTurn(state: CombatState, enemyId: string, seed = state.round * 131): CombatState {
  const enemy=state.units.find(u=>u.id===enemyId);
  if(!enemy||!enemy.alive||state.status!=='active'||state.activeUnitId!==enemyId)return state;
  const targets=state.units.filter(u=>u.alive&&u.team!==enemy.team);
  if(!targets.length)return {...state,status:'victory'};
  const target=[...targets].sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp)||a.id.localeCompare(b.id))[0];
  const wounded=enemy.hp/enemy.maxHp<0.3;
  const action:CombatAction=wounded&&enemy.stamina>=12
    ? {id:'desperate-strike',name:'Desperate Strike',kind:'skill',power:145,cost:12,damageType:'physical',accuracy:enemy.accuracy,target:'single'}
    : enemy.stamina<8
      ? {id:'recover',name:'Regain Strength',kind:'wait',power:0,cost:0,target:'self'}
      : {id:'enemy-attack',name:'Enemy Strike',kind:'attack',power:100,cost:8,damageType:'physical',accuracy:enemy.accuracy,target:'single'};
  return resolveAction(state,enemyId,action,[target.id],seed);
}
export function runBossTurn(state:CombatState,bossId:string,phase:BossPhaseDefinition,seed=state.round*173):CombatState {
  const boss=state.units.find(u=>u.id===bossId);
  if(!boss||!boss.alive||state.status!=='active'||state.activeUnitId!==bossId)return state;
  const targets=state.units.filter(u=>u.alive&&u.team!==boss.team);
  if(!targets.length)return {...state,status:'victory'};
  const target=[...targets].sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp))[0];
  const empoweredAction={...phase.action,power:Math.floor(phase.action.power*phase.damageMultiplier)};
  const prepared={...state,log:[...state.log,phase.telegraph]};
  const resolved=resolveAction(prepared,bossId,empoweredAction,[target.id],seed);
  return {...resolved,units:resolved.units.map(u=>u.id===bossId?{...u,defense:u.defense+phase.defenseBonus}:u)};
}
export function createBossPhases(baseDamage:number):BossPhaseDefinition[]{
  return [
    {name:'Opening',healthThreshold:1,damageMultiplier:1,defenseBonus:0,telegraph:'The boss studies its opponent.',action:{id:'boss-cleave',name:'Cleave',kind:'skill',power:115,cost:10,damageType:'physical',target:'single'},},
    {name:'Enraged',healthThreshold:0.6,damageMultiplier:1.25,defenseBonus:8,telegraph:'The boss roars and gathers strength!',action:{id:'boss-smash',name:'Enraged Smash',kind:'skill',power:155,cost:16,damageType:'fire',target:'single'},},
    {name:'Final Stand',healthThreshold:0.25,damageMultiplier:1.55,defenseBonus:15,telegraph:'The boss enters its final, desperate phase!',action:{id:'boss-annihilate',name:'Annihilating Blow',kind:'skill',power:190,cost:22,damageType:'lightning',target:'single'},},
  ].map(p=>({...p,action:{...p.action,power:Math.max(p.action.power,Math.floor(baseDamage/2))}}));
}
