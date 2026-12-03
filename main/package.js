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
import { createRun, SLOT_COUNT, grantRoundsByInterval } from "../core/run.js";
import { pickRandomArt } from "../data/random-art.js";
import { installPoolExt } from "../systems/pool-ext.js";
import { PKG_OF } from "../data/pkg-map.js";
import { isOnline, isHost, onlineRng, applySkillEverywhere } from "../core/net.js";
import { createStats, didWin } from "../core/stats.js";
import { openQrcode } from "../ui/qrcode.js";
import { skinOwnSettings } from "../ui/settings-skin.js";

const VERSION = "0.1.1";

const TRANSMUTE = {
  HDZ_CHAOS_MORPH: { count: 2, rarity: null, all: true },
  TRANSMUTE_CHAOS_RUNE: { count: 2, rarity: null, all: true },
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
  let stats = null;
  let statsPanel = null;
  let overRecorded = false;
  let rarityHistory = [];
  let installed = false;
  let lastRoundEvent = null;

  function notifyFail(where, e) {
    logger.error(where + "失败", e);
    try {
      if (game && game.log) game.log("无名海斗加载失败：" + where + "（详见控制台）");
    } catch (err) {
      /* 不在对局里就算了 */
    }
  }

  async function bootstrap() {
    if (booted) return booted;
    booted = (async () => {
      config = createConfig(lib, logger);
      logger.setEnabled(false);
      // 注意：必须最先声明。之前它被放在 statsPanel 之后，导致 TDZ 报错、
      // bootstrap 永久处于 rejected 状态，表现为"扩展不生效 + 图鉴/数据打不开"。
      const assetBase = (lib.assetURL || "") + "extension/无名海斗/";

      // 先把内联的池子系技能/牌补进 lib，池子里的对应条目才加得上去（没装原扩展也能跑）
      try {
        const n = installPoolExt({ lib, game, ui, get, _status, logger });
        logger.info("内联池子系技能", n);
      } catch (e) {
        logger.error("内联池子系技能失败", e);
      }

      const [skillMod, sheet2Mod, batchMod, poolMod, runMod, uiMod, fxMod, catMod, statsUiMod] = await Promise.all([
        import("../data/skills.js"),
        import("../data/sheet2.js"),
        import("../data/batch011.js"),
        import("../core/pool.js"),
        import("../core/run.js"),
        import("../ui/overlay.js"),
        import("../systems/sheet2.js"),
        import("../ui/catalog.js"),
        import("../ui/stats-panel.js")
      ]);

      // 只进池"技能复用型"符文。data/hextechs.js 里的自撰文案暂时搁置，仅留档不加载。
      const all = (skillMod.SKILL_HEXTECHS || [])
        .concat(sheet2Mod.SHEET2_HEXTECHS || [])
        .concat(batchMod.BATCH011_HEXTECHS || []);
      pool = poolMod.createPool(all);
      run = runMod.createRun(logger);
      stats = createStats({ lib, game, localStorage: window.localStorage });
      statsPanel = statsUiMod.createStatsPanel({
        doc: document,
        win: window,
        logger,
        assetBase,
        getStats: () => stats.summary(),
        lookup: (id) => pool.get(id) || null
      });
      catalog = catMod.createCatalog({
        doc: document,
        win: window,
        assetBase: (lib.assetURL || "") + "extension/无名海斗/",
        artBase: (lib.assetURL || "") + "image/character/",
        logger
      });
      overlay = uiMod.createOverlay({
        volumeScale: audioScale(),
        doc: document,
        win: window,
        assetBase,
        artBase: (lib.assetURL || "") + "image/character/",
        audio: {
          select: encodeURI(assetBase + "assets/audio/select.wav"),
          reroll: encodeURI(assetBase + "assets/audio/reroll.wav"),
          enter: encodeURI(assetBase + "assets/audio/enter.wav")
        },
        logger
      });
      // 图鉴 / 数据榜互斥：打开一个就关掉另一个，避免两层浮层叠在一起
      if (catalog && statsPanel) {
        const catOpen = catalog.open.bind(catalog);
        const statOpen = statsPanel.open.bind(statsPanel);
        catalog.open = (...args) => {
          statsPanel.close();
          return catOpen(...args);
        };
        statsPanel.open = (...args) => {
          catalog.close();
          return statOpen(...args);
        };
      }

      effects = fxMod.HDZSheet2 ? fxMod.HDZSheet2.build({ lib, game, get, logger }) : null;

      // 十周年UI 会重写全局样式；记一条日志方便定位样式冲突（我们的浮层全部 !important + 挂 documentElement）
      try {
        const exts = (lib.config && lib.config.extensions) || [];
        const hasDecade = exts.includes("十周年UI");
        logger.info("UI 环境", { decadeUI: hasDecade });
      } catch (e) {}

        try {
        skinOwnSettings({ doc: document, win: window, assetBase, logger }).start();
      } catch (e) {
        logger.warn("设置项换肤启动失败", e);
      }
      hookGameOver();
      registerSkills();
      logger.info("载入完成", { pool: pool.size, version: VERSION });
    })().catch((e) => {
      // 关键：不能让一个失败的 Promise 被永久缓存，否则整个扩展再也起不来
      logger.error("bootstrap 失败，已重置以便重试", e);
      booted = null;
      throw e;
    });
    return booted;
  }

  // ---------- 技能注册 ----------
  function registerSkills() {
    // 观察者：不挂在任何角色身上，靠 addGlobalSkill 走引擎全局 hook。
    // 只认 roundStart：第 1 轮 roundStart 发生在发牌（gameDraw）之后，
    // 也就是玩家已经拿到起始手牌，才是"正式开局"。
    lib.skill.wdh_watch = {
      trigger: { global: "roundStart" },
      // 联机：客机选完后通过 dataSync 上报，房主在这里统一加技能并广播到所有端
      sync: {
        apply(requester, pid, sid) {
          const target = (game.players || []).find((p) => p && String(p.id) === String(pid));
          if (!target || !lib.skill[sid]) return false;
          try {
            game.broadcastAll(
              function (pid2, sid2) {
                const t = (game.players || []).find((p) => p && String(p.id) === String(pid2));
                if (!t) return;
                try {
                  t.addSkill(sid2);
                  t.update && t.update();
                } catch (e) {
                  /* 单端失败忽略 */
                }
              },
              String(pid),
              sid
            );
          } catch (e) {
            logger.warn("房主广播技能失败", sid, e);
          }
          return true;
        }
      },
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
    // art 以 @ 开头表示"随机原画池"，如 @mashu —— 每次出现随机取一张。
    let art = hex.art;
    if (typeof art === "string" && art.charAt(0) === "@") {
      art = pickRandomArt(art.slice(1)) || "";
    }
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
    return Object.assign({}, hex, { text, art, pkg: PKG_OF[hex.id] || "其他" });
  }

  // ---------- 参与者 ----------
  function participants() {
    // 已阵亡的角色不再发（否则死了还会白拿符文）
    const players = (game.players || []).filter((p) => p && (!p.isDead || !p.isDead()));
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

  // 音效音量倍率（0 关 / 1 轻 / 2 标准 / 3 响）
  function audioScale() {
    let v = config ? config.get("audioVolume") : "2";
    try {
      const live = lib.config["extension_无名海斗_audioVolume"];
      if (live !== undefined && live !== null && live !== "") v = live;
    } catch (e) {
      /* 用快照 */
    }
    return { 0: 0, 1: 0.55, 2: 1, 3: 1.35 }[Number(v)] ?? 1;
  }

  // 联机自适应：自适应时自动检测；也可强制单机/联机（方便调试）
  function resolveOnline() {
    return isOnline(game, _status);
  }

  // 发放间隔：设置里改完立刻生效，不用重开
  function grantInterval() {
    let v = config ? config.get("grantInterval") : 1;
    try {
      const live = lib.config["extension_无名海斗_grantInterval"];
      if (live) v = live;
    } catch (e) {
      /* 读不到就用启动时的快照 */
    }
    return Math.max(1, Math.min(5, Number(v) || 1));
  }

  // 一局结束：把我方+AI 本局拿到的符文都记一笔，胜负用我方视角
  function recordGameEnd() {
    if (!stats) return;
    const win = didWin(game, lib);
    const ids = [];
    for (const p of game.players || []) {
      if (!p) continue;
      ids.push(...run.ownedIds(p));
    }
    stats.recordEnd(win, ids);
    logger.info("战绩已记录", { win, 符文数: ids.length });
  }

  function hookGameOver() {
    if (typeof game.over !== "function") return;
    // 换局/切模式后引擎可能把 game.over 换回原函数，这里比对后补挂
    if (game.__wdhOverHooked && game.over === game.__wdhOverWrapped) return;
    const orig = game.over;
    game.over = function (...args) {
      try {
        if (!overRecorded) {
          overRecorded = true;
          recordGameEnd();
        }
      } catch (e) {
        logger.warn("记录战绩失败", e);
      }
      return orig.apply(this, args);
    };
    game.__wdhOverWrapped = game.over;
    game.__wdhOverHooked = true;
  }

  // 联机一致性：房主广播版本，客机核对；不一致或主机没装就本局不发放
  let netWarned = false;
  function netCheck() {
    if (!resolveOnline()) return true;
    const remote = lib.__wdhRemoteVersion;
    if (!remote) {
      if (!netWarned) {
        netWarned = true;
        try {
          game.log("主机未启用「无名海斗」或版本过旧，本局不发放符文");
        } catch (e) {}
        logger.warn("联机：未收到房主版本，本端停止发放");
      }
      return false;
    }
    if (remote !== VERSION) {
      if (!netWarned) {
        netWarned = true;
        try {
          game.log(`「无名海斗」版本不一致：主机 ${remote} / 本机 ${VERSION}，本局不发放符文`);
        } catch (e) {}
        logger.warn("联机：版本不一致", remote, VERSION);
      }
      return false;
    }
    return true;
  }

  // ---------- 核心信号 ----------
  async function onSignal(round, triggerEvent) {
    const me = game.me;
    if (!me) return;

    // 每一轮都按当前设置重算轮次表，中途改设置也能立刻按新频率走
    const rounds = run.setRounds(grantRoundsByInterval(grantInterval()));

    // 全局技能会对每个角色各触发一次 content，用 roundStart 事件对象判断
    // "这一轮是否第一次被处理"：同一事件只重置一次，第 1 轮即新的一局。
    const freshRound = triggerEvent !== lastRoundEvent;
    if (freshRound) {
      lastRoundEvent = triggerEvent;
      if (round === 1) {
        overRecorded = false;
        run.reset();
        rarityHistory = [];
        try {
          overlay.closeSelection();
        } catch (e) {
          logger.warn("清理残留界面失败", e);
        }
      }
    }

    if (!rounds.includes(round)) return;
    const seq = rounds.indexOf(round) + 1;   // 第几个符文（不是轮次）

    const list = participants();
    // 全局技能对每个角色都触发一次；只有"第一个真正要发放的触发"才定稀有度。
    // 否则每人触发都会多推一次 history，后续概率全乱。
    const anyonePending = list.some((p) => !run.claimedRound(p, round));
    if (!anyonePending) return;

    // 同一轮全场稀有度相同：先定稀有度，再发给所有参与者。
    // 联机时 Math.random 各端不同，会把"同为白银"变成各拿各的，
    // 所以这里换成以「轮次+存活数+座位首人」为种子的确定性随机。
    const online = resolveOnline();
    if (online && !netCheck()) return;
    if (online) pool.setRng(onlineRng(game, round));
    const rarity = pool.pickRarity(round, rarityHistory);
    if (online) pool.setRng(null);
    rarityHistory.push(rarity);
    logger.info("本轮稀有度", { round, rarity });
    // 联机时 AI 由「座位第一人」那个客户端统一处理，其余端不重复算
    const firstAlive = (game.players || []).find((p) => p && (!p.isDead || !p.isDead()));
    const isHostClient = !online || game.me === firstAlive;

    // 真人先选（阻塞），AI 跟在后面自动拿，避免 AI 的选择把玩家的界面顶掉。
    for (const target of list) {
      if (!run.claimRound(target, round)) continue;
      const isMe = target === game.me;
      const excluded = () => new Set([...run.seenOf(target), ...run.ownedIds(target)]);
      // 武将本身已有该技能时不该再出现（会变成空抽）。
      const caster = (h) => !(target.hasSkill && target.hasSkill(h.skill || h.id));
      const roll = () => pool.candidates(rarity, excluded(), 3, caster).map((h) => describe(h, target));

      let candidates = roll();
      if (!candidates.length) {
        logger.warn("候选池为空", { round, rarity, player: target.name });
        continue;
      }

      if (isMe && stats) stats.recordOffer(candidates.map((h) => h.id));

      if (!isMe) {
        const isAi = !(target.isPlayer && target.isPlayer());
        if (online && !isAi) {
          // 别的人类玩家：由他自己的客户端处理，避免两边同时弹窗/重复广播
          continue;
        }
        if (online && isAi && !isHostClient) {
          // AI 只让座位首人那个客户端算，避免 N 个客户端各广播一份
          continue;
        }
        // AI：优先避开限定技/觉醒技（拿了也常是空牌），其余随机取第一个。
        const usable = candidates.filter((h) => {
          const info = lib.skill[h.skill || h.id];
          return info && !info.limited && !info.awaken;
        });
        const pickAi = (usable.length ? usable : candidates)[0];
        applyPick(target, pickAi, round);
        try {
          game.log(target, "获得符文", pickAi.name);
        } catch (e) {
          /* 战报写失败不影响发放 */
        }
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
        index: seq,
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
      // 质变类符文之间不能再互相产出（否则会自我增殖），这里统一拉黑。
      const banTransmute = new Set(Object.keys(TRANSMUTE));
      const produced = [];
      for (let i = 0; i < rule.count; i++) {
        // 「未拥有」按字面理解：只看已入槽的，不看只是出现过没选的。
        const used = new Set([
          ...run.ownedIds(player),
          ...banTransmute,
          ...produced.map((h) => h.id)
        ]);
        const list = rule.all
          ? pool.pickAny(1, used)
          : pool.candidates(rule.rarity || pool.pickRarity(round, rarityHistory), used, 1);
        if (!list.length) break;
        const res = run.grant(player, list[0]);
        if (!res.ok) {
          logger.warn("质变产出时槽位不足", { 已产出: produced.length, 需要: rule.count });
          break;
        }
        produced.push(list[0]);
        if (stats) stats.recordPick(list[0].id);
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
    if (stats) stats.recordPick(hex.id);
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
      // 单机直接加；联机 broadcastAll，让所有客户端都认得这个技能
      applySkillEverywhere(game, _status, player, sid);
    } catch (e) {
      logger.error("添加技能失败", sid, e);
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
    // 不再用 installed 一刀切：切模式后 lib.skill.global 可能被重建，
    // 这时必须重新挂一次，否则整局都不发放。
    const already = !!(lib.skill.wdh_watch && lib.skill.global && lib.skill.global.includes && lib.skill.global.includes("wdh_watch"));
    if (installed && already) return;
    installed = true;
    if (!already) {
      run.reset();
      rarityHistory = [];
    }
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
    // 联机：房主把版本号撒给所有客机（broadcastAll 本地也会执行，所以自己也拿到）
    if (resolveOnline() && isHost(game, _status)) {
      try {
        game.broadcastAll(
          function (ver) {
            try {
              lib.__wdhRemoteVersion = ver;
            } catch (e) {}
          },
          VERSION
        );
      } catch (e) {
        logger.warn("广播版本失败", e);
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

    // 注意：设置页的显示顺序 = 这个对象的键顺序。
    // 入口类（图鉴/数据）放最上面，配置类（参与者/频率/音效）随后，反馈群垫底。
    config: {
      stats: {
        name: '<span style="color:#f3d99a;letter-spacing:2px">◆ 符文数据</span>',
        clear: true,
        intro: "胜率 / 平均收益 / 对局场次 / 选取率（AI 的选择也计入）",
        onclick() {
          bootstrap()
            .then(() => statsPanel && statsPanel.open())
            .catch((e) => notifyFail("打开符文数据", e));
          return false;
        }
      },
      catalog: {
        name: '<span style="color:#f3d99a;letter-spacing:2px">◆ 符文图鉴</span>',
        clear: true,
        intro: "浏览本扩展收录的全部符文，可按阶位与来源包筛选",
        onclick() {
          bootstrap()
            .then(() => openCatalog())
            .catch((e) => notifyFail("打开图鉴", e));
          return false;
        }
      },
      participantMode: {
        name: "参与者",
        init: "playerOnly",
        item: { playerOnly: "仅玩家", all: "所有角色" },
        intro: "符文发给谁。选「所有角色」时敌方 AI 也会成长"
      },
      grantInterval: {
        name: "发放频率",
        init: "1",
        item: { 1: "每轮", 2: "每两轮", 3: "每三轮", 4: "每四轮" },
        intro: "每几轮发一个符文，始终发 5 个：每两轮 = 第 1/3/5/7/9 轮"
      },
      audioVolume: {
        name: "音效音量",
        init: "2",
        item: { 0: "关闭", 1: "轻", 2: "标准", 3: "响" },
        intro: "选择 / 重随 / 登场三段音效的音量"
      },
      qrcode: {
        name: "反馈群",
        clear: true,
        intro: "无名杀池子魔将联机群 1084083982（点击查看二维码）",
        onclick() {
          // 不依赖 bootstrap：设置页在游戏外也能直接打开
          try {
            openQrcode({
              doc: document,
              win: window,
              assetBase: (lib.assetURL || "") + "extension/无名海斗/"
            });
          } catch (e) {
            logger.error("打开二维码失败", e);
          }
          return false;
        }
      }
    },

    package: {
      // 设置页只留"名字 + 版本号"，其余一律不显示。
      intro: "<font color=#c9a84c>无名海斗</font> <font color=#00FFFF>0.1.1</font>",
      version: VERSION,
      nopack: true
    },

    files: { character: [], card: [], skill: [], audio: [] },
    help: {}
  };
}

export { SLOT_COUNT };
