/* 候选池：稀有度分配、候选生成、重随。
 * 纯逻辑，不碰 DOM，不碰引擎对象。
 */

export const RARITIES = ["silver", "gold", "prismatic"];

// 稀有度权重：棱彩刻意压低。一局 5 轮，棱彩期望约 1 次。
export const RARITY_WEIGHT = { silver: 45, gold: 35, prismatic: 20 };

export const RARITY_META = {
  silver: { label: "白银", color: "#b9c4d2" },
  gold: { label: "黄金", color: "#e9be5c" },
  prismatic: { label: "棱彩", color: "#8ce0ff" }
};



export function createPool(items, rng) {
  let RNG = rng;
  const rand = () => (typeof RNG === "function" ? RNG() : Math.random());
  const all = Array.isArray(items) ? items.filter((h) => h && h.id && RARITIES.includes(h.rarity)) : [];
  const byRarity = { silver: [], gold: [], prismatic: [] };
  for (const h of all) byRarity[h.rarity].push(h);

  // 每次选择稀有度随机（按权重）；前两次不会都是白银。
  function pickRarity(round, history) {
    const prev = Array.isArray(history) ? history : [];
    let keys = RARITIES;
    if (round === 2 && prev[0] === "silver") keys = ["gold", "prismatic"];
    const total = keys.reduce((sum, k) => sum + RARITY_WEIGHT[k], 0);
    let r = rand() * total;
    for (const k of keys) {
      r -= RARITY_WEIGHT[k];
      if (r < 0) return k;
    }
    return keys[keys.length - 1];
  }

  function candidates(rarity, exclude, count = 3, keep) {
    const used = exclude instanceof Set ? exclude : new Set(exclude || []);
    const alive = (h) => !keep || keep(h);
    let pool = byRarity[rarity].filter((h) => !used.has(h.id) && alive(h));
    // 池子不够时逐级放宽：先用同稀有度的已见项，再用全量。
    if (!pool.length) pool = byRarity[rarity].filter(alive);
    if (!pool.length) pool = all.filter((h) => !used.has(h.id) && alive(h));
    if (!pool.length) pool = all.filter(alive);
    if (!pool.length) pool = all.slice();

    const copy = pool.slice();
    const out = [];
    while (out.length < count && copy.length) {
      out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
    }
    return out;
  }

  return {
    size: all.length,
    byRarity,
    all,
    pickRarity,
    setRng(fn) {
      RNG = typeof fn === "function" ? fn : null;
    },
    candidates,
    // 不分稀有度，从整池随机取 count 个（质变：混沌 用）。
    pickAny(count, exclude, keep) {
      const used = exclude instanceof Set ? exclude : new Set(exclude || []);
      const alive = (h) => !keep || keep(h);
      let list = all.filter((h) => !used.has(h.id) && alive(h));
      if (!list.length) list = all.filter(alive);
      if (!list.length) list = all.slice();
      const copy = list.slice();
      const out = [];
      while (out.length < count && copy.length) {
        out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
      }
      return out;
    },
    get(id) {
      return all.find((h) => h.id === id) || null;
    }
  };
}
