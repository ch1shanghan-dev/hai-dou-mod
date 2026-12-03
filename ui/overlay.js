/* 无名海斗 · 选择界面
 *
 * 全部挂 documentElement（body 被 transform:scale(documentZoom) 缩放，挂 body 会跟着缩）。
 * 尺寸一律用真实 px；每个文本块显式给 top/height/line-height，不用百分比高度。
 */

import { RARITY_META } from "../core/pool.js";
import { ensureFont } from "./font.js";
import { FONT_TITLE, FONT_BODY, FONT_UI, set, div, clamp } from "./theme.js";

const Z_OVERLAY = 2147483000;

export function createOverlay({ doc, win, assetBase, artBase, audio = {}, animate = true, volumeScale = 1, logger }) {
  // 音效走 <audio>，短促且可并发；加载失败静默降级。
  const VOLUME = { select: 0.72, reroll: 0.55, enter: 0.42 };
  const pool = {};
  (function preload() {
    for (const k of Object.keys(audio)) {
      try {
        const a = doc.createElement("audio");
        a.preload = "auto";
        a.src = audio[k];
        a.load && a.load();
        pool[k] = a;
      } catch (e) {
        /* 预加载失败就走现建 */
      }
    }
  })();
  function play(kind) {
    const src = audio[kind];
    if (!src) return;
    const vol = (VOLUME[kind] != null ? VOLUME[kind] : 0.6) * (volumeScale == null ? 1 : volumeScale);
    if (vol <= 0.001) return;   // 设置为「关闭」
    try {
      const a = pool[kind] || doc.createElement("audio");
      if (!pool[kind]) a.src = src;
      a.volume = Math.min(1, vol);
      a.currentTime = 0;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {
      /* 音效不可用时不影响游戏 */
    }
  }
  let overlay = null;
  let pending = null;

  // CSS url() 不做自动编码，路径里的中文（扩展目录名）必须自己编码，否则字体/贴图 404
  const url = (p) => encodeURI((assetBase || "") + p);

  // 内置标题字体走共享模块，图鉴/数据榜也共用同一份注册
  ensureFont({ doc, win, assetBase, logger });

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
    const topLimit = titleTop + titleH + 22;
    const bottomLimit = H - 24;
    const availH = Math.max(120, bottomLimit - topLimit);
    const btnZone = 46;                      // 卡片下方：属于每张卡的重随按钮

    const byH = Math.min(availH - btnZone, H * 0.66);
    const cardW = Math.max(80, Math.floor(Math.min(maxByW, byH * 0.621)));
    const cardH = Math.round(cardW / 0.621);
    const startX = Math.round((W - (cardW * 3 + gap * 2)) / 2);
    const topY = Math.round(topLimit + Math.max(0, (availH - btnZone - cardH) / 2));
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
    const padBottom = Math.round(m.cardH * 0.145);
    const innerW = m.cardW - padX * 2;
    const innerH = m.cardH - padTop - padBottom;

    // 版式对齐社官方海克斯卡：上部大图标，中部名称，下部说明；稀有度只由卡框颜色体现。
    const iconBox = Math.round(Math.min(innerW * 0.78, m.cardH * 0.28));
    const iconTop = padTop + Math.round(m.cardH * 0.055);
    const nameTop = iconTop + iconBox + Math.round(m.cardH * 0.045);
    const nameH = Math.round(clamp(m.cardH * 0.105, 28, 52));
    const nameFont = Math.round(clamp(m.cardW * 0.128, 18, 42));
    const baseDescFont = Math.round(clamp(m.cardW * 0.052, 10, 16));

    // 图标位：data-wdh-icon，后续直接把内容替换成 <img src=...>，尺寸与位置不用动。
    // 注意：没有图标也没有原画时才用名字首字兜底。带 icon/art 时不能留文本，
    // 否则首字会从图片左上角漏出来（引擎 div 是 inline-block，文本靠左上）。
    const icon = div(doc);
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
    if (hex.icon) {
      // 自撰符文：用专门设计的图标（放扩展自己的 assets/icons/）
      const src = `${assetBase}assets/icons/${hex.icon}`;
      set(icon, Object.assign({}, iconBase, {
        background: `url("${src}") center/contain no-repeat`,
        filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.8))"
      }));
    } else if (hex.art) {
      // 复用技能：武将原画裁正方形 + 四边羽化
      // art 以 assets/ 开头表示本扩展自带的图（内联的池子系武将），否则按引擎武将目录取。
      const src = /^assets\//.test(hex.art) ? encodeURI((assetBase || "") + hex.art) : `${artBase || ""}${hex.art}`;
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
      icon.textContent = String(hex.name || "?").slice(0, 1);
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

    // 名字底衬：让金属字从卡面里跳出来，不被描述的白字抢走注意力
    const nameBack = div(doc);
    set(nameBack, {
      position: "absolute",
      left: `${padX - 4}px`,
      top: `${nameTop + Math.round(nameH * 0.06)}px`,
      width: `${innerW + 8}px`,
      height: `${Math.round(nameH * 0.88)}px`,
      background:
        "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.55), rgba(0,0,0,0.28) 58%, transparent 82%)",
      "z-index": "1",
      "pointer-events": "none"
    });
    card.appendChild(nameBack);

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
      "font-weight": "700",
      "text-align": "center",
      "z-index": "2",
      overflow: "hidden",
      "white-space": "nowrap",
      "text-overflow": "ellipsis"
    });
    // 实机实测：background-clip 渐变字在无名杀里会变成黑字描边，弃用。
    // 改实色 + 光晕，三档稀有度靠颜色区分，笔画清晰。
    const ink = {
      silver: "#f4f8ff",
      gold: "#ffdf99",
      prismatic: "#bdeaff"
    }[hex.rarity] || "#f4f8ff";
    name.style.setProperty("-webkit-text-fill-color", ink, "important");
    name.style.setProperty("color", ink, "important");
    name.style.setProperty("background", "none", "important");
    name.style.setProperty("text-shadow",
      `0 2px 0 rgba(0,0,0,0.9), 0 0 14px ${ink}aa, 0 0 28px ${ink}55`, "important");
    card.appendChild(name);

    // 文案长度差很多（最短 20 字，最长 120 字），按字数分档缩字号，避免溢出卡框
    const chars = String(hex.text || "").length;
    const fit = chars > 150 ? 0.78 : chars > 115 ? 0.85 : chars > 85 ? 0.92 : 1;
    const descFont = Math.max(9, Math.round(baseDescFont * fit));
    const descTop = nameTop + nameH + Math.round(m.cardH * 0.018);
    // 底部留出操作条，放这张卡自己的重随按钮
    const descH = m.cardH - padBottom - descTop - 2;
    const text = div(doc, hex.text || "（效果待设计）");
    set(text, {
      position: "absolute",
      left: `${padX}px`,
      top: `${descTop}px`,
      width: `${innerW}px`,
      height: `${Math.max(24, descH)}px`,
      "line-height": `${Math.round(descFont * (chars > 115 ? 1.62 : 1.72))}px`,
      "font-family": FONT_BODY,
      "font-size": `${descFont}px`,
      color: "rgba(214,210,200,0.82)",
      "text-shadow": "0 1px 4px rgba(0,0,0,0.85)",
      "z-index": "2",
      "overflow-y": "auto",
      "overflow-x": "hidden",
      "overscroll-behavior": "contain",
      "-webkit-overflow-scrolling": "touch",
      "padding-right": "6px"
    });
    card.appendChild(text);

    // 真实实测兜底：卡框内区高度有限，文字还是溢出就逐级缩字号，直到装下
    try {
      // 描述可滚动，绝不为"装得下"把字缩到看不清；只在明显偏大时轻缩一档
      let f = descFont;
      let guard = 0;
      while (text.scrollHeight > text.clientHeight + 1 && f > 12 && guard < 3) {
        f -= 1;
        guard++;
        text.style.setProperty("font-size", `${f}px`, "important");
      }
      // 底部渐隐提示还能往下滚
      if (text.scrollHeight > text.clientHeight + 1) {
        const fade = div(doc);
        set(fade, {
          position: "absolute",
          left: `${padX}px`,
          top: `${descTop + Math.max(24, descH) - 22}px`,
          width: `${innerW}px`,
          height: "22px",
          background: "linear-gradient(180deg, rgba(10,15,24,0) 0%, rgba(10,15,24,0.88) 80%)",
          "pointer-events": "none",
          "z-index": "3"
        });
        card.appendChild(fade);
      }
    } catch (e) {
      /* 量不到就算了，保持原字号 */
    }

    return card;
  }

  function openSelection({ round, index, rarity, candidates, onRerollOne }) {
    closeSelection();
    const m = metrics();
    const meta = RARITY_META[rarity] || RARITY_META.silver;
    // 入场仪式音：界面一出现就播，和 0.7s 冻结同步，冻结结束时正好进高潮
    play("enter");

    overlay = div(doc);
    overlay.setAttribute("data-wdh-overlay", "");
    overlay.setAttribute("data-wdh-root", "");
    set(overlay, {
      position: "fixed",
      left: "0",
      top: "0",
      width: `${m.W}px`,
      height: `${m.H}px`,
      // 深色底：实机验证过透明底会导致标题与游戏元素叠字、看不清
      background: "radial-gradient(ellipse at 50% 30%, rgba(14,20,34,0.965), rgba(3,4,9,0.99))",
      "z-index": `${Z_OVERLAY}`,
      "font-family": FONT_UI,
      color: "#eef3fa",
      "user-select": "none",
      "-webkit-user-select": "none"
    });

    const titleTop = m.titleTop;
    const titleH = m.titleH;
    const title = div(doc, `第 ${index || round} 个符文`);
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
      opacity: "0",
      transition: "opacity 240ms ease",
      color: meta.color,
      "text-shadow": `0 0 18px ${meta.color}66`
    });
    overlay.appendChild(title);

    const subtitle = div(doc, "选择一个符文，本局永久生效");
    set(subtitle, {
      position: "absolute",
      left: "0",
      top: `${titleTop + titleH + 2}px`,
      width: "100%",
      height: "20px",
      "line-height": "20px",
      "text-align": "center",
      "font-family": FONT_UI,
      "font-size": `${clamp(m.W * 0.0115, 11, 14)}px`,
      "letter-spacing": "3px",
      opacity: "0",
      transition: "opacity 240ms ease",
      color: "rgba(230,238,248,0.72)",
      "text-shadow": "0 2px 8px rgba(0,0,0,0.95)"
    });
    overlay.appendChild(subtitle);

    // ---------- 入场冻结 ----------
    // 不加任何遮罩/文字：界面直接出，但整屏先压暗且不响应操作，
    // 短暂定格后提亮并解锁。这样只是"卡住一下"，不会多出一层界面。
    const FREEZE_MS = 600;
    let frozen = true;
    const revealAt = Date.now() + FREEZE_MS;
    overlay.style.setProperty("pointer-events", "none", "important");
    overlay.style.setProperty("filter", "brightness(0.42) saturate(0.75)", "important");
    overlay.style.setProperty("transition", "filter 220ms ease", "important");

    let resolved = false;
    // 每张卡各自只能重随一次：3 张卡上限 3 次。用槽位数组记录，
    // 因为重随会重建卡片节点，标记在 DOM 上会随之丢失（之前无限重随的根因）。
    const usedSlots = [false, false, false];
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
        closeSelection(true);   // 只拆界面，不碰 Promise
        if (done) done(hex.data);
      }, 160);
    };

    // 造一张卡并绑定全部交互（点击选、悬停、自身重随）
    const makeCard = (hex, i, intro) => {
      const card = buildCard(hex, i, m);
      card.__data = hex;
      card.addEventListener("click", () => {
        if (resolved || frozen) return;
        play("select");
        card.style.setProperty("transform", "translateY(-6px) scale(1.01)", "important");
        card.style.setProperty("filter", "brightness(1.12)", "important");
        finish({ data: hex, card });
      });
      card.addEventListener("mouseenter", () => {
        if (resolved || frozen) return;
        card.style.setProperty("transform", "translateY(-6px)", "important");
        card.style.setProperty("filter", "brightness(1.1) saturate(1.05)", "important");
      });
      card.addEventListener("mouseleave", () => {
        if (resolved) return;
        card.style.setProperty("transform", "translateY(0)", "important");
        card.style.setProperty("filter", "saturate(0.95)", "important");
      });

      // 重随按钮挂在卡片正下方（与原版一致：每张卡各自一个，位于卡外）
      let rb = null;
      if (typeof onRerollOne === "function") {
        const rbSize = Math.round(clamp(m.cardW * 0.13, 20, 32));
        const x = m.startX + i * (m.cardW + m.gap);
        rb = div(doc);
        rb.setAttribute("data-wdh-reroll-one", "");
        set(rb, {
          position: "absolute",
          opacity: intro && animate ? "0" : "1",
          transition: "opacity 220ms ease, transform 120ms ease, filter 120ms ease",
          left: `${Math.round(x + (m.cardW - rbSize) / 2)}px`,
          top: `${m.topY + m.cardH + 10}px`,
          width: `${rbSize}px`,
          height: `${rbSize}px`,
          display: "flex",
          "align-items": "center",
          "justify-content": "center",
          cursor: "pointer",
          background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0.42), rgba(0,0,0,0.18))",
          border: `1px solid ${meta.color}44`,
          "border-radius": "50%",
          "z-index": "3",
          filter: `drop-shadow(0 0 8px ${meta.color}55)`
        });
        const NS2 = "http://www.w3.org/2000/svg";
        const svg2 = doc.createElementNS(NS2, "svg");
        svg2.setAttribute("viewBox", "0 0 32 32");
        svg2.setAttribute("width", String(rbSize));
        svg2.setAttribute("height", String(rbSize));
        // 手绘感：一笔弧线 + 两笔箭头，端点圆头，略带抖动
        const arc = doc.createElementNS(NS2, "path");
        arc.setAttribute("d", "M25.5 9.2c-2.6-3.9-7.6-5.4-12-3.4-3.2 1.5-5.3 4.5-5.6 7.9-.4 4.2 2.4 8 6.5 9.1 4.3 1.2 8.9-.9 10.9-4.8");
        arc.setAttribute("fill", "none");
        arc.setAttribute("stroke", meta.color);
        arc.setAttribute("stroke-width", "2.6");
        arc.setAttribute("stroke-linecap", "round");
        const headA = doc.createElementNS(NS2, "path");
        headA.setAttribute("d", "M25.9 4.4v5.1h-5.1");
        headA.setAttribute("fill", "none");
        headA.setAttribute("stroke", meta.color);
        headA.setAttribute("stroke-width", "2.6");
        headA.setAttribute("stroke-linecap", "round");
        headA.setAttribute("stroke-linejoin", "round");
        svg2.appendChild(arc);
        svg2.appendChild(headA);
        rb.appendChild(svg2);
        overlay.appendChild(rb);
        card.__rerollBtn = rb;
        // 这个槽位已经重随过：新按钮直接灰掉，不能用
        if (usedSlots[i]) {
          set(rb, { display: "none", "pointer-events": "none" });
        }
      }

      if (rb) {
        rb.addEventListener("click", (e) => {
          e.stopPropagation();
          if (resolved || frozen || usedSlots[i]) return;
          play("reroll");
          // 排除另外两张 + 这张自己，重随必定换人
          const others = cards
            .filter((c) => c && c !== card)
            .map((c) => c.__data && c.__data.id)
            .concat(card.__data && card.__data.id ? [card.__data.id] : []);
          const next = onRerollOne(i, others);
          // 无论成功与否，这个槽位的重随机会都用掉了。
          usedSlots[i] = true;
          if (!next) {
            // 这张卡的重随机会用掉了：直接隐去按钮，不再留一个灰图标
            rb.style.setProperty("display", "none", "important");
            return;
          }
          replaceCard(i, next);
        });
        rb.addEventListener("mouseenter", (e) => {
          e.stopPropagation();
          if (usedSlots[i]) return;
          rb.style.setProperty("transform", "scale(1.18) rotate(-12deg)", "important");
          rb.style.setProperty("filter", `drop-shadow(0 0 12px ${meta.color}cc)`, "important");
        });
        rb.addEventListener("mouseleave", () => {
          rb.style.setProperty("transform", "scale(1)", "important");
          rb.style.setProperty("filter", `drop-shadow(0 0 6px ${meta.color}55)`, "important");
        });
      }

      overlay.appendChild(card);
      if (intro && animate) {
        // 入场动画排在冻结结束之后，冻结期间卡片保持暗着不出现
        const delay = Math.max(0, revealAt - Date.now()) + 60 + i * 120;
        win.setTimeout(() => {
          card.style.setProperty("opacity", "1", "important");
          card.style.setProperty("transform", "translateY(0) scale(1)", "important");
          // 重随按钮和卡片同时出现，不能比卡面早
          if (rb && !usedSlots[i]) rb.style.setProperty("opacity", "1", "important");
        }, delay + 60);
      }
      return card;
    };

    const replaceCard = (i, hex) => {
      const old = cards[i];
      if (old && old.__rerollBtn && old.__rerollBtn.parentNode) {
        old.__rerollBtn.parentNode.removeChild(old.__rerollBtn);
      }
      const fresh = makeCard(hex, i, true);
      if (old && old.parentNode) old.parentNode.replaceChild(fresh, old);
      cards[i] = fresh;
      if (animate) {
        fresh.style.setProperty("opacity", "1", "important");
        fresh.style.setProperty("transform", "translateY(0) scale(1)", "important");
      }
    };

    cards = candidates.map((hex, i) => makeCard(hex, i, true));

    const onKey = (e) => {
      const idx = ["1", "2", "3"].indexOf(e.key);
      if (idx >= 0 && cards[idx]) cards[idx].click();
      // 必须选一个才会继续；Esc 不再关闭（否则 Promise 永不 resolve，整局卡死）
      if (e.key === "Escape") {
        if (cards[0]) {
          cards[0].style.setProperty("filter", "brightness(1.25)", "important");
          win.setTimeout(() => cards[0] && cards[0].style.setProperty("filter", "", "important"), 180);
        }
      }
    };
    win.addEventListener("keydown", onKey);

    doc.documentElement.appendChild(overlay);

    return new Promise((resolve) => {
      pending = { resolve, timer: null, onKey, freeze: null };
      // 冻结结束才开放交互。不做任何超时自动选择：玩家不走，界面就一直等。
      pending.freeze = win.setTimeout(() => {
        frozen = false;
        if (overlay) {
          overlay.style.setProperty("pointer-events", "auto", "important");
          overlay.style.setProperty("filter", "none", "important");
        }
        // 标题与副标题和第一张卡同步显现
        if (title) title.style.setProperty("opacity", "1", "important");
        if (subtitle) subtitle.style.setProperty("opacity", "1", "important");
      }, FREEZE_MS);
    });
  }

  function closeSelection(silent) {
    // 入场音有 2 秒，界面关掉就该掐掉，否则会盖住后续操作音
    try {
      const e = pool.enter;
      if (e) {
        e.pause();
        e.currentTime = 0;
      }
    } catch (err) {
      /* ignore */
    }
    if (pending && pending.onKey) win.removeEventListener("keydown", pending.onKey);
    if (pending && pending.timer) win.clearTimeout(pending.timer);
    if (pending && pending.freeze) win.clearTimeout(pending.freeze);
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    // 关键：把等待中的 Promise 收掉，否则对局会永远停在这里。
    // silent=true 表示调用方自己会 resolve（finish 流程），这里不要抢答。
    if (!silent && pending && pending.resolve) {
      const r = pending.resolve;
      pending = null;
      r(null);
      return;
    }
    pending = null;
  }

  function destroy() {
    closeSelection();
  }

  return { openSelection, closeSelection, destroy, isOpen: () => !!overlay };
}
