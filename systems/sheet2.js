/* 无名海斗 · 自撰符文的真实效果（API 版）
 *
 * 依据：城邦(1).xlsx / Sheet2（10 条），文案以该表为准。
 * 引擎源码核对：
 *  - 伤害+1：damageBegin1 的 trigger.baseDamage（standard.js 裸衣 luoyi2）
 *  - 额外结算：useCard 的 trigger.effectCount++（content.js:9170/9630，clan.js clanfenshi）
 *  - 不计入手牌上限：mod.ignoredHandcard(card)（collab.js oldianbu:735-739）
 *  - 每回合限一次：player.getStat("triggerSkill") 自计数（触发技不自动累加）
 *  - 护甲：player.hujia（player.js:316）
 *  - 判定区：player.getCards("j")
 *  - 限定技：info.limited（game/index.js 原生处理）
 *
 * 导出 buildSheet2Effects({ lib, game, get, logger }) -> { skills, translate }
 */
(function (root) {
  "use strict";

  function build(ctx) {
    const { lib, game, get, logger } = ctx;
    const skills = {};
    const translate = {};
    const log = (name, msg) => logger && logger.info("[无名海斗] " + name, msg);

    function isEnemy(player, target) {
      if (!target || target === player) return false;
      if (get && get.attitude) return get.attitude(player, target) <= 0;
      return true;
    }

    // ---------- 1. 钢化你心（黄金）----------
    // 每名其他角色各限一次，当你造成伤害时，令此伤害+1，并增加1点体力上限。
    // 用 storage 记录"本轮已对谁触发过"，roundStart 清理（引擎没有 per-target round 机制）。
    skills.HDZ_STEEL_HEART = {
      trigger: { source: "damageBegin1" },
      forced: true,
      direct: true,
      filter(event, player) {
        if (!event.target || event.target === player || !(event.num > 0)) return false;
        const hit = player.storage.hdzSteelHit || [];
        return hit.indexOf(event.target.name) < 0;
      },
      async content(event, trigger, player) {
        if (!player.storage.hdzSteelHit) player.storage.hdzSteelHit = [];
        player.storage.hdzSteelHit.push(trigger.target.name);
        if (typeof trigger.baseDamage !== "number") trigger.baseDamage = event.num || 1;
        trigger.baseDamage++;
        await player.gainMaxHp(1);
        log("钢化你心", "伤害+1，体力上限+1");
      }
    };
    skills.hdz_steel_round = {
      trigger: { global: "roundStart" },
      forced: true,
      silent: true,
      popup: false,
      direct: true,
      content() {
        for (const p of game.players || []) {
          p.storage.hdzSteelHit = [];
          p.storage.hdzBreadSeen = [];
        }
      }
    };
    translate.HDZ_STEEL_HEART = "钢化你心";
    translate.HDZ_STEEL_HEART_info = "每名其他角色各限一次，当你造成伤害时，令此伤害+1，并增加1点体力上限。";

    // ---------- 2. 双刀流（棱彩）----------
    // 你的【杀】额外结算一次。
    skills.HDZ_DOUBLE_BLADE = {
      trigger: { player: "useCard" },
      forced: true,
      direct: true,
      filter(event, player) {
        return !!event.card && get.name(event.card) === "sha" && (event.effectCount || 1) < 2;
      },
      async content(event, trigger, player) {
        trigger.effectCount = (trigger.effectCount || 1) + 1;
        game.log(trigger.card, "额外结算一次");
        log("双刀流", "杀额外结算一次");
      }
    };
    translate.HDZ_DOUBLE_BLADE = "双刀流";
    translate.HDZ_DOUBLE_BLADE_info = "你的【杀】额外结算一次。";

    // ---------- 3. 混沌质变（棱彩）----------
    // 由发放流程处理（自身不占槽，产出两个随机阶位符文），不注册普通技能。
    // 见 main/package.js 的 TRANSMUTE 分支。

    // ---------- 4. 逃跑计划（白银）----------
    // 限定技。当你的体力值变化为1时，你获得2点护甲。
    skills.HDZ_ESCAPE_PLAN = {
      limited: true,
      mark: false,
      trigger: { player: "changeHp" },
      forced: true,
      direct: true,
      filter(event, player) {
        return player.hp === 1;
      },
      async content(event, trigger, player) {
        player.hujia = (player.hujia || 0) + 2;
        player.update();
        log("逃跑计划", "获得2点护甲");
      }
    };
    translate.HDZ_ESCAPE_PLAN = "逃跑计划";
    translate.HDZ_ESCAPE_PLAN_info = "限定技。当你的体力值变化为1时，你获得2点护甲。";

    // ---------- 5. 防护面纱（白银）----------
    // 准备阶段，若你的判定区有牌，则随机移去一张。
    skills.HDZ_PROTECTIVE_VEIL = {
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
    translate.HDZ_PROTECTIVE_VEIL = "防护面纱";
    translate.HDZ_PROTECTIVE_VEIL_info = "准备阶段，若你的判定区有牌，则随机移去一张。";

    // ---------- 6. 有始有终（黄金）----------
    // 你对满血的角色造成伤害时摸一张牌；你对半血以下的角色造成伤害时，伤害+1。
    skills.HDZ_BEGIN_END = {
      trigger: { source: "damageBegin1" },
      forced: true,
      direct: true,
      filter(event, player) {
        return !!event.target && event.target !== player && event.num > 0;
      },
      async content(event, trigger, player) {
        const t = trigger.target;
        if (t.hp >= t.maxHp) {
          await player.draw(1);
          log("有始有终", "满血目标，摸一张牌");
        } else if (t.hp * 2 <= t.maxHp) {
          if (typeof trigger.baseDamage !== "number") trigger.baseDamage = event.num || 1;
          trigger.baseDamage++;
          log("有始有终", "半血以下目标，伤害+1");
        }
      }
    };
    translate.HDZ_BEGIN_END = "有始有终";
    translate.HDZ_BEGIN_END_info = "你对满血的角色造成伤害时摸一张牌；你对半血以下的角色造成伤害时，伤害+1。";

    // ---------- 7. 捐赠（黄金）----------
    // 你立即摸十张牌，且这些牌不计入你的手牌上限。
    // mod.ignoredHandcard：collab.js oldianbu:735 原生范式，给牌加 gaintag 后豁免上限。
    skills.HDZ_DONATION = {
      trigger: { player: "phaseBegin" },
      forced: true,
      direct: true,
      filter(event, player) {
        const parent = event.getParent && event.getParent();
        return parent && parent.type === "phase" && !player.storage.hdzDonated;
      },
      async content(event, trigger, player) {
        player.storage.hdzDonated = true;
        const cards = get.cards ? get.cards(10) : [];
        if (!cards.length) {
          await player.draw(10);
        } else {
          for (const c of cards) c.addGaintag("hdz_donation");
          await player.gain(cards, "draw");
        }
        log("捐赠", "获得10张牌，不计入手牌上限");
      },
      mod: {
        // 两条缺一不可：ignoredHandcard 管手牌上限，cardDiscardable 管弃牌阶段不弃。
        // 范式：huicui.js dcgengdu / collab.js oldianbu
        ignoredHandcard(card) {
          return !!(card && card.hasGaintag && card.hasGaintag("hdz_donation"));
        },
        cardDiscardable(card, player, name) {
          return name === "phaseDiscard" && !!(card && card.hasGaintag && card.hasGaintag("hdz_donation"));
        }
      },
      // 获得技能时补一遍标记，防止已持有的牌没被打上 tag
      init(player) {
        try {
          for (const c of player.getCards("h")) {
            if (!c.hasGaintag("hdz_donation")) c.addGaintag("hdz_donation");
          }
        } catch (e) { /* 首帧可能无手牌 */ }
      }
    };
    translate.HDZ_DONATION = "捐赠";
    translate.HDZ_DONATION_info = "你立即摸十张牌，且这些牌不计入你的手牌上限。";

    // ---------- 8~10. 面包三兄弟（黄金）----------
    // 每回合限一次，你使用对应类型牌后，摸两张牌。
    // 注意：get.type 返回的是 "basic"/"trick"/"equip"，绝不能直接拼进给玩家看的文案里。
    function bread(name, type, typeLabel, id) {
      skills[id] = {
        trigger: { player: "useCardEffectEnd" },
        forced: true,
        direct: true,
        filter(event, player) {
          if (!event.card || get.type(event.card) !== type) return false;
          // 同一张牌的多次结算只算一次；用卡牌对象做去重
          const seen = player.storage.hdzBreadSeen || [];
          if (seen.indexOf(event.card) >= 0) return false;
          return (player.getStat("triggerSkill")[id] || 0) < 1;
        },
        async content(event, trigger, player) {
          if (!player.storage.hdzBreadSeen) player.storage.hdzBreadSeen = [];
          player.storage.hdzBreadSeen.push(trigger.card);
          player.getStat("triggerSkill")[id] = 1;
          await player.draw(2);
          log(name, "使用" + typeLabel + "牌，摸两张");
        }
      };
      translate[id] = name;
      translate[id + "_info"] = "每回合限一次，你使用" + typeLabel + "牌后，摸两张牌。";
    }
    bread("面包和黄油", "basic", "基本", "HDZ_BREAD_BUTTER");
    bread("面包和果酱", "trick", "锦囊", "HDZ_BREAD_JAM");
    bread("面包和奶酪", "equip", "装备", "HDZ_BREAD_CHEESE");

    return { skills, translate };
  }

  root.HDZSheet2 = { build };
})(typeof window !== "undefined" ? window : globalThis);

export const HDZSheet2 = (typeof window !== "undefined" ? window : globalThis).HDZSheet2;
