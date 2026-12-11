import React,{useMemo,useState} from 'react';
import {View,Text,StyleSheet,TouchableOpacity,ScrollView} from 'react-native';
import {useGameContext} from '../context/GameContext';
import {CombatAction,CombatState,Combatant} from '../engine/types';
import {createCombat,resolveAction} from '../engine/combat';
import {createBossPhases,getBossPhase,runBossTurn} from '../engine/encounters';

const BOSS_ID='stormveil-guardian';
const BOSS_PHASES=createBossPhases(70);
function makePlayer(player:any):Combatant{
 const stats=player.stats;
 const level=player.progress.level;
 return {id:player.id,name:player.name,team:'heroes',level,hp:player.resources.health,maxHp:player.resources.maxHealth,stamina:player.resources.stamina,maxStamina:player.resources.maxStamina,attack:Math.floor(18+stats.strength*2+stats.dexterity),defense:Math.floor(stats.vigor+stats.endurance),speed:Math.floor(10+stats.dexterity),accuracy:82+Math.min(12,stats.dexterity),evasion:Math.floor(stats.dexterity/2),statuses:[]};
}
function makeBoss():Combatant{return {id:BOSS_ID,name:'Stormveil Warden',team:'enemies',level:25,hp:1800,maxHp:1800,stamina:120,maxStamina:120,attack:62,defense:28,speed:8,accuracy:78,evasion:8,statuses:[]};}
export default function CombatEncounterScreen(){
 const {player,updatePlayerResources,updatePlayerProgress,setGameMessage}=useGameContext();
 const [battle,setBattle]=useState<CombatState|null>(null);
 const [rewardClaimed,setRewardClaimed]=useState(false);
 const phase=useMemo(()=>{if(!battle)return null;const boss=battle.units.find(u=>u.id===BOSS_ID);return boss?getBossPhase(boss,BOSS_PHASES):null;},[battle]);
 if(!player)return <View style={styles.container}><Text style={styles.title}>Create a character first</Text><Text style={styles.copy}>Your character is required before entering combat.</Text></View>;
 const start=()=>{const recovered={...player,resources:{...player.resources,health:player.resources.health>0?player.resources.health:player.resources.maxHealth,stamina:player.resources.maxStamina}};updatePlayerResources({health:recovered.resources.health,stamina:recovered.resources.stamina});setBattle(createCombat('stormveil-encounter',[makePlayer(recovered),makeBoss()]));setRewardClaimed(false);};
 const takeTurn=(action:CombatAction)=>{
  if(!battle)return;
  const current=battle.units.find(u=>u.id===player.id);
  if(!current||battle.activeUnitId!==player.id)return;
  let next=resolveAction(battle,player.id,action,[BOSS_ID],Date.now()%100000);
  if(next.status==='active'&&next.activeUnitId===BOSS_ID){
   const boss=next.units.find(u=>u.id===BOSS_ID)!;
   next=runBossTurn(next,BOSS_ID,getBossPhase(boss,BOSS_PHASES),Date.now()%100000);
  }
  setBattle(next);
  const hero=next.units.find(u=>u.id===player.id);
  if(hero)updatePlayerResources({health:hero.hp,stamina:hero.stamina});
  if(next.status==='defeat'){\n   updatePlayerResources({health:player.resources.maxHealth,stamina:player.resources.maxStamina});\n   setGameMessage('You were defeated. You have been returned to the Site of Grace.');\n  }\n  if(next.status==='victory'&&!rewardClaimed){
   updatePlayerResources({health:hero?.hp??player.resources.health,stamina:hero?.stamina??player.resources.stamina,runes:player.resources.runes+2500});
   updatePlayerProgress({experience:player.progress.experience+1200,defeatedBosses:[...player.progress.defeatedBosses,BOSS_ID]});
   setRewardClaimed(true);setGameMessage('Stormveil Warden defeated. 2,500 runes and 1,200 XP earned.');
  }
 };
 const hero=battle?.units.find(u=>u.id===player.id);
 const boss=battle?.units.find(u=>u.id===BOSS_ID);
 const action=(id:string,name:string,power:number,cost:number,kind:'attack'|'skill'='attack'):CombatAction=>({id,name,power,cost,kind,damageType:'physical',target:'single'});
 return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
  <Text style={styles.eyebrow}>STORMVEIL CASTLE • ENCOUNTER</Text>
  <Text style={styles.title}>The Stormveil Warden</Text>
  <Text style={styles.copy}>A tactical turn-based boss encounter. Watch the boss health thresholds and manage stamina.</Text>
  {!battle||battle.status!=='active'?<TouchableOpacity style={styles.primary} onPress={start}><Text style={styles.buttonText}>{battle?.status==='victory'?'Fight Again':'Begin Encounter'}</Text></TouchableOpacity>:null}
  {battle&&<View style={styles.panel}>
   <Text style={styles.section}>BATTLE STATUS · ROUND {battle.round}</Text>
   <Text style={styles.unit}> {hero?.name} · HP {hero?.hp}/{hero?.maxHp} · Stamina {hero?.stamina}/{hero?.maxStamina}</Text>
   <View style={styles.track}><View style={[styles.fill,{width:(Math.max(0,(hero?.hp||0)/(hero?.maxHp||1))*100)+'%'}]}/></View>
   <Text style={styles.unit}>Stormveil Warden · HP {boss?.hp}/{boss?.maxHp}</Text>
   <View style={styles.track}><View style={[styles.fill,styles.bossFill,{width:(Math.max(0,(boss?.hp||0)/(boss?.maxHp||1))*100)+'%'}]}/></View>
   {phase&&boss?.alive&&<Text style={styles.phase}>PHASE: {phase.name} — {phase.telegraph}</Text>}
   {battle.status==='active'&&<View style={styles.actions}>
    <TouchableOpacity style={styles.action} disabled={battle.activeUnitId!==player.id} onPress={()=>takeTurn(action('quick-strike','Quick Strike',100,8))}><Text style={styles.buttonText}>Quick Strike · 8 STA</Text></TouchableOpacity>
    <TouchableOpacity style={styles.action} disabled={battle.activeUnitId!==player.id} onPress={()=>takeTurn(action('heavy-blow','Heavy Blow',175,20,'skill'))}><Text style={styles.buttonText}>Heavy Blow · 20 STA</Text></TouchableOpacity>
    <TouchableOpacity style={styles.action} disabled={battle.activeUnitId!==player.id} onPress={()=>takeTurn({id:'guard',name:'Guard',kind:'guard',power:0,cost:0,target:'self'})}><Text style={styles.buttonText}>Guard</Text></TouchableOpacity>
    <TouchableOpacity style={styles.action} disabled={battle.activeUnitId!==player.id} onPress={()=>takeTurn({id:'recover',name:'Recover',kind:'wait',power:0,cost:0,target:'self'})}><Text style={styles.buttonText}>Recover stamina</Text></TouchableOpacity>
   </View>}
   {battle.status!=='active'&&<Text style={styles.result}>{battle.status==='victory'?'VICTORY — Rewards claimed':'DEFEAT — Recover and try again'}</Text>}
   <Text style={styles.section}>COMBAT LOG</Text>
   {battle.log.slice(-10).reverse().map((line,index)=><Text key={index} style={styles.log}>{line}</Text>)}
  </View>}
 </ScrollView>;
}
const styles=StyleSheet.create({container:{flex:1,backgroundColor:'#111318'},content:{padding:20,paddingBottom:40},eyebrow:{color:'#b59a56',fontSize:11,letterSpacing:2,marginBottom:10},title:{color:'#f3e8c8',fontSize:27,fontWeight:'800',marginBottom:10},copy:{color:'#a9a9a9',fontSize:14,lineHeight:21,marginBottom:18},panel:{backgroundColor:'#1c2028',borderColor:'#5e4b2d',borderWidth:1,borderRadius:12,padding:16,marginTop:18},section:{color:'#d4af62',fontSize:12,fontWeight:'800',letterSpacing:1.4,marginTop:8,marginBottom:12},unit:{color:'#f0e8d7',fontSize:14,marginTop:10},track:{height:10,backgroundColor:'#3b3d43',borderRadius:8,overflow:'hidden',marginTop:7},fill:{height:'100%',backgroundColor:'#55a66a'},bossFill:{backgroundColor:'#b64b42'},phase:{color:'#e7bd69',fontSize:12,lineHeight:18,marginTop:14},actions:{gap:9,marginTop:18},action:{backgroundColor:'#343b48',borderWidth:1,borderColor:'#79643d',borderRadius:8,padding:13},primary:{backgroundColor:'#856b37',padding:15,borderRadius:8,alignItems:'center'},buttonText:{color:'#fff1d0',fontWeight:'700',textAlign:'center'},result:{color:'#e6c875',fontWeight:'900',fontSize:18,marginVertical:18},log:{color:'#c4c5c8',fontSize:12,lineHeight:18,borderBottomColor:'#30343b',borderBottomWidth:1,paddingVertical:5}});
