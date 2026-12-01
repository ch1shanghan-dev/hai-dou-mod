/* 纯逻辑冒烟：不发 DOM、不碰引擎。node tests/smoke.mjs */
import { HEXTECHS } from "../data/hextechs.js";
import { createPool, RARITIES } from "../core/pool.js";
import { createRun, SLOT_COUNT, GRANT_ROUNDS } from "../core/run.js";

let fail = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fail++;
    console.log("  ✗", msg);
  } else console.log("  ✓", msg);
};

console.log(`数据：${HEXTECHS.length} 条`);
const counts = { silver: 0, gold: 0, prismatic: 0 };
HEXTECHS.forEach((h) => counts[h.rarity]++);
console.log("稀有度分布：", counts);

const pool = createPool(HEXTECHS);
const run = createRun(null);
const fake = { id: "p1", name: "测试" };

console.log("\n[1] 5 轮发放");
const history = [];
const picked = [];
for (const round of GRANT_ROUNDS) {
  const claimed = run.claimRound(fake, round);
  ok(claimed, `第 ${round} 轮首次可发`);
  ok(!run.claimRound(fake, round), `第 ${round} 轮不可重复发`);

  const rarity = pool.pickRarity(round, history);
  history.push(rarity);
  ok(RARITIES.includes(rarity), `第 ${round} 轮稀有度合法：${rarity}`);

  const used = new Set([...run.seen, ...run.ownedIds(fake)]);
  const cands = pool.candidates(rarity, used, 3);
  ok(cands.length === 3, `第 ${round} 轮候选 3 个`);
  ok(cands.every((c) => c.rarity === rarity), `第 ${round} 轮候选同稀有度`);
  ok(new Set(cands.map((c) => c.id)).size === cands.length, `第 ${round} 轮候选不重复`);

  const pick = cands[0];
  const r = run.grant(fake, pick);
  ok(r.ok && r.slot === round - 1, `第 ${round} 轮进入槽位 ${r.slot + 1}`);
  picked.push(pick);
}

console.log("\n[2] 去重与槽位");
ok(new Set(picked.map((p) => p.id)).size === 5, "5 个符文互不相同");
ok(run.slotsOf(fake).length === SLOT_COUNT, `槽位总数 ${SLOT_COUNT}`);
ok(run.slotsOf(fake).filter(Boolean).length === 5, "5 个已填、空槽保留");
ok(!run.claimRound(fake, 6), "第 6 轮不再发放");

console.log("\n[3] 前两次不全为白银");
let bothSilver = 0;
for (let i = 0; i < 2000; i++) {
  const p = createPool(HEXTECHS, Math.random);
  const h = [];
  const a = p.pickRarity(1, h);
  h.push(a);
  const b = p.pickRarity(2, h);
  if (a === "silver" && b === "silver") bothSilver++;
}
ok(bothSilver === 0, `2000 次抽样中前两次同为白银的次数 = ${bothSilver}`);

console.log("\n[4] 池子耗尽保护");
const tiny = createPool([HEXTECHS.find((h) => h.rarity === "silver")]);
const t = tiny.candidates("silver", new Set(), 3);
ok(t.length >= 1, "单条目池也能给出候选");

console.log(fail === 0 ? "\n全部通过" : `\n${fail} 项失败`);
process.exit(fail === 0 ? 0 : 1);
