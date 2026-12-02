/* 一局的状态机：轮次 → 发放、6 槽、已见池。
 * 不碰 DOM，不碰技能注册，只记录"谁拿到了什么"。
 */

export const SLOT_COUNT = 6;

// 第 1 个在 gameStart，其余在第 2/3/4/5 轮 roundStart。
export const GRANT_ROUNDS = [1, 2, 3, 4, 5];

export function createRun(logger) {
  const states = new Map(); // key -> { slots: Array(6), granted: Set<round> }
  const seen = new Set(); // 全局已出过的海克斯 id

  function keyOf(player) {
    if (!player) return "global";
    return String(player.id || player.name || "p");
  }

  function reset() {
    states.clear();
    seen.clear();
  }

  function stateOf(player) {
    const k = keyOf(player);
    if (!states.has(k)) {
      states.set(k, { slots: new Array(SLOT_COUNT).fill(null), granted: new Set() });
    }
    return states.get(k);
  }

  // 返回 true 表示本轮还没发过，可以发（并立即占位，防并发重复触发）。
  function claimedRound(player, round) {
    if (!GRANT_ROUNDS.includes(round)) return true;
    return !!(stateOf(player).granted.has(round));
  }

  function claimRound(player, round) {
    if (!GRANT_ROUNDS.includes(round)) return false;
    const st = stateOf(player);
    if (st.granted.has(round)) return false;
    st.granted.add(round);
    return true;
  }

  function grant(player, hex) {
    const st = stateOf(player);
    const idx = st.slots.findIndex((v) => v === null);
    if (idx < 0) return { ok: false, reason: "slots-full", hex };
    st.slots[idx] = hex;
    seen.add(hex.id);
    logger && logger.info("获得符文", { player: keyOf(player), slot: idx + 1, name: hex.name });
    return { ok: true, slot: idx, hex };
  }

  function slotsOf(player) {
    return stateOf(player).slots.slice();
  }

  function ownedIds(player) {
    return new Set(stateOf(player).slots.filter(Boolean).map((h) => h.id));
  }

  return { SLOT_COUNT, GRANT_ROUNDS, reset, claimedRound, claimRound, grant, slotsOf, ownedIds, seen, keyOf };
}
