/* 无名海斗 · 符文数据榜
 *
 * 布局要点：整块内容放在一个固定宽度、居中的 flex 容器里，
 * 不再用「窗口宽 × 百分比」定位——那样在引擎缩放 / 不同分辨率下必然挤压重叠。
 * 排版：标题用书法体，数字用 tabular-nums 对齐，行高统一 44px。
 */

import { FONT_TITLE, FONT_BODY, FONT_UI } from "./theme.js";
import { ensureFont } from "./font.js";

const Z = 2147483180;
const RARITY_COLOR = { silver: "#9fb4c9", gold: "#e2b45c", prismatic: "#b98bff" };
const COLS = [
  { k: "rate", label: "胜率", w: 92 },
  { k: "gain", label: "平均收益", w: 104 },
  { k: "played", label: "对局场次", w: 96 },
  { k: "pickRate", label: "选取率", w: 84 }
];

export function createStatsPanel({ doc, win, logger, getStats, lookup, assetBase }) {
  let root = null;
  let sortKey = "rate";

  function css(node, obj) {
    for (const k of Object.keys(obj)) node.style.setProperty(k, obj[k], "important");
    return node;
  }
  // 引擎全局 div{position:absolute}：flex 子元素必须先声明 relative，否则全部叠在原点
  function div(text) {
    const n = doc.createElement("div");
    n.style.setProperty("position", "relative", "important");
    if (text != null) n.textContent = text;
    return n;
  }
  const pct = (v) => (v == null ? "—" : (v * 100).toFixed(1) + "%");
  const gain = (v) => (v == null ? "—" : (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%");
  const count = (v) => (!v ? "0" : v >= 10000 ? (v / 10000).toFixed(1) + "万" : String(v));

  function close() {
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
  }

  function open() {
    close();
    try {
      ensureFont({ doc, win, assetBase: assetBase || "", logger });
    } catch (e) {}

    const W = win.innerWidth;
    const H = win.innerHeight;

    root = div();
    root.setAttribute("data-wdh-root", "");
    root.setAttribute("data-wdh-stats", "");
    css(root, {
      position: "fixed",
      left: "0",
      top: "0",
      width: `${W}px`,
      height: `${H}px`,
      background: "radial-gradient(ellipse at 50% 0%, rgba(18,26,42,0.97), rgba(3,5,10,0.995))",
      "z-index": `${Z}`,
      "font-family": FONT_UI,
      color: "#e9eef7",
      "user-select": "none",
      overflow: "hidden"
    });

    const wrapW = Math.min(880, Math.round(W * 0.92));
    const wide = wrapW >= 760;          // 窄窗口下不显示胜率条，避免列被挤爆
    const nameW = wide ? 240 : 170;
    const wrap = div();
    css(wrap, {
      position: "absolute",
      left: `${Math.round((W - wrapW) / 2)}px`,
      top: `${Math.round(H * 0.07)}px`,
      width: `${wrapW}px`,
      height: `${Math.round(H * 0.86)}px`,
      display: "flex",
      "flex-direction": "column"
    });
    root.appendChild(wrap);

    const data = getStats();
    const globalRate = data.games >= 5 ? data.wins / data.games : null;

    // ---------- 头部 ----------
    const head = div();
    css(head, { display: "flex", "align-items": "flex-end", "justify-content": "space-between", "padding-bottom": "14px" });

    const left = div();
    css(left, { display: "flex", "flex-direction": "column", gap: "6px" });
    const title = div("符文数据");
    css(title, {
      "font-family": FONT_TITLE,
      "font-size": "30px",
      "line-height": "34px",
      "letter-spacing": "3px",
      color: "#f6d894",
      "text-shadow": "0 0 26px rgba(233,190,92,0.28)"
    });
    left.appendChild(title);

    const meta = div(
      `共 ${data.games} 局 · 全局胜率 ${globalRate == null ? "样本不足" : pct(globalRate)} · 收录 ${
        data.rows.filter((r) => r.played > 0).length
      } 个符文`
    );
    css(meta, { "font-size": "12px", "letter-spacing": "0.4px", color: "rgba(190,205,225,0.5)" });
    left.appendChild(meta);
    head.appendChild(left);

    const rightBox = div();
    css(rightBox, { display: "flex", "align-items": "center", gap: "10px" });

    const clearBtn = div("清空");
    css(clearBtn, {
      padding: "5px 12px",
      "border-radius": "13px",
      "font-size": "11px",
      cursor: "pointer",
      color: "rgba(255,150,150,0.7)",
      border: "1px solid rgba(255,120,120,0.22)"
    });
    clearBtn.addEventListener("click", () => {
      try {
        logger && logger.warn("清空符文统计");
        getStats.clear();
      } catch (e) {
        /* ignore */
      }
      open();
    });
    rightBox.appendChild(clearBtn);

    const closeBtn = div("✕");
    css(closeBtn, {
      width: "30px",
      height: "30px",
      "line-height": "30px",
      "text-align": "center",
      "font-size": "16px",
      cursor: "pointer",
      "border-radius": "50%",
      color: "rgba(210,222,238,0.55)",
      border: "1px solid rgba(255,255,255,0.08)"
    });
    closeBtn.addEventListener("click", close);
    rightBox.appendChild(closeBtn);
    head.appendChild(rightBox);
    wrap.appendChild(head);

    // ---------- 排序 ----------
    const tabs = div();
    css(tabs, { display: "flex", gap: "8px", "padding-bottom": "12px" });
    for (const [key, label] of [
      ["rate", "按胜率"],
      ["played", "按场次"],
      ["pickRate", "按选取率"]
    ]) {
      const active = sortKey === key;
      const b = div(label);
      css(b, {
        padding: "5px 14px",
        "border-radius": "14px",
        "font-size": "12px",
        cursor: "pointer",
        background: active ? "rgba(233,190,92,0.16)" : "rgba(255,255,255,0.04)",
        border: `1px solid ${active ? "rgba(233,190,92,0.55)" : "rgba(255,255,255,0.1)"}`,
        color: active ? "#ffe9a8" : "rgba(210,222,238,0.68)"
      });
      b.addEventListener("click", () => {
        sortKey = key;
        open();
      });
      tabs.appendChild(b);
    }
    wrap.appendChild(tabs);

    // ---------- 表头 ----------
    const thead = div();
    css(thead, {
      display: "flex",
      "align-items": "center",
      height: "30px",
      "border-bottom": "1px solid rgba(255,255,255,0.09)",
      "font-size": "11px",
      "letter-spacing": "0.6px",
      color: "rgba(190,205,225,0.38)"
    });
    const cRank = div("#");
    css(cRank, { width: "38px", "text-align": "center" });
    thead.appendChild(cRank);
    const cName = div("符文");
    css(cName, { width: `${nameW}px`, "padding-left": "6px", "flex-shrink": "0", "white-space": "nowrap" });
    thead.appendChild(cName);
    if (wide) {
      const cBar = div("胜率分布");
      css(cBar, { flex: "1", "padding-left": "8px", "text-align": "left", "white-space": "nowrap" });
      thead.appendChild(cBar);
    }
    for (const c of COLS) {
      const cell = div(c.label);
      css(cell, { width: `${c.w}px`, "text-align": "right", "padding-right": "6px", "white-space": "nowrap" });
      thead.appendChild(cell);
    }
    wrap.appendChild(thead);

    // ---------- 列表 ----------
    const body = div();
    css(body, { flex: "1", overflow: "auto", "padding-top": "2px" });
    const rows = data.rows
      .filter((r) => r.played > 0)
      .sort((a, b) => {
        const va = a[sortKey] == null ? -1 : a[sortKey];
        const vb = b[sortKey] == null ? -1 : b[sortKey];
        return vb - va;
      })
      .slice(0, 200);

    if (!rows.length) {
      const tip = div("还没有数据");
      css(tip, { "text-align": "center", "font-size": "14px", color: "rgba(190,205,225,0.45)", "margin-top": "70px" });
      body.appendChild(tip);
      const tips = div("打几局，选中符文后就会开始统计；AI 的选取也会计入。");
      css(tips, { "text-align": "center", "font-size": "12px", color: "rgba(190,205,225,0.28)", "margin-top": "10px" });
      body.appendChild(tips);
    }

    rows.forEach((r, i) => {
      const info = lookup(r.id) || {};
      const row = div();
      css(row, {
        display: "flex",
        "align-items": "center",
        height: "44px",
        "border-bottom": "1px solid rgba(255,255,255,0.045)"
      });
      if (i % 2 === 1) css(row, { background: "rgba(255,255,255,0.014)" });
      row.addEventListener("mouseenter", () => row.style.setProperty("background", "rgba(255,255,255,0.045)", "important"));
      row.addEventListener("mouseleave", () =>
        row.style.setProperty("background", i % 2 === 1 ? "rgba(255,255,255,0.014)" : "transparent", "important")
      );

      const rank = div(String(i + 1).padStart(2, "0"));
      css(rank, {
        width: "38px",
        "text-align": "center",
        "font-size": "12px",
        color: i < 3 ? "rgba(246,216,148,0.75)" : "rgba(190,205,225,0.3)",
        "font-variant-numeric": "tabular-nums"
      });
      row.appendChild(rank);

      const nameBox = div();
      css(nameBox, {
        width: `${nameW}px`,
        "flex-shrink": "0",
        display: "flex",
        "align-items": "center",
        gap: "8px",
        "padding-left": "6px",
        "min-width": "0"
      });
      const dot = div();
      css(dot, {
        width: "8px",
        height: "8px",
        "border-radius": "2px",
        background: RARITY_COLOR[info.rarity] || "#888",
        "flex-shrink": "0"
      });
      nameBox.appendChild(dot);
      const nm = div(info.name || r.id);
      css(nm, {
        "font-family": FONT_BODY,
        "font-size": "15px",
        color: "#e9eef7",
        "white-space": "nowrap",
        overflow: "hidden",
        "text-overflow": "ellipsis"
      });
      nameBox.appendChild(nm);
      row.appendChild(nameBox);

      // 胜率条：填满名字与数字之间的空白，也能一眼看出强弱
      if (wide) {
      const barBox = div();
      css(barBox, { flex: "1", display: "flex", "align-items": "center", "padding-left": "8px", "padding-right": "10px" });
      const track = div();
      css(track, {
        width: "100%",
        height: "4px",
        "border-radius": "2px",
        background: "rgba(255,255,255,0.06)",
        overflow: "hidden"
      });
      const fill = div();
      const pctv = r.rate == null ? 0 : Math.max(0.02, Math.min(1, r.rate));
      css(fill, {
        position: "absolute",
        left: "0",
        top: "0",
        width: `${(pctv * 100).toFixed(1)}%`,
        height: "100%",
        "border-radius": "2px",
        background:
          r.gain != null && r.gain > 0
            ? "linear-gradient(90deg, rgba(233,190,92,0.55), rgba(246,216,148,0.95))"
            : "linear-gradient(90deg, rgba(110,150,200,0.4), rgba(130,175,225,0.8))"
      });
      track.appendChild(fill);
      barBox.appendChild(track);
      row.appendChild(barBox);
      }

      const vals = [
        { v: pct(r.rate), c: r.rate == null ? "rgba(190,205,225,0.35)" : "#e9eef7" },
        { v: gain(r.gain), c: r.gain == null ? "rgba(190,205,225,0.3)" : r.gain > 0 ? "#f2837f" : "#7fb6e8" },
        { v: count(r.played), c: "rgba(214,226,240,0.72)" },
        { v: pct(r.pickRate), c: "rgba(214,226,240,0.72)" }
      ];
      for (let k = 0; k < COLS.length; k++) {
        const cell = div(vals[k].v);
        css(cell, {
          width: `${COLS[k].w}px`,
          "text-align": "right",
          "padding-right": "6px",
          "font-size": "13px",
          color: vals[k].c,
          "font-variant-numeric": "tabular-nums"
        });
        row.appendChild(cell);
      }
      body.appendChild(row);
    });

    wrap.appendChild(body);
    doc.documentElement.appendChild(root);
  }

  return { open, close, isOpen: () => !!root };
}
