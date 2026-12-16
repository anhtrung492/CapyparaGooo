import {
  BattleResult,
  BattleStep,
  CombatStats,
  MonsterTemplate,
  OwnedCompanion,
} from '../types/game';
import { COMPANION_MAP } from '../data/companions';
import { defaultRng, RngFn } from './rng';

export interface SimulateBattleInput {
  playerStats: CombatStats;
  playerCurrentHp?: number;
  playerName?: string;
  enemy: MonsterTemplate;
  equippedPet?: OwnedCompanion;
  equippedHeroes?: OwnedCompanion[];
  equippedMount?: OwnedCompanion;
  equippedArtifact?: OwnedCompanion;
  runSkills?: Record<string, number>;
  canRevive?: boolean;
  context?: BattleResult['context'];
  rng?: RngFn;
}

const MAX_TURNS = 30;

function computeDamage(rawAtk: number, targetDef: number, rng: RngFn): number {
  const variance = 0.92 + rng() * 0.16;
  const mitigation = 100 / (100 + Math.max(0, targetDef) * 1.4);
  return Math.max(1, Math.round(rawAtk * mitigation * variance));
}

export function simulateBattle(input: SimulateBattleInput): BattleResult {
  const rng = input.rng ?? defaultRng;
  const skills = input.runSkills ?? {};
  const playerStats = input.playerStats;
  const enemy = input.enemy;

  const maxPlayerHp = playerStats.hp;
  let playerHp = Math.min(maxPlayerHp, input.playerCurrentHp ?? maxPlayerHp);
  let playerShield = 0;

  // Start shield roguelike trigger
  const startShieldStacks = skills['sk_start_shield'] ?? 0;
  if (startShieldStacks > 0) {
    playerShield = Math.round(maxPlayerHp * 0.25 * startShieldStacks);
  }

  const maxEnemyHp = enemy.hp;
  let enemyHp = maxEnemyHp;
  let totalDamageDealt = 0;
  let reviveAvailable = Boolean(input.canRevive && (skills['sk_phoenix_revive'] ?? 0) > 0);
  let tempCritBuff = 0;

  const playerStart = {
    name: input.playerName ?? 'Caby Dũng Sĩ',
    icon: '🦫',
    image: 'assets/capy-hero.jpg',
    hp: playerHp,
    maxHp: maxPlayerHp,
    shield: playerShield,
    atk: playerStats.atk,
    def: playerStats.def,
    speed: playerStats.speed,
  };

  const enemyStart = {
    name: enemy.name,
    icon: enemy.icon,
    image: enemy.image,
    hp: enemyHp,
    maxHp: maxEnemyHp,
    shield: 0,
    atk: enemy.atk,
    def: enemy.def,
    speed: enemy.speed,
  };

  const steps: BattleStep[] = [];

  const applyDamageToEnemy = (dmg: number) => {
    const actual = Math.max(1, Math.round(dmg));
    enemyHp = Math.max(0, enemyHp - actual);
    totalDamageDealt += actual;
    return actual;
  };

  const applyDamageToPlayer = (dmg: number) => {
    let remaining = Math.max(1, Math.round(dmg));
    if (playerShield > 0) {
      const absorbed = Math.min(playerShield, remaining);
      playerShield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      playerHp = Math.max(0, playerHp - remaining);
    }
    return Math.max(1, Math.round(dmg));
  };

  const checkPlayerRevive = (turn: number) => {
    if (playerHp <= 0 && reviveAvailable) {
      reviveAvailable = false;
      const healAmt = Math.round(maxPlayerHp * 0.55);
      playerHp = healAmt;
      steps.push({
        turn,
        actor: 'player',
        actorName: playerStart.name,
        actorIcon: '🐦‍🔥',
        actionType: 'revive',
        damage: 0,
        heal: healAmt,
        shieldGain: 0,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `Phượng Hoàng Tái Sinh! Caby hồi sinh với ${healAmt} máu!`,
      });
    }
  };

  const getRageBonus = () => {
    const stacks = skills['sk_rage_blood'] ?? 0;
    if (stacks <= 0) return 1;
    const missingRatio = Math.max(0, 1 - playerHp / maxPlayerHp);
    return 1 + missingRatio * 0.6 * stacks;
  };

  const performPlayerAttack = (turn: number, isCombo = false, isCounter = false) => {
    if (enemyHp <= 0 || playerHp <= 0) return;

    // Enemy dodge check
    if (!isCounter && rng() < enemy.dodgeRate) {
      steps.push({
        turn,
        actor: 'player',
        actorName: playerStart.name,
        actorIcon: '🦫',
        actionType: 'dodge',
        damage: 0,
        heal: 0,
        shieldGain: 0,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `${enemy.name} né tránh đòn đánh của Caby!`,
      });
      return;
    }

    const effCritRate = Math.min(0.95, playerStats.critRate + tempCritBuff);
    const isCrit = rng() < effCritRate;
    const rageMult = getRageBonus();
    const hitScale = isCombo ? 0.85 : isCounter ? 0.8 : 1.0;
    let dmg = computeDamage(playerStats.atk * hitScale * rageMult, enemy.def, rng);
    if (isCrit) {
      dmg = Math.round(dmg * playerStats.critDmg);
    }

    const dealt = applyDamageToEnemy(dmg);
    let heal = 0;
    if (playerStats.lifesteal > 0 && playerHp > 0) {
      heal = Math.round(dealt * playerStats.lifesteal);
      playerHp = Math.min(maxPlayerHp, playerHp + heal);
    }

    const actionType = isCounter
      ? 'counter'
      : isCombo
        ? 'combo'
        : isCrit
          ? 'crit'
          : 'attack';

    const label = isCounter
      ? `Phản đòn${isCrit ? ' CHÍ MẠNG' : ''}! Gây ${dealt} sát thương`
      : isCombo
        ? `Liên kích${isCrit ? ' CHÍ MẠNG' : ''}! Gây ${dealt} sát thương`
        : isCrit
          ? `CHÍ MẠNG! Caby chém gây ${dealt} sát thương`
          : `Caby tấn công gây ${dealt} sát thương`;

    steps.push({
      turn,
      actor: 'player',
      actorName: playerStart.name,
      actorIcon: '🦫',
      actionType,
      damage: dealt,
      heal,
      shieldGain: 0,
      playerHpAfter: playerHp,
      playerShieldAfter: playerShield,
      enemyHpAfter: enemyHp,
      text: heal > 0 ? `${label} (+${heal} ❤️)` : label,
    });

    // Roguelike triggers on main hit
    if (!isCombo && !isCounter && enemyHp > 0) {
      const lightningStacks = skills['sk_lightning'] ?? 0;
      if (lightningStacks > 0 && rng() < 0.45) {
        const bolt = applyDamageToEnemy(
          computeDamage(playerStats.atk * 0.65 * lightningStacks, enemy.def * 0.5, rng)
        );
        steps.push({
          turn,
          actor: 'player',
          actorName: 'Sấm Sét',
          actorIcon: '🌩️',
          actionType: 'skill',
          damage: bolt,
          heal: 0,
          shieldGain: 0,
          playerHpAfter: playerHp,
          playerShieldAfter: playerShield,
          enemyHpAfter: enemyHp,
          text: `Tia sét giáng xuống gây ${bolt} sát thương!`,
        });
      }

      const daggerStacks = skills['sk_dagger_volley'] ?? 0;
      if (daggerStacks > 0 && enemyHp > 0) {
        const dDmg = applyDamageToEnemy(
          computeDamage(playerStats.atk * 0.5 * daggerStacks, enemy.def * 0.7, rng)
        );
        steps.push({
          turn,
          actor: 'player',
          actorName: 'Phi Đao',
          actorIcon: '🔪',
          actionType: 'skill',
          damage: dDmg,
          heal: 0,
          shieldGain: 0,
          playerHpAfter: playerHp,
          playerShieldAfter: playerShield,
          enemyHpAfter: enemyHp,
          text: `Phóng loạt phi đao gây ${dDmg} sát thương!`,
        });
      }

      const frostStacks = skills['sk_frost_touch'] ?? 0;
      if (frostStacks > 0 && enemyHp > 0) {
        const fDmg = applyDamageToEnemy(
          computeDamage(playerStats.atk * 0.4 * frostStacks, enemy.def * 0.8, rng)
        );
        steps.push({
          turn,
          actor: 'player',
          actorName: 'Hàn Băng',
          actorIcon: '❄️',
          actionType: 'skill',
          damage: fDmg,
          heal: 0,
          shieldGain: 0,
          playerHpAfter: playerHp,
          playerShieldAfter: playerShield,
          enemyHpAfter: enemyHp,
          text: `Băng giá đóng băng kẻ địch gây ${fDmg} sát thương!`,
        });
      }

      // Combo extra attack
      if (enemyHp > 0 && rng() < playerStats.comboRate) {
        performPlayerAttack(turn, true, false);
      }
    }
  };

  const performCompanionSkill = (
    turn: number,
    comp: OwnedCompanion,
    actor: 'pet' | 'hero' | 'artifact'
  ) => {
    if (enemyHp <= 0 || playerHp <= 0) return;
    const tpl = COMPANION_MAP[comp.templateId];
    if (!tpl) return;
    if (turn % tpl.skillCooldown !== 0) return;

    const starBoost = 1 + (comp.stars - 1) * 0.18;

    if (tpl.skillType === 'heal_party') {
      const healAmt = Math.round(maxPlayerHp * tpl.skillMultiplier * starBoost);
      playerHp = Math.min(maxPlayerHp, playerHp + healAmt);
      steps.push({
        turn,
        actor,
        actorName: tpl.name,
        actorIcon: tpl.icon,
        actionType: 'heal',
        damage: 0,
        heal: healAmt,
        shieldGain: 0,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `${tpl.name} dùng ${tpl.skillName}, hồi +${healAmt} ❤️!`,
      });
    } else if (tpl.skillType === 'shield_party') {
      const shieldAmt = Math.round(maxPlayerHp * tpl.skillMultiplier * starBoost);
      playerShield += shieldAmt;
      const bonusDmg =
        tpl.category === 'hero'
          ? applyDamageToEnemy(computeDamage(playerStats.atk * 1.15 * starBoost, enemy.def, rng))
          : 0;
      steps.push({
        turn,
        actor,
        actorName: tpl.name,
        actorIcon: tpl.icon,
        actionType: 'shield',
        damage: bonusDmg,
        heal: 0,
        shieldGain: shieldAmt,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `${tpl.name} dùng ${tpl.skillName}, tạo +${shieldAmt} 🛡️${
          bonusDmg > 0 ? ` và gây ${bonusDmg} ST` : ''
        }!`,
      });
    } else if (tpl.skillType === 'crit_buff') {
      tempCritBuff = Math.min(0.25, tempCritBuff + 0.08);
      const dmg = applyDamageToEnemy(
        computeDamage(playerStats.atk * tpl.skillMultiplier * starBoost, enemy.def, rng)
      );
      steps.push({
        turn,
        actor,
        actorName: tpl.name,
        actorIcon: tpl.icon,
        actionType: 'skill',
        damage: dmg,
        heal: 0,
        shieldGain: 0,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `${tpl.name} dùng ${tpl.skillName} gây ${dmg} ST (+8% Chí mạng)!`,
      });
    } else {
      // damage_burst, burn_dot, lightning_strike, speed_boost, ultimate_aoe
      const defFactor = tpl.skillType === 'lightning_strike' || tpl.skillType === 'ultimate_aoe' ? 0.5 : 0.85;
      const dmg = applyDamageToEnemy(
        computeDamage(playerStats.atk * tpl.skillMultiplier * starBoost, enemy.def * defFactor, rng)
      );
      let heal = 0;
      let shieldGain = 0;
      if (tpl.templateId === 'art_chrono_orb') {
        heal = Math.round(maxPlayerHp * 0.1);
        playerHp = Math.min(maxPlayerHp, playerHp + heal);
      } else if (tpl.templateId === 'hero_golden_lion') {
        shieldGain = Math.round(maxPlayerHp * 0.18);
        playerShield += shieldGain;
      }
      steps.push({
        turn,
        actor,
        actorName: tpl.name,
        actorIcon: tpl.icon,
        actionType: 'skill',
        damage: dmg,
        heal,
        shieldGain,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `${tpl.name} tung ${tpl.skillName} gây ${dmg} sát thương!`,
      });
    }
  };

  const performEnemyAttack = (turn: number) => {
    if (enemyHp <= 0 || playerHp <= 0) return;

    // Player dodge check
    if (rng() < playerStats.dodgeRate) {
      steps.push({
        turn,
        actor: 'enemy',
        actorName: enemy.name,
        actorIcon: enemy.icon,
        actionType: 'dodge',
        damage: 0,
        heal: 0,
        shieldGain: 0,
        playerHpAfter: playerHp,
        playerShieldAfter: playerShield,
        enemyHpAfter: enemyHp,
        text: `Caby né ngoạn mục đòn tấn công của ${enemy.name}!`,
      });
      return;
    }

    const isBossSkill = Boolean(enemy.skillName && turn % 3 === 0);
    const isCrit = rng() < enemy.critRate;
    const frostReduce = (skills['sk_frost_touch'] ?? 0) > 0 ? 0.85 : 1.0;
    const skillMult = isBossSkill ? 1.45 : 1.0;
    let dmg = computeDamage(enemy.atk * skillMult * frostReduce, playerStats.def, rng);
    if (isCrit) dmg = Math.round(dmg * 1.45);

    const dealt = applyDamageToPlayer(dmg);
    steps.push({
      turn,
      actor: 'enemy',
      actorName: enemy.name,
      actorIcon: enemy.icon,
      actionType: isBossSkill ? 'skill' : isCrit ? 'crit' : 'attack',
      damage: dealt,
      heal: 0,
      shieldGain: 0,
      playerHpAfter: playerHp,
      playerShieldAfter: playerShield,
      enemyHpAfter: enemyHp,
      text: isBossSkill
        ? `${enemy.name} tung ${enemy.skillName} gây ${dealt} sát thương!`
        : `${enemy.name} tấn công${isCrit ? ' CHÍ MẠNG' : ''} gây ${dealt} sát thương`,
    });

    checkPlayerRevive(turn);

    // Player counterattack
    if (playerHp > 0 && enemyHp > 0 && rng() < playerStats.counterRate) {
      performPlayerAttack(turn, false, true);
    }
  };

  let turn = 0;
  const playerGoesFirst = playerStats.speed >= enemy.speed;

  while (turn < MAX_TURNS && playerHp > 0 && enemyHp > 0) {
    turn += 1;

    if (playerGoesFirst) {
      performPlayerAttack(turn);
      if (input.equippedPet) performCompanionSkill(turn, input.equippedPet, 'pet');
      for (const h of (input.equippedHeroes ?? []).slice(0, 2)) {
        performCompanionSkill(turn, h, 'hero');
      }
      if (input.equippedArtifact) {
        performCompanionSkill(turn, input.equippedArtifact, 'artifact');
      }
      performEnemyAttack(turn);
    } else {
      performEnemyAttack(turn);
      performPlayerAttack(turn);
      if (input.equippedPet) performCompanionSkill(turn, input.equippedPet, 'pet');
      for (const h of (input.equippedHeroes ?? []).slice(0, 2)) {
        performCompanionSkill(turn, h, 'hero');
      }
      if (input.equippedArtifact) {
        performCompanionSkill(turn, input.equippedArtifact, 'artifact');
      }
    }

    // End of turn roguelike effects (burn & regen)
    if (playerHp > 0 && enemyHp > 0) {
      const burnStacks = skills['sk_flame_aura'] ?? 0;
      if (burnStacks > 0) {
        const burnDmg = applyDamageToEnemy(Math.round(playerStats.atk * 0.45 * burnStacks));
        steps.push({
          turn,
          actor: 'player',
          actorName: 'Hỏa Viêm',
          actorIcon: '🔥',
          actionType: 'burn',
          damage: burnDmg,
          heal: 0,
          shieldGain: 0,
          playerHpAfter: playerHp,
          playerShieldAfter: playerShield,
          enemyHpAfter: enemyHp,
          text: `Lửa thiêu đốt ${enemy.name} gây ${burnDmg} sát thương chuẩn!`,
        });
      }

      const regenStacks = skills['sk_regen_spring'] ?? 0;
      if (regenStacks > 0 && enemyHp > 0 && playerHp < maxPlayerHp) {
        const healAmt = Math.round(maxPlayerHp * 0.06 * regenStacks);
        playerHp = Math.min(maxPlayerHp, playerHp + healAmt);
        steps.push({
          turn,
          actor: 'player',
          actorName: 'Suối Ấm',
          actorIcon: '♨️',
          actionType: 'heal',
          damage: 0,
          heal: healAmt,
          shieldGain: 0,
          playerHpAfter: playerHp,
          playerShieldAfter: playerShield,
          enemyHpAfter: enemyHp,
          text: `Suối ấm phục hồi +${healAmt} ❤️ cho Caby`,
        });
      }
    }
  }

  return {
    victory: enemyHp <= 0 && playerHp > 0,
    totalTurns: turn,
    totalDamageDealt,
    playerStart,
    enemyStart,
    playerEndHp: playerHp,
    enemyEndHp: enemyHp,
    steps,
    context: input.context ?? 'adventure',
  };
}
