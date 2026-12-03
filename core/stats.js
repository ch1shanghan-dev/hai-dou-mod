/* 无名海斗 · 符文本地数据统计
 *
 * 参考 hexdata 的四个指标：
 *   胜率      = 带这个符文的对局里，赢了几成
 *   平均收益  = 该符文胜率 − 全局胜率（百分点，正数=更强）
 *   对局场次  = 这个符文被带进对局的总次数
 *   选取率    = 被选次数 / 被提供次数
 *
 * 玩家和 AI 的选取都计入（AI 的选择同样是有效样本）。
 * 存储：localStorage + lib.config 双写，跨对局保留。
 */

const KEY = "extension_无名海斗_stats";
const VERSION = 1;

function empty() {
  return { v: VERSION, games: 0, wins: 0, items: {} };
}

function normalize(d) {
  if (!d || typeof d !== "object") return empty();
  if (d.v !== VERSION) return empty();
  if (!d.items || typeof d.items !== "object") d.items = {};
  d.games = Number(d.games) || 0;
  d.wins = Number(d.wins) || 0;
  return d;
}

export function createStats({ lib, game, localStorage }) {
  let data = null;

  function load() {
    if (data) return data;
    try {
      const raw = localStorage && localStorage.getItem(KEY);
      if (raw) {
        data = normalize(JSON.parse(raw));
        return data;
      }
    } catch (e) {
      /* 解析失败就当空 */
    }
    try {
      const c = lib.config && lib.config[KEY];
      if (c) data = normalize(typeof c === "string" ? JSON.parse(c) : c);
    } catch (e) {
      /* ignore */
    }
    if (!data) data = empty();
    return data;
  }

  function save() {
    if (!data) return;
    try {
      localStorage && localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* 配额满就只留内存 */
    }
    try {
      if (lib.config) lib.config[KEY] = data;
    } catch (e) {
      /* ignore */
    }
  }

  function slot(id) {
    const d = load();
    if (!d.items[id]) d.items[id] = { o: 0, p: 0, n: 0, w: 0 };
    return d.items[id];
  }

  /** 本轮出现过的候选（无论选没选） */
  function recordOffer(ids) {
    for (const id of ids || []) slot(id).o++;
    save();
  }

  /** 被选中一次（玩家或 AI 都算） */
  function recordPick(id) {
    if (!id) return;
    slot(id).p++;
    save();
  }

  /** 一局结束：win 为 true/false，unknown 时传 null（不计胜率，只计场次） */
  function recordEnd(win, ownedIds) {
    const d = load();
    d.games++;
    if (win === true) d.wins++;
    for (const id of ownedIds || []) {
      const s = slot(id);
      s.n++;
      if (win === true) s.w++;
    }
    save();
  }

  /** 汇总成表：胜率 / 收益 / 场次 / 选取率 */
  function summary() {
    const d = load();
    const globalRate = d.games >= 5 ? d.wins / d.games : null;
    const rows = Object.keys(d.items).map((id) => {
      const s = d.items[id];
      const rate = s.n ? s.w / s.n : null;
      return {
        id,
        played: s.n,
        wins: s.w,
        offered: s.o,
        picked: s.p,
        rate,
        gain: rate != null && globalRate != null ? rate - globalRate : null,
        pickRate: s.o ? s.p / s.o : null
      };
    });
    return { games: d.games, wins: d.wins, globalRate, rows };
  }

  function clear() {
    data = empty();
    save();
  }

  return { load, save, recordOffer, recordPick, recordEnd, summary, clear, KEY };
}

/**
 * 判定本局我方是否获胜。
 * 引擎各模式都实现了 checkOnlineResult(player) → boolean；取不到就返回 null（不计入胜率）。
 */
export function didWin(game, lib) {
  try {
    const me = game && game.me;
    if (!me) return null;
    if (typeof game.checkOnlineResult === "function") {
      const r = game.checkOnlineResult(me);
      if (typeof r === "boolean") return r;
    }
    const mode = lib && lib.mode && lib.config && lib.mode[lib.config.mode];
    if (mode && typeof mode.checkOnlineResult === "function") {
      const r = mode.checkOnlineResult(me);
      if (typeof r === "boolean") return r;
    }
  } catch (e) {
    /* 判定失败就当未知 */
  }
  return null;
}
