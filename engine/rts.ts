export type RTSUnitRole = 'infantry' | 'cavalry' | 'archer' | 'mage' | 'siege' | 'commander';
export type RTSOrder = 'idle' | 'move' | 'attack' | 'hold' | 'retreat';
export type RTSFormation = 'line' | 'column' | 'wedge' | 'circle' | 'shield_wall';

export interface RTSPosition { x: number; y: number; }
export interface RTSUnit {
  id: string;
  name: string;
  team: string;
  role: RTSUnitRole;
  position: RTSPosition;
  destination?: RTSPosition;
  order: RTSOrder;
  targetId?: string;
  health: number;
  maxHealth: number;
  damage: number;
  range: number;
  moveSpeed: number;
  attackSpeed: number;
  attackCooldown: number;
  alive: boolean;
}
export interface RTSArmy {
  units: RTSUnit[];
  formations: Record<string, RTSFormation>;
  elapsedSeconds: number;
  log: string[];
}

const distance = (a: RTSPosition, b: RTSPosition) =>
  Math.hypot(a.x - b.x, a.y - b.y);

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function createRTSArmy(units: RTSUnit[]): RTSArmy {
  return {
    units: units.map((unit) => ({
      ...unit,
      health: clamp(unit.health, 0, unit.maxHealth),
      attackCooldown: Math.max(0, unit.attackCooldown || 0),
      alive: unit.alive && unit.health > 0,
    })),
    formations: {},
    elapsedSeconds: 0,
    log: ['Battlefield deployed.'],
  };
}

export function issueMoveOrder(
  army: RTSArmy,
  unitIds: string[],
  destination: RTSPosition,
): RTSArmy {
  const selected = new Set(unitIds);
  return {
    ...army,
    units: army.units.map((unit) =>
      selected.has(unit.id) && unit.alive
        ? { ...unit, order: 'move', destination: { ...destination }, targetId: undefined }
        : unit,
    ),
    log: [...army.log, 'Move order issued to ' + unitIds.length + ' unit(s).'],
  };
}

export function issueAttackOrder(
  army: RTSArmy,
  unitIds: string[],
  targetId: string,
): RTSArmy {
  const target = army.units.find((unit) => unit.id === targetId && unit.alive);
  if (!target) return { ...army, log: [...army.log, 'Attack order rejected: target unavailable.'] };
  const selected = new Set(unitIds);
  return {
    ...army,
    units: army.units.map((unit) =>
      selected.has(unit.id) && unit.alive && unit.team !== target.team
        ? { ...unit, order: 'attack', targetId, destination: undefined }
        : unit,
    ),
    log: [...army.log, target.name + ' targeted by ' + unitIds.length + ' unit(s).'],
  };
}

export function setFormation(
  army: RTSArmy,
  team: string,
  formation: RTSFormation,
): RTSArmy {
  return {
    ...army,
    formations: { ...army.formations, [team]: formation },
    log: [...army.log, team + ' army formed into ' + formation.replace('_', ' ') + '.'],
  };
}

export function tickRTSBattle(army: RTSArmy, deltaSeconds: number): RTSArmy {
  const dt = clamp(deltaSeconds, 0, 0.25);
  if (dt === 0) return army;

  const snapshot = army.units.map((unit) => ({ ...unit, position: { ...unit.position } }));
  const byId = new Map(snapshot.map((unit) => [unit.id, unit]));
  const events: string[] = [];

  const units = snapshot.map((unit) => {
    if (!unit.alive || unit.health <= 0) return unit;
    let next = { ...unit, attackCooldown: Math.max(0, unit.attackCooldown - dt) };

    if (next.order === 'move' && next.destination) {
      const dx = next.destination.x - next.position.x;
      const dy = next.destination.y - next.position.y;
      const remaining = Math.hypot(dx, dy);
      const step = next.moveSpeed * dt;
      if (remaining <= step || remaining < 0.001) {
        next.position = { ...next.destination };
        next.destination = undefined;
        next.order = 'idle';
      } else {
        next.position = {
          x: next.position.x + (dx / remaining) * step,
          y: next.position.y + (dy / remaining) * step,
        };
      }
    }

    if (next.order === 'attack' && next.targetId && next.attackCooldown <= 0) {
      const target = byId.get(next.targetId);
      if (!target || !target.alive || target.health <= 0 || target.team === next.team) {
        next.order = 'idle';
        next.targetId = undefined;
      } else if (distance(next.position, target.position) <= next.range) {
        target.health = Math.max(0, target.health - Math.max(1, next.damage));
        target.alive = target.health > 0;
        next.attackCooldown = Math.max(0.1, next.attackSpeed);
        events.push(next.name + ' hits ' + target.name + ' for ' + next.damage + '.');
        if (!target.alive) events.push(target.name + ' has fallen.');
      } else {
        const dx = target.position.x - next.position.x;
        const dy = target.position.y - next.position.y;
        const remaining = Math.hypot(dx, dy);
        const step = next.moveSpeed * dt;
        if (remaining > 0.001) {
          next.position = {
            x: next.position.x + (dx / remaining) * Math.min(step, remaining - next.range * 0.8),
            y: next.position.y + (dy / remaining) * Math.min(step, remaining - next.range * 0.8),
          };
        }
      }
    }
    return next;
  });

  const teamsAlive = [...new Set(units.filter((unit) => unit.alive).map((unit) => unit.team))];
  const log = [...army.log, ...events].slice(-100);
  if (teamsAlive.length <= 1 && army.units.some((unit) => unit.alive)) {
    log.push(teamsAlive[0] ? teamsAlive[0] + ' controls the battlefield.' : 'The battlefield is silent.');
  }
  return { ...army, units, elapsedSeconds: army.elapsedSeconds + dt, log };
}

export function getRTSBattleWinner(army: RTSArmy): string | null {
  const teams = [...new Set(army.units.filter((unit) => unit.alive && unit.health > 0).map((unit) => unit.team))];
  return teams.length === 1 ? teams[0] : null;
}
