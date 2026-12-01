/* 海斗符文 · 海克斯真实效果实现
 *
 * 设计原则（来自总指南第 3/5 节）：
 * - 效果文本由用户提供，本文件只负责翻译成无名杀可执行的技能。
 * - 只实现已填写文本的效果；空白条目不注册、不猜测。
 * - "锁定技"不是标签，是由 forced/mod 推导的运行时行为，文案保留"锁定技"字样即可。
 * - "限定技"是引擎显式标签 info.limited，由引擎处理一次性与全屏演出（game/index.js:8244 已核实）。
 * - "每轮限一次"用引擎原生 round:1（不是手写标记，bingshi.js:1306 范式）。
 * - 伤害+1 用 damageBegin1 的 baseDamage（standard.js 裸衣 luoyi2 范式）。
 * - 出牌无限制用 mod.cardUsable => Infinity（standard.js 咆哮 paoxiao 范式）。
 *
 * 导出：buildEffects({ lib, game, get, logger }) -> { skills, translate }
 * 所有技能注册进 lib.skill，翻译进 lib.translate。
 */
(function (root) {
  "use strict";

  function buildEffects(ctx) {
    const { lib, game, get, logger } = ctx;
    const skills = {};
    const translate = {};
    const log = (name, msg) => logger && logger.info("[海斗符文] " + name, msg);

    function isEnemy(player, target) {
      if (!target || target === player) return false;
      if (get && get.attitude) return get.attitude(player, target) <= 0;
      return true;
    }

    // ============ 1. 钢化你心 ============
    // 锁定技。每轮每名其他角色限一次，当你造成伤害时，令此伤害+1，并增加1点体力上限。
    // 原版 ID：HUNDRED_REFINEMENTS_RUNE（百炼成钢），用户表里的名字是"钢化你心"。
    skills.HUNDRED_REFINEMENTS_RUNE = {
      intro: "锁定技。每轮每名其他角色限一次，当你造成伤害时，令此伤害+1，并增加1点体力上限。",
      trigger: { source: "damageBegin1" },
      forced: true,
      direct: true,
      filter(event, player) {
        return !!event.target && event.target !== player && event.num > 0 &&
               !player.hasMark("hdz_steel_" + event.target.name);
      },
      async content(event, trigger, player) {
        player.addMark("hdz_steel_" + trigger.target.name, 1, false);
        if (typeof trigger.baseDamage !== "number") trigger.baseDamage = 1;
        trigger.baseDamage++;
        await player.gainMaxHp(1);
        log("钢化你心", "伤害+1，体力上限+1");
      }
    };
    translate.HUNDRED_REFINEMENTS_RUNE = "钢化你心";

    // 每轮清理钢化你心的"每名角色"标记（引擎没有 per-target 的 round 机制）
    skills.hdz_steel_reset = {
      trigger: { global: "roundStart" },
      forced: true,
      silent: true,
      popup: false,
      direct: true,
      content() {
        for (const p of game.players || []) {
          for (const key of Object.keys(p.storage || {})) {
            if (key.indexOf("hdz_steel_") === 0) delete p.storage[key];
          }
        }
      }
    };

    // ============ 2. 坦克引擎 ============
    // 锁定技。你的回合结束时，你增加x点体力上限(x为当前轮数)
    skills.TANK_ENGINE_RUNE = {
      intro: "锁定技。你的回合结束时，你增加x点体力上限(x为当前轮数)",
      trigger: { player: "phaseEnd" },
      forced: true,
      direct: true,
      filter(event, player) {
        const parent = event.getParent && event.getParent();
        return parent && parent.type === "phase";
      },
      async content(event, trigger, player) {
        const round = game.roundNumber || 1;
        await player.gainMaxHp(round);
        log("坦克引擎", "第" + round + "轮，体力上限+" + round);
      }
    };
    translate.TANK_ENGINE_RUNE = "坦克引擎";

    // ============ 3. 双刀流 ============
    // 锁定技。你的基本牌额外结算一次
    // 无名杀原生机制：useCard 阶段 trigger.effectCount++ 即令该牌多结算一次
    // （content.js:9170 初始化 effectCount，9630-9640 按 effectedCount<effectCount 循环结算）。
    // 范例：clan.js clanfenshi、collab.js olsuizhong 都是 `trigger.effectCount++`。
    skills.DUAL_WIELD_RUNE = {
      intro: "锁定技。你的基本牌额外结算一次",
      trigger: { player: "useCard" },
      forced: true,
      direct: true,
      filter(event, player) {
        // 只对基本牌、且非"额外结算"导致的再次触发（effectCount 已 >1 时不重复加）
        return !!event.card && get.type(event.card) === "basic" && (event.effectCount || 1) < 2;
      },
      async content(event, trigger, player) {
        trigger.effectCount = (trigger.effectCount || 1) + 1;
        game.log(trigger.card, "额外结算一次");
        log("双刀流", "基本牌额外结算：" + get.name(trigger.card));
      }
    };
    translate.DUAL_WIELD_RUNE = "双刀流";

    // ============ 4. 混沌质变 / 19. 质变棱彩 / 20. 质变黄金 ============
    // 这三种是"获得时替换"，由 core.transmute 处理，不注册为普通技能。

    // ============ 5. 尤里卡 ============
    // 你此后没有出牌次数限制
    skills.EUREKA_RUNE = {
      intro: "你此后没有出牌次数限制",
      mod: {
        cardUsable(card, player, num) {
          return Infinity;
        }
      }
    };
    translate.EUREKA_RUNE = "尤里卡";

    // ============ 6. 逃跑计划 ============
    // 限定技，锁定技。当你的体力值因变更变为1时，你获得2点护甲
    skills.ESCAPE_PLAN_RUNE = {
      intro: "限定技，锁定技。当你的体力值因变更变为1时，你获得2点护甲",
      limited: true,
      trigger: { player: "damageEnd" },
      forced: true,
      direct: true,
      filter(event, player) {
        return player.hp === 1 && event.num > 0;
      },
      async content(event, trigger, player) {
        player.hujia = (player.hujia || 0) + 2;
        player.update();
        log("逃跑计划", "体力变为1，获得2点护甲");
      }
    };
    translate.ESCAPE_PLAN_RUNE = "逃跑计划";

    // ============ 7. 巫师式思考 ============
    // 当你造成属性伤害时，额外造成1点同属性伤害
    skills.WIZARDLY_THINKING_RUNE = {
      intro: "当你造成属性伤害时，额外造成1点同属性伤害",
      trigger: { source: "damageEnd" },
      forced: true,
      direct: true,
      filter(event, player) {
        // 防重入：追加的同属性伤害不能再触发自己。
        return !!event.nature && event.nature !== "normal" && event.num > 0 && !event.hdzWizard;
      },
      async content(event, trigger, player) {
        if (trigger.target) {
          const dmg = trigger.target.damage(1, trigger.nature);
          if (dmg && typeof dmg.set === "function") dmg.set("hdzWizard", true);
          log("巫师式思考", "额外造成1点" + trigger.nature + "伤害");
        }
      }
    };
    translate.WIZARDLY_THINKING_RUNE = "巫师式思考";

    // ============ 8. 急救用具 ============
    // 你的桃 治疗量+1
    skills.FIRST_AID_KIT_RUNE = {
      intro: "你的桃 治疗量+1",
      trigger: { player: "recoverAfter" },
      forced: true,
      direct: true,
      filter(event, player) {
        return event.card && get.name(event.card) === "tao" && !event.hdzFirstAid;
      },
      async content(event, trigger, player) {
        trigger.hdzFirstAid = true;
        await player.recover(1);
        log("急救用具", "桃治疗量+1");
      }
    };
    translate.FIRST_AID_KIT_RUNE = "急救用具";

    // ============ 9. 山脉龙魂 ============
    // 每轮限一次，你获得1点护甲
    skills.MOUNTAIN_SOUL_RUNE = {
      intro: "每轮限一次，你获得1点护甲",
      round: 1,
      trigger: { player: "phaseBegin" },
      forced: true,
      direct: true,
      filter(event, player) {
        const parent = event.getParent && event.getParent();
        return parent && parent.type === "phase";
      },
      async content(event, trigger, player) {
        player.hujia = (player.hujia || 0) + 1;
        player.update();
        log("山脉龙魂", "获得1点护甲");
      }
    };
    translate.MOUNTAIN_SOUL_RUNE = "山脉龙魂";

    // ============ 10. 炼狱龙魂 ============
    // 每轮限一次，你造成伤害时，额外附带1点火焰伤害
    skills.INFERNAL_DRAGON_SOUL_RUNE = {
      intro: "每轮限一次，你造成伤害时，额外附带1点火焰伤害",
      round: 1,
      trigger: { source: "damageEnd" },
      forced: true,
      direct: true,
      filter(event, player) {
        // 防重入：这次伤害不能是炼狱龙魂自己造成的火伤，否则无限递归。
        return event.num > 0 && !event.hdzInfernal;
      },
      async content(event, trigger, player) {
        if (trigger.target) {
          const dmg = trigger.target.damage(1, "fire");
          if (dmg && typeof dmg.set === "function") dmg.set("hdzInfernal", true);
        }
        log("炼狱龙魂", "附带1点火焰伤害");
      }
    };
    translate.INFERNAL_DRAGON_SOUL_RUNE = "炼狱龙魂";

    // ============ 11. 海洋龙魂 ============
    // 每轮限一次，你受到伤害时，回复1点体力
    skills.OCEAN_DRAGON_SOUL_RUNE = {
      intro: "每轮限一次，你受到伤害时，回复1点体力",
      round: 1,
      trigger: { player: "damageEnd" },
      forced: true,
      direct: true,
      filter(event, player) {
        return event.num > 0;
      },
      async content(event, trigger, player) {
        await player.recover(1);
        log("海洋龙魂", "回复1点体力");
      }
    };
    translate.OCEAN_DRAGON_SOUL_RUNE = "海洋龙魂";

    // ============ 12. 献祭 ============
    // 结束阶段，你的上家和下家受到1点火属性伤害
    skills.SACRIFICE_RUNE = {
      intro: "结束阶段，你的上家和下家受到1点火属性伤害",
      trigger: { player: "phaseEnd" },
      forced: true,
      direct: true,
      filter(event, player) {
        const parent = event.getParent && event.getParent();
        return parent && parent.type === "phase";
      },
      async content(event, trigger, player) {
        const next = player.getNext && player.getNext();
        const prev = player.getPrevious && player.getPrevious();
        const targets = [next, prev].filter((p) => p && p !== player);
        for (const t of targets) await t.damage(1, "fire");
        log("献祭", "上下家各受1点火焰伤害，实际" + targets.length + "人");
      }
    };
    translate.SACRIFICE_RUNE = "献祭";

    // ============ 13. 防护面纱 ============
    // 准备阶段，若你的判定区有牌，则随机移去一张
    skills.PROTECTIVE_VEIL_RUNE = {
      intro: "准备阶段，若你的判定区有牌，则随机移去一张",
      trigger: { player: "phaseBegin" },
      forced: true,
      direct: true,
      filter(event, player) {
        const parent = event.getParent && event.getParent();
        return parent && parent.type === "phase" && player.getCards("j").length > 0;
      },
      async content(event, trigger, player) {
        const cards = player.getCards("j");
        if (!cards.length) return;
        const card = cards[Math.floor(Math.random() * cards.length)];
        await player.discard(card);
        log("防护面纱", "移去判定区一张牌");
      }
    };
    translate.PROTECTIVE_VEIL_RUNE = "防护面纱";

    // ============ 14. 万用瞄准镜 ============
    // 你计算与其他角色的距离-1
    skills.UNIVERSAL_SCOPE_RUNE = {
      intro: "你计算与其他角色的距离-1",
      mod: {
        globalFrom(from, to, distance) {
          return from === to ? distance : distance - 1;
        }
      }
    };
    translate.UNIVERSAL_SCOPE_RUNE = "万用瞄准镜";

    // ============ 21. 更万用的瞄准镜 ============
    // 你计算与其他角色的距离-2
    skills.MORE_UNIVERSAL_SCOPE_RUNE = {
      intro: "你计算与其他角色的距离-2",
      mod: {
        globalFrom(from, to, distance) {
          return from === to ? distance : distance - 2;
        }
      }
    };
    translate.MORE_UNIVERSAL_SCOPE_RUNE = "更万用的瞄准镜";

    // ============ 15. 有始有终 ============
    // 锁定技，你对满血的敌人造成伤害时摸一张牌；你对半血以下的敌人造成伤害时，伤害+1
    skills.BEGINNING_AND_END_RUNE = {
      intro: "锁定技，你对满血的敌人造成伤害时摸一张牌；你对半血以下的敌人造成伤害时，伤害+1",
      trigger: { source: "damageBegin1" },
      forced: true,
      direct: true,
      filter(event, player) {
        return !!event.target && isEnemy(player, event.target) && event.num > 0;
      },
      async content(event, trigger, player) {
        const t = trigger.target;
        if (t.hp >= t.maxHp) {
          await player.draw(1);
          log("有始有终", "满血敌人，摸一张牌");
        } else if (t.hp * 2 <= t.maxHp) {
          if (typeof trigger.baseDamage !== "number") trigger.baseDamage = 1;
          trigger.baseDamage++;
          log("有始有终", "半血以下敌人，伤害+1");
        }
      }
    };
    translate.BEGINNING_AND_END_RUNE = "有始有终";

    // ============ 16-18. 面包三兄弟 ============
    // 每回合限一次，你使用对应类型牌后，摸两张牌。
    // "每回合"不等于引擎的 round（轮），也不等于 usable（触发技不累加 useSkill 计数、不可靠）。
    // 用玩家自己的回合编号做去重：storage 记录"上一次触发的回合号"，
    // 与当前玩家的行动轮次比较；玩家自己的回合结束由 phaseEnd 更新。
    function breadSkill(name, type, id) {
      skills[id] = {
        intro: "每回合限一次，你使用" + type + "牌后，摸两张牌",
        trigger: { player: "useCardAfter" },
        forced: true,
        direct: true,
        filter(event, player) {
          if (!event.card || get.type(event.card) !== type) return false;
          // getStat 取 stat 最后一层（当前回合），引擎换回合自动换层，
          // 所以按 triggerSkill 计数判断"本回合是否已触发"是可靠的。
          const used = player.getStat("triggerSkill")[id] || 0;
          return used < 1;
        },
        async content(event, trigger, player) {
          // 手动累加本回合触发计数（触发技不会自动累加 triggerSkill）。
          const stat = player.getStat("triggerSkill");
          stat[id] = (stat[id] || 0) + 1;
          await player.draw(2);
          log(name, "使用" + type + "牌，摸两张");
        }
      };
      translate[id] = name;
    }
    breadSkill("面包和黄油", "basic", "BREAD_AND_BUTTER_RUNE");
    breadSkill("面包和果酱", "trick", "BREAD_AND_JAM_RUNE");
    breadSkill("面包和奶酪", "equip", "BREAD_AND_CHEESE_RUNE");

    // ============ 22. 天水麒麟 ============
    // 选择获得手杀神姜维的三个技能之一（mbtiantao/mbxinghun/mbshenpei）
    // 这些技能已在 character/shiji.js:3277 定义，引擎会注册进 lib.skill。
    skills.CUSTOM_TIANSHUI_QILIN = {
      intro: "选择获得手杀神姜维的三个技能之一",
      trigger: { player: "phaseBegin" },
      forced: false,
      direct: false,
      filter(event, player) {
        return !player.hasSkill("mbtiantao") && !player.hasSkill("mbxinghun") && !player.hasSkill("mbshenpei");
      },
      async content(event, trigger, player) {
        const choices = ["mbtiantao", "mbxinghun", "mbshenpei"];
        const labels = choices.map((s) => lib.translate[s] || s);
        const { control } = await player.chooseControl({
          prompt: "选择获得手杀神姜维的一个技能",
          controls: labels
        }).forResult();
        const idx = labels.indexOf(control);
        if (idx >= 0) {
          player.addSkill(choices[idx]);
          log("天水麒麟", "获得技能：" + choices[idx]);
        }
      }
    };
    translate.CUSTOM_TIANSHUI_QILIN = "天水麒麟";

    // ============ 23. 钟家天下 ============
    // 获得手杀界钟会武将牌上的两个技能（requanji/zili）
    skills.CUSTOM_ZHONGJIA_TIANXIA = {
      intro: "获得手杀界钟会武将牌上的两个技能",
      trigger: { player: "phaseBegin" },
      forced: true,
      direct: true,
      filter(event, player) {
        return !player.hasSkill("requanji") || !player.hasSkill("zili");
      },
      async content(event, trigger, player) {
        player.addSkill("requanji");
        player.addSkill("zili");
        log("钟家天下", "获得 requanji / zili");
      }
    };
    translate.CUSTOM_ZHONGJIA_TIANXIA = "钟家天下";

    return { skills, translate };
  }

  root.HDZEffects = { buildEffects };
})(typeof window !== "undefined" ? window : globalThis);

// ES module 导出：main/package.js 通过 import() 拿。
export const HDZEffects = (typeof window !== "undefined" ? window : globalThis).HDZEffects;
