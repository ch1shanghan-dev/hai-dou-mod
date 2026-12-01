/* 候选池：稀有度分配、候选生成、重随。
 * 纯逻辑，不碰 DOM，不碰引擎对象。
 */

export const RARITIES = ["silver", "gold", "prismatic"];

export const RARITY_META = {
  silver: { label: "白银", color: "#b9c4d2" },
  gold: { label: "黄金", color: "#e9be5c" },
  prismatic: { label: "棱彩", color: "#8ce0ff" }
};

function rand(rng) {
  return typeof rng === "function" ? rng() : Math.random();
}

export function createPool(items, rng) {
  const all = Array.isArray(items) ? items.filter((h) => h && h.id && RARITIES.includes(h.rarity)) : [];
  const byRarity = { silver: [], gold: [], prismatic: [] };
  for (const h of all) byRarity[h.rarity].push(h);

  // 每次选择稀有度随机；前两次不会都是白银（原版规则）。
  function pickRarity(round, history) {
    const prev = Array.isArray(history) ? history : [];
    let pool = RARITIES;
    if (round === 2 && prev[0] === "silver") {
      pool = ["gold", "prismatic"];
    }
    if (round <= 2) {
      // 前两次若都已有白银则本轮必须换（上一条已覆盖），其余等概率。
    }
    return pool[Math.floor(rand(rng) * pool.length)];
  }

  function candidates(rarity, exclude, count = 3) {
    const used = exclude instanceof Set ? exclude : new Set(exclude || []);
    let pool = byRarity[rarity].filter((h) => !used.has(h.id));
    // 池子不够时逐级放宽：先用同稀有度的已见项，再用全量。
    if (!pool.length) pool = byRarity[rarity].slice();
    if (!pool.length) pool = all.filter((h) => !used.has(h.id));
    if (!pool.length) pool = all.slice();

    const copy = pool.slice();
    const out = [];
    while (out.length < count && copy.length) {
      out.push(copy.splice(Math.floor(rand(rng) * copy.length), 1)[0]);
    }
    return out;
  }

  return {
    size: all.length,
    byRarity,
    pickRarity,
    candidates,
    get(id) {
      return all.find((h) => h.id === id) || null;
    }
  };
}
