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
  HDZ_CHAOS_MORPH: { count: 2, rarity: null },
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
  let catalog = null;
  let rarityHistory = [];
  let installed = false;
  let lastRoundEvent = null;

  async function bootstrap() {
    if (booted) return booted;
    booted = (async () => {
      config = createConfig(lib, logger);
      logger.setEnabled(false);

      const [skillMod, sheet2Mod, poolMod, runMod, uiMod, fxMod, catMod] = await Promise.all([
        import("../data/skills.js"),
        import("../data/sheet2.js"),
        import("../core/pool.js"),
        import("../core/run.js"),
        import("../ui/overlay.js"),
        import("../systems/sheet2.js"),
        import("../ui/catalog.js")
      ]);

      // 只进池"技能复用型"符文。data/hextechs.js 里的自撰文案暂时搁置，仅留档不加载。
      const all = (skillMod.SKILL_HEXTECHS || []).concat(sheet2Mod.SHEET2_HEXTECHS || []);
      pool = poolMod.createPool(all);
      run = runMod.createRun(logger);
      catalog = catMod.createCatalog({
        doc: document,
        win: window,
        assetBase: (lib.assetURL || "") + "extension/无名海斗/",
        artBase: (lib.assetURL || "") + "image/character/",
        logger
      });
      const assetBase = (lib.assetURL || "") + "extension/无名海斗/";
      overlay = uiMod.createOverlay({
        doc: document,
        win: window,
        assetBase,
        artBase: (lib.assetURL || "") + "image/character/",
        audio: {
          select: encodeURI(assetBase + "assets/audio/select.wav"),
          reroll: encodeURI(assetBase + "assets/audio/reroll.wav"),
          appear1: encodeURI(assetBase + "assets/audio/appear1.wav"),
          appear2: encodeURI(assetBase + "assets/audio/appear2.wav"),
          appear3: encodeURI(assetBase + "assets/audio/appear3.wav")
        },
        logger
      });
      effects = fxMod.HDZSheet2 ? fxMod.HDZSheet2.build({ lib, game, get, logger }) : null;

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

  // 复用技能的效果文案不写死，运行时从引擎取（动态描述、poptip 都能正确解析）。
  function describe(hex, player) {
    // 自撰符文（Sheet2）自带文案，直接用，别被引擎翻译覆盖成空。
    let text = hex.text || "";
    if (!text && hex.skill) {
      try {
        if (get.skillInfoTranslation) text = get.skillInfoTranslation(hex.skill, player) || "";
      } catch (e) {
        text = "";
      }
      if (!text) text = lib.translate[hex.skill + "_info"] || "";
    }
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

    const list = participants();
    // 全局技能对每个角色都触发一次；只有"第一个真正要发放的触发"才定稀有度。
    // 否则每人触发都会多推一次 history，后续概率全乱。
    const anyonePending = list.some((p) => !run.claimedRound(p, round));
    if (!anyonePending) return;

    // 同一轮全场稀有度相同：先定稀有度，再发给所有参与者。
    const rarity = pool.pickRarity(round, rarityHistory);
    rarityHistory.push(rarity);
    logger.info("本轮稀有度", { round, rarity });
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

  function showToast(text) {
    try {
      const d = document.createElement("div");
      d.textContent = text;
      const st = {
        position: "fixed", left: "50%", top: "18%", transform: "translateX(-50%)",
        padding: "10px 22px", borderRadius: "20px", zIndex: "2147483647",
        background: "rgba(12,16,24,0.94)", border: "1px solid #e9be5c",
        color: "#ffe9a8", font: "15px sans-serif", pointerEvents: "none"
      };
      for (const k in st) d.style.setProperty(k, st[k], "important");
      document.documentElement.appendChild(d);
      setTimeout(() => d.remove(), 1400);
    } catch (e) {
      logger.warn("提示失败", e);
    }
  }

  function openCatalog() {
    const items = [];
    for (const r of Object.keys(pool.byRarity)) {
      for (const h of pool.byRarity[r]) items.push(describe(h, game.me || null));
    }
    catalog.open(items);
  }

  function cleanup() {
    try {
      overlay.destroy();
    } catch (e) {
      logger.warn("清理浮层失败", e);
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
    // 对局结束/重开时收掉自己的浮层，避免残留
    try {
      if (lib.onover && !lib.onover.includes(cleanup)) lib.onover.push(cleanup);
    } catch (e) {
      logger.warn("注册清理钩子失败", e);
    }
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
        clear: true,
        intro: "选择哪些角色参与符文抽取（点击切换）",
        onclick() {
          const cur = lib.config["extension_无名海斗_participantMode"] || "playerOnly";
          const next = cur === "playerOnly" ? "all" : "playerOnly";
          try {
            game.saveConfig("extension_无名海斗_participantMode", next);
            lib.config["extension_无名海斗_participantMode"] = next;
          } catch (e) {
            logger.error("保存参与者设置失败", e);
          }
          showToast(next === "all" ? "参与者：所有角色" : "参与者：仅玩家");
          return false;
        }
      },
      catalog: {
        name: "海克斯图鉴",
        clear: true,
        intro: "浏览本扩展收录的全部符文",
        onclick() {
          bootstrap()
            .then(() => openCatalog())
            .catch((e) => logger.error("打开图鉴失败", e));
          return false;
        }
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
