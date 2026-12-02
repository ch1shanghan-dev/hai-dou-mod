/* 无名海斗 · 海克斯图鉴
 * 从扩展设置里打开，浏览全部符文。所见即所得：卡面与选择界面同款样式。
 */
import { RARITY_META } from "../core/pool.js";
import { FONT_TITLE, FONT_BODY, FONT_UI, metallicText, set, div, clamp, hexA } from "./theme.js";

const Z = 2147483100;

export function createCatalog({ doc, win, assetBase, artBase, logger }) {
  const url = (p) => encodeURI((assetBase || "") + p);
  let root = null;
  let filter = { rarity: "all", q: "" };

  function close() {
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
    if (win.__wdhCatalogKey) win.removeEventListener("keydown", win.__wdhCatalogKey);
    win.__wdhCatalogKey = null;
  }

  function buildCard(item) {
    const meta = RARITY_META[item.rarity] || RARITY_META.silver;
    const W = Math.round(clamp(win.innerWidth * 0.16, 150, 220));
    const H = Math.round(W / 0.621);
    const card = div(doc);
    set(card, {
      width: `${W}px`,
      height: `${H}px`,
      margin: "10px",
      position: "relative",
      "box-sizing": "border-box",
      "border-radius": "6px",
      overflow: "hidden",
      background: `url("${url("assets/cards/card_bg.png")}") center/cover no-repeat, #0d1420`,
      border: `1px solid ${meta.color}55`,
      "box-shadow": `0 4px 18px rgba(0,0,0,0.6), inset 0 0 30px rgba(0,0,0,0.4)`,
      "flex-shrink": "0"
    });

    // 原画（顶部，羽化到卡底）
    if (item.icon) {
      const ic = div(doc);
      const artH = Math.round(H * 0.42);
      set(ic, {
        position: "absolute", left: "0", top: "0", width: "100%", height: `${artH}px`,
        background: `url("${url("assets/icons/" + item.icon)}") center/contain no-repeat`,
        "z-index": "1"
      });
      card.appendChild(ic);
    } else if (item.art) {
      const art = div(doc);
      const artH = Math.round(H * 0.42);
      set(art, {
        position: "absolute",
        left: "0",
        top: "0",
        width: "100%",
        height: `${artH}px`,
        background:
          "radial-gradient(circle at 50% 40%, rgba(10,14,22,0) 30%, rgba(10,14,22,0.5) 72%, rgba(10,14,22,0.9) 100%), " +
          `url("${encodeURI((artBase || "") + item.art)}") center 16%/cover no-repeat`,
        "-webkit-mask-image":
          "linear-gradient(to bottom, #000 0%, #000 70%, transparent 100%)",
        "mask-image": "linear-gradient(to bottom, #000 0%, #000 70%, transparent 100%)",
        "z-index": "1"
      });
      card.appendChild(art);
    }

    // 名字
    const name = div(doc, item.name || "");
    const nameTop = Math.round(H * 0.43);
    set(name, {
      position: "absolute",
      left: "6px",
      right: "6px",
      top: `${nameTop}px`,
      height: `${Math.round(H * 0.13)}px`,
      "line-height": `${Math.round(H * 0.13)}px`,
      "text-align": "center",
      "font-family": FONT_TITLE,
      "font-size": `${Math.round(clamp(W * 0.11, 13, 20))}px`,
      "font-weight": "700",
      "white-space": "nowrap",
      overflow: "hidden",
      "text-overflow": "ellipsis",
      "z-index": "2"
    });
    // 图鉴里名字必须一眼看清：实色 + 发光，不用渐变字（渐变在小字号下会糊）
    const ink = { silver: "#f2f7ff", gold: "#ffd98a", prismatic: "#b9e8ff" }[item.rarity] || "#f2f7ff";
    name.style.setProperty("-webkit-text-fill-color", ink, "important");
    name.style.setProperty("color", ink, "important");
    name.style.setProperty("background", "none", "important");
    name.style.setProperty("text-shadow", `0 1px 0 #000, 0 0 10px ${ink}88, 0 2px 6px #000`, "important");
    card.appendChild(name);

    // 描述
    const desc = div(doc, item.text || "（暂无描述）");
    set(desc, {
      position: "absolute",
      left: "8px",
      right: "8px",
      top: `${nameTop + Math.round(H * 0.14)}px`,
      bottom: "8px",
      "font-family": FONT_BODY,
      "font-size": `${Math.round(clamp(W * 0.064, 9, 13))}px`,
      "line-height": "1.62",
      color: "rgba(220,216,206,0.88)",
      overflow: "hidden",
      "z-index": "2"
    });
    card.appendChild(desc);

    return card;
  }

  function render(items) {
    if (!root) return;
    const body = root.__body;
    body.innerHTML = "";
    const q = filter.q.trim().toLowerCase();
    const list = items.filter((h) => {
      if (filter.rarity !== "all" && h.rarity !== filter.rarity) return false;
      if (q && !String(h.name || "").toLowerCase().includes(q)) return false;
      return true;
    });
    if (!list.length) {
      const empty = div(doc, "没有匹配的符文");
      set(empty, { width: "100%", "text-align": "center", "margin-top": "80px", color: "rgba(220,230,240,0.5)" });
      body.appendChild(empty);
      return;
    }
    const count = div(doc, `共 ${list.length} 个符文`);
    set(count, { width: "100%", "text-align": "center", height: "20px", "line-height": "20px", "font-size": "12px", color: "rgba(220,230,240,0.5)" });
    body.appendChild(count);
    for (const h of list) body.appendChild(buildCard(h));
  }

  function open(items) {
    close();
    const W = win.innerWidth, H = win.innerHeight;
    root = div(doc);
    root.setAttribute("data-wdh-catalog", "");
    set(root, {
      position: "fixed",
      left: "0",
      top: "0",
      width: `${W}px`,
      height: `${H}px`,
      background: "rgba(5,8,14,0.96)",
      "z-index": `${Z}`,
      "font-family": FONT_UI,
      color: "#eef3fa",
      overflow: "hidden"
    });

    // 头部
    const header = div(doc);
    set(header, {
      position: "absolute",
      left: "0",
      top: "0",
      width: "100%",
      height: "72px",
      display: "flex",
      "align-items": "center",
      padding: "0 16px",
      gap: "8px",
      "box-sizing": "border-box",
      background: "linear-gradient(180deg, rgba(20,26,38,0.9), rgba(8,11,18,0.7))",
      "border-bottom": "1px solid rgba(255,255,255,0.08)",
      "z-index": "3"
    });

    const title = div(doc, "海克斯图鉴");
    set(title, { "font-family": FONT_TITLE, "font-size": `${clamp(W * 0.024, 18, 28)}px`, "font-weight": "700", "margin-right": "20px", "flex-shrink": "0" });
    title.style.setProperty("-webkit-text-fill-color", "#ffd98a", "important");
    title.style.setProperty("color", "#ffd98a", "important");
    title.style.setProperty("text-shadow", "0 0 18px rgba(255,217,138,0.5)", "important");
    header.appendChild(title);

    // 稀有度筛选
    const tabs = [["all", "全部"], ["silver", "白银"], ["gold", "黄金"], ["prismatic", "棱彩"]];
    for (const [key, label] of tabs) {
      const t = div(doc, label);
      const active = filter.rarity === key;
      set(t, {
        padding: "4px 12px",
        "margin-right": "8px",
        "border-radius": "14px",
        "flex-shrink": "0",
        cursor: "pointer",
        "font-size": "12px",
        background: active ? "rgba(233,190,92,0.18)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${active ? "rgba(233,190,92,0.6)" : "rgba(255,255,255,0.12)"}`,
        color: active ? "#ffe9a8" : "rgba(230,236,246,0.7)"
      });
      t.addEventListener("click", () => {
        filter.rarity = key;
        render(items);
      });
      t.setAttribute("data-wdh-tab", "");
      header.appendChild(t);
    }

    // 搜索框
    const input = doc.createElement("input");
    set(input, {
      "margin-left": "auto",
      width: `${clamp(W * 0.16, 120, 210)}px`,
      "min-width": "90px",
      "flex-shrink": "1",
      height: "30px",
      padding: "0 12px",
      "border-radius": "15px",
      border: "1px solid rgba(255,255,255,0.14)",
      background: "rgba(0,0,0,0.35)",
      color: "#eef3fa",
      "font-size": "13px",
      outline: "none",
      "box-sizing": "border-box"
    });
    input.placeholder = "搜索符文名…";
    input.value = filter.q;
    input.addEventListener("input", () => {
      filter.q = input.value;
      render(items);
    });
    header.appendChild(input);

    // 关闭按钮
    const closeBtn = div(doc, "✕");
    set(closeBtn, {
      width: "32px",
      height: "32px",
      "flex-shrink": "0",
      "line-height": "30px",
      "text-align": "center",
      "border-radius": "50%",
      cursor: "pointer",
      "font-size": "16px",
      color: "rgba(230,236,246,0.7)",
      background: "rgba(255,255,255,0.06)"
    });
    closeBtn.addEventListener("click", close);
    header.appendChild(closeBtn);

    // 内容区
    const body = div(doc);
    set(body, {
      position: "absolute",
      left: "0",
      top: "72px",
      right: "0",
      bottom: "0",
      "overflow-y": "auto",
      display: "flex",
      "flex-wrap": "wrap",
      "justify-content": "center",
      "align-content": "flex-start",
      padding: "16px 12px 40px",
      "box-sizing": "border-box"
    });
    root.appendChild(header);
    root.appendChild(body);
    root.__body = body;

    doc.documentElement.appendChild(root);

    win.__wdhCatalogKey = (e) => {
      if (e.key === "Escape") close();
    };
    win.addEventListener("keydown", win.__wdhCatalogKey);

    render(items);
    logger && logger.info("图鉴打开", items.length);
  }

  return { open, close };
}
