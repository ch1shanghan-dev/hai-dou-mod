/* 无名海斗 · 海克斯图鉴
 * 从扩展设置里打开，浏览全部符文。所见即所得：卡面与选择界面同款样式。
 */
import { RARITY_META } from "../core/pool.js";
import { PKG_LIST } from "../data/pkg-map.js";
import { ensureFont } from "./font.js";
import { FONT_TITLE, FONT_BODY, FONT_UI, metallicText, set, div, clamp, hexA } from "./theme.js";

const Z = 2147483100;

export function createCatalog({ doc, win, assetBase, artBase, logger }) {
  const url = (p) => encodeURI((assetBase || "") + p);
  let root = null;
  let filter = { rarity: "all", pkg: "all", q: "" };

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
      // 本扩展自带图（内联的池子系武将）走 assets/，其余走引擎武将目录
      const src = /^assets\//.test(item.art) ? url(item.art) : encodeURI((artBase || "") + item.art);
      set(art, {
        position: "absolute",
        left: "0",
        top: "0",
        width: "100%",
        height: `${artH}px`,
        background:
          "radial-gradient(circle at 50% 40%, rgba(10,14,22,0) 30%, rgba(10,14,22,0.5) 72%, rgba(10,14,22,0.9) 100%), " +
          `url("${src}") center 16%/cover no-repeat`,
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

  const PAGE = 60;   // 一次渲染多少张，滚到底再补

  function render(items) {
    if (!root) return;
    const body = root.__body;
    body.innerHTML = "";
    body.scrollTop = 0;
    if (root.__onScroll) body.removeEventListener("scroll", root.__onScroll);
    const q = filter.q.trim().toLowerCase();
    const list = items.filter((h) => {
      if (filter.rarity !== "all" && h.rarity !== filter.rarity) return false;
      if (filter.pkg !== "all" && (h.pkg || "其他") !== filter.pkg) return false;
      if (q && !String(h.name || "").toLowerCase().includes(q)) return false;
      return true;
    });
    if (!list.length) {
      const empty = div(doc, "没有匹配的符文");
      set(empty, { position: "relative", width: "100%", "text-align": "center", "margin-top": "80px", color: "rgba(220,230,240,0.5)" });
      body.appendChild(empty);
      return;
    }
    const count = div(doc, `共 ${list.length} 个符文`);
    set(count, {
      position: "relative",
      flex: "0 0 100%",
      width: "100%",
      "text-align": "center",
      height: "20px",
      "line-height": "20px",
      "margin-bottom": "2px",
      "font-size": "12px",
      color: "rgba(220,230,240,0.5)"
    });
    body.appendChild(count);

    // 分批追加：403 条一次性建 DOM 会明显卡顿
    let shown = 0;
    const append = () => {
      const end = Math.min(list.length, shown + PAGE);
      for (let i = shown; i < end; i++) body.appendChild(buildCard(list[i]));
      const grew = end > shown;
      shown = end;
      return grew;
    };
    append();
    root.__onScroll = () => {
      if (shown >= list.length) return;
      if (body.scrollTop + body.clientHeight >= body.scrollHeight - 400) append();
    };
    body.addEventListener("scroll", root.__onScroll);
  }

  function open(items) {
    try {
      ensureFont({ doc, win, assetBase, logger });
    } catch (e) {}

    close();
    const W = win.innerWidth, H = win.innerHeight;
    root = div(doc);
    root.setAttribute("data-wdh-catalog", "");
    root.setAttribute("data-wdh-root", "");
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

    // 头部：标题居左、搜索居中、关闭居右，三者绝对定位互不干扰
    const HEAD_H = 44;
    const header = div(doc);
    set(header, {
      position: "absolute",
      left: "0",
      top: "0",
      width: "100%",
      height: `${HEAD_H}px`,
      background: "linear-gradient(180deg, rgba(20,26,38,0.92), rgba(8,11,18,0.7))",
      "border-bottom": "1px solid rgba(255,255,255,0.08)",
      "box-sizing": "border-box",
      "z-index": "3"
    });

    // 标题：左侧
    const title = div(doc, "海克斯图鉴");
    set(title, {
      position: "absolute",
      left: "20px",
      top: "50%",
      transform: "translateY(-50%)",
      "font-family": FONT_TITLE,
      "font-size": `${clamp(HEAD_H * 0.38, 16, 24)}px`,
      "font-weight": "700",
      "white-space": "nowrap"
    });
    title.style.setProperty("-webkit-text-fill-color", "#ffd98a", "important");
    title.style.setProperty("color", "#ffd98a", "important");
    title.style.setProperty("text-shadow", "0 0 16px rgba(255,217,138,0.45)", "important");
    header.appendChild(title);

    // 搜索框：正中
    const input = doc.createElement("input");
    set(input, {
      position: "absolute",
      left: "50%",
      top: "50%",
      transform: "translate(-50%, -50%)",
      width: `${clamp(W * 0.26, 180, 340)}px`,
      height: "32px",
      padding: "0 14px",
      "border-radius": "16px",
      border: "1px solid rgba(255,255,255,0.16)",
      background: "rgba(0,0,0,0.38)",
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

    // 关闭：右上角
    const closeBtn = div(doc, "✕");
    set(closeBtn, {
      position: "absolute",
      right: "18px",
      top: "50%",
      transform: "translateY(-50%)",
      width: "32px",
      height: "32px",
      "line-height": "32px",
      "text-align": "center",
      "border-radius": "50%",
      cursor: "pointer",
      "font-size": "15px",
      color: "rgba(230,236,246,0.75)",
      background: "rgba(255,255,255,0.07)"
    });
    closeBtn.addEventListener("mouseenter", () => closeBtn.style.setProperty("background", "rgba(255,90,90,0.35)", "important"));
    closeBtn.addEventListener("mouseleave", () => closeBtn.style.setProperty("background", "rgba(255,255,255,0.07)", "important"));
    closeBtn.addEventListener("click", close);
    header.appendChild(closeBtn);

    // 筛选条：另起一行，左对齐
    const FILTER_H = 42;
    const filterBar = div(doc);
    set(filterBar, {
      position: "absolute",
      left: "0",
      top: `${HEAD_H}px`,
      width: "100%",
      height: `${FILTER_H}px`,
      display: "flex",
      "align-items": "center",
      padding: "0 20px",
      gap: "8px",
      "box-sizing": "border-box",
      "z-index": "3"
    });
    for (const [key, label] of [["all", "全部"], ["silver", "白银"], ["gold", "黄金"], ["prismatic", "棱彩"]]) {
      const t = div(doc, label);
      const active = filter.rarity === key;
      set(t, {
        // 引擎全局 div{position:absolute}：不写 relative 的话四个按钮会全部叠在原点。
        position: "relative",
        padding: "4px 14px",
        "border-radius": "14px",
        cursor: "pointer",
        "font-size": "12px",
        "line-height": "18px",
        "white-space": "nowrap",
        "flex-shrink": "0",
        transition: "none",
        background: active ? "rgba(233,190,92,0.18)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${active ? "rgba(233,190,92,0.6)" : "rgba(255,255,255,0.12)"}`,
        color: active ? "#ffe9a8" : "rgba(230,236,246,0.7)"
      });
      t.addEventListener("click", () => {
        filter.rarity = key;
        open(items);
      });
      filterBar.appendChild(t);
    }

    // 分包：和稀有度同一行（下拉，包太多做 chip 排不下）
    const pkgSep = div(doc);
    set(pkgSep, {
      position: "relative",
      width: "1px",
      height: "18px",
      background: "rgba(255,255,255,0.12)",
      "margin-left": "6px",
      "flex-shrink": "0"
    });
    filterBar.appendChild(pkgSep);
    const label = div(doc, "分包");
    set(label, { position: "relative", "font-size": "12px", color: "rgba(220,230,240,0.45)", "flex-shrink": "0" });
    filterBar.appendChild(label);
    const sel = doc.createElement("select");
    set(sel, {
      position: "relative",
      height: "24px",
      padding: "0 8px",
      "border-radius": "12px",
      border: "1px solid rgba(255,255,255,0.14)",
      background: "#151b28",
      color: "#eef3fa",
      "font-size": "12px",
      outline: "none",
      "max-width": `${Math.round(win.innerWidth * 0.2)}px`,
      "box-sizing": "border-box",
      "flex-shrink": "0"
    });
    // 原生下拉会被系统主题刷成白底白字：option 必须自己给深色底 + 亮字
    const optAll = doc.createElement("option");
    optAll.value = "all";
    optAll.textContent = "全部分包";
    set(optAll, { color: "#eef3fa", background: "#151b28" });
    sel.appendChild(optAll);
    for (const p of PKG_LIST) {
      const o = doc.createElement("option");
      o.value = p;
      o.textContent = p;
      set(o, { color: "#eef3fa", background: "#151b28" });
      sel.appendChild(o);
    }
    sel.value = filter.pkg;
    sel.addEventListener("change", () => {
      filter.pkg = sel.value;
      render(items);
    });
    filterBar.appendChild(sel);
    root.appendChild(filterBar);

    // 内容区
    const body = div(doc);
    set(body, {
      position: "absolute",
      left: "0",
      top: `${HEAD_H + FILTER_H}px`,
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
