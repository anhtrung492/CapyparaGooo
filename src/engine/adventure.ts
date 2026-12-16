import {
  AdventureEventType,
  AdventureRunState,
  ChapterDefinition,
  CombatStats,
  PendingAdventureEvent,
  Rarity,
} from '../types/game';
import { CHAPTERS } from '../data/chapters';
import { SKILL_DEFINITIONS, SKILL_MAP } from '../data/skills';
import { defaultRng, pickRandom, pickWeighted, randomInt, RngFn } from './rng';

export function getChapter(chapterId: number): ChapterDefinition {
  return CHAPTERS.find((c) => c.id === chapterId) ?? CHAPTERS[0];
}

export function createAdventureRun(
  chapterId: number,
  initialStats: CombatStats
): AdventureRunState {
  const chapter = getChapter(chapterId);
  return {
    chapterId: chapter.id,
    day: 0,
    maxDays: chapter.days,
    hp: initialStats.hp,
    maxHp: initialStats.hp,
    shield: 0,
    level: 1,
    xp: 0,
    xpToNext: 100,
    skills: {},
    runGold: 0,
    runGems: 0,
    runKeys: 0,
    runStones: 0,
    bonusAtkPct: 0,
    bonusDefPct: 0,
    reviveUsed: false,
    status: 'exploring',
    skillChoices: [],
    pendingEvent: null,
    activeBattle: null,
    logs: [
      {
        day: 0,
        icon: chapter.icon,
        text: `Caby khởi hành tới ${chapter.name} (${chapter.days} ngày). Bấm "Ngày tiếp theo" để phiêu lưu!`,
        tone: 'normal',
      },
    ],
  };
}

const SKILL_RARITY_WEIGHTS: Record<Rarity, number> = {
  common: 35,
  uncommon: 28,
  rare: 20,
  epic: 11,
  legendary: 4.5,
  mythic: 1.5,
};

export function rollSkillChoices(
  currentSkills: Record<string, number>,
  minRarity?: 'rare' | 'epic',
  rng: RngFn = defaultRng
): string[] {
  const eligible = SKILL_DEFINITIONS.filter((sk) => {
    const owned = currentSkills[sk.id] ?? 0;
    if (owned >= sk.maxStacks) return false;
    if (minRarity === 'epic') {
      return sk.rarity === 'epic' || sk.rarity === 'legendary' || sk.rarity === 'mythic';
    }
    if (minRarity === 'rare') {
      return sk.rarity !== 'common' && sk.rarity !== 'uncommon';
    }
    return true;
  });

  const pool = eligible.length >= 3 ? [...eligible] : [...SKILL_DEFINITIONS];
  const chosen: string[] = [];

  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const picked = pickWeighted(
      pool.map((s) => ({ item: s, weight: SKILL_RARITY_WEIGHTS[s.rarity] })),
      rng
    );
    chosen.push(picked.id);
    const idx = pool.findIndex((s) => s.id === picked.id);
    if (idx >= 0) pool.splice(idx, 1);
  }

  return chosen;
}

