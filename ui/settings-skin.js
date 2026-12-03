/* 无名海斗 · 设置项换肤
 *
 * 引擎的设置页是统一渲染的（createConfig），没有给单个扩展留 class 钩子。
 * 但每个节点的 `_link.config._name` 形如 `extension_无名海斗_xxx`，
 * 所以我们用 MutationObserver 只挑出「属于自己的那几个节点」加样式，不碰全局 CSS。
 */

import { FONT_UI, FONT_TITLE } from "./theme.js";
import { ensureFont } from "./font.js";

const PREFIX = "extension_无名海斗_";

export function skinOwnSettings({ doc, win, assetBase, logger }) {
  let started = false;

  function styleNode(node) {
    const cfg = node._link && node._link.config;
    const key = cfg && cfg._name;
    if (!key || String(key).indexOf(PREFIX) !== 0) return false;
    if (node.__wdhSkinned) return false;
    node.__wdhSkinned = true;

    const isEntry = !!(cfg.clear || cfg.onclick);
    // 统一：左侧金色竖线做分组标识，字体换成扩展自己的无衬线
    node.style.setProperty("border-left", "2px solid rgba(233,190,92,0.55)", "important");
    node.style.setProperty("padding-left", "10px", "important");
    node.style.setProperty("box-sizing", "border-box", "important");
    node.style.setProperty(
      "font-family",
      isEntry ? `${FONT_TITLE}, ${FONT_UI}` : FONT_UI,
      "important"
    );
    if (isEntry) {
      node.style.setProperty("letter-spacing", "1px", "important");
      node.style.setProperty("color", "#f3d99a", "important");
      // clear 项的文本包在 <span> 里，颜色要一起给
      const span = node.firstElementChild;
      if (span && span.tagName === "SPAN") span.style.setProperty("color", "#f3d99a", "important");
    } else {
      node.style.setProperty("color", "rgba(233,238,247,0.9)", "important");
      // 下拉值（"仅玩家""标准"这类）调成暖色，和左侧金线呼应
      const val = node.lastElementChild;
      if (val && val !== node) {
        val.style.setProperty("color", "#f3d99a", "important");
        val.style.setProperty("font-family", FONT_UI, "important");
      }
    }
    return true;
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return 0;
    let n = 0;
    if (root.classList && root.classList.contains("config") && styleNode(root)) n++;
    const list = root.querySelectorAll ? root.querySelectorAll(".config") : [];
    for (const el of list) if (styleNode(el)) n++;
    return n;
  }

  function start() {
    if (started) return;
    started = true;
    try {
      // 入口项用书法体，先确保字体已注册（设置页可能早于任何浮层打开）
      ensureFont({ doc, win: win || window, assetBase, logger });
      scan(doc.documentElement);
      const ob = new MutationObserver((records) => {
        for (const r of records) {
          for (const node of r.addedNodes) {
            if (node && node.nodeType === 1) scan(node);
          }
        }
      });
      ob.observe(doc.documentElement, { childList: true, subtree: true });
      logger && logger.info("设置项换肤已启用");
    } catch (e) {
      logger && logger.warn("设置项换肤失败", e);
    }
  }

  return { start };
}
