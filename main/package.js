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
      logger.setEnabled(false);

      const [skillMod, poolMod, runMod, uiMod, fxMod] = await Promise.all([
        import("../data/skills.js"),
        import("../core/pool.js"),
        import("../core/run.js"),
        import("../ui/overlay.js"),
        import("../systems/effects.js")
      ]);

      // 只进池"技能复用型"符文。data/hextechs.js 里的自撰文案暂时搁置，仅留档不加载。
      const all = (skillMod.SKILL_HEXTECHS || []).slice();
      pool = poolMod.createPool(all);
      run = runMod.createRun(logger);
      overlay = uiMod.createOverlay({
        doc: document,
        win: window,
        assetBase: (lib.assetURL || "") + "extension/无名海斗/",
        // 图标直接用引擎里的武将原画，不额外打包图片。
        artBase: (lib.assetURL || "") + "image/character/",
        logger
      });
      effects = fxMod.HDZEffects ? fxMod.HDZEffects.buildEffects({ lib, game, get, logger }) : null;

      registerSkills();
      decorateSkillTranslations(skillMod.SKILL_HEXTECHS || []);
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

    // 海克斯技能在武将牌上要和原版技能区分开：名字走金色+隶书，详情文字走暖色。
    if (!document.getElementById("wdh-skill-style")) {
      const st = document.createElement("style");
      st.id = "wdh-skill-style";
      st.textContent =
        ".wdh-hex-name{font-family:yuanli,xinwei,serif!important;font-weight:700!important;" +
        "-webkit-background-clip:text!important;background-clip:text!important;" +
        "-webkit-text-fill-color:transparent!important;color:transparent!important;}" +
        ".wdh-hex-silver{background:linear-gradient(178deg,#ffffff,#eef4fb 30%,#a9b6c8 60%,#eaf1fa)!important;" +
        "filter:drop-shadow(0 1px 3px rgba(0,0,0,0.95))!important;}" +
        ".wdh-hex-gold{background:linear-gradient(178deg,#fffdf0,#ffefb8 26%,#e0ac3d 58%,#ffe9a8)!important;" +
        "filter:drop-shadow(0 1px 3px rgba(0,0,0,0.95)) drop-shadow(0 0 6px rgba(233,190,92,0.35))!important;}" +
        ".wdh-hex-prismatic{background:linear-gradient(100deg,#8ce0ff,#b28cff 25%,#ff8ad4 50%,#ffd98a 75%,#8ce0ff)!important;" +
        "background-size:200% auto!important;animation:wdhPrismFlow 6s linear infinite!important;" +
        "filter:drop-shadow(0 1px 3px rgba(0,0,0,0.95))!important;}" +
        "@keyframes wdhPrismFlow{0%{background-position:0% 50%}100%{background-position:200% 50%}}" +
        "";
      (document.head || document.documentElement).appendChild(st);
    }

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

  // 给"复用型技能"套上视觉标记，让它在武将牌上一眼区别于原版技能。
  // 只改显示文本，不动技能 id 与判定逻辑。
  function decorateSkillTranslations(list) {
    let n = 0;
    for (const h of list) {
      const id = h && h.skill;
      if (!id) continue;
      const name = lib.translate[id];
      if (name && String(name).indexOf("wdh-hex-name") < 0 && !/^<img/i.test(String(name))) {
        const rarity = h.rarity === "prismatic" ? "prismatic" : h.rarity === "gold" ? "gold" : "silver";
        lib.translate[id] = `<span class="wdh-hex-name wdh-hex-${rarity}">${name}</span>`;
        n++;
      }
    }
    logger.info("技能样式已标记", n);
  }

  // 复用技能的效果文案不写死，运行时从引擎取（动态描述、poptip 都能正确解析）。
  function describe(hex, player) {
    if (!hex.skill) return hex;
    let text = "";
    try {
      if (get.skillInfoTranslation) text = get.skillInfoTranslation(hex.skill, player) || "";
    } catch (e) {
      text = "";
    }
    if (!text) text = lib.translate[hex.skill + "_info"] || "";
    text = String(text)
      .replace(/⟦([^⟧]+)⟧/g, "【$1】")
      .replace(/<[^>]+>/g, "")
      .trim();
    return Object.assign({}, hex, { text });
  }

  // ---------- 参与者 ----------
  function participants() {
    const players = (game.players || []).filter((p) => p);
    if (!players.length) return [];
    // 实时读引擎配置：设置里改完立刻生效，不用重开。
    let mode = config ? config.get("participantMode") : "playerOnly";
    try {
      const live = lib.config["extension_无名海斗_participantMode"];
      if (live) mode = live;
    } catch (e) {
      /* 读不到就用启动时的快照 */
    }
    if (mode === "all") return players;
    return players.filter((p) => p === game.me);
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

    // 同一轮全场稀有度相同：先定稀有度，再发给所有参与者。
    const rarity = pool.pickRarity(round, rarityHistory);
    rarityHistory.push(rarity);
    logger.info("本轮稀有度", { round, rarity });

    const list = participants();
    // 真人先选（阻塞），AI 跟在后面自动拿，避免 AI 的选择把玩家的界面顶掉。
    for (const target of list) {
      if (!run.claimRound(target, round)) continue;
      const isMe = target === game.me;
      const excluded = () => new Set([...run.seen, ...run.ownedIds(target)]);
      // 武将本身已有该技能时不该再出现（会变成空抽）。
      const caster = (h) => !(target.hasSkill && target.hasSkill(h.skill || h.id));
      const roll = () => pool.candidates(rarity, excluded(), 3, caster).map((h) => describe(h, target));

      let candidates = roll();
      if (!candidates.length) {
        logger.warn("候选池为空", { round, rarity, player: target.name });
        continue;
      }

      if (!isMe) {
        // AI：直接取第一个（候选顺序本身是随机的），不弹界面。
        applyPick(target, candidates[0], round);
        continue;
      }

      logger.info("等待选择", { round, rarity, candidates: candidates.map((h) => h.name) });
      // 逐张重随：只换这一张，同稀有度，排除已选/已见/另外两张
      const rerollOne = (index, others) => {
        const used = new Set([...excluded(), ...(others || [])]);
        const list = pool.candidates(rarity, used, 1, caster);
        return list.length ? describe(list[0], target) : null;
      };
      const chosen = await overlay.openSelection({
        round,
        rarity,
        candidates,
        onRerollOne: rerollOne
      });
      if (!chosen) {
        logger.warn("未获得选择结果", { round });
        continue;
      }
      applyPick(target, chosen, round);
    }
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
      if (player === game.me) game.log(`【${hex.name}】转变为 ${produced.map((h) => h.name).join("、") || "无"}`);
      produced.forEach((h) => addSkill(player, h));
      try {
        player.update();
      } catch (e) {
        logger.warn("刷新武将牌失败", e);
      }
      return;
    }

    const res = run.grant(player, hex);
    if (!res.ok) {
      logger.warn("槽位已满", hex.name);
      return;
    }
    addSkill(player, hex);
    // 引擎原生表现：技能直接长在武将牌上，不额外挂任何自建标记。
    try {
      player.update();
    } catch (e) {
      logger.warn("刷新武将牌失败", e);
    }
    if (player === game.me) game.log(`【${hex.name}】已生效`);
  }

  function addSkill(player, hex) {
    // 复用型符文：真正要加的是引擎技能 id（hex.skill）；自有符文就用 hex.id。
    const sid = hex.skill || hex.id;
    if (!lib.skill[sid]) {
      logger.warn("技能不存在，仅记录槽位", sid);
      return;
    }
    try {
      if (player.addSkill) player.addSkill(sid);
    } catch (e) {
      logger.error("添加技能失败", sid, e);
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
      participantMode: {
        name: "参与者",
        init: "playerOnly",
        item: { playerOnly: "仅玩家", all: "所有角色" }
      }
    },

    package: {
      // 设置页只留"名字 + 版本号"，其余一律不显示。
      intro: "<font color=#c9a84c>无名海斗</font> <font color=#00FFFF>0.1.0</font>",
      version: VERSION,
      nopack: true
    },

    files: { character: [], card: [], skill: [], audio: [] },
    help: {}
  };
}

export { SLOT_COUNT };
