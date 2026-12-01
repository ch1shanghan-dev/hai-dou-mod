/* 无名海斗 · 选择界面与徽章
 *
 * 全部挂 documentElement（body 被 transform:scale(documentZoom) 缩放，挂 body 会跟着缩）。
 * 尺寸一律用真实 px，字体：名称走引擎内置圆隶(yuanli)，描述走思源宋体。
 * 每个文本块显式给 top/height/line-height，不用百分比高度——上一版文字坍缩就是这么来的。
 */

import { RARITY_META } from "../core/pool.js";

const FONT_TITLE = '"WDH MaShan", yuanli, xinwei, "STKaiti", kaiti, serif';
const FONT_BODY = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", simsun, serif';
const FONT_UI = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif';

const Z_OVERLAY = 2147483000;
const Z_BADGE = 2147482900;

function set(node, css) {
  for (const k of Object.keys(css)) node.style.setProperty(k, css[k], "important");
}

function div(doc, text) {
  const n = doc.createElement("div");
  if (text !== undefined) n.textContent = text;
  return n;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function createOverlay({ doc, win, assetBase, artBase, animate = true, logger }) {
  let overlay = null;
  let pending = null;
  let badgeHost = null;
  let badgeBoxes = new Map();
  let tick = null;
  let resizeBound = null;

  const url = (p) => (assetBase || "") + p;

  // 内置标题字体（马善政毛笔楷书，OFL），随扩展打包，不依赖玩家系统装没装。
  let fontReady = false;
  function ensureFont() {
    if (fontReady) return;
    fontReady = true;
    try {
      const style = doc.createElement("style");
      style.setAttribute("data-wdh-font", "");
      style.textContent =
        '@font-face{font-family:"WDH MaShan";' +
        `src:url("${url("assets/fonts/mashanzheng.woff2")}") format("woff2");` +
        "font-weight:400;font-style:normal;font-display:swap;}";
      (doc.head || doc.documentElement).appendChild(style);
      if (doc.fonts && doc.fonts.load) doc.fonts.load('24px "WDH MaShan"', "符文").catch(() => {});
    } catch (e) {
      logger.warn("字体注入失败", e);
    }
  }
  ensureFont();

  // ---------- 徽章 ----------
  function ensureBadgeHost() {
    if (badgeHost && badgeHost.parentNode) return;
    badgeHost = div(doc);
    badgeHost.setAttribute("data-wdh-badges", "");
    set(badgeHost, {
      position: "fixed",
      left: "0",
      top: "0",
      width: "0",
      height: "0",
      "z-index": `${Z_BADGE}`,
      "pointer-events": "none"
    });
    doc.documentElement.appendChild(badgeHost);
    badgeBoxes = new Map();
  }

  function badgeCell(slot, hex) {
    const meta = hex ? RARITY_META[hex.rarity] || RARITY_META.silver : null;
    const cell = div(doc, hex ? String(hex.name || "?").slice(0, 1) : "");
    set(cell, {
      width: "18px",
      height: "18px",
      "line-height": "18px",
      "border-radius": "3px",
      "text-align": "center",
      "font-family": FONT_TITLE,
      "font-size": "12px",
      color: hex ? "#f4ecd8" : "transparent",
      background: hex ? "rgba(14,18,28,0.9)" : "rgba(14,18,28,0.35)",
      border: `1px solid ${hex ? meta.color : "rgba(255,255,255,0.14)"}`,
      "box-shadow": hex ? `0 0 6px ${meta.color}55` : "none",
      "box-sizing": "border-box"
    });
    return cell;
  }

  // 重建某个玩家的一组徽章（槽位内容变化时才调用）
  function rebuildBadges(key, slots) {
    let box = badgeBoxes.get(key);
    if (!box) {
      box = div(doc);
      set(box, {
        position: "fixed",
        left: "0",
        top: "0",
        display: "flex",
        "flex-direction": "column",
        gap: "3px",
        "pointer-events": "none",
        "font-family": FONT_UI
      });
      badgeHost.appendChild(box);
      badgeBoxes.set(key, box);
    }
    box.innerHTML = "";
    for (let i = 0; i < slots.length; i++) box.appendChild(badgeCell(i, slots[i]));
    return box;
  }

  function placeBadges(entries) {
    ensureBadgeHost();
    const seenKeys = new Set();
    for (const { player, slots } of entries) {
      const key = String(player.id || player.name || "p");
      seenKeys.add(key);
      const box = rebuildBadges(key, slots);
      const host = player.node && player.node.avatar ? player.node.avatar : player;
      let rect = null;
      try {
        rect = host.getBoundingClientRect();
      } catch (e) {
        rect = null;
      }
      if (!rect || !rect.width) {
        box.style.setProperty("display", "none", "important");
        continue;
      }
      box.style.setProperty("display", "flex", "important");
      const left = Math.round(rect.left + rect.width + 4);
      const top = Math.round(rect.top + rect.height * 0.18);
      box.style.setProperty("left", `${left}px`, "important");
      box.style.setProperty("top", `${top}px`, "important");
    }
    for (const [key, box] of badgeBoxes) {
      if (!seenKeys.has(key)) box.style.setProperty("display", "none", "important");
    }
  }

  function startTicker(getEntries) {
    stopTicker();
    resizeBound = () => {
      try {
        placeBadges(getEntries());
      } catch (e) {
        logger.warn("徽章重排失败", e);
      }
    };
    win.addEventListener("resize", resizeBound);
    tick = win.setInterval(resizeBound, 500);
  }

  function stopTicker() {
    if (resizeBound) win.removeEventListener("resize", resizeBound);
    if (tick) win.clearInterval(tick);
    resizeBound = null;
    tick = null;
  }

  // ---------- 选择界面 ----------
  function metrics() {
    const W = Math.max(320, win.innerWidth || 960);
    const H = Math.max(240, win.innerHeight || 540);
    const gap = Math.max(8, Math.round(W * 0.022));
    const sidePad = Math.max(12, Math.round(W * 0.022));
    const maxByW = (W - sidePad * 2 - gap * 2) / 3;

    // 竖直方向先扣掉标题区和底部按钮区，剩余空间才给卡片，避免手机上按钮压住卡片。
    const titleTop = 14;
    const titleH = Math.round(clamp(W * 0.032, 22, 40));
    const topLimit = titleTop + titleH + 20;
    const bottomLimit = H - 46;
    const availH = Math.max(120, bottomLimit - topLimit);

    const byH = Math.min(availH, H * 0.62);
    const cardW = Math.max(80, Math.floor(Math.min(maxByW, byH * 0.621)));
    const cardH = Math.round(cardW / 0.621);
    const startX = Math.round((W - (cardW * 3 + gap * 2)) / 2);
    const topY = Math.round(topLimit + Math.max(0, (availH - cardH) / 2));
    return { W, H, gap, cardW, cardH, startX, topY, titleTop, titleH };
  }

  function buildCard(hex, index, m) {
    const meta = RARITY_META[hex.rarity] || RARITY_META.silver;
    const card = div(doc);
    card.setAttribute("data-wdh-card", hex.id);
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    const x = m.startX + index * (m.cardW + m.gap);
    set(card, {
      position: "absolute",
      left: `${x}px`,
      top: `${m.topY}px`,
      width: `${m.cardW}px`,
      height: `${m.cardH}px`,
      "box-sizing": "border-box",
      overflow: "hidden",
      cursor: "pointer",
      background: `url("${url("assets/cards/card_bg.png")}") center/cover no-repeat, #0d1420`,
      "border-radius": "6px",
      opacity: animate ? "0" : "1",
      transform: animate ? "translateY(14px) scale(0.98)" : "none",
      transition: "opacity 220ms ease, transform 220ms ease, filter 140ms ease",
      filter: "saturate(0.95)"
    });

    const frame = doc.createElement("img");
    frame.src = url(`assets/cards/frame_${hex.rarity}.png`);
    frame.alt = "";
    set(frame, {
      position: "absolute",
      left: "0",
      top: "0",
      width: "100%",
      height: "100%",
      "object-fit": "fill",
      "pointer-events": "none",
      "z-index": "1"
    });
    card.appendChild(frame);

    // 内区：按卡框可见内框比例收缩
    const padX = Math.round(m.cardW * (m.cardW < 180 ? 0.12 : 0.145));
    const padTop = Math.round(m.cardH * 0.115);
    const padBottom = Math.round(m.cardH * 0.1);
    const innerW = m.cardW - padX * 2;
    const innerH = m.cardH - padTop - padBottom;

    // 版式对齐社官方海克斯卡：上部大图标，中部名称，下部说明；稀有度只由卡框颜色体现。
    const iconBox = Math.round(Math.min(innerW * 0.86, m.cardH * 0.34));
    const iconTop = padTop + Math.round(m.cardH * 0.055);
    const nameTop = iconTop + iconBox + Math.round(m.cardH * 0.045);
    const nameH = Math.round(clamp(m.cardH * 0.11, 26, 56));
    const nameFont = Math.round(clamp(m.cardW * 0.108, 15, 34));
    const descFont = Math.round(clamp(m.cardW * 0.056, 10, 17));

    // 图标位：data-wdh-icon，后续直接把内容替换成 <img src=...>，尺寸与位置不用动。
    const icon = div(doc, hex.art ? "" : String(hex.name || "?").slice(0, 1));
    icon.setAttribute("data-wdh-icon", hex.id);
    const iconBase = {
      position: "absolute",
      left: `${Math.round((m.cardW - iconBox) / 2)}px`,
      top: `${iconTop}px`,
      width: `${iconBox}px`,
      height: `${iconBox}px`,
      "z-index": "2",
      overflow: "hidden"
    };
    if (hex.art) {
      // 原画当图标：正方形裁切 + 四边羽化到卡底色（不用生成新图片，换图只改数据）。
      const src = `${artBase || ""}${hex.art}`;
      set(icon, Object.assign({}, iconBase, {
        background:
          "radial-gradient(circle at 50% 44%, rgba(10,14,22,0) 32%, rgba(10,14,22,0.42) 68%, rgba(10,14,22,0.82) 100%), " +
          `url("${src}") center 16%/cover no-repeat`,
        filter: "saturate(0.94) brightness(0.98)",
        // 正方裁切 + 四边羽化：两向线性渐变求交，四边淡出到透明。
        "-webkit-mask-image":
          "linear-gradient(to right, transparent 0%, #000 17%, #000 83%, transparent 100%)," +
          "linear-gradient(to bottom, transparent 0%, #000 15%, #000 85%, transparent 100%)",
        "mask-image":
          "linear-gradient(to right, transparent 0%, #000 17%, #000 83%, transparent 100%)," +
          "linear-gradient(to bottom, transparent 0%, #000 15%, #000 85%, transparent 100%)",
        "-webkit-mask-composite": "source-in",
        "mask-composite": "intersect",
        "border-radius": "6px"
      }));
    } else {
      set(icon, Object.assign({}, iconBase, {
        "line-height": `${iconBox}px`,
        "text-align": "center",
        "font-family": FONT_TITLE,
        "font-size": `${Math.round(iconBox * 0.66)}px`,
        color: meta.color,
        background: `radial-gradient(circle at 50% 46%, ${meta.color}1f, transparent 68%)`,
        "text-shadow": `0 0 26px ${meta.color}88, 0 4px 18px rgba(0,0,0,0.9)`
      }));
    }
    card.appendChild(icon);

    const name = div(doc, hex.name || "");
    set(name, {
      position: "absolute",
      left: `${padX}px`,
      top: `${nameTop}px`,
      width: `${innerW}px`,
      height: `${nameH}px`,
      "line-height": `${nameH}px`,
      "font-family": FONT_TITLE,
      "font-size": `${nameFont}px`,
      "font-weight": "400",
      "text-align": "center",
      color: "#f6ead0",
      "text-shadow": `0 2px 10px rgba(0,0,0,0.9), 0 0 18px ${meta.color}44`,
      "z-index": "2",
      overflow: "hidden",
      "white-space": "nowrap",
      "text-overflow": "ellipsis"
    });
    card.appendChild(name);

    const descTop = nameTop + nameH + Math.round(m.cardH * 0.022);
    const descH = m.cardH - padBottom - descTop - 4;
    const text = div(doc, hex.text || "（效果待设计）");
    set(text, {
      position: "absolute",
      left: `${padX}px`,
      top: `${descTop}px`,
      width: `${innerW}px`,
      height: `${Math.max(24, descH)}px`,
      "line-height": `${Math.round(descFont * 1.72)}px`,
      "font-family": FONT_BODY,
      "font-size": `${descFont}px`,
      color: "rgba(232,228,216,0.9)",
      "text-shadow": "0 1px 4px rgba(0,0,0,0.85)",
      "z-index": "2",
      "overflow-y": "auto",
      "overflow-x": "hidden",
      "padding-right": "2px"
    });
    card.appendChild(text);

    return card;
  }

  function openSelection({ round, rarity, candidates, onReroll, hint }) {
    closeSelection();
    const m = metrics();
    const meta = RARITY_META[rarity] || RARITY_META.silver;

    overlay = div(doc);
    overlay.setAttribute("data-wdh-overlay", "");
    set(overlay, {
      position: "fixed",
      left: "0",
      top: "0",
      width: `${m.W}px`,
      height: `${m.H}px`,
      background: "radial-gradient(ellipse at 50% 30%, rgba(14,20,34,0.86), rgba(4,6,12,0.95))",
      "z-index": `${Z_OVERLAY}`,
      "font-family": FONT_UI,
      color: "#eef3fa",
      "user-select": "none",
      "-webkit-user-select": "none"
    });

    const titleTop = m.titleTop;
    const titleH = m.titleH;
    const title = div(doc, `第 ${round} 个符文`);
    set(title, {
      position: "absolute",
      left: "0",
      top: `${titleTop}px`,
      width: "100%",
      height: `${titleH}px`,
      "line-height": `${titleH}px`,
      "text-align": "center",
      "font-family": FONT_TITLE,
      "font-size": `${clamp(m.W * 0.024, 16, 28)}px`,
      "letter-spacing": "6px",
      color: meta.color,
      "text-shadow": `0 0 18px ${meta.color}66`
    });
    overlay.appendChild(title);

    const sub = div(doc, hint || "选择一项强化 · 点击即确认 · 1/2/3 键亦可");
    set(sub, {
      position: "absolute",
      left: "0",
      top: `${titleTop + titleH + 2}px`,
      width: "100%",
      height: "18px",
      "line-height": "18px",
      "text-align": "center",
      "font-size": "11px",
      "letter-spacing": "1px",
      color: "rgba(230,236,246,0.55)"
    });
    overlay.appendChild(sub);

    let resolved = false;
    let rerolled = false;
    let cards = [];

    const finish = (hex) => {
      if (resolved) return;
      resolved = true;
      if (pending && pending.timer) win.clearTimeout(pending.timer);
      const done = pending && pending.resolve;
      // 出场动画
      cards.forEach((c) => {
        c.style.setProperty("opacity", c === hex.card ? "1" : "0", "important");
        c.style.setProperty("transform", c === hex.card ? "scale(1.02)" : "scale(0.96)", "important");
      });
      win.setTimeout(() => {
        closeSelection();
        if (done) done(hex.data);
      }, 160);
    };

    const renderCards = (list) => {
      cards.forEach((c) => c.remove());
      cards = list.map((hex, i) => {
        const card = buildCard(hex, i, m);
        card.__data = hex;
        card.addEventListener("click", () => {
          card.style.setProperty("transform", "translateY(-6px) scale(1.01)", "important");
          card.style.setProperty("filter", "brightness(1.12)", "important");
          finish({ data: hex, card });
        });
        card.addEventListener("mouseenter", () => {
          if (resolved) return;
          card.style.setProperty("transform", "translateY(-6px)", "important");
          card.style.setProperty("filter", "brightness(1.1) saturate(1.05)", "important");
        });
        card.addEventListener("mouseleave", () => {
          if (resolved) return;
          card.style.setProperty("transform", "translateY(0)", "important");
          card.style.setProperty("filter", "saturate(0.95)", "important");
        });
        overlay.appendChild(card);
        if (animate) {
          win.setTimeout(() => {
            card.style.setProperty("opacity", "1", "important");
            card.style.setProperty("transform", "translateY(0) scale(1)", "important");
          }, 60 + i * 70);
        }
        return card;
      });
    };

    renderCards(candidates);

    if (typeof onReroll === "function") {
      const btn = div(doc, "重随（本轮 1 次）");
      set(btn, {
        position: "absolute",
        left: "50%",
        bottom: `${Math.max(8, Math.round(m.H * 0.022))}px`,
        transform: "translateX(-50%)",
        height: "34px",
        "line-height": "32px",
        padding: "0 18px",
        "border-radius": "17px",
        border: "1px solid rgba(233,190,92,0.5)",
        background: "rgba(20,26,38,0.85)",
        color: "#e9be5c",
        "font-size": "12px",
        "letter-spacing": "1px",
        cursor: "pointer",
        "z-index": "2"
      });
      btn.addEventListener("click", () => {
        if (resolved || rerolled) return;
        const next = onReroll();
        if (!Array.isArray(next) || !next.length) return;
        rerolled = true;
        btn.style.setProperty("opacity", "0.35", "important");
        btn.style.setProperty("pointer-events", "none", "important");
        renderCards(next);
      });
      overlay.appendChild(btn);
    }

    const onKey = (e) => {
      const idx = ["1", "2", "3"].indexOf(e.key);
      if (idx >= 0 && cards[idx]) cards[idx].click();
      if (e.key === "Escape") closeSelection();
    };
    win.addEventListener("keydown", onKey);

    doc.documentElement.appendChild(overlay);

    return new Promise((resolve) => {
      pending = { resolve, timer: null, onKey };
      // 兜底：90 秒无操作自动取第一张，绝不把对局钉死。
      pending.timer = win.setTimeout(() => {
        logger.warn("选择超时，自动取第一个候选");
        if (cards[0]) cards[0].click();
      }, 90000);
    });
  }

  function closeSelection() {
    if (pending && pending.onKey) win.removeEventListener("keydown", pending.onKey);
    if (pending && pending.timer) win.clearTimeout(pending.timer);
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    pending = null;
  }

  function destroy() {
    closeSelection();
    stopTicker();
    if (badgeHost && badgeHost.parentNode) badgeHost.parentNode.removeChild(badgeHost);
    badgeHost = null;
    badgeBoxes = new Map();
  }

  return { openSelection, closeSelection, placeBadges, startTicker, destroy, isOpen: () => !!overlay };
}
