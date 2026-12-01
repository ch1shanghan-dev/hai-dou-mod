/* 无名海斗 · 扩展主包
 *
 * 时机（已核验引擎源码）：
 *   gameStart  — 身份 identity.js:397 / 对决 versus.js:411 / 斗地主 doudizhu.js:148 / 国战 guozhan/src/main.js:271
 *                都在"选将完成、正式开局"时触发，是唯一正确的开局锚点（arenaReady 早于选将，不能用）。
 *   roundStart — content.js:4104 先 roundNumber++ 再 trigger("roundStart")，所以事件里读到的就是本轮轮次。
 *
 * 发放：第 1 个 @gameStart，第 2/3/4/5 个 @roundStart 的 2/3/4/5 轮，共 5 个。
 */
import { createLogger } from "../core/logger.js";
import { createConfig } from "../core/config.js";
import { createPool } from "../core/pool.js";
import { createRun, SLOT_COUNT } from "../core/run.js";

const VERSION = "0.1.0";

const TRANSMUTE = {
  TRANSMUTE_CHAOS_RUNE: { count: 2, rarity: null },
  TRANSMUTE_PRISMATIC_RUNE: { count: 1, rarity: "prismatic" },
  TRANSMUTE_GOLD_HEX: { count: 1, rarity: "gold" }
};

