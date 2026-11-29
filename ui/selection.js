const RARITY = {
    silver: { label: "白银", mark: "◇", color: "#b9c4d2", glow: "rgba(185,196,210,0.28)", bg1: "#2b3546", bg2: "#1b2331" },
    gold: { label: "黄金", mark: "★", color: "#e9be5c", glow: "rgba(233,190,92,0.32)", bg1: "#4a3c1f", bg2: "#26200f" },
    prismatic: { label: "棱彩", mark: "✦", color: "#8ce0ff", glow: "rgba(140,224,255,0.34)", bg1: "#3a2450", bg2: "#17453f" }
};

function style(node, css) {
    for (const key of Object.keys(css)) node.style.setProperty(key, css[key], "important");
}

export function createSelectionUI({ doc, logger, onConfirm }) {
    let root = null;
    let selectedId = null;
    let submitted = false;
    let resizeHandler = null;

    function el(tag, text) {
        const node = doc.createElement(tag);
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function metrics() {
        const W = Math.max(320, window.innerWidth || 960);
        const H = Math.max(240, window.innerHeight || 540);
        const denom = 3 * 0.621 + 0.24;
        const cardH = Math.min(H * 0.60, (W * 0.62) / denom);
        const cardW = cardH * 0.621;
        const gap = cardW * 0.12;
        const totalW = cardW * 3 + gap * 2;
        const startX = (W - totalW) / 2;
        const topY = Math.max(20, H * 0.06);
        return { W, H, cardW, cardH, gap, startX, topY };
    }

    function buildCard(item, index, m, onPick) {
        const r = RARITY[item.rarity] || RARITY.silver;
        const card = el("div");
        card.setAttribute("data-hdz-card", item.id);
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        style(card, {
            position: "absolute",
            left: `${m.startX + index * (m.cardW + m.gap)}px`,
            top: `${m.topY}px`,
            width: `${m.cardW}px`,
            height: `${m.cardH}px`,
            "box-sizing": "border-box",
            "border-radius": "10px",
            border: `1px solid ${r.color}`,
            background: `linear-gradient(160deg, ${r.bg1}, ${r.bg2})`,
            "box-shadow": `inset 0 0 26px ${r.glow}`,
            overflow: "hidden",
            cursor: "pointer",
            "font-family": "system-ui, -apple-system, 'Microsoft YaHei', sans-serif",
            color: "#eef3fa",
            "user-select": "none",
            "-webkit-user-select": "none",
            transition: "transform 120ms ease, box-shadow 120ms ease"
        });

        const badge = el("div", r.label);
        style(badge, {
            position: "absolute", left: "10px", top: "8px",
            "font-size": "11px", "letter-spacing": "1px",
            padding: "2px 8px", "border-radius": "999px",
            background: r.color, color: "#141821"
        });
        card.appendChild(badge);

        const name = el("div", item.name);
        style(name, {
            position: "absolute", left: "10px", right: "10px",
            top: "34px", height: "22px",
            "font-size": "16px", "font-weight": "500",
            "line-height": "22px", "white-space": "nowrap",
            overflow: "hidden", "text-overflow": "ellipsis"
        });
        card.appendChild(name);

        const art = el("div", r.mark);
        art.setAttribute("data-hdz-art", "");
        style(art, {
            position: "absolute", left: "10px", right: "10px",
            top: "62px", bottom: "78px",
            display: "flex", "align-items": "center", "justify-content": "center",
            "font-size": `${Math.round(m.cardH * 0.22)}px`,
            color: r.color, opacity: "0.85",
            "border-radius": "8px", background: r.glow
        });
        card.appendChild(art);

        const desc = el("div", item.description || "无描述");
        style(desc, {
            position: "absolute", left: "10px", right: "10px",
            bottom: "8px", height: "64px",
            "font-size": "11px", "line-height": "1.5",
            color: "rgba(238,243,250,0.86)",
            overflow: "hidden", "word-break": "break-all"
        });
        card.appendChild(desc);

        card.addEventListener("click", () => onPick(item, card));
        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPick(item, card);
            }
        });
        return card;
    }

    function layout() {
        if (!root) return;
        const m = metrics();
        style(root, { position: "fixed", left: "0", top: "0", width: `${m.W}px`, height: `${m.H}px` });

        const cards = root.querySelectorAll("[data-hdz-card]");
        cards.forEach((card, i) => {
            style(card, {
                left: `${m.startX + i * (m.cardW + m.gap)}px`,
                top: `${m.topY}px`,
                width: `${m.cardW}px`,
                height: `${m.cardH}px`
            });
            const art = card.querySelector("[data-hdz-art]");
            if (art) style(art, { "font-size": `${Math.round(m.cardH * 0.22)}px` });
        });

        const footer = root.querySelector("[data-hdz-footer]");
        if (footer) {
            const footerTop = Math.min(m.H - 52, m.topY + m.cardH + 12);
            style(footer, { top: `${footerTop}px`, left: `${m.startX}px`, width: `${m.cardW * 3 + m.gap * 2}px` });
            const buttons = footer.querySelectorAll("button");
            if (buttons.length >= 2) {
                style(buttons[0], { left: "0px", top: "0px" });
                style(buttons[1], { left: "120px", top: "0px" });
            }
        }
    }

    function close() {
        if (resizeHandler) { window.removeEventListener("resize", resizeHandler); resizeHandler = null; }
        if (root && root.parentNode) root.parentNode.removeChild(root);
        root = null;
        selectedId = null;
        submitted = false;
    }

    function open({ hextechs, cities }) {
        close();
        const m = metrics();

        root = el("div");
        root.setAttribute("data-hdz-root", "");
        style(root, {
            position: "fixed", left: "0", top: "0",
            width: `${m.W}px`, height: `${m.H}px`,
            background: "rgba(8,12,22,0.88)",
            "z-index": "2147483080",
            "font-family": "system-ui, -apple-system, 'Microsoft YaHei', sans-serif",
            "user-select": "none", "-webkit-user-select": "none"
        });

        const title = el("div", "海克斯选择 · 海斗符文 0.1.0");
        style(title, {
            position: "absolute", left: "0", right: "0", top: "4px",
            height: "24px", "text-align": "center", "font-size": "15px",
            "font-weight": "500", color: "#f0d9a0", "letter-spacing": "1px"
        });
        root.appendChild(title);

        const footer = el("div");
        footer.setAttribute("data-hdz-footer", "");
        style(footer, { position: "absolute", left: "0", top: "0", height: "48px", "z-index": "2" });

        const confirmBtn = el("button", "确认选择");
        style(confirmBtn, {
            position: "absolute", "min-width": "104px", height: "40px",
            "border-radius": "8px", border: "1px solid #e9be5c",
            background: "#c9a84c", color: "#171205",
            "font-size": "13px", "font-weight": "500", cursor: "pointer",
            "touch-action": "manipulation"
        });
        confirmBtn.disabled = true;
        footer.appendChild(confirmBtn);

        const cancelBtn = el("button", "取消");
        style(cancelBtn, {
            position: "absolute", "min-width": "84px", height: "40px",
            "border-radius": "8px", border: "1px solid rgba(255,255,255,0.3)",
            background: "rgba(255,255,255,0.08)", color: "#eef3fa",
            "font-size": "13px", cursor: "pointer",
            "touch-action": "manipulation"
        });
        footer.appendChild(cancelBtn);
        root.appendChild(footer);

        const cityLine = el("div", (cities || []).map((c) => c.name).join("  ·  "));
        style(cityLine, {
            position: "absolute", left: "0", right: "0", bottom: "4px",
            "text-align": "center", "font-size": "11px", color: "#9fb0c8"
        });
        root.appendChild(cityLine);

        function onPick(item, card) {
            if (submitted) return;
            selectedId = item.id;
            root.querySelectorAll("[data-hdz-card]").forEach((node) => {
                const chosen = node.getAttribute("data-hdz-card") === item.id;
                style(node, {
                    transform: chosen ? "translateY(-8px)" : "none",
                    "box-shadow": chosen
                        ? "0 0 0 3px rgba(240,217,160,0.9), 0 10px 26px rgba(0,0,0,0.5)"
                        : "inset 0 0 26px rgba(255,255,255,0.08)"
                });
            });
            confirmBtn.disabled = false;
            logger.info("已选择海克斯", item.id);
        }

        confirmBtn.addEventListener("click", () => {
            if (submitted || !selectedId) return;
            submitted = true;
            const chosen = selectedId;
            logger.info("确认选择", chosen);
            close();
            if (typeof onConfirm === "function") onConfirm(chosen);
        });
        cancelBtn.addEventListener("click", () => {
            logger.info("取消选择");
            close();
            if (typeof onConfirm === "function") onConfirm(null);
        });

        hextechs.forEach((item, index) => root.appendChild(buildCard(item, index, m, onPick)));
        layout();

        resizeHandler = () => layout();
        window.addEventListener("resize", resizeHandler);
        doc.documentElement.appendChild(root);
        logger.info("三选一界面已打开", {
            hextechs: hextechs.length, cities: (cities || []).length,
            cardW: Math.round(m.cardW), cardH: Math.round(m.cardH)
        });
    }

    return { open, close, isOpen: () => !!root };
}
