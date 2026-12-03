/* 无名海斗 · 反馈群二维码浮层
 * 自包含：不依赖 bootstrap，不依赖任何游戏状态，设置页点开就能用。
 */

const Z = 2147483200;

export function openQrcode({ doc, win, assetBase }) {
  const W = win.innerWidth;
  const H = win.innerHeight;

  const css = (node, obj) => {
    for (const k of Object.keys(obj)) node.style.setProperty(k, obj[k], "important");
    return node;
  };

  const root = doc.createElement("div");
  root.setAttribute("data-wdh-root", "");
  css(root, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${W}px`,
    height: `${H}px`,
    background: "rgba(3,5,10,0.94)",
    "z-index": `${Z}`,
    cursor: "pointer",
    "font-family": '"Microsoft YaHei", "PingFang SC", sans-serif'
  });

  const boxW = Math.round(Math.min(W * 0.6, H * 0.82, 400));
  const box = doc.createElement("div");
  css(box, {
    position: "absolute",
    left: `${Math.round((W - boxW) / 2)}px`,
    top: `${Math.round((H - boxW - 40) / 2)}px`,
    width: `${boxW}px`,
    "text-align": "center"
  });

  const img = doc.createElement("img");
  img.src = (assetBase || "") + "assets/img/qrcode.jpg";
  img.alt = "反馈群二维码";
  css(img, {
    width: `${boxW}px`,
    "border-radius": "14px",
    display: "block",
    "box-shadow": "0 14px 50px rgba(0,0,0,0.85)"
  });
  box.appendChild(img);

  const title = doc.createElement("div");
  title.textContent = "无名杀池子魔将联机群 · 1084083982";
  // 引擎全局 div{position:absolute}，这两行文字必须 relative 才能顺序排下去
  css(title, { position: "relative", "margin-top": "14px", "font-size": "14px", color: "rgba(240,236,225,0.9)" });
  box.appendChild(title);

  const tip = doc.createElement("div");
  tip.textContent = "扫码进群反馈问题 · 点任意处关闭";
  css(tip, { position: "relative", "margin-top": "6px", "font-size": "11px", color: "rgba(200,210,225,0.45)" });
  box.appendChild(tip);

  root.appendChild(box);

  const close = () => {
    if (root.parentNode) root.parentNode.removeChild(root);
    win.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => {
    if (e.key === "Escape") close();
  };
  root.addEventListener("click", close);
  win.addEventListener("keydown", onKey);
  doc.documentElement.appendChild(root);
}
