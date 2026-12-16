import {
  CombatStats,
  EquipSlot,
  EquipmentItem,
  OwnedCompanion,
  Rarity,
} from '../types/game';
import { EQUIPMENT_MAP } from '../data/equipment';
import { COMPANION_MAP, RELIC_MAP } from '../data/companions';
import { SKILL_MAP } from '../data/skills';

export const RARITY_STAT_MULT: Record<Rarity, number> = {
  common: 1.0,
  uncommon: 1.35,
  rare: 1.85,
  epic: 2.6,
  legendary: 3.8,
  mythic: 5.5,
};

export function getEquipmentStats(item: EquipmentItem): {
  atk: number;
  hp: number;
  def: number;
  bonusStat?: Partial<CombatStats>;
} {
  const tpl = EQUIPMENT_MAP[item.templateId];
  if (!tpl) {
    return { atk: 0, hp: 0, def: 0 };
  }
  const rMult = RARITY_STAT_MULT[item.rarity];
  const lvlMult = 1 + (item.level - 1) * 0.14;
  return {
    atk: Math.round(tpl.baseAtk * rMult * lvlMult),
    hp: Math.round(tpl.baseHp * rMult * lvlMult),
    def: Math.round(tpl.baseDef * rMult * lvlMult),
    bonusStat: tpl.bonusStat,
  };
}

export function getCompanionStats(comp: OwnedCompanion): {
  atk: number;
  hp: number;
  def: number;
  speed: number;
} {
  const tpl = COMPANION_MAP[comp.templateId];
  if (!tpl) {
    return { atk: 0, hp: 0, def: 0, speed: 0 };
  }
  const rMult = 0.7 + RARITY_STAT_MULT[comp.rarity] * 0.35;
  const lvlMult = 1 + (comp.level - 1) * 0.12;
  const starMult = 1 + (comp.stars - 1) * 0.28;
  const total = rMult * lvlMult * starMult;
  return {
    atk: Math.round(tpl.baseAtk * total),
    hp: Math.round(tpl.baseHp * total),
    def: Math.round(tpl.baseDef * total),
    speed: Math.round(tpl.baseSpeed * (1 + (comp.stars - 1) * 0.15)),
  };
}

export interface PlayerStatsInput {
  playerLevel: number;
  equippedGear: Partial<Record<EquipSlot, EquipmentItem>>;
  equippedPet?: OwnedCompanion;
  equippedHeroes: OwnedCompanion[];
  equippedMount?: OwnedCompanion;
  equippedArtifact?: OwnedCompanion;
  ownedRelics: string[];
  vipLevel: number;
  runSkills?: Record<string, number>;
  runBonusAtkPct?: number;
  runBonusDefPct?: number;
}

