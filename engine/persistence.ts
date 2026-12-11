import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlayerProfile } from './types';
const SAVE_PREFIX='elden-rts:save:';
const INDEX_KEY='elden-rts:saves';
export interface SaveSlot {id:string;name:string;updatedAt:string;level:number;}
export async function saveProfile(player:PlayerProfile):Promise<SaveSlot>{const slot={id:player.id,name:player.name,updatedAt:new Date().toISOString(),level:player.level};await AsyncStorage.setItem(SAVE_PREFIX+player.id,JSON.stringify({version:1,slot,player}));const raw=await AsyncStorage.getItem(INDEX_KEY);const existing:SaveSlot[]=raw?JSON.parse(raw):[];await AsyncStorage.setItem(INDEX_KEY,JSON.stringify([slot,...existing.filter(s=>s.id!==slot.id)]));return slot;}
export async function loadProfile(id:string):Promise<PlayerProfile|null>{const raw=await AsyncStorage.getItem(SAVE_PREFIX+id);if(!raw)return null;const parsed=JSON.parse(raw);if(parsed.version!==1||!parsed.player?.id)return null;return parsed.player as PlayerProfile;}
export async function listSaves():Promise<SaveSlot[]>{const raw=await AsyncStorage.getItem(INDEX_KEY);return raw?JSON.parse(raw):[];}
export async function deleteProfileSave(id:string):Promise<void>{await AsyncStorage.removeItem(SAVE_PREFIX+id);const slots=await listSaves();await AsyncStorage.setItem(INDEX_KEY,JSON.stringify(slots.filter(s=>s.id!==id)));}