export function generateNextDayEvent(
  run: AdventureRunState,
  rng: RngFn = defaultRng
): { nextDay: number; event: PendingAdventureEvent } {
  const chapter = getChapter(run.chapterId);
  const nextDay = run.day + 1;

  // Final day: Boss!
  if (nextDay >= chapter.days) {
    return {
      nextDay,
      event: {
        type: 'boss',
        title: `BOSS CHƯƠNG ${chapter.id}: ${chapter.boss.name}`,
        icon: chapter.boss.icon,
        description: `${chapter.boss.name} chắn đường cuối cùng! Chiến thắng để chinh phục ${chapter.name}.`,
        monster: chapter.boss,
      },
    };
  }

  // Mid-chapter Elite
  const midDay = Math.floor(chapter.days / 2);
  if (nextDay === midDay) {
    return {
      nextDay,
      event: {
        type: 'elite',
        title: `Tinh Anh: ${chapter.elite.name}`,
        icon: chapter.elite.icon,
        description: `Một quái vật tinh anh xuất hiện giữa hành trình! Hạ gục để nhận kỹ năng Sử Thi.`,
        monster: chapter.elite,
      },
    };
  }

  // Weighted random daily event
  const eventType = pickWeighted<AdventureEventType>(
    [
      { item: 'monster', weight: 42 },
      { item: 'chest', weight: 14 },
      { item: 'angel', weight: 11 },
      { item: 'devil', weight: 9 },
      { item: 'campfire', weight: 10 },
      { item: 'merchant', weight: 7 },
      { item: 'wheel', weight: 7 },
    ],
    rng
  );

  if (eventType === 'monster') {
    const baseMonster = pickRandom(chapter.monsters, rng);
    const dayScale = 1 + (nextDay / chapter.days) * 0.35;
    const scaledMonster = {
      ...baseMonster,
      atk: Math.round(baseMonster.atk * dayScale),
      hp: Math.round(baseMonster.hp * dayScale),
      def: Math.round(baseMonster.def * dayScale),
    };
    return {
      nextDay,
      event: {
        type: 'monster',
        title: `Đụng độ ${scaledMonster.name}`,
        icon: scaledMonster.icon,
        description: `Caby bắt gặp ${scaledMonster.name} trên đường phiêu lưu!`,
        monster: scaledMonster,
      },
    };
  }

  if (eventType === 'angel') {
    return {
      nextDay,
      event: {
        type: 'angel',
        title: 'Thiên Thần Ban Phước',
        icon: '👼',
        description: 'Ánh sáng dịu êm phủ xuống chú Capybara. Bạn chọn phước lành nào?',
        choices: [
          {
            id: 'angel_heal',
            label: 'Hồi 45% Máu tối đa',
            detail: 'Phục hồi sinh lực dồi dào',
            style: 'primary',
          },
          {
            id: 'angel_skill',
            label: 'Nhận 1 kỹ năng Hiếm trở lên',
            detail: 'Chọn 1 trong 3 kỹ năng mạnh',
            style: 'gold',
          },
        ],
      },
    };
  }

  if (eventType === 'devil') {
    return {
      nextDay,
      event: {
        type: 'devil',
        title: 'Giao Kèo Ác Quỷ',
        icon: '😈',
        description: 'Ác quỷ cười bí ẩn: "Đổi 25% máu hiện tại lấy kỹ năng Sử Thi cực mạnh không?"',
        choices: [
          {
            id: 'devil_accept',
            label: 'Chấp nhận (-25% Máu)',
            detail: 'Chắc chắn chọn 1 kỹ năng Sử Thi / Huyền Thoại',
            style: 'danger',
          },
          {
            id: 'devil_atk',
            label: 'Đổi 15% Máu lấy +22% Công',
            detail: 'Tăng sát thương suốt chuyến đi',
            style: 'gold',
          },
          {
            id: 'devil_leave',
            label: 'Từ chối và đi tiếp',
            detail: 'An toàn là trên hết',
            style: 'neutral',
          },
        ],
      },
    };
  }

  if (eventType === 'chest') {
    return {
      nextDay,
      event: {
        type: 'chest',
        title: 'Rương Báu Giữa Đường',
        icon: '🎁',
        description: 'Một chiếc rương gỗ phát sáng lấp lánh bên gốc cây cổ thụ!',
        choices: [
          {
            id: 'chest_open',
            label: 'Mở rương kho báu',
            detail: 'Nhận Vàng, Kim Cương và có cơ hội nhận Chìa Khóa',
            style: 'gold',
          },
        ],
      },
    };
  }

  if (eventType === 'campfire') {
    return {
      nextDay,
      event: {
        type: 'campfire',
        title: 'Trại Nghỉ Suối Nóng',
        icon: '⛺',
        description: 'Caby tìm thấy một hồ suối nóng bốc khói nghi ngút với quả cam nổi bên cạnh.',
        choices: [
          {
            id: 'camp_rest',
            label: 'Ngâm mình hồi 38% Máu',
            detail: 'Thư giãn sảng khoái',
            style: 'primary',
          },
          {
            id: 'camp_train',
            label: 'Luyện kiếm (+14% Công)',
            detail: 'Tăng sức mạnh tới cuối chương',
            style: 'gold',
          },
        ],
      },
    };
  }

  if (eventType === 'merchant') {
    const cost = Math.round(120 * chapter.monsterScale);
    return {
      nextDay,
      event: {
        type: 'merchant',
        title: 'Thương Nhân Chuột Chũi',
        icon: '🧳',
        description: 'Thương nhân bày ra bình thuốc và bí kíp kỹ năng giảm giá!',
        choices: [
          {
            id: 'merch_skill',
            label: `Mua Bí Kíp (${cost} Vàng)`,
            detail: 'Mở chọn 1 trong 3 kỹ năng ngay lập tức',
            style: 'gold',
            goldCost: cost,
          },
          {
            id: 'merch_potion',
            label: `Mua Nước Cam (+50% Máu, +10% Thủ · ${Math.round(cost * 0.6)} Vàng)`,
            detail: 'Hồi máu và tăng phòng thủ',
            style: 'primary',
            goldCost: Math.round(cost * 0.6),
          },
          {
            id: 'merch_leave',
            label: 'Cảm ơn, đi tiếp',
            detail: 'Không tốn vàng',
            style: 'neutral',
          },
        ],
      },
    };
  }

  // Wheel of Fortune
  return {
    nextDay,
    event: {
      type: 'wheel',
      title: 'Vòng Quay May Rủi Capy',
      icon: '🎡',
      description: 'Quay một vòng biết đâu trúng độc đắc Kim Cương hoặc kỹ năng cực xịn!',
      choices: [
        {
          id: 'wheel_spin',
          label: 'Quay Vòng Quay!',
          detail: '80% trúng thưởng lớn, 20% sự cố hài hước',
          style: 'gold',
        },
        {
          id: 'wheel_skip',
          label: 'Bỏ qua cho chắc ăn',
          detail: 'Đi tiếp an toàn',
          style: 'neutral',
        },
      ],
    },
  };
}