export function calculatePlayerStats(input: PlayerStatsInput): CombatStats {
  const stats: CombatStats = {
    atk: 45 + (input.playerLevel - 1) * 8,
    hp: 320 + (input.playerLevel - 1) * 45,
    def: 10 + (input.playerLevel - 1) * 2,
    critRate: 0.1,
    critDmg: 1.6,
    comboRate: 0.08,
    counterRate: 0.06,
    lifesteal: 0.02,
    dodgeRate: 0.05,
    speed: 20 + Math.floor(input.playerLevel * 0.6),
  };

  // Equipped gear (6 slots)
  for (const item of Object.values(input.equippedGear)) {
    if (!item) continue;
    const eq = getEquipmentStats(item);
    stats.atk += eq.atk;
    stats.hp += eq.hp;
    stats.def += eq.def;
    if (eq.bonusStat) {
      const rarityBonusScale = 1 + (RARITY_STAT_MULT[item.rarity] - 1) * 0.18;
      if (eq.bonusStat.critRate) stats.critRate += eq.bonusStat.critRate * rarityBonusScale;
      if (eq.bonusStat.critDmg) stats.critDmg += eq.bonusStat.critDmg * rarityBonusScale;
      if (eq.bonusStat.comboRate) stats.comboRate += eq.bonusStat.comboRate * rarityBonusScale;
      if (eq.bonusStat.counterRate) stats.counterRate += eq.bonusStat.counterRate * rarityBonusScale;
      if (eq.bonusStat.lifesteal) stats.lifesteal += eq.bonusStat.lifesteal * rarityBonusScale;
      if (eq.bonusStat.dodgeRate) stats.dodgeRate += eq.bonusStat.dodgeRate * rarityBonusScale;
      if (eq.bonusStat.speed) stats.speed += Math.round(eq.bonusStat.speed * rarityBonusScale);
    }
  }

  // Active companions
  const activeComps: OwnedCompanion[] = [];
  if (input.equippedPet) activeComps.push(input.equippedPet);
  for (const hero of input.equippedHeroes.slice(0, 2)) {
    activeComps.push(hero);
  }
  if (input.equippedMount) activeComps.push(input.equippedMount);
  if (input.equippedArtifact) activeComps.push(input.equippedArtifact);

  for (const comp of activeComps) {
    const cs = getCompanionStats(comp);
    stats.atk += cs.atk;
    stats.hp += cs.hp;
    stats.def += cs.def;
    stats.speed += cs.speed;
  }

  // Relics (permanent collection bonuses)
  for (const relicId of input.ownedRelics) {
    const relic = RELIC_MAP[relicId];
    if (!relic) continue;
    stats.atk += relic.atkBonus;
    stats.hp += relic.hpBonus;
    stats.def += relic.defBonus;
    if (relic.critBonus) stats.critRate += relic.critBonus;
  }

  // VIP small permanent aura (+2% base ATK/HP per VIP level)
  if (input.vipLevel > 0) {
    const vipMult = 1 + input.vipLevel * 0.025;
    stats.atk = Math.round(stats.atk * vipMult);
    stats.hp = Math.round(stats.hp * vipMult);
    stats.def = Math.round(stats.def * vipMult);
  }

  // Roguelike run skills
  let atkPct = input.runBonusAtkPct ?? 0;
  let hpPct = 0;
  let defPct = input.runBonusDefPct ?? 0;

  if (input.runSkills) {
    for (const [skillId, stacks] of Object.entries(input.runSkills)) {
      const sk = SKILL_MAP[skillId];
      if (!sk || stacks <= 0) continue;
      if (sk.atkPctBonus) atkPct += sk.atkPctBonus * stacks;
      if (sk.hpPctBonus) hpPct += sk.hpPctBonus * stacks;
      if (sk.defPctBonus) defPct += sk.defPctBonus * stacks;
      if (sk.statEffects) {
        if (sk.statEffects.critRate) stats.critRate += sk.statEffects.critRate * stacks;
        if (sk.statEffects.critDmg) stats.critDmg += sk.statEffects.critDmg * stacks;
        if (sk.statEffects.comboRate) stats.comboRate += sk.statEffects.comboRate * stacks;
        if (sk.statEffects.counterRate) stats.counterRate += sk.statEffects.counterRate * stacks;
        if (sk.statEffects.lifesteal) stats.lifesteal += sk.statEffects.lifesteal * stacks;
        if (sk.statEffects.dodgeRate) stats.dodgeRate += sk.statEffects.dodgeRate * stacks;
        if (sk.statEffects.speed) stats.speed += sk.statEffects.speed * stacks;
      }
    }
  }

  stats.atk = Math.round(stats.atk * (1 + atkPct));
  stats.hp = Math.round(stats.hp * (1 + hpPct));
  stats.def = Math.round(stats.def * (1 + defPct));

  // Clamp probability caps cleanly
  stats.critRate = Math.min(0.9, stats.critRate);
  stats.comboRate = Math.min(0.75, stats.comboRate);
  stats.counterRate = Math.min(0.75, stats.counterRate);
  stats.dodgeRate = Math.min(0.65, stats.dodgeRate);
  stats.lifesteal = Math.min(0.5, stats.lifesteal);

  return stats;
}

export function calculateCombatPower(stats: CombatStats): number {
  const base =
    stats.atk * 5.2 +
    stats.hp * 0.75 +
    stats.def * 4.5 +
    stats.speed * 3.0;
  const mult =
    1 +
    stats.critRate * (stats.critDmg - 1) * 0.8 +
    stats.comboRate * 0.65 +
    stats.counterRate * 0.45 +
    stats.dodgeRate * 0.55 +
    stats.lifesteal * 0.7;
  return Math.round(base * mult);
}
