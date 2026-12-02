/* 无名海斗 · 公共主题工具：字体、稀有度质感、DOM 辅助。选择界面与图鉴共用。 */

export const FONT_TITLE = '"WDH MaShan", yuanli, xinwei, "STKaiti", kaiti, serif';
export const FONT_BODY = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", simsun, serif';
export const FONT_UI = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif';

// 稀有度文字质感：银 = 冷银金属，金 = 暖金，棱彩 = 彩虹。
export const RARITY_TEXT = {
  silver: {
    background: "linear-gradient(178deg, #ffffff 0%, #eef4fb 20%, #c6d2e1 44%, #93a0b2 62%, #eaf1fa 84%, #ffffff 100%)",
    shadow: "drop-shadow(0 1px 0 rgba(255,255,255,0.45)) drop-shadow(0 2px 6px rgba(0,0,0,0.9))"
  },
  gold: {
    background: "linear-gradient(178deg, #fffdf0 0%, #ffefb8 18%, #f5cf6a 42%, #cf9a2f 62%, #ffe9a8 84%, #fffdf0 100%)",
    shadow: "drop-shadow(0 1px 0 rgba(255,248,220,0.5)) drop-shadow(0 2px 7px rgba(0,0,0,0.9))"
  },
  prismatic: {
    background: "linear-gradient(100deg, #7ce4ff 0%, #c08bff 20%, #ff7ac8 40%, #ffd063 60%, #7ce4ff 80%, #c08bff 100%)",
    shadow: "drop-shadow(0 1px 0 rgba(255,255,255,0.4)) drop-shadow(0 2px 8px rgba(0,0,0,0.9))"
  }
};

// 给节点套上金属渐变字（background-clip:text + drop-shadow 厚度）
export function metallicText(node, rarity) {
  const style = RARITY_TEXT[rarity] || RARITY_TEXT.silver;
  node.style.setProperty("background", style.background, "important");
  node.style.setProperty("background-size", "200% auto", "important");
  node.style.setProperty("-webkit-background-clip", "text", "important");
  node.style.setProperty("background-clip", "text", "important");
  node.style.setProperty("-webkit-text-fill-color", "transparent", "important");
  node.style.setProperty("color", "transparent", "important");
  node.style.setProperty("filter", style.shadow, "important");
  return node;
}

export function set(node, css) {
  for (const k of Object.keys(css)) node.style.setProperty(k, css[k], "important");
}

export function div(doc, text) {
  const n = doc.createElement("div");
  if (text !== undefined) n.textContent = text;
  return n;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function hexA(hex, a) {
  const h = String(hex || "#ffffff").replace("#", "");
  const r = parseInt(h.slice(0, 2), 16) || 255;
  const g = parseInt(h.slice(2, 4), 16) || 255;
  const b = parseInt(h.slice(4, 6), 16) || 255;
  return `rgba(${r},${g},${b},${a})`;
}