export function resolveNonBattleChoice(
  run: AdventureRunState,
  choiceId: string,
  rng: RngFn = defaultRng
): {
  updatedRun: AdventureRunState;
  goldSpent: number;
} {
  const chapter = getChapter(run.chapterId);
  const next: AdventureRunState = {
    ...run,
    logs: [...run.logs],
    pendingEvent: null,
    status: 'exploring',
  };
  let goldSpent = 0;

  switch (choiceId) {
    case 'angel_heal': {
      const heal = Math.round(next.maxHp * 0.45);
      next.hp = Math.min(next.maxHp, next.hp + heal);
      next.logs.unshift({
        day: next.day,
        icon: '👼',
        text: `Thiên thần hồi phục +${heal} Máu cho Caby!`,
        tone: 'good',
      });
      break;
    }
    case 'angel_skill': {
      next.skillChoices = rollSkillChoices(next.skills, 'rare', rng);
      next.status = 'choosing_skill';
      next.logs.unshift({
        day: next.day,
        icon: '✨',
        text: 'Thiên thần ban tặng 1 kỹ năng Hiếm trở lên!',
        tone: 'skill',
      });
      break;
    }
    case 'devil_accept': {
      const lost = Math.max(1, Math.round(next.hp * 0.25));
      next.hp = Math.max(1, next.hp - lost);
      next.skillChoices = rollSkillChoices(next.skills, 'epic', rng);
      next.status = 'choosing_skill';
      next.logs.unshift({
        day: next.day,
        icon: '😈',
        text: `Hy sinh ${lost} Máu để nhận kỹ năng Sử Thi từ Ác Quỷ!`,
        tone: 'skill',
      });
      break;
    }
    case 'devil_atk': {
      const lost = Math.max(1, Math.round(next.hp * 0.15));
      next.hp = Math.max(1, next.hp - lost);
      next.bonusAtkPct += 0.22;
      next.logs.unshift({
        day: next.day,
        icon: '😈',
        text: `Đổi ${lost} Máu nhận +22% Công suốt chuyến đi!`,
        tone: 'good',
      });
      break;
    }
    case 'devil_leave':
    case 'merch_leave':
    case 'wheel_skip': {
      next.logs.unshift({
        day: next.day,
        icon: '🐾',
        text: 'Caby bình thản vẫy tay rồi tiếp tục hành trình.',
        tone: 'normal',
      });
      break;
    }
    case 'chest_open': {
      const gold = Math.round(randomInt(90, 160, rng) * chapter.monsterScale);
      const gems = randomInt(25, 55, rng);
      const gotKey = rng() < 0.45 ? 1 : 0;
      next.runGold += gold;
      next.runGems += gems;
      next.runKeys += gotKey;
      next.logs.unshift({
        day: next.day,
        icon: '🎁',
        text: `Mở rương nhận +${gold} Vàng, +${gems} 💎${gotKey ? ' và +1 🗝️ Chìa khóa!' : '!'}`,
        tone: 'good',
      });
      break;
    }
    case 'camp_rest': {
      const heal = Math.round(next.maxHp * 0.38);
      next.hp = Math.min(next.maxHp, next.hp + heal);
      next.logs.unshift({
        day: next.day,
        icon: '♨️',
        text: `Ngâm suối nóng cực chill, hồi +${heal} Máu!`,
        tone: 'good',
      });
      break;
    }
    case 'camp_train': {
      next.bonusAtkPct += 0.14;
      next.logs.unshift({
        day: next.day,
        icon: '⚔️',
        text: 'Luyện kiếm bên lửa trại: +14% Công trong chuyến đi!',
        tone: 'good',
      });
      break;
    }
    case 'merch_skill': {
      goldSpent = Math.round(120 * chapter.monsterScale);
      next.skillChoices = rollSkillChoices(next.skills, undefined, rng);
      next.status = 'choosing_skill';
      next.logs.unshift({
        day: next.day,
        icon: '📜',
        text: 'Mua thành công bí kíp kỹ năng từ Thương Nhân!',
        tone: 'skill',
      });
      break;
    }
    case 'merch_potion': {
      goldSpent = Math.round(120 * chapter.monsterScale * 0.6);
      const heal = Math.round(next.maxHp * 0.5);
      next.hp = Math.min(next.maxHp, next.hp + heal);
      next.bonusDefPct += 0.1;
      next.logs.unshift({
        day: next.day,
        icon: '🍊',
        text: `Uống nước cam thượng hạng: +${heal} Máu và +10% Thủ!`,
        tone: 'good',
      });
      break;
    }
    case 'wheel_spin': {
      const r = rng();
      if (r < 0.3) {
        const gems = randomInt(50, 110, rng);
        next.runGems += gems;
        next.logs.unshift({
          day: next.day,
          icon: '🎡',
          text: `Độc đắc Vòng Quay! Trúng +${gems} 💎 Kim Cương!`,
          tone: 'good',
        });
      } else if (r < 0.58) {
        next.skillChoices = rollSkillChoices(next.skills, 'rare', rng);
        next.status = 'choosing_skill';
        next.logs.unshift({
          day: next.day,
          icon: '🎡',
          text: 'Vòng Quay dừng ở ô Bí Kíp! Chọn ngay 1 kỹ năng Hiếm!',
          tone: 'skill',
        });
      } else if (r < 0.8) {
        next.bonusAtkPct += 0.16;
        const heal = Math.round(next.maxHp * 0.25);
        next.hp = Math.min(next.maxHp, next.hp + heal);
        next.logs.unshift({
          day: next.day,
          icon: '🎡',
          text: `Ô May Mắn: +16% Công và hồi +${heal} Máu!`,
          tone: 'good',
        });
      } else {
        const lost = Math.round(next.maxHp * 0.1);
        next.hp = Math.max(1, next.hp - lost);
        next.runGems += 40;
        next.logs.unshift({
          day: next.day,
          icon: '😅',
          text: `Caby trượt vỏ cam mất ${lost} Máu, nhưng nhặt được +40 💎!`,
          tone: 'bad',
        });
      }
      break;
    }
  }

  return { updatedRun: next, goldSpent };
}

export function applyChosenSkill(
  run: AdventureRunState,
  skillId: string,
  newMaxHp: number
): AdventureRunState {
  const sk = SKILL_MAP[skillId];
  const nextSkills = {
    ...run.skills,
    [skillId]: (run.skills[skillId] ?? 0) + 1,
  };
  const hpGain = Math.max(0, newMaxHp - run.maxHp);
  return {
    ...run,
    skills: nextSkills,
    maxHp: newMaxHp,
    hp: Math.min(newMaxHp, run.hp + hpGain),
    skillChoices: [],
    status: 'exploring',
    logs: [
      {
        day: run.day,
        icon: sk?.icon ?? '✨',
        text: `Học kỹ năng: ${sk?.name ?? skillId} (Cấp ${nextSkills[skillId]})`,
        tone: 'skill',
      },
      ...run.logs,
    ],
  };
}
