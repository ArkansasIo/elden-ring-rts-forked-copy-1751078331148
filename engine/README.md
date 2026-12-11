# Game Logic Engine

Pure TypeScript game systems for the Elden Ring RTS prototype. These modules are intentionally separated from screen components so UI screens can call tested, deterministic game rules instead of maintaining isolated demo state.

## Systems
- Tactical combat: initiative, turn validation, stamina costs, accuracy/evasion, defense/resistance mitigation, guard, damage-over-time statuses, defeat and victory.
- Progression: player creation, level thresholds, XP overflow, stat-point allocation, health/stamina growth.
- Inventory: stack-safe item grants, atomic removals, equip validation, crafting ingredient/currency checks, consumable effects.
- Quests: level/prerequisite gates, acceptance, objective event progress, completion checks and reward claims.
- World: connected-node traversal, discovery, fast-travel unlocks, world flags.
- Persistence: versioned AsyncStorage saves, listing, loading and deletion.

## Example
```ts
import { createPlayer, awardExperience, addItem, saveProfile } from './engine';
let player = createPlayer('hero-1', 'Tarnished');
player = awardExperience(player, 500);
player = { ...player, inventory: addItem(player.inventory, 'smithing-stone-1', 3) };
await saveProfile(player);
```

Combat is a local single-device simulation. Real-time online multiplayer, authoritative servers, matchmaking, anti-cheat, and cross-device cloud saves require a backend and are not implied by these client-side systems.
