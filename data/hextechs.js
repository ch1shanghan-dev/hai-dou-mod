/* 无名海斗 · 海克斯数据（运行时）
 *
 * 只放"已确认文案"的条目。原版 504 项清单在 content/catalog.json，不参与运行。
 * 字段：id / name / rarity / text / tag / custom
 * rarity: silver | gold | prismatic
 */
export const HEXTECHS = [
  {"id": "HUNDRED_REFINEMENTS_RUNE", "name": "钢化你心", "rarity": "gold", "text": "锁定技。每轮每名其他角色限一次，当你造成伤害时，令此伤害+1，并增加1点体力上限。", "tag": "", "custom": true},
  {"id": "TANK_ENGINE_RUNE", "name": "坦克引擎", "rarity": "gold", "text": "锁定技。你的回合结束时，你增加x点体力上限(x为当前轮数)", "tag": "STACKING", "custom": false},
  {"id": "DUAL_WIELD_RUNE", "name": "双刀流", "rarity": "prismatic", "text": "锁定技。你的基本牌额外结算一次", "tag": "OUTPUT", "custom": false},
  {"id": "TRANSMUTE_CHAOS_RUNE", "name": "混沌质变", "rarity": "prismatic", "text": "改为获得两个随机阶位的其他符文", "tag": "RANDOM", "custom": false},
  {"id": "EUREKA_RUNE", "name": "尤里卡", "rarity": "prismatic", "text": "你此后没有出牌次数限制", "tag": "RESOURCE", "custom": false},
  {"id": "ESCAPE_PLAN_RUNE", "name": "逃跑计划", "rarity": "silver", "text": "限定技，锁定技。当你的体力值因变更变为1时，你获得2点护甲", "tag": "COMPREHENSIVE", "custom": false},
  {"id": "WIZARDLY_THINKING_RUNE", "name": "巫师式思考", "rarity": "silver", "text": "当你造成属性伤害时，额外造成1点同属性伤害", "tag": "ORB", "custom": false},
  {"id": "FIRST_AID_KIT_RUNE", "name": "急救用具", "rarity": "silver", "text": "你的桃 治疗量+1", "tag": "SURVIVAL", "custom": false},
  {"id": "MOUNTAIN_SOUL_RUNE", "name": "山脉龙魂", "rarity": "silver", "text": "每轮限一次，你获得1点护甲", "tag": "SURVIVAL", "custom": false},
  {"id": "INFERNAL_DRAGON_SOUL_RUNE", "name": "炼狱龙魂", "rarity": "silver", "text": "每轮限一次，你造成伤害时，额外附带1点火焰伤害", "tag": "OUTPUT", "custom": false},
  {"id": "OCEAN_DRAGON_SOUL_RUNE", "name": "海洋龙魂", "rarity": "silver", "text": "每轮限一次，你受到伤害时，回复1点体力。", "tag": "SURVIVAL", "custom": false},
  {"id": "SACRIFICE_RUNE", "name": "献祭", "rarity": "silver", "text": "结束阶段，你的上家和下家受到1点火属性伤害。", "tag": "ECONOMY", "custom": false},
  {"id": "PROTECTIVE_VEIL_RUNE", "name": "防护面纱", "rarity": "silver", "text": "准备阶段，若你的判定区有牌，则随机移去一张。", "tag": "SURVIVAL", "custom": false},
  {"id": "UNIVERSAL_SCOPE_RUNE", "name": "万用瞄准镜", "rarity": "silver", "text": "你计算与其他角色的距离-1", "tag": "RESOURCE", "custom": false},
  {"id": "BEGINNING_AND_END_RUNE", "name": "有始有终", "rarity": "gold", "text": "锁定技，你对满血的敌人造成伤害时摸一张牌；你对半血以下的敌人造成伤害时，伤害+1", "tag": "OUTPUT", "custom": false},
  {"id": "BREAD_AND_BUTTER_RUNE", "name": "面包和黄油", "rarity": "gold", "text": "每回合限一次，你使用基本牌后，摸两张牌", "tag": "OUTPUT", "custom": false},
  {"id": "BREAD_AND_JAM_RUNE", "name": "面包和果酱", "rarity": "gold", "text": "每回合限一次，你使用锦囊牌后，摸两张牌", "tag": "SURVIVAL", "custom": false},
  {"id": "BREAD_AND_CHEESE_RUNE", "name": "面包和奶酪", "rarity": "gold", "text": "每回合限一次，你使用装备牌后，摸两张牌", "tag": "COMPREHENSIVE", "custom": false},
  {"id": "TRANSMUTE_PRISMATIC_RUNE", "name": "质变：棱彩阶", "rarity": "gold", "text": "改为获得一个随机棱彩符文", "tag": "RANDOM", "custom": false},
  {"id": "TRANSMUTE_GOLD_HEX", "name": "质变：黄金阶", "rarity": "silver", "text": "改为获得一个随机黄金符文", "tag": "", "custom": false},
  {"id": "MORE_UNIVERSAL_SCOPE_RUNE", "name": "更万用的瞄准镜", "rarity": "gold", "text": "你计算与其他角色的距离-2", "tag": "RESOURCE", "custom": false},
  {"id": "CUSTOM_TIANSHUI_QILIN", "name": "天水麒麟", "rarity": "prismatic", "text": "选择获得手杀神姜维的三个技能之一", "tag": "", "custom": true},
  {"id": "CUSTOM_ZHONGJIA_TIANXIA", "name": "钟家天下", "rarity": "prismatic", "text": "获得手杀界钟会武将牌上的两个技能", "tag": "", "custom": true}
];

export const BY_ID = new Map(HEXTECHS.map((h) => [h.id, h]));