export function createPackage({ lib, game, ui, get, ai, _status }) {
  const logger = createLogger(false);
  let booted = null;
  let config = null;
  let pool = null;
  let run = null;
  let overlay = null;
  let effects = null;
  let rarityHistory = [];
  let installed = false;
  let lastRoundEvent = null;

  async function bootstrap() {
    if (booted) return booted;
    booted = (async () => {
      config = createConfig(lib, logger);
      logger.setEnabled(!!config.get("debug"));

      const [dataMod, poolMod, runMod, uiMod, fxMod] = await Promise.all([
        import("../data/hextechs.js"),
        import("../core/pool.js"),
        import("../core/run.js"),
        import("../ui/overlay.js"),
        import("../systems/effects.js")
      ]);

      pool = poolMod.createPool(dataMod.HEXTECHS);
      run = runMod.createRun(logger);
      overlay = uiMod.createOverlay({
        doc: document,
        win: window,
        assetBase: (lib.assetURL || "") + "extension/无名海斗/",
        logger
      });
      effects = fxMod.HDZEffects ? fxMod.HDZEffects.buildEffects({ lib, game, get, logger }) : null;

      registerSkills();
      logger.info("载入完成", { pool: pool.size, version: VERSION });
    })();
    return booted;
  }

  // ---------- 技能注册 ----------
  function registerSkills() {
    // 观察者：不挂在任何角色身上，靠 addGlobalSkill 走引擎全局 hook。
    // 只认 roundStart：第 1 轮 roundStart 发生在发牌（gameDraw）之后，
    // 也就是玩家已经拿到起始手牌，才是"正式开局"。
    lib.skill.wdh_watch = {
      trigger: { global: "roundStart" },
      forced: true,
      silent: true,
      popup: false,
      direct: true,
      async content(event, trigger) {
        try {
          await onSignal(game.roundNumber, trigger);
        } catch (e) {
          logger.error("符文发放失败", e);
        }
      }
    };

    if (effects) {
      const all = Object.assign({}, effects.skills);
      const tr = Object.assign({}, effects.translate);
      for (const [id, info] of Object.entries(all)) {
        if (!lib.skill[id]) lib.skill[id] = info;
      }
      for (const [id, text] of Object.entries(tr)) {
        if (!lib.translate[id]) lib.translate[id] = text;
      }
      // 扩展在 content 之后注册技能，需要补一次引擎编译，round/limited 才生效。
      for (const id of Object.keys(all)) {
        try {
          if (game.finishSkill) game.finishSkill(id);
        } catch (e) {
          logger.warn("finishSkill 失败", id, e);
        }
      }
      logger.info("效果技能已注册", Object.keys(all).length);
    }
  }

  // ---------- 参与者 ----------
  function participants() {
    const players = (game.players || []).filter((p) => p);
    if (!players.length) return [];
    const mode = config ? config.get("participantMode") : "playerOnly";
    if (mode === "all") return players;
    return players.filter((p) => p === game.me);
  }

  function badgeEntries() {
    if (config && config.get("showBadges") === false) return [];
    return participants()
      .filter((p) => run.slotsOf(p).some(Boolean))
      .map((p) => ({ player: p, slots: run.slotsOf(p) }));
  }

  function refreshBadges() {
    try {
      overlay.placeBadges(badgeEntries());
    } catch (e) {
      logger.warn("徽章刷新失败", e);
    }
  }

  // ---------- 核心信号 ----------
  async function onSignal(round, triggerEvent) {
    const me = game.me;
    if (!me) return;

    // 全局技能会对每个角色各触发一次 content，用 roundStart 事件对象判断
    // "这一轮是否第一次被处理"：同一事件只重置一次，第 1 轮即新的一局。
    const freshRound = triggerEvent !== lastRoundEvent;
    if (freshRound) {
      lastRoundEvent = triggerEvent;
      if (round === 1) {
        run.reset();
        rarityHistory = [];
        try {
          overlay.closeSelection();
        } catch (e) {
          logger.warn("清理残留界面失败", e);
        }
      }
    }

    if (!run.GRANT_ROUNDS.includes(round)) return;
    // 同一轮里每个角色都会触发一次，靠轮次占位去重。
    if (!run.claimRound(me, round)) return;

    const rarity = pool.pickRarity(round, rarityHistory);
    rarityHistory.push(rarity);

    const excluded = () => new Set([...run.seen, ...run.ownedIds(me)]);
    let candidates = pool.candidates(rarity, excluded(), 3);
    if (!candidates.length) {
      logger.warn("候选池为空", { round, rarity });
      return;
    }

    logger.info("等待选择", { round, rarity, candidates: candidates.map((h) => h.name) });

    const chosen = await overlay.openSelection({
      round,
      rarity,
      candidates,
      onReroll: () => pool.candidates(rarity, excluded(), 3)
    });

    if (!chosen) {
      logger.warn("未获得选择结果", { round });
      return;
    }

    applyPick(me, chosen, round);
  }

  function applyPick(player, hex, round) {
    const rule = TRANSMUTE[hex.id];
    if (rule) {
      // 质变：自身不占槽，产出 count 个符文各占一槽。
      const produced = [];
      for (let i = 0; i < rule.count; i++) {
        const r = rule.rarity || pool.pickRarity(round, rarityHistory);
        const list = pool.candidates(r, new Set([...run.seen, ...run.ownedIds(player)]), 1);
        if (list.length && run.grant(player, list[0]).ok) produced.push(list[0]);
      }
      game.log(`【${hex.name}】转变为 ${produced.map((h) => h.name).join("、") || "无"}`);
      produced.forEach((h) => addSkill(player, h));
      refreshBadges();
      return;
    }

    const res = run.grant(player, hex);
    if (!res.ok) {
      logger.warn("槽位已满", hex.name);
      return;
    }
    addSkill(player, hex);
    refreshBadges();
    game.log(`【${hex.name}】已生效`);
  }

  function addSkill(player, hex) {
    if (!lib.skill[hex.id]) {
      logger.warn("技能未实现，仅记录槽位", hex.id);
      return;
    }
    try {
      if (player.addSkill) player.addSkill(hex.id);
    } catch (e) {
      logger.error("添加技能失败", hex.id, e);
    }
  }

  // ---------- 生命周期 ----------
  function install() {
    if (installed) return;
    installed = true;
    run.reset();
    rarityHistory = [];
    const ok = game.addGlobalSkill ? game.addGlobalSkill("wdh_watch") : false;
    // 效果层里的全局清理类技能（hdz_ 前缀）同样需要挂全局，否则永远不会触发。
    for (const id of Object.keys(lib.skill)) {
      if (id.indexOf("hdz_") === 0) {
        try {
          game.addGlobalSkill && game.addGlobalSkill(id);
        } catch (e) {
          logger.warn("全局技能挂载失败", id, e);
        }
      }
    }
    const isGlobal = !!(lib.skill.global && lib.skill.global.includes && lib.skill.global.includes("wdh_watch"));
    logger.info("观察技能挂载", { ok, global: isGlobal });
    overlay.startTicker(badgeEntries);
    refreshBadges();
  }

  return {
    name: "无名海斗",
    editable: false,
    connect: false,

    content() {
      // content 早于 arenaReady 与 gameStart，尽早挂上观察技能，避免开局信号漏接。
      bootstrap()
        .then(() => install())
        .catch((e) => logger.error("content 失败", e));
    },
    precontent() {},
    prepare() {},

    arenaReady() {
      bootstrap()
        .then(() => install())
        .catch((e) => logger.error("arenaReady 失败", e));
    },

    config: {
      debug: { name: "调试日志", init: false },
      showBadges: { name: "显示符文徽章", init: true },
      participantMode: {
        name: "参与者",
        init: "playerOnly",
        item: { playerOnly: "仅玩家", all: "所有角色" }
      }
    },

    package: {
      intro: "<font color=#c9a84c>无名海斗</font> <font color=#00FFFF>0.1.0</font> — 肉鸽符文 · 海克斯强化",
      author: "池上寒",
      diskURL: "https://github.com/ch1shanghan-dev/hai-dou-mod",
      forumURL: "",
      version: VERSION,
      nopack: true
    },

    files: { character: [], card: [], skill: [], audio: [] },
    help: {}
  };
}

export { SLOT_COUNT };
