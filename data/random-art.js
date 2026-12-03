/* 无名海斗 · 通用技能的随机原画池
 *
 * 有些技能（如马术）在引擎里被十几个武将共用，固定用某一个人的原画会显得单调。
 * data 里把 art 写成 "@mashu"，发放时从这里随机取一张，每次出现都不一样。
 * 名单由引擎 character/*.js 扫出：拥有该技能且 image/character/<id>.jpg 存在。
 */
export const RANDOM_ART = {
  mashu: [
    "machao.jpg", "re_machao.jpg", "ps_machao.jpg", "sb_machao.jpg", "jsrg_machao.jpg",
    "madai.jpg", "ol_madai.jpg", "re_madai.jpg", "old_madai.jpg", "tw_madai.jpg",
    "pangde.jpg", "ol_pangde.jpg", "sp_pangde.jpg", "re_pangde.jpg", "drag_pangde.jpg",
    "mateng.jpg", "dc_mateng.jpg", "std_mateng.jpg", "tw_mateng.jpg",
    "mayunlu.jpg", "std_mayunlu.jpg", "tw_mayunlu.jpg",
    "mawan.jpg", "macheng.jpg", "maxiumatie.jpg", "eu_makang.jpg", "wn_houxuan.jpg"
  ]
};

export function pickRandomArt(key) {
  const list = RANDOM_ART[key];
  if (!list || !list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}
