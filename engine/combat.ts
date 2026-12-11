import { CombatAction, CombatState, Combatant, DamageType, StatusEffect } from './types';

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const seededRoll = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const livingTeams = (units: Combatant[]) =>
  [...new Set(units.filter((unit) => unit.alive && unit.hp > 0).map((unit) => unit.team))];

const getBattleStatus = (units: Combatant[], playerTeam?: string): CombatState['status'] => {
  const teams = livingTeams(units);
  if (teams.length > 1) return 'active';
  return playerTeam && teams.includes(playerTeam) ? 'victory' : 'defeat';
};

export function createCombat(id: string, units: Combatant[]): CombatState {
  const normalized = units.map((unit) => ({
    ...unit,
    hp: clamp(unit.hp, 0, unit.maxHp),
    stamina: clamp(unit.stamina, 0, unit.maxStamina),
    statuses: [...(unit.statuses || [])],
    alive: unit.hp > 0,
  }));
  const first = normalized
    .filter((unit) => unit.alive)
    .sort((a, b) => b.speed - a.speed || a.id.localeCompare(b.id))[0];

  return {
    id,
    round: 1,
    activeUnitId: first?.id || '',
    units: normalized,
    log: ['Battle started.'],
    status: getBattleStatus(normalized, normalized[0]?.team),
    cooldowns: {},
  };
}

function mitigation(target: Combatant, type: DamageType): number {
  return clamp((target.resistances?.[type] || 0) + target.defense / 100, 0, 0.85);
}

function applyStatus(target: Combatant, effect: StatusEffect) {
  target.statuses = [...(target.statuses || []).filter((item) => item.id !== effect.id), effect];
}

export function resolveAction(
  state: CombatState,
  actorId: string,
  action: CombatAction,
  targetIds: string[],
  seed = state.round * 97,
): CombatState {
  if (state.status !== 'active') return state;

  const actorBefore = state.units.find((unit) => unit.id === actorId);
  if (!actorBefore || !actorBefore.alive || state.activeUnitId !== actorId) {
    return { ...state, log: [...state.log, 'Invalid turn: actor is not active.'] };
  }

  const cooldownKey = actorId + ':' + action.id;
  if ((state.cooldowns[cooldownKey] || 0) > 0) {
    return { ...state, log: [...state.log, action.name + ' is still on cooldown.'] };
  }
  if (!['guard', 'wait'].includes(action.kind) && actorBefore.stamina < action.cost) {
    return { ...state, log: [...state.log, actorBefore.name + ' lacks stamina for ' + action.name + '.'] };
  }

  const units = state.units.map((unit) => ({
    ...unit,
    statuses: [...(unit.statuses || [])],
  }));
  const actor = units.find((unit) => unit.id === actorId)!;
  const log = [...state.log];
  const cooldowns = { ...state.cooldowns };

  if (action.kind === 'guard') {
    applyStatus(actor, {
      id: 'guard-' + actorId + '-' + state.round,
      type: 'guard',
      potency: 0.45,
      turns: 1,
    });
    log.push(actor.name + ' takes a guarded stance.');
  } else if (action.kind === 'wait') {
    actor.stamina = clamp(
      actor.stamina + Math.ceil(actor.maxStamina * 0.2),
      0,
      actor.maxStamina,
    );
    log.push(actor.name + ' recovers stamina.');
  } else {
    actor.stamina = Math.max(0, actor.stamina - action.cost);
    let targets = units.filter(
      (unit) => targetIds.includes(unit.id) && unit.alive && unit.team !== actor.team,
    );
    if (action.target === 'self') targets = [actor];
    if (action.target === 'all') {
      targets = units.filter((unit) => unit.alive && unit.team !== actor.team);
    }

    if (!targets.length) {
      log.push('No valid target for ' + action.name + '.');
    } else {
      targets.forEach((target, index) => {
        const accuracy = clamp((action.accuracy ?? actor.accuracy) - target.evasion, 5, 99) / 100;
        if (action.target !== 'self' && seededRoll(seed + index + actor.id.length) > accuracy) {
          log.push(actor.name + ' misses ' + target.name + '.');
          return;
        }

        const guarded = target.statuses?.some((status) => status.type === 'guard') ? 0.55 : 1;
        const rawDamage = Math.max(1, (actor.attack * action.power) / 100 - target.defense * 0.25);
        const damage = action.target === 'self'
          ? 0
          : Math.max(1, Math.floor(rawDamage * (1 - mitigation(target, action.damageType || 'physical')) * guarded));

        if (damage > 0) {
          target.hp = Math.max(0, target.hp - damage);
          target.alive = target.hp > 0;
          log.push(actor.name + ' uses ' + action.name + ' on ' + target.name + ' for ' + damage + ' damage.');
        } else {
          log.push(actor.name + ' uses ' + action.name + '.');
        }

        if (damage > 0 && action.damageType === 'bleed') {
          applyStatus(target, {
            id: 'bleed-' + state.round + '-' + target.id,
            type: 'bleed',
            potency: Math.max(1, Math.floor(target.maxHp * 0.04)),
            turns: 2,
          });
        }
        if (damage > 0 && action.damageType === 'poison') {
          applyStatus(target, {
            id: 'poison-' + state.round + '-' + target.id,
            type: 'poison',
            potency: Math.max(1, Math.floor(target.maxHp * 0.02)),
            turns: 3,
          });
        }
        if (!target.alive) log.push(target.name + ' is defeated.');
      });
    }
    if (action.cooldown) cooldowns[cooldownKey] = action.cooldown;
  }

  const playerTeam = state.units[0]?.team;
  const status = getBattleStatus(units, playerTeam);
  const turnOrder = units
    .filter((unit) => unit.alive && unit.hp > 0)
    .sort((a, b) => b.speed - a.speed || a.id.localeCompare(b.id));
  const currentIndex = turnOrder.findIndex((unit) => unit.id === actorId);
  const nextUnit = turnOrder[(currentIndex + 1 + turnOrder.length) % Math.max(1, turnOrder.length)];
  const round = nextUnit && nextUnit.id.localeCompare(actorId) <= 0
    ? state.round + 1
    : state.round;

  Object.keys(cooldowns).forEach((key) => {
    if (key.startsWith(actorId + ':') && key !== cooldownKey) {
      cooldowns[key] = Math.max(0, cooldowns[key] - 1);
    }
  });

  return {
    ...state,
    units,
    log,
    cooldowns,
    status,
    round,
    activeUnitId: status === 'active' ? (nextUnit?.id || '') : '',
  };
}

export function tickCombatStatuses(state: CombatState): CombatState {
  if (state.status !== 'active') return state;

  const log = [...state.log];
  const units = state.units.map((unit) => {
    let hp = unit.hp;
    const statuses = (unit.statuses || []).flatMap((effect) => {
      if (['bleed', 'poison', 'burn', 'rot'].includes(effect.type)) {
        hp = Math.max(0, hp - effect.potency);
        log.push(unit.name + ' suffers ' + effect.type + ' for ' + effect.potency + '.');
      }
      if (effect.turns <= 1) return [];
      return [{ ...effect, turns: effect.turns - 1 }];
    });
    return { ...unit, hp, alive: hp > 0, statuses };
  });

  const playerTeam = state.units[0]?.team;
  return {
    ...state,
    units,
    log,
    status: getBattleStatus(units, playerTeam),
    activeUnitId: getBattleStatus(units, playerTeam) === 'active' ? state.activeUnitId : '',
  };
}
