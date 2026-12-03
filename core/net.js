/* 无名海斗 · 联机自适应
 *
 * 引擎的联机模型（读源码确认过）：
 *   · 房主：_status.connectMode = true，game.online = false —— 只有房主能 broadcast / broadcastAll
 *   · 客机：game.online = true —— broadcastAll 会**直接 return**（不报错，但什么都不做）
 *   所以「客机自己 broadcastAll」是无效的，必须走 dataSync 上报房主，由房主统一广播。
 *
 * 本模块的三件事：
 *   1. isOnline / isHost 判定
 *   2. onlineRng：确定性随机（各端算出的稀有度必须一致）
 *   3. applySkillEverywhere：单机本地加；房主加完广播；客机上报房主
 */

/** 是否处于联机对局：房间阶段用 connectMode，对局中用 game.online */
export function isOnline(game, _status) {
  try {
    return !!((_status && _status.connectMode) || (game && game.online));
  } catch (e) {
    return false;
  }
}

/** 是不是房主（联机且非客机） */
export function isHost(game, _status) {
  return isOnline(game, _status) && !(game && game.online);
}

/** 字符串 → 32 位种子 */
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32：轻量确定性随机 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 联机用的确定性随机源：同一局、同一轮，各客户端算出的序列相同。
 * 种子取自「轮次 + 存活人数 + 座位第一人的 id」——这几项各端一致。
 */
export function onlineRng(game, round) {
  const players = (game.players || []).filter((p) => p && (!p.isDead || !p.isDead()));
  const first = players[0];
  const seed = hashSeed(`${round}|${players.length}|${first ? first.id || first.name || "" : ""}`);
  return mulberry32(seed);
}

/**
 * 让「某角色获得某技能」在所有客户端都生效。
 * 单机：直接加。房主：broadcastAll（本地也会执行）。客机：上报房主，由房主的 sync 广播。
 */
export function applySkillEverywhere(game, _status, player, skillId) {
  if (!player || !skillId) return;
  if (!isOnline(game, _status)) {
    try {
      player.addSkill && player.addSkill(skillId);
    } catch (e) {
      /* 单机失败交给上层日志 */
    }
    return;
  }
  const pid = String(player.id || player.name || "");
  if (isHost(game, _status)) {
    try {
      // 函数体必须自包含：会被序列化下发给客机
      game.broadcastAll(
        function (pid2, sid) {
          const target = (game.players || []).find((p) => p && String(p.id) === String(pid2));
          if (!target) return;
          try {
            target.addSkill(sid);
            target.update && target.update();
          } catch (e) {
            /* 单端失败不影响其它端 */
          }
        },
        pid,
        skillId
      );
    } catch (e) {
      try {
        player.addSkill && player.addSkill(skillId);
      } catch (e2) {
        /* 兜底 */
      }
    }
    return;
  }
  // 客机：上报房主（房主的 lib.skill.wdh_watch.sync.apply 负责广播）
  try {
    if (typeof game.requestSkillData === "function") {
      void game.requestSkillData("wdh_watch", "apply", 3000, pid, skillId);
    } else if (typeof game.syncSkillData === "function") {
      game.syncSkillData("wdh_watch", "apply", pid, skillId);
    }
  } catch (e) {
    // 上报失败：至少本地加上，别让玩家白选
    try {
      player.addSkill && player.addSkill(skillId);
    } catch (e2) {
      /* ignore */
    }
  }
}
